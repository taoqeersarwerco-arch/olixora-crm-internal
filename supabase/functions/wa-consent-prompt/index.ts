import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { buildCorsHeaders, createServiceClient, jsonResponse, requireStaffAuth } from "../_shared/auth.ts";

serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req, "POST, OPTIONS");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed" }, 405, corsHeaders);

  const auth = await requireStaffAuth(req, ["super_admin", "sales_manager", "salesperson"], corsHeaders);
  if (!auth.ok) return auth.response;

  const { enquiryId } = await req.json().catch(() => ({}));
  if (!enquiryId || typeof enquiryId !== "string") {
    return jsonResponse({ ok: false, error: "enquiryId is required." }, 400, corsHeaders);
  }

  const supabase = createServiceClient();

  const { data: enquiry } = await supabase
    .from("enquiries")
    .select("id, customer_id, assigned_to, receiving_wa_number_id, trip_id, current_call_permission, customers:customer_id(name), trips:trip_id(name)")
    .eq("id", enquiryId)
    .maybeSingle();

  if (!enquiry) {
    return jsonResponse({ ok: false, error: "Enquiry not found." }, 404, corsHeaders);
  }

  if (auth.member.app_role === "salesperson" && enquiry.assigned_to !== auth.member.id) {
    return jsonResponse({ ok: false, error: "Not assigned to this enquiry." }, 403, corsHeaders);
  }

  if (["denied", "revoked", "dnc"].includes(enquiry.current_call_permission)) {
    return jsonResponse(
      { ok: false, error: "Customer opted out or declined phone calls. Do not re-prompt." },
      409,
      corsHeaders
    );
  }

  const { data: contact } = await supabase
    .from("customer_contacts")
    .select("wa_id, phone_hash")
    .eq("customer_id", enquiry.customer_id)
    .maybeSingle();

  if (!contact?.phone_hash) {
    return jsonResponse({ ok: false, error: "No verified WhatsApp contact record found." }, 400, corsHeaders);
  }

  const customerName = ((enquiry.customers as { name?: string } | null)?.name || "there").split(" ")[0];
  const tripName = (enquiry.trips as { name?: string } | null)?.name || "your Olixora trip";
  const officialNumber = Deno.env.get("EXOTEL_VIRTUAL_NUMBER_DISPLAY") || "our official Olixora number";

  const bodyText =
    `Hi ${customerName}! Thanks for asking about ${tripName}. ` +
    `May an Olixora adviser make one regular phone call to this number today from ${officialNumber} ` +
    `to explain dates and pricing? You can stay on WhatsApp instead. Reply STOP CALLS at any time to cancel.`;

  const waToken = Deno.env.get("META_WA_ACCESS_TOKEN") || "";
  const phoneNumberId = enquiry.receiving_wa_number_id || "";
  let waMessageId = `dryrun_prompt_${Date.now()}`;
  let mode = "dry_run";

  if (waToken && phoneNumberId && contact.wa_id) {
    const waResp = await fetch(`https://graph.facebook.com/v19.0/${encodeURIComponent(phoneNumberId)}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${waToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: contact.wa_id,
        type: "interactive",
        interactive: {
          type: "button",
          body: { text: bodyText },
          action: {
            buttons: [
              { type: "reply", reply: { id: "consent_call_today", title: "Call me today" } },
              { type: "reply", reply: { id: "consent_schedule", title: "Choose a time" } },
              { type: "reply", reply: { id: "consent_wa_only", title: "WhatsApp only" } },
            ],
          },
        },
      }),
    });

    const waJson = await waResp.json().catch(() => ({}));
    if (!waResp.ok) {
      return jsonResponse(
        { ok: false, error: waJson?.error?.message || "WhatsApp Cloud API rejected consent prompt." },
        502,
        corsHeaders
      );
    }
    waMessageId = waJson?.messages?.[0]?.id || waMessageId;
    mode = "live";
  }

  await supabase.from("call_permissions").insert([
    {
      enquiry_id: enquiry.id,
      customer_id: enquiry.customer_id,
      phone_hash: contact.phone_hash,
      decision: "prompt_sent",
      prompt_version: "v1.0",
      prompt_wa_message_id: waMessageId,
      scope: "single_callback",
      decided_at: new Date().toISOString(),
    },
  ]);

  return jsonResponse(
    {
      ok: true,
      mode,
      waMessageId,
      message:
        mode === "live"
          ? "Callback permission prompt sent on WhatsApp."
          : "Consent prompt recorded in staging dry-run mode (configure META_WA_ACCESS_TOKEN for live send).",
    },
    200,
    corsHeaders
  );
});
