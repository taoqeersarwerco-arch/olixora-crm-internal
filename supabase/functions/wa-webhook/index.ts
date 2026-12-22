import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createServiceClient } from "../_shared/auth.ts";

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifyMetaSignature(rawBody: Uint8Array, signatureHeader: string, appSecret: string): Promise<boolean> {
  if (!appSecret || !signatureHeader.startsWith("sha256=")) return false;
  const expectedHex = signatureHeader.slice(7).trim().toLowerCase();

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(appSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign("HMAC", key, rawBody);
  const actualHex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return timingSafeEqual(actualHex, expectedHex);
}

function redactMessage(msg: Record<string, unknown>, metadata: Record<string, unknown>, contact: Record<string, unknown> | null) {
  const textObj = (msg.text as Record<string, unknown> | undefined) || {};
  const interactive = (msg.interactive as Record<string, unknown> | undefined) || {};
  const referral = (msg.referral as Record<string, unknown> | undefined) || null;
  const waFrom = String(msg.from || "");
  const last4 = waFrom.replace(/\D/g, "").slice(-4) || "0000";

  return {
    phone_number_id: String(metadata.phone_number_id || ""),
    display_phone_last4: String(metadata.display_phone_number || "").replace(/\D/g, "").slice(-4),
    wa_message_id: String(msg.id || ""),
    wa_id: waFrom,
    from_last4: last4,
    profile_name: String(((contact?.profile as Record<string, unknown> | undefined)?.name) || ""),
    message_type: String(msg.type || "unsupported"),
    text_body: typeof textObj.body === "string" ? textObj.body.slice(0, 800) : null,
    interactive_reply: interactive.button_reply || interactive.list_reply || null,
    referral: referral
      ? {
          source_type: referral.source_type || null,
          source_id: referral.source_id || null,
          ctwa_clid: referral.ctwa_clid || null,
          headline: referral.headline || null,
        }
      : null,
    wa_timestamp: msg.timestamp ? new Date(Number(msg.timestamp) * 1000).toISOString() : new Date().toISOString(),
  };
}

serve(async (req: Request) => {
  // 1. Meta Webhook Verification Handshake (GET)
  if (req.method === "GET") {
    const url = new URL(req.url);
    const mode = url.searchParams.get("hub.mode") || "";
    const token = url.searchParams.get("hub.verify_token") || "";
    const challenge = url.searchParams.get("hub.challenge") || "";
    const verifyToken = Deno.env.get("META_WA_VERIFY_TOKEN") || "";

    if (mode === "subscribe" && verifyToken && timingSafeEqual(token, verifyToken)) {
      return new Response(challenge, { status: 200 });
    }
    return new Response("Forbidden", { status: 403 });
  }

  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  // 2. Verify Meta HMAC Signature against raw request bytes
  const appSecret = Deno.env.get("META_APP_SECRET") || "";
  const signature = req.headers.get("X-Hub-Signature-256") || "";
  const rawBuf = new Uint8Array(await req.arrayBuffer());

  if (!appSecret || !(await verifyMetaSignature(rawBuf, signature, appSecret))) {
    return new Response(JSON.stringify({ ok: false, error: "Invalid webhook signature" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(new TextDecoder().decode(rawBuf));
  } catch {
    return new Response(JSON.stringify({ ok: false, error: "Invalid JSON" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const supabase = createServiceClient();

    // Load active allowlisted WhatsApp Business numbers
    const { data: activeNumbers } = await supabase
      .from("whatsapp_number_owners")
      .select("wa_phone_number_id, is_active")
      .eq("is_active", true);
    const allowlist = new Set((activeNumbers || []).map((r: { wa_phone_number_id: string }) => r.wa_phone_number_id));

    const entries = Array.isArray(body.entry) ? body.entry : [];
    let queuedCount = 0;
    let ignoredCount = 0;

    for (const entry of entries) {
      const changes = Array.isArray((entry as Record<string, unknown>).changes)
        ? ((entry as Record<string, unknown>).changes as Record<string, unknown>[])
        : [];

      for (const change of changes) {
        const value = (change.value as Record<string, unknown> | undefined) || {};
        const metadata = (value.metadata as Record<string, unknown> | undefined) || {};
        const phoneNumberId = String(metadata.phone_number_id || "");

        // Reject unallowlisted phone numbers cleanly
        if (!phoneNumberId || (allowlist.size > 0 && !allowlist.has(phoneNumberId))) {
          ignoredCount += 1;
          continue;
        }

        // Ignore delivery/read status updates & outbound echoes for lead creation
        if (!Array.isArray(value.messages) || value.messages.length === 0) {
          ignoredCount += 1;
          continue;
        }

        const contacts = Array.isArray(value.contacts)
          ? (value.contacts as Record<string, unknown>[])
          : [];

        for (const rawMsg of value.messages as Record<string, unknown>[]) {
          const waMessageId = String(rawMsg.id || "");
          if (!waMessageId) continue;

          const matchedContact = contacts.find((c) => String(c.wa_id || "") === String(rawMsg.from || "")) || contacts[0] || null;
          const redacted = redactMessage(rawMsg, metadata, matchedContact);

          const { data: receiptRes } = await supabase.rpc("ingest_webhook_receipt", {
            p_provider: "meta_wa",
            p_business_account_id: phoneNumberId,
            p_provider_event_id: waMessageId,
            p_event_type: String(rawMsg.type || "message"),
            p_payload_redacted: redacted,
          });

          if ((receiptRes as { is_new?: boolean } | null)?.is_new) {
            queuedCount += 1;
          }
        }
      }
    }

    return new Response(JSON.stringify({ ok: true, queued: queuedCount, ignored: ignoredCount }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Webhook persistence error";
    console.error("wa-webhook error:", message);
    return new Response(JSON.stringify({ ok: false, error: "Temporary failure" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
