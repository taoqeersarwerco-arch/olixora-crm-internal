import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { buildCorsHeaders, createServiceClient, jsonResponse, requireStaffAuth } from "../_shared/auth.ts";

const STOP_CALLS_RE = /\b(stop\s*calls?|do\s*not\s*call|don'?t\s*call|no\s*calls?|unsubscribe)\b/i;
const WA_ONLY_RE = /\b(whatsapp\s*only|only\s*whatsapp|text\s*only|chat\s*only)\b/i;
const MAX_ATTEMPTS = 5;

async function sha256Hex(value: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function normalizePhoneE164(waId: string): string {
  const digits = String(waId || "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("+") ? digits : `+${digits}`;
}

serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req, "POST, OPTIONS");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed" }, 405, corsHeaders);

  // Authorize via CRON_SECRET OR authenticated super_admin/sales_manager manual replay
  const cronSecret = Deno.env.get("CRON_SECRET") || "";
  const authHeader = req.headers.get("Authorization") || "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const isCron = Boolean(cronSecret && bearer && bearer === cronSecret);

  if (!isCron) {
    const auth = await requireStaffAuth(req, ["super_admin", "sales_manager"], corsHeaders);
    if (!auth.ok) return auth.response;
  }

  const supabase = createServiceClient();
  const body = await req.json().catch(() => ({}));
  const targetReceiptId = typeof body?.receiptId === "string" ? body.receiptId : null;

  let query = supabase
    .from("webhook_receipts")
    .select("*")
    .in("processing_status", targetReceiptId ? ["queued", "failed", "needs_review"] : ["queued", "failed"])
    .lt("attempt_count", MAX_ATTEMPTS)
    .order("received_at", { ascending: true })
    .limit(targetReceiptId ? 1 : 20);

  if (targetReceiptId) {
    query = query.eq("id", targetReceiptId);
  }

  const { data: receipts, error: fetchErr } = await query;
  if (fetchErr) {
    return jsonResponse({ ok: false, error: fetchErr.message }, 500, corsHeaders);
  }

  let processed = 0;
  let failed = 0;

  for (const receipt of receipts || []) {
    const attemptCount = Number(receipt.attempt_count || 0) + 1;
    await supabase
      .from("webhook_receipts")
      .update({ processing_status: "processing", attempt_count: attemptCount })
      .eq("id", receipt.id);

    try {
      const p = (receipt.payload_redacted || {}) as Record<string, unknown>;
      const waId = String(p.wa_id || "");
      const waMessageId = String(p.wa_message_id || receipt.provider_event_id);
      const phoneNumberId = String(p.phone_number_id || receipt.business_account_id);
      const textBody = String(p.text_body || "");
      const profileName = String(p.profile_name || "").trim() || `WhatsApp Lead •${String(p.from_last4 || "0000")}`;
      const referral = (p.referral as Record<string, unknown> | null) || null;
      const waTimestamp = String(p.wa_timestamp || receipt.received_at);

      if (!waId) {
        throw new Error("Missing sender wa_id in receipt payload.");
      }

      const phoneE164 = normalizePhoneE164(waId);
      const phoneLast4 = waId.replace(/\D/g, "").slice(-4) || "0000";
      const hashSalt = Deno.env.get("PHONE_HASH_SALT") || "";
      const phoneHash = await sha256Hex(`${hashSalt}:${phoneE164}`);

      // 1. Match existing customer strictly by channel ID or phone hash (never by name!)
      let customerId: string | null = null;
      const { data: existingContact } = await supabase
        .from("customer_contacts")
        .select("customer_id")
        .or(`wa_id.eq.${waId},phone_hash.eq.${phoneHash}`)
        .maybeSingle();

      if (existingContact?.customer_id) {
        customerId = existingContact.customer_id;
      } else {
        const { data: newCust, error: custErr } = await supabase
          .from("customers")
          .insert([
            {
              name: profileName,
              phone: phoneE164,
              status: "Lead",
              lead_source: referral ? "Meta Ads" : "WhatsApp",
            },
          ])
          .select("id")
          .single();
        if (custErr || !newCust?.id) throw new Error(custErr?.message || "Failed to create customer");
        customerId = newCust.id;

        await supabase.from("customer_contacts").upsert(
          {
            customer_id: customerId,
            phone_e164: phoneE164,
            phone_hash: phoneHash,
            phone_last4: phoneLast4,
            wa_id: waId,
            is_phone_verified: true,
          },
          { onConflict: "customer_id" }
        );
      }

      // 2. Look up Meta Ad -> Trip attribution if referral supplied
      let tripId: string | null = null;
      let campaignName: string | null = null;
      let adName: string | null = null;
      const adId = referral?.source_id ? String(referral.source_id) : null;
      const attributionStatus = referral ? "meta_ad_attributed" : "whatsapp_unattributed";

      if (adId) {
        const { data: adMap } = await supabase
          .from("ad_campaign_map")
          .select("trip_id, campaign_label, ad_label")
          .eq("ad_id", adId)
          .eq("is_active", true)
          .maybeSingle();

        if (adMap) {
          tripId = adMap.trip_id || null;
          campaignName = adMap.campaign_label || null;
          adName = adMap.ad_label || null;
        }
      }

      // 3. Direct WA Business Number -> Owning Salesperson routing
      const { data: waOwner } = await supabase
        .from("whatsapp_number_owners")
        .select("owner_member_id, fallback_strategy, is_active")
        .eq("wa_phone_number_id", phoneNumberId)
        .maybeSingle();

      let assignedTo: string | null = null;
      let assignmentReason = "unassigned";

      if (waOwner?.owner_member_id) {
        const { data: ownerMember } = await supabase
          .from("team_members")
          .select("id, is_active, accepts_leads")
          .eq("id", waOwner.owner_member_id)
          .maybeSingle();

        if (ownerMember?.is_active && ownerMember?.accepts_leads) {
          assignedTo = ownerMember.id;
          assignmentReason = "wa_number_owner";
        }
      }

      if (!assignedTo && waOwner?.fallback_strategy === "manager_queue") {
        const { data: mgr } = await supabase
          .from("team_members")
          .select("id")
          .eq("is_active", true)
          .in("app_role", ["sales_manager", "super_admin"])
          .order("created_at", { ascending: true })
          .limit(1)
          .maybeSingle();
        if (mgr?.id) {
          assignedTo = mgr.id;
          assignmentReason = "fallback_manager";
        }
      }

      // 4. Attach to matching open enquiry OR create new independent enquiry (repeat travelers stay visible!)
      const { data: openEnquiry } = await supabase
        .from("enquiries")
        .select("id, current_call_permission, trip_id")
        .eq("customer_id", customerId)
        .eq("receiving_wa_number_id", phoneNumberId)
        .in("status", ["new", "contacted", "interested", "booking_pending", "needs_review"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      // Opt-out check ALWAYS runs first
      const isStopCalls = STOP_CALLS_RE.test(textBody);
      const isWaOnly = WA_ONLY_RE.test(textBody);
      const isNewTripReferral = Boolean(openEnquiry && tripId && openEnquiry.trip_id && openEnquiry.trip_id !== tripId);

      let enquiryId: string;
      if (openEnquiry && !isNewTripReferral) {
        enquiryId = openEnquiry.id;
        const patch: Record<string, unknown> = {
          last_inbound_at: waTimestamp,
          updated_at: new Date().toISOString(),
        };
        if (isStopCalls) patch.current_call_permission = "revoked";
        else if (isWaOnly) patch.current_call_permission = "denied";
        if (referral) patch.latest_referral_json = referral;
        if (textBody) patch.notes_summary = textBody.slice(0, 280);
        await supabase.from("enquiries").update(patch).eq("id", enquiryId);
      } else {
        const { data: newEnq, error: enqErr } = await supabase
          .from("enquiries")
          .insert([
            {
              customer_id: customerId,
              trip_id: tripId,
              receiving_wa_number_id: phoneNumberId,
              source_channel: "whatsapp",
              attribution_status: attributionStatus,
              campaign_name: campaignName,
              ad_name: adName,
              ad_id: adId,
              first_referral_json: referral,
              latest_referral_json: referral,
              status: p.message_type === "unsupported" ? "needs_review" : "new",
              assigned_to: assignedTo,
              assigned_at: assignedTo ? new Date().toISOString() : null,
              assignment_reason: assignmentReason,
              current_call_permission: isStopCalls ? "revoked" : isWaOnly ? "denied" : "pending",
              last_inbound_at: waTimestamp,
              notes_summary: textBody ? textBody.slice(0, 280) : `[${String(p.message_type || "media")} received]`,
            },
          ])
          .select("id")
          .single();
        if (enqErr || !newEnq?.id) throw new Error(enqErr?.message || "Failed to create enquiry");
        enquiryId = newEnq.id;
      }

      // 5. Store idempotent message metadata
      await supabase.from("wa_messages").upsert(
        {
          wa_message_id: waMessageId,
          enquiry_id: enquiryId,
          customer_id: customerId,
          receipt_id: receipt.id,
          direction: "inbound",
          message_type: String(p.message_type || "text"),
          summary_text: textBody ? textBody.slice(0, 400) : null,
          is_referral_entry: Boolean(referral),
          wa_timestamp: waTimestamp,
        },
        { onConflict: "wa_message_id" }
      );

      await supabase
        .from("webhook_receipts")
        .update({
          processing_status: "processed",
          last_error: null,
          processed_at: new Date().toISOString(),
        })
        .eq("id", receipt.id);

      processed += 1;
    } catch (err: unknown) {
      failed += 1;
      const msg = err instanceof Error ? err.message : "Processing error";
      const backoffMinutes = Math.min(60, Math.pow(2, attemptCount));
      await supabase
        .from("webhook_receipts")
        .update({
          processing_status: "failed",
          last_error: msg.slice(0, 500),
          next_retry_at: new Date(Date.now() + backoffMinutes * 60_000).toISOString(),
        })
        .eq("id", receipt.id);
    }
  }

  return jsonResponse({ ok: true, processed, failed, total: (receipts || []).length }, 200, corsHeaders);
});
