import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createServiceClient } from "../_shared/auth.ts";

function mapExotelStatus(raw: string): string {
  const s = String(raw || "").toLowerCase();
  if (s === "completed") return "completed";
  if (s === "in-progress") return "connected";
  if (s === "busy") return "busy";
  if (s === "no-answer") return "no_answer_customer";
  if (s === "failed") return "failed";
  if (s === "canceled" || s === "cancelled") return "cancelled";
  return "ringing_customer";
}

serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  // Require shared webhook token query param for Exotel callbacks
  const expectedToken = Deno.env.get("EXOTEL_WEBHOOK_TOKEN") || "";
  const url = new URL(req.url);
  if (expectedToken && url.searchParams.get("token") !== expectedToken) {
    return new Response("Forbidden", { status: 403 });
  }

  const contentType = req.headers.get("Content-Type") || "";
  let params: Record<string, string> = {};
  if (contentType.includes("application/json")) {
    params = await req.json().catch(() => ({}));
  } else {
    const fd = await req.formData().catch(() => null);
    if (fd) {
      for (const [k, v] of fd.entries()) params[k] = String(v);
    }
  }

  const callSid = String(params.CallSid || params.Sid || "");
  const customCallId = String(params.CustomField || "");
  if (!callSid && !customCallId) {
    return new Response(JSON.stringify({ ok: false, error: "Missing CallSid" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabase = createServiceClient();

  // Always cross-verify authoritative duration via Exotel Call Details API when configured
  const exotelSid = Deno.env.get("EXOTEL_ACCOUNT_SID") || "";
  const exotelKey = Deno.env.get("EXOTEL_API_KEY") || "";
  const exotelToken = Deno.env.get("EXOTEL_API_TOKEN") || "";
  const exotelSubdomain = Deno.env.get("EXOTEL_SUBDOMAIN") || "api.exotel.com";

  let verifiedStatus = mapExotelStatus(params.Status || "");
  let totalSec = Number(params.Duration || params.RecordingDuration || 0) || null;
  let connectedSec = Number(params.ConversationDuration || params.DialCallDuration || 0) || null;
  let leg1Status = params.Legs0Status || null;
  let leg2Status = params.Legs1Status || null;

  if (callSid && exotelSid && exotelKey && exotelToken) {
    try {
      const basicAuth = btoa(`${exotelKey}:${exotelToken}`);
      const detailResp = await fetch(
        `https://${exotelSubdomain}/v1/Accounts/${encodeURIComponent(exotelSid)}/Calls/${encodeURIComponent(callSid)}.json`,
        { headers: { Authorization: `Basic ${basicAuth}` } }
      );
      if (detailResp.ok) {
        const detail = await detailResp.json();
        const c = detail?.Call || {};
        if (c.Status) verifiedStatus = mapExotelStatus(c.Status);
        if (c.Duration !== undefined) totalSec = Number(c.Duration) || 0;
        if (c.ConversationDuration !== undefined) connectedSec = Number(c.ConversationDuration) || 0;
        leg1Status = c.Leg1Status || leg1Status;
        leg2Status = c.Leg2Status || leg2Status;
      }
    } catch {
      // Keep callback payload as tentative; reconcile job re-checks later
    }
  }

  const matchQuery = callSid
    ? supabase.from("call_attempts").select("id, attempt_status").eq("provider_call_sid", callSid).maybeSingle()
    : supabase.from("call_attempts").select("id, attempt_status").eq("id", customCallId).maybeSingle();

  const { data: existing } = await matchQuery;

  if (!existing) {
    // Log unmatched provider call as admin reconciliation exception!
    await supabase.from("webhook_receipts").upsert(
      {
        provider: "exotel",
        business_account_id: exotelSid || "exotel_default",
        provider_event_id: callSid || customCallId,
        event_type: "unmatched_call",
        payload_redacted: { status: verifiedStatus, totalSec, connectedSec },
        processing_status: "needs_review",
        last_error: "Exotel call has no matching CRM call_attempts record.",
      },
      { onConflict: "provider,business_account_id,provider_event_id" }
    );
    return new Response(JSON.stringify({ ok: true, unmatched: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Never downgrade terminal statuses via late/duplicate webhooks
  const terminal = new Set(["completed", "failed", "busy", "no_answer_agent", "no_answer_customer", "cancelled"]);
  const nextStatus = terminal.has(existing.attempt_status) ? existing.attempt_status : verifiedStatus;

  await supabase
    .from("call_attempts")
    .update({
      attempt_status: nextStatus,
      provider_call_sid: callSid || undefined,
      leg1_status: leg1Status,
      leg2_status: leg2Status,
      total_duration_sec: totalSec,
      connected_duration_sec: connectedSec,
      last_reconciled_at: new Date().toISOString(),
      ended_at: terminal.has(nextStatus) ? new Date().toISOString() : undefined,
      // notes_status stays untouched ('pending' until rep submits note!)
    })
    .eq("id", existing.id);

  return new Response(JSON.stringify({ ok: true, status: nextStatus }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
