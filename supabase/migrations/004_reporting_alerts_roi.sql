-- ==============================================================================
-- OLIXORA CRM — PHASES 6, 7 & 8: SALES INTELLIGENCE, SLA ALERTS & CAMPAIGN ROI
-- ==============================================================================
-- Depends on: 001, 002, and 003 migrations.
-- Safe to re-run (idempotent). Test on `olixora-crm-staging` FIRST.
-- Zero customer rows are modified or deleted.
-- ==============================================================================

BEGIN;

-- Phase 8: Optional ad spend tracking on `ad_campaign_map`
ALTER TABLE public.ad_campaign_map
  ADD COLUMN IF NOT EXISTS ad_spend_total numeric NOT NULL DEFAULT 0 CHECK (ad_spend_total >= 0);

-- ------------------------------------------------------------------------------
-- 1. ADMIN CLICKABLE SALESPERSON PERFORMANCE VIEW (PHASE 6)
-- Blocked attempts are strictly separated from `calls_placed`!
-- ------------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.sales_rep_performance_view
WITH (security_invoker = false)
AS
WITH enq_agg AS (
  SELECT
    e.assigned_to AS member_id,
    count(*)::int AS leads_assigned,
    count(*) FILTER (WHERE e.status <> 'new')::int AS leads_handled,
    count(*) FILTER (WHERE e.status = 'new')::int AS leads_untouched,
    count(*) FILTER (WHERE e.status IN ('interested', 'booking_pending', 'converted', 'paid'))::int AS said_yes,
    count(*) FILTER (
      WHERE e.status = 'paid'
        OR (e.status = 'converted' AND COALESCE(c.amount_paid, 0) > 0)
    )::int AS paid_bookings,
    COALESCE(sum(COALESCE(c.amount_paid, 0)) FILTER (WHERE e.status IN ('converted', 'paid')), 0)::numeric AS paid_revenue
  FROM public.enquiries e
  JOIN public.customers c ON c.id = e.customer_id
  WHERE e.assigned_to IS NOT NULL
  GROUP BY e.assigned_to
),
call_agg AS (
  SELECT
    ca.caller_member_id AS member_id,
    count(*) FILTER (WHERE ca.attempt_status <> 'blocked_denied')::int AS calls_placed,
    count(*) FILTER (WHERE ca.attempt_status = 'blocked_denied')::int AS blocked_attempts,
    count(*) FILTER (WHERE ca.attempt_status = 'completed' AND COALESCE(ca.connected_duration_sec, 0) > 0)::int AS calls_connected,
    COALESCE(sum(COALESCE(ca.connected_duration_sec, 0)) FILTER (WHERE ca.attempt_status <> 'blocked_denied'), 0)::int AS total_talk_sec,
    count(*) FILTER (WHERE ca.attempt_status <> 'blocked_denied' AND ca.notes_status = 'submitted')::int AS notes_submitted,
    count(*) FILTER (WHERE ca.attempt_status <> 'blocked_denied' AND ca.notes_status = 'pending')::int AS notes_missing
  FROM public.call_attempts ca
  GROUP BY ca.caller_member_id
),
task_agg AS (
  SELECT
    ft.assigned_to AS member_id,
    count(*) FILTER (WHERE ft.status = 'overdue' OR (ft.status = 'open' AND ft.due_at < now()))::int AS overdue_follow_ups
  FROM public.follow_up_tasks ft
  WHERE ft.assigned_to IS NOT NULL
  GROUP BY ft.assigned_to
)
SELECT
  tm.id AS member_id,
  TRIM(CONCAT(COALESCE(tm.first_name, ''), ' ', COALESCE(tm.last_name, ''))) AS rep_name,
  tm.email,
  tm.app_role,
  COALESCE(tm.display_title, tm.role) AS display_title,
  tm.is_active,
  COALESCE(ea.leads_assigned, 0) AS leads_assigned,
  COALESCE(ea.leads_handled, 0) AS leads_handled,
  COALESCE(ea.leads_untouched, 0) AS leads_untouched,
  COALESCE(ca.calls_placed, 0) AS calls_placed,
  COALESCE(ca.blocked_attempts, 0) AS blocked_attempts,
  COALESCE(ca.calls_connected, 0) AS calls_connected,
  COALESCE(ca.total_talk_sec, 0) AS total_talk_sec,
  COALESCE(ca.notes_submitted, 0) AS notes_submitted,
  COALESCE(ca.notes_missing, 0) AS notes_missing,
  COALESCE(ta.overdue_follow_ups, 0) AS overdue_follow_ups,
  COALESCE(ea.said_yes, 0) AS said_yes,
  COALESCE(ea.paid_bookings, 0) AS paid_bookings,
  COALESCE(ea.paid_revenue, 0) AS paid_revenue,
  CASE
    WHEN COALESCE(ea.leads_assigned, 0) > 0
      THEN round((COALESCE(ea.paid_bookings, 0)::numeric / ea.leads_assigned::numeric) * 100, 1)
    ELSE 0
  END AS conversion_pct
FROM public.team_members tm
LEFT JOIN enq_agg ea ON ea.member_id = tm.id
LEFT JOIN call_agg ca ON ca.member_id = tm.id
LEFT JOIN task_agg ta ON ta.member_id = tm.id
WHERE public.is_manager_or_admin()
ORDER BY paid_bookings DESC, leads_assigned DESC;

