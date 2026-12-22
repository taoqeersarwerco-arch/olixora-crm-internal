-- ==============================================================================
-- OLIXORA CRM — PHASE 1: MULTI-WHATSAPP LEAD CAPTURE, ROUTING & ENQUIRIES
-- ==============================================================================
-- Depends on: 001_phase0_security_hardening.sql
-- Safe to re-run (idempotent). Run on `olixora-crm-staging` FIRST.
-- Zero live customer rows are modified or deleted.
-- ==============================================================================

BEGIN;

-- Sequence for human-readable Lead IDs (e.g., OLX-LD-000101)
CREATE SEQUENCE IF NOT EXISTS public.enquiry_lead_code_seq START 101;

-- ------------------------------------------------------------------------------
-- 1. WHATSAPP BUSINESS NUMBER -> SALESPERSON AUTO-ASSIGNMENT MAPPING
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.whatsapp_number_owners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wa_phone_number_id text UNIQUE NOT NULL,
  waba_id text NOT NULL,
  display_label text NOT NULL,
  display_number_masked text NOT NULL,
  provider text NOT NULL DEFAULT 'meta_cloud'
    CHECK (provider IN ('meta_cloud', '360dialog', 'bsp')),
  owner_member_id uuid REFERENCES public.team_members(id) ON DELETE SET NULL,
  fallback_strategy text NOT NULL DEFAULT 'manager_queue'
    CHECK (fallback_strategy IN ('manager_queue', 'round_robin_team', 'unassigned')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------------------------
-- 2. RESTRICTED PII CONTACT VAULT (`customer_contacts`)
-- Zero direct SELECT for `salesperson` or `anon`. Access via scoped RPC only.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_contacts (
  customer_id uuid PRIMARY KEY REFERENCES public.customers(id) ON DELETE CASCADE,
  phone_e164 text UNIQUE,
  phone_hash text NOT NULL,
  phone_last4 text NOT NULL DEFAULT '0000',
  wa_id text UNIQUE,
  is_phone_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_contacts_phone_hash
  ON public.customer_contacts (phone_hash);

-- ------------------------------------------------------------------------------
-- 3. META AD -> TRIP ATTRIBUTION MAP (`ad_campaign_map`)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ad_campaign_map (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ad_id text UNIQUE,
  campaign_id text,
  campaign_label text NOT NULL,
  ad_label text,
  trip_id uuid REFERENCES public.trips(id) ON DELETE SET NULL,
  department text NOT NULL DEFAULT 'general',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------------------------
-- 4. DECOUPLED `enquiries` TABLE (MULTI-ENQUIRY PER CUSTOMER — FIXES REPEAT BUG)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_code text UNIQUE NOT NULL DEFAULT ('OLX-LD-' || lpad(nextval('public.enquiry_lead_code_seq')::text, 6, '0')),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  trip_id uuid REFERENCES public.trips(id) ON DELETE SET NULL,
  receiving_wa_number_id text REFERENCES public.whatsapp_number_owners(wa_phone_number_id) ON DELETE SET NULL,
  source_channel text NOT NULL DEFAULT 'whatsapp'
    CHECK (source_channel IN ('whatsapp', 'manual', 'web', 'referral')),
  attribution_status text NOT NULL DEFAULT 'whatsapp_unattributed'
    CHECK (attribution_status IN ('meta_ad_attributed', 'whatsapp_unattributed', 'manual')),
  campaign_name text,
  ad_name text,
  ad_id text,
  first_referral_json jsonb,
  latest_referral_json jsonb,
  status text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'contacted', 'interested', 'booking_pending', 'converted', 'paid', 'lost', 'needs_review')),
  assigned_to uuid REFERENCES public.team_members(id) ON DELETE SET NULL,
  assigned_at timestamptz,
  assignment_reason text NOT NULL DEFAULT 'unassigned'
    CHECK (assignment_reason IN ('wa_number_owner', 'round_robin', 'manual', 'fallback_manager', 'unassigned')),
  current_call_permission text NOT NULL DEFAULT 'pending'
    CHECK (current_call_permission IN ('pending', 'granted', 'scheduled', 'denied', 'revoked', 'expired', 'dnc', 'needs_review')),
  first_response_at timestamptz,
  last_inbound_at timestamptz,
  last_outbound_at timestamptz,
  notes_summary text,
  is_historical_import boolean NOT NULL DEFAULT false,
  lost_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_assigned_to ON public.enquiries (assigned_to, status);
CREATE INDEX IF NOT EXISTS idx_enquiries_customer_id ON public.enquiries (customer_id);
CREATE INDEX IF NOT EXISTS idx_enquiries_created_at ON public.enquiries (created_at DESC);

-- ------------------------------------------------------------------------------
-- 5. WEBHOOK RECEIPTS (IDEMPOTENT DEDUPE + ADMIN REPLAY / DLQ QUEUE)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.webhook_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('meta_wa', '360dialog', 'exotel')),
  business_account_id text NOT NULL,
  provider_event_id text NOT NULL,
  event_type text NOT NULL,
  payload_redacted jsonb NOT NULL DEFAULT '{}'::jsonb,
  processing_status text NOT NULL DEFAULT 'queued'
    CHECK (processing_status IN ('queued', 'processing', 'processed', 'ignored_echo', 'ignored_status', 'needs_review', 'failed')),
  attempt_count integer NOT NULL DEFAULT 0,
  last_error text,
  next_retry_at timestamptz,
  owner_id uuid REFERENCES public.team_members(id) ON DELETE SET NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  UNIQUE (provider, business_account_id, provider_event_id)
);

