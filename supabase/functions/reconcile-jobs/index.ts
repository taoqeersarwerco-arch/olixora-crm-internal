import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { buildCorsHeaders, createServiceClient, jsonResponse, requireStaffAuth } from "../_shared/auth.ts";

serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req, "POST, OPTIONS");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed" }, 405, corsHeaders);

  const cronSecret = Deno.env.get("CRON_SECRET") || "";
  const authHeader = req.headers.get("Authorization") || "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const isCron = Boolean(cronSecret && bearer && bearer === cronSecret);

  if (!isCron) {
    const auth = await requireStaffAuth(req, ["super_admin", "sales_manager"], corsHeaders);
    if (!auth.ok) return auth.response;
  }

  const supabase = createServiceClient();
  const nowIso = new Date().toISOString();
  const fiveMinAgo = new Date(Date.now() - 5 * 60_000).toISOString();

  // 1. Mark overdue follow-up tasks
  const { data: overdueUpdated } = await supabase
    .from("follow_up_tasks")
    .update({ status: "overdue", updated_at: nowIso })
    .eq("status", "open")
    .lt("due_at", nowIso)
    .select("id");

  // 2. Detect stalled webhook receipts (>5 min queued)
  const { data: stalledReceipts } = await supabase
    .from("webhook_receipts")
    .select("id")
    .eq("processing_status", "queued")
    .lt("received_at", fiveMinAgo);

  if (Array.isArray(stalledReceipts) && stalledReceipts.length > 0) {
    await supabase.from("security_audit_logs").insert([
      {
        event_type: "webhook_queue_stalled",
        severity: "critical",
        summary: `${stalledReceipts.length} inbound webhook receipt(s) queued longer than 5 minutes.`,
        metadata: { count: stalledReceipts.length },
      },
    ]);
  }

  // 3. Reconcile any `unknown_pending_reconcile` Exotel calls when credentials exist
  const exotelSid = Deno.env.get("EXOTEL_ACCOUNT_SID") || "";
  const exotelKey = Deno.env.get("EXOTEL_API_KEY") || "";
  const exotelToken = Deno.env.get("EXOTEL_API_TOKEN") || "";
  const exotelSubdomain = Deno.env.get("EXOTEL_SUBDOMAIN") || "api.exotel.com";
  let reconciledCalls = 0;

  if (exotelSid && exotelKey && exotelToken) {
    const { data: unknownCalls } = await supabase
      .from("call_attempts")
      .select("id, provider_call_sid")
      .eq("attempt_status", "unknown_pending_reconcile")
      .not("provider_call_sid", "is", null)
      .limit(20);

    const basicAuth = btoa(`${exotelKey}:${exotelToken}`);
    for (const c of unknownCalls || []) {
      try {
        const resp = await fetch(
          `https://${exotelSubdomain}/v1/Accounts/${encodeURIComponent(exotelSid)}/Calls/${encodeURIComponent(String(c.provider_call_sid))}.json`,
          { headers: { Authorization: `Basic ${basicAuth}` } }
        );
        if (!resp.ok) continue;
        const json = await resp.json();
        const call = json?.Call || {};
        if (!call.Status) continue;
        const s = String(call.Status).toLowerCase();
        const mapped =
          s === "completed" ? "completed" :
          s === "busy" ? "busy" :
          s === "no-answer" ? "no_answer_customer" :
          s === "failed" ? "failed" :
          s === "canceled" ? "cancelled" :
          "connected";

        await supabase
          .from("call_attempts")
          .update({
            attempt_status: mapped,
            total_duration_sec: Number(call.Duration) || 0,
            connected_duration_sec: Number(call.ConversationDuration) || 0,
            last_reconciled_at: nowIso,
          })
          .eq("id", c.id);
        reconciledCalls += 1;
      } catch {
        // Leave pending for next reconcile sweep
      }
    }
  }

  return jsonResponse(
    {
      ok: true,
      overdueMarked: (overdueUpdated || []).length,
      stalledWebhooks: (stalledReceipts || []).length,
      reconciledCalls,
      checkedAt: nowIso,
    },
    200,
    corsHeaders
  );
});
