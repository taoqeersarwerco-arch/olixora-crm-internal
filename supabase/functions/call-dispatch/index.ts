import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { buildCorsHeaders, createServiceClient, jsonResponse, requireStaffAuth } from "../_shared/auth.ts";

serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req, "POST, OPTIONS");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed" }, 405, corsHeaders);

  const auth = await requireStaffAuth(req, ["super_admin", "sales_manager", "salesperson"], corsHeaders);
  if (!auth.ok) return auth.response;

  const { enquiryId, idempotencyKey } = await req.json().catch(() => ({}));
  if (!enquiryId || !idempotencyKey) {
    return jsonResponse(
      { ok: false, error: "enquiryId and idempotencyKey are required." },
      400,
      corsHeaders
    );
  }

  const supabase = createServiceClient();
  const exotelSid = Deno.env.get("EXOTEL_ACCOUNT_SID") || "";
  const exotelKey = Deno.env.get("EXOTEL_API_KEY") || "";
  const exotelToken = Deno.env.get("EXOTEL_API_TOKEN") || "";
  const exotelPhone = Deno.env.get("EXOTEL_CALLER_ID") || "";
  const exotelSubdomain = Deno.env.get("EXOTEL_SUBDOMAIN") || "api.exotel.com";
  const hasLiveExotel = Boolean(exotelSid && exotelKey && exotelToken && exotelPhone);
  const provider = hasLiveExotel ? "exotel" : "dry_run";

  // 1. Atomic authorization, kill-switch, DNC & single-consent reservation in Postgres
  const { data: authRes, error: rpcErr } = await supabase.rpc("authorize_and_reserve_call", {
    p_enquiry_id: enquiryId,
    p_caller_member_id: auth.member.id,
    p_idempotency_key: idempotencyKey,
    p_provider: provider,
  });

  if (rpcErr) {
    return jsonResponse({ ok: false, error: rpcErr.message }, 500, corsHeaders);
  }

  const result = (authRes || {}) as Record<string, unknown>;
  if (!result.allowed) {
    return jsonResponse(
      {
        ok: false,
        blocked: true,
        callId: result.call_id || null,
        callCode: result.call_code || null,
        error: result.reason || "Call blocked by permission guard.",
      },
      403,
      corsHeaders
    );
  }

  if (result.duplicate) {
    return jsonResponse({ ok: true, duplicate: true, ...result }, 200, corsHeaders);
  }

  const callId = String(result.call_id);
  const customerPhone = String(result.customer_phone || "");

  // 2. Dry-run mode when Exotel secrets are not yet configured (staging safety)
  if (!hasLiveExotel) {
    const fakeSid = `DRYRUN_${Date.now()}`;
    await supabase
      .from("call_attempts")
      .update({
        attempt_status: "completed",
        provider_call_sid: fakeSid,
        leg1_status: "completed",
        leg2_status: "completed",
        total_duration_sec: 0,
        connected_duration_sec: 0,
        notes_status: "pending",
        ended_at: new Date().toISOString(),
      })
      .eq("id", callId);

    return jsonResponse(
      {
        ok: true,
        dryRun: true,
        callId,
        callCode: result.call_code,
        providerCallSid: fakeSid,
        notesStatus: "pending",
        message: "Dry-run call logged (Exotel secrets not configured). Please submit mandatory call note.",
      },
      200,
      corsHeaders
    );
  }

  // 3. Live Exotel Connect Two Numbers (audio recording strictly OFF)
  const repPhone = Deno.env.get(`REP_PHONE_${auth.member.id}`) || "";
  if (!repPhone) {
    await supabase
      .from("call_attempts")
      .update({ attempt_status: "failed", block_reason: "Salesperson callback phone not configured in secrets." })
      .eq("id", callId);
    return jsonResponse(
      { ok: false, error: "Salesperson cell phone is not configured in server secrets." },
      400,
      corsHeaders
    );
  }

  const statusCallbackUrl = `${Deno.env.get("SUPABASE_URL") || ""}/functions/v1/exotel-webhook`;
  const form = new URLSearchParams({
    From: repPhone, // Leg 1: rings salesperson's own cell first
    To: customerPhone, // Leg 2: bridges customer behind ExoPhone
    CallerId: exotelPhone,
    CallType: "trans",
    Record: "false", // Audio recording strictly OFF
    CustomField: callId,
    StatusCallback: statusCallbackUrl,
  });

  try {
    await supabase.from("call_attempts").update({ attempt_status: "dispatching" }).eq("id", callId);

    const basicAuth = btoa(`${exotelKey}:${exotelToken}`);
    const exResp = await fetch(
      `https://${exotelSubdomain}/v1/Accounts/${encodeURIComponent(exotelSid)}/Calls/connect.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${basicAuth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
      }
    );

    const exData = await exResp.json().catch(() => ({}));
    if (!exResp.ok) {
      await supabase
        .from("call_attempts")
        .update({ attempt_status: "unknown_pending_reconcile", block_reason: `Exotel HTTP ${exResp.status}` })
        .eq("id", callId);
      return jsonResponse(
        {
          ok: false,
          unknown: true,
          callId,
          error: "Provider returned an ambiguous status — reconciling before any retry.",
        },
        502,
        corsHeaders
      );
    }

    const callSid = exData?.Call?.Sid || null;
    await supabase
      .from("call_attempts")
      .update({
        attempt_status: "ringing_agent",
        provider_call_sid: callSid,
      })
      .eq("id", callId);

    return jsonResponse(
      {
        ok: true,
        dryRun: false,
        callId,
        callCode: result.call_code,
        providerCallSid: callSid,
        notesStatus: "pending",
      },
      200,
      corsHeaders
    );
  } catch {
    // NEVER blindly retry a call on network timeout!
    await supabase
      .from("call_attempts")
      .update({
        attempt_status: "unknown_pending_reconcile",
        block_reason: "Network timeout contacting Exotel — verify manually/reconcile before retry.",
      })
      .eq("id", callId);

    return jsonResponse(
      {
        ok: false,
        unknown: true,
        callId,
        error: "Timeout reaching telephony provider. Call marked for reconciliation (no blind retry).",
      },
      504,
      corsHeaders
    );
  }
});