CREATE INDEX IF NOT EXISTS idx_webhook_receipts_status
  ON public.webhook_receipts (processing_status, next_retry_at);

-- ------------------------------------------------------------------------------
-- 6. WHATSAPP MESSAGE METADATA (`wa_messages`)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.wa_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wa_message_id text UNIQUE NOT NULL,
  enquiry_id uuid REFERENCES public.enquiries(id) ON DELETE SET NULL,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  receipt_id uuid REFERENCES public.webhook_receipts(id) ON DELETE SET NULL,
  direction text NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  message_type text NOT NULL DEFAULT 'text',
  summary_text text,
  is_referral_entry boolean NOT NULL DEFAULT false,
  wa_timestamp timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wa_messages_enquiry_id ON public.wa_messages (enquiry_id, wa_timestamp DESC);

-- ------------------------------------------------------------------------------
-- 7. FOLLOW-UP TASKS (NEVER AUTO-GRANTS CALL PERMISSION)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.follow_up_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id uuid NOT NULL REFERENCES public.enquiries(id) ON DELETE CASCADE,
  assigned_to uuid REFERENCES public.team_members(id) ON DELETE SET NULL,
  title text NOT NULL,
  channel text NOT NULL DEFAULT 'whatsapp'
    CHECK (channel IN ('whatsapp', 'internal_review', 'callback_requires_consent')),
  due_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'completed', 'overdue', 'cancelled')),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_follow_up_tasks_due ON public.follow_up_tasks (assigned_to, status, due_at);

-- ------------------------------------------------------------------------------
-- 8. HELPER: CURRENT `team_members.id` FOR `auth.uid()`
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_member_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT tm.id
  FROM public.team_members tm
  WHERE tm.auth_user_id = auth.uid()
    AND tm.is_active = true
  LIMIT 1;
$$;

-- ------------------------------------------------------------------------------
-- 9. SAFE READ VIEW (`enquiries_directory_view`) — MASKED PHONE ONLY BY DEFAULT
-- ------------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.enquiries_directory_view
WITH (security_invoker = false)
AS
SELECT
  e.id,
  e.lead_code,
  e.customer_id,
  c.name AS customer_name,
  c.status AS customer_lifecycle_status,
  CASE
    WHEN cc.phone_last4 IS NOT NULL THEN '+91 ••••• •' || cc.phone_last4
    WHEN c.phone IS NOT NULL AND length(regexp_replace(c.phone, '\D', '', 'g')) >= 4
      THEN '+91 ••••• •' || right(regexp_replace(c.phone, '\D', '', 'g'), 4)
    ELSE 'Unverified'
  END AS phone_masked,
  COALESCE(cc.is_phone_verified, false) AS is_phone_verified,
  e.trip_id,
  t.name AS trip_name,
  t.product_category,
  e.receiving_wa_number_id,
  wno.display_label AS wa_number_label,
  e.source_channel,
  e.attribution_status,
  e.campaign_name,
  e.ad_name,
  e.ad_id,
  e.status,
  e.assigned_to,
  TRIM(CONCAT(COALESCE(tm.first_name, ''), ' ', COALESCE(tm.last_name, ''))) AS assigned_name,
  tm.email AS assigned_email,
  e.assignment_reason,
  e.assigned_at,
  e.current_call_permission,
  e.first_response_at,
  e.last_inbound_at,
  e.last_outbound_at,
  e.notes_summary,
  e.is_historical_import,
  e.lost_reason,
  e.created_at,
  e.updated_at,
  COALESCE(c.amount_paid, 0) AS customer_amount_paid,
  COALESCE(c.total_amount, 0) AS customer_total_amount
FROM public.enquiries e
JOIN public.customers c ON c.id = e.customer_id
LEFT JOIN public.customer_contacts cc ON cc.customer_id = e.customer_id
LEFT JOIN public.trips t ON t.id = e.trip_id
LEFT JOIN public.whatsapp_number_owners wno ON wno.wa_phone_number_id = e.receiving_wa_number_id
LEFT JOIN public.team_members tm ON tm.id = e.assigned_to
WHERE
  public.is_manager_or_admin()
  OR (public.is_active_staff() AND e.assigned_to = public.current_member_id());