-- ------------------------------------------------------------------------------
-- 2. SLA ALERTS & EXCEPTIONS VIEW (PHASE 7)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.sales_alert_exceptions_view
WITH (security_invoker = false)
AS
SELECT
  'untouched_lead'::text AS alert_type,
  CASE
    WHEN e.created_at < now() - interval '60 minutes' THEN 'critical'
    WHEN e.created_at < now() - interval '30 minutes' THEN 'warning'
    ELSE 'info'
  END AS severity,
  e.id::text AS entity_id,
  e.lead_code AS reference_code,
  COALESCE(c.name, 'Lead') AS title,
  'Untouched for ' || floor(extract(epoch FROM (now() - e.created_at)) / 60)::int || ' min' AS detail,
  e.assigned_to,
  e.created_at AS detected_at
FROM public.enquiries e
JOIN public.customers c ON c.id = e.customer_id
WHERE public.is_manager_or_admin()
  AND e.status = 'new'
  AND e.created_at < now() - interval '15 minutes'

UNION ALL

SELECT
  'missing_call_note'::text AS alert_type,
  CASE
    WHEN ca.created_at < now() - interval '30 minutes' THEN 'critical'
    ELSE 'warning'
  END AS severity,
  ca.id::text AS entity_id,
  ca.call_code AS reference_code,
  COALESCE(c.name, 'Traveler') AS title,
  'Call note missing for ' || floor(extract(epoch FROM (now() - ca.created_at)) / 60)::int || ' min' AS detail,
  ca.caller_member_id AS assigned_to,
  ca.created_at AS detected_at
FROM public.call_attempts ca
JOIN public.customers c ON c.id = ca.customer_id
WHERE public.is_manager_or_admin()
  AND ca.attempt_status <> 'blocked_denied'
  AND ca.notes_status = 'pending'
  AND ca.created_at < now() - interval '10 minutes'

UNION ALL

SELECT
  'overdue_follow_up'::text AS alert_type,
  'warning'::text AS severity,
  ft.id::text AS entity_id,
  e.lead_code AS reference_code,
  ft.title,
  'Follow-up overdue since ' || to_char(ft.due_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon HH12:MI AM') AS detail,
  ft.assigned_to,
  ft.due_at AS detected_at
FROM public.follow_up_tasks ft
JOIN public.enquiries e ON e.id = ft.enquiry_id
WHERE public.is_manager_or_admin()
  AND ft.status IN ('open', 'overdue')
  AND ft.due_at < now()

UNION ALL

SELECT
  'webhook_exception'::text AS alert_type,
  'critical'::text AS severity,
  wr.id::text AS entity_id,
  wr.provider || ':' || wr.event_type AS reference_code,
  'Failed / Unmatched Event'::text AS title,
  COALESCE(wr.last_error, 'Processing status: ' || wr.processing_status) AS detail,
  wr.owner_id AS assigned_to,
  wr.received_at AS detected_at
FROM public.webhook_receipts wr
WHERE public.is_manager_or_admin()
  AND wr.processing_status IN ('failed', 'needs_review');

-- ------------------------------------------------------------------------------
-- 3. META CAMPAIGN ROI & ATTRIBUTION VIEW (PHASE 8)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.campaign_roi_view
WITH (security_invoker = false)
AS
SELECT
  COALESCE(e.ad_id, 'unattributed') AS ad_id,
  COALESCE(acm.campaign_label, e.campaign_name, 'WhatsApp · unattributed') AS campaign_label,
  COALESCE(acm.ad_label, e.ad_name, '—') AS ad_label,
  t.name AS trip_name,
  COALESCE(acm.ad_spend_total, 0)::numeric AS ad_spend_total,
  count(e.id)::int AS enquiries_count,
  count(e.id) FILTER (WHERE e.status IN ('interested', 'booking_pending', 'converted', 'paid'))::int AS said_yes_count,
  count(e.id) FILTER (
    WHERE e.status = 'paid'
      OR (e.status = 'converted' AND COALESCE(c.amount_paid, 0) > 0)
  )::int AS paid_bookings,
  COALESCE(sum(COALESCE(c.amount_paid, 0)) FILTER (WHERE e.status IN ('converted', 'paid')), 0)::numeric AS attributed_revenue,
  CASE
    WHEN count(e.id) > 0 AND COALESCE(acm.ad_spend_total, 0) > 0
      THEN round(COALESCE(acm.ad_spend_total, 0) / count(e.id)::numeric, 0)
    ELSE 0
  END AS cost_per_lead,
  CASE
    WHEN count(e.id) FILTER (WHERE e.status = 'paid' OR (e.status = 'converted' AND COALESCE(c.amount_paid, 0) > 0)) > 0
      AND COALESCE(acm.ad_spend_total, 0) > 0
      THEN round(
        COALESCE(acm.ad_spend_total, 0) / count(e.id) FILTER (
          WHERE e.status = 'paid' OR (e.status = 'converted' AND COALESCE(c.amount_paid, 0) > 0)
        )::numeric,
        0
      )
    ELSE 0
  END AS cost_per_booking
FROM public.enquiries e
JOIN public.customers c ON c.id = e.customer_id
LEFT JOIN public.ad_campaign_map acm ON acm.ad_id = e.ad_id
LEFT JOIN public.trips t ON t.id = COALESCE(e.trip_id, acm.trip_id)
WHERE public.is_manager_or_admin()
GROUP BY
  COALESCE(e.ad_id, 'unattributed'),
  COALESCE(acm.campaign_label, e.campaign_name, 'WhatsApp · unattributed'),
  COALESCE(acm.ad_label, e.ad_name, '—'),
  t.name,
  COALESCE(acm.ad_spend_total, 0)
ORDER BY attributed_revenue DESC, enquiries_count DESC;

REVOKE ALL ON TABLE
  public.sales_rep_performance_view,
  public.sales_alert_exceptions_view,
  public.campaign_roi_view
FROM PUBLIC, anon;

GRANT SELECT ON TABLE
  public.sales_rep_performance_view,
  public.sales_alert_exceptions_view,
  public.campaign_roi_view
TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