-- ------------------------------------------------------------------------------
-- 10. SCOPED PHONE REVEAL RPC (HONORS `system_flags.assigned_phone_visibility`)
-- Salesperson sees raw phone ONLY for their OWN assigned enquiry when enabled.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_enquiry_contact_phone(p_enquiry_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text := public.current_app_role();
  v_member_id uuid := public.current_member_id();
  v_visibility text;
  v_enquiry public.enquiries%ROWTYPE;
  v_phone text;
  v_last4 text;
BEGIN
  IF v_role IS NULL THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'Unauthorized');
  END IF;

  SELECT assigned_phone_visibility INTO v_visibility
  FROM public.system_flags
  WHERE id = 1;

  SELECT * INTO v_enquiry
  FROM public.enquiries
  WHERE id = p_enquiry_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'Enquiry not found');
  END IF;

  IF v_role = 'salesperson' THEN
    IF v_enquiry.assigned_to IS DISTINCT FROM v_member_id THEN
      RETURN jsonb_build_object('allowed', false, 'reason', 'Not assigned to you');
    END IF;
    IF COALESCE(v_visibility, 'masked_only') <> 'assigned_only' THEN
      RETURN jsonb_build_object('allowed', false, 'reason', 'Organization policy masks phone numbers');
    END IF;
  END IF;

  SELECT cc.phone_e164, cc.phone_last4
  INTO v_phone, v_last4
  FROM public.customer_contacts cc
  WHERE cc.customer_id = v_enquiry.customer_id;

  IF v_phone IS NULL THEN
    SELECT c.phone, right(regexp_replace(COALESCE(c.phone, ''), '\D', '', 'g'), 4)
    INTO v_phone, v_last4
    FROM public.customers c
    WHERE c.id = v_enquiry.customer_id;
  END IF;

  RETURN jsonb_build_object(
    'allowed', true,
    'phone', v_phone,
    'phone_masked', CASE WHEN v_last4 IS NOT NULL AND v_last4 <> '' THEN '+91 ••••• •' || v_last4 ELSE 'Unverified' END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_enquiry_contact_phone(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_enquiry_contact_phone(uuid) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 11. ATOMIC WEBHOOK RECEIPT DEDUPE RPC (USED BY `wa-webhook` EDGE FUNCTION)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.ingest_webhook_receipt(
  p_provider text,
  p_business_account_id text,
  p_provider_event_id text,
  p_event_type text,
  p_payload_redacted jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_inserted boolean := false;
BEGIN
  INSERT INTO public.webhook_receipts (
    provider, business_account_id, provider_event_id, event_type, payload_redacted, processing_status
  )
  VALUES (
    p_provider, p_business_account_id, p_provider_event_id, p_event_type, COALESCE(p_payload_redacted, '{}'::jsonb), 'queued'
  )
  ON CONFLICT (provider, business_account_id, provider_event_id) DO NOTHING
  RETURNING id INTO v_id;

  IF v_id IS NOT NULL THEN
    v_inserted := true;
  ELSE
    SELECT id INTO v_id
    FROM public.webhook_receipts
    WHERE provider = p_provider
      AND business_account_id = p_business_account_id
      AND provider_event_id = p_provider_event_id;
  END IF;

  RETURN jsonb_build_object('id', v_id, 'is_new', v_inserted);
END;
$$;

REVOKE ALL ON FUNCTION public.ingest_webhook_receipt(text, text, text, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ingest_webhook_receipt(text, text, text, text, jsonb) TO service_role;

-- ------------------------------------------------------------------------------
-- 12. REVOKE `anon`/`PUBLIC`, GRANT `authenticated`, ENABLE RLS & POLICIES
-- ------------------------------------------------------------------------------
REVOKE ALL ON TABLE
  public.whatsapp_number_owners,
  public.customer_contacts,
  public.ad_campaign_map,
  public.enquiries,
  public.webhook_receipts,
  public.wa_messages,
  public.follow_up_tasks,
  public.enquiries_directory_view
FROM PUBLIC, anon;

GRANT SELECT ON TABLE public.enquiries_directory_view TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.whatsapp_number_owners,
  public.ad_campaign_map,
  public.enquiries,
  public.follow_up_tasks
TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.webhook_receipts TO authenticated;
GRANT SELECT ON TABLE public.wa_messages TO authenticated;
GRANT SELECT ON TABLE public.customer_contacts TO authenticated; -- RLS denies salesperson

ALTER TABLE public.whatsapp_number_owners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_campaign_map ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_up_tasks ENABLE ROW LEVEL SECURITY;

-- `whatsapp_number_owners`: staff read; super_admin manages
DROP POLICY IF EXISTS "wa_owners_select_staff" ON public.whatsapp_number_owners;
CREATE POLICY "wa_owners_select_staff"
  ON public.whatsapp_number_owners FOR SELECT TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "wa_owners_write_admin" ON public.whatsapp_number_owners;
CREATE POLICY "wa_owners_write_admin"
  ON public.whatsapp_number_owners FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- `customer_contacts`: STRICT vault — only `super_admin` direct SELECT (reps use scoped RPC)
DROP POLICY IF EXISTS "customer_contacts_super_admin_only" ON public.customer_contacts;
CREATE POLICY "customer_contacts_super_admin_only"
  ON public.customer_contacts FOR SELECT TO authenticated
  USING (public.is_super_admin());

-- `ad_campaign_map`: active staff read; managers/admins write
DROP POLICY IF EXISTS "ad_map_select_staff" ON public.ad_campaign_map;
CREATE POLICY "ad_map_select_staff"
  ON public.ad_campaign_map FOR SELECT TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "ad_map_write_managers" ON public.ad_campaign_map;
CREATE POLICY "ad_map_write_managers"
  ON public.ad_campaign_map FOR ALL TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

-- `enquiries`: managers/admins see all; reps see & update ONLY their own assigned enquiries
DROP POLICY IF EXISTS "enquiries_select_scoped" ON public.enquiries;
CREATE POLICY "enquiries_select_scoped"
  ON public.enquiries FOR SELECT TO authenticated
  USING (
    public.is_manager_or_admin()
    OR (public.is_active_staff() AND assigned_to = public.current_member_id())
  );

DROP POLICY IF EXISTS "enquiries_insert_managers" ON public.enquiries;
CREATE POLICY "enquiries_insert_managers"
  ON public.enquiries FOR INSERT TO authenticated
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "enquiries_update_scoped" ON public.enquiries;
CREATE POLICY "enquiries_update_scoped"
  ON public.enquiries FOR UPDATE TO authenticated
  USING (
    public.is_manager_or_admin()
    OR (public.is_active_staff() AND assigned_to = public.current_member_id())
  )
  WITH CHECK (
    public.is_manager_or_admin()
    OR (public.is_active_staff() AND assigned_to = public.current_member_id())
  );

-- `webhook_receipts`: managers/admins view & replay; zero client insert/delete
DROP POLICY IF EXISTS "webhook_receipts_managers_select" ON public.webhook_receipts;
CREATE POLICY "webhook_receipts_managers_select"
  ON public.webhook_receipts FOR SELECT TO authenticated
  USING (public.is_manager_or_admin());

DROP POLICY IF EXISTS "webhook_receipts_managers_update" ON public.webhook_receipts;
CREATE POLICY "webhook_receipts_managers_update"
  ON public.webhook_receipts FOR UPDATE TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

-- `wa_messages`: read-only scoped to matching enquiry visibility
DROP POLICY IF EXISTS "wa_messages_select_scoped" ON public.wa_messages;
CREATE POLICY "wa_messages_select_scoped"
  ON public.wa_messages FOR SELECT TO authenticated
  USING (
    public.is_manager_or_admin()
    OR EXISTS (
      SELECT 1 FROM public.enquiries e
      WHERE e.id = wa_messages.enquiry_id
        AND e.assigned_to = public.current_member_id()
    )
  );

-- `follow_up_tasks`: managers see all; reps see & update their own
DROP POLICY IF EXISTS "follow_up_tasks_select_scoped" ON public.follow_up_tasks;
CREATE POLICY "follow_up_tasks_select_scoped"
  ON public.follow_up_tasks FOR SELECT TO authenticated
  USING (
    public.is_manager_or_admin()
    OR (public.is_active_staff() AND assigned_to = public.current_member_id())
  );

DROP POLICY IF EXISTS "follow_up_tasks_insert_scoped" ON public.follow_up_tasks;
CREATE POLICY "follow_up_tasks_insert_scoped"
  ON public.follow_up_tasks FOR INSERT TO authenticated
  WITH CHECK (
    public.is_manager_or_admin()
    OR (public.is_active_staff() AND assigned_to = public.current_member_id())
  );

DROP POLICY IF EXISTS "follow_up_tasks_update_scoped" ON public.follow_up_tasks;
CREATE POLICY "follow_up_tasks_update_scoped"
  ON public.follow_up_tasks FOR UPDATE TO authenticated
  USING (
    public.is_manager_or_admin()
    OR (public.is_active_staff() AND assigned_to = public.current_member_id())
  )
  WITH CHECK (
    public.is_manager_or_admin()
    OR (public.is_active_staff() AND assigned_to = public.current_member_id())
  );

COMMIT;
