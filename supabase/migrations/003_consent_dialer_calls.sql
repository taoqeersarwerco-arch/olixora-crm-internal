-- ==============================================================================
-- OLIXORA CRM — PHASES 3, 4 & 5: CALL CONSENT, EXOTEL DIALLER & CALL LOGBOOK
-- ==============================================================================
-- Depends on: 001_phase0_security_hardening.sql, 002_enquiries_wa_routing.sql
-- Safe to re-run (idempotent). Test on `olixora-crm-staging` FIRST.
-- Audio recording is OFF by design — metadata + mandatory written notes only.
-- ==============================================================================

BEGIN;

CREATE SEQUENCE IF NOT EXISTS public.call_attempt_code_seq START 101;

-- ------------------------------------------------------------------------------
-- 1. APPEND-ONLY CALL PERMISSION EVIDENCE LEDGER (`call_permissions`)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.call_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id uuid NOT NULL REFERENCES public.enquiries(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  phone_hash text NOT NULL,
  decision text NOT NULL
    CHECK (decision IN ('prompt_sent', 'granted', 'scheduled', 'denied', 'revoked', 'expired', 'ambiguous_freeze')),
  prompt_version text NOT NULL DEFAULT 'v1.0',
  prompt_wa_message_id text,
  response_wa_message_id text,
  scope text NOT NULL DEFAULT 'single_callback',
  purpose text NOT NULL DEFAULT 'Trip itinerary, departures, and pricing callback',
  window_start timestamptz,
  window_end timestamptz,
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  consumed_by_call_id uuid,
  decided_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_call_permissions_enquiry ON public.call_permissions (enquiry_id, decided_at DESC);
CREATE INDEX IF NOT EXISTS idx_call_permissions_hash ON public.call_permissions (phone_hash, decided_at DESC);

-- ------------------------------------------------------------------------------
-- 2. GLOBAL SUPPRESSION / DNC LIST (`call_suppression_list`) — WITHDRAWAL WINS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.call_suppression_list (
  phone_hash text PRIMARY KEY,
  reason text NOT NULL CHECK (reason IN ('stop_calls', 'dnd', 'admin_block', 'complaint')),
  source_message_id text,
  active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------------------------
-- 3. IMMUTABLE PROVIDER CALL ATTEMPTS (`call_attempts`)
-- Dual snapshot: `caller_member_id` (actual caller) AND `owner_at_call_time`
-- remain frozen even if the enquiry is later reassigned!
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.call_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  call_code text UNIQUE NOT NULL DEFAULT ('OLX-CALL-' || lpad(nextval('public.call_attempt_code_seq')::text, 6, '0')),
  enquiry_id uuid NOT NULL REFERENCES public.enquiries(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  caller_member_id uuid NOT NULL REFERENCES public.team_members(id) ON DELETE RESTRICT,
  owner_at_call_time uuid REFERENCES public.team_members(id) ON DELETE SET NULL,
  idempotency_key uuid UNIQUE NOT NULL,
  permission_id uuid REFERENCES public.call_permissions(id) ON DELETE RESTRICT,
  provider text NOT NULL DEFAULT 'exotel' CHECK (provider IN ('exotel', 'dry_run')),
  provider_call_sid text UNIQUE,
  attempt_status text NOT NULL DEFAULT 'authorized'
    CHECK (attempt_status IN (
      'authorized', 'reserved', 'dispatching', 'ringing_agent', 'ringing_customer',
      'connected', 'completed', 'no_answer_agent', 'no_answer_customer', 'busy',
      'failed', 'blocked_denied', 'unknown_pending_reconcile', 'cancelled'
    )),
  block_reason text,
  leg1_status text,
  leg2_status text,
  total_duration_sec integer,
  connected_duration_sec integer,
  -- Every outbound attempt starts with `pending` until a valid non-blank note is saved!
  notes_status text NOT NULL DEFAULT 'pending'
    CHECK (notes_status IN ('not_required', 'pending', 'submitted')),
  started_at timestamptz,
  ended_at timestamptz,
  last_reconciled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_call_attempts_enquiry ON public.call_attempts (enquiry_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_call_attempts_caller ON public.call_attempts (caller_member_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_call_attempts_notes_pending ON public.call_attempts (notes_status, created_at DESC)
  WHERE notes_status = 'pending';

-- ------------------------------------------------------------------------------
-- 4. MANDATORY CALL NOTES (`call_notes`) — BLANK / WHITESPACE REJECTED IN DB!
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.call_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id uuid UNIQUE NOT NULL REFERENCES public.call_attempts(id) ON DELETE RESTRICT,
  author_member_id uuid NOT NULL REFERENCES public.team_members(id) ON DELETE RESTRICT,
  disposition text NOT NULL
    CHECK (disposition IN (
      'interested', 'proposal_requested', 'follow_up', 'booking_pending',
      'not_interested', 'wrong_number', 'no_answer', 'callback_requested'
    )),
  interest_level text NOT NULL DEFAULT 'medium'
    CHECK (interest_level IN ('high', 'medium', 'low', 'none')),
  summary text NOT NULL CHECK (char_length(btrim(summary)) >= 5),
  objections text,
  group_size integer CHECK (group_size IS NULL OR group_size > 0),
  preferred_date date,
  budget_per_pax numeric,
  next_action text NOT NULL CHECK (char_length(btrim(next_action)) >= 3),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------------------------
-- 5. APPEND-ONLY NOTE REVISION HISTORY (`call_note_revisions`)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.call_note_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id uuid NOT NULL REFERENCES public.call_notes(id) ON DELETE RESTRICT,
  call_id uuid NOT NULL REFERENCES public.call_attempts(id) ON DELETE RESTRICT,
  editor_member_id uuid NOT NULL REFERENCES public.team_members(id) ON DELETE RESTRICT,
  previous_payload jsonb,
  new_payload jsonb NOT NULL,
  reason text NOT NULL DEFAULT 'Submitted',
  edited_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_call_note_revisions_call ON public.call_note_revisions (call_id, edited_at DESC);

-- ------------------------------------------------------------------------------
-- 6. SAFE CALL LOGBOOK VIEW (MASKED PHONES + DUAL ATTRIBUTION)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.call_logbook_view
WITH (security_invoker = false)
AS
SELECT
  ca.id,
  ca.call_code,
  ca.enquiry_id,
  e.lead_code,
  e.customer_id,
  c.name AS customer_name,
  CASE
    WHEN cc.phone_last4 IS NOT NULL THEN '+91 ••••• •' || cc.phone_last4
    WHEN c.phone IS NOT NULL AND length(regexp_replace(c.phone, '\D', '', 'g')) >= 4
      THEN '+91 ••••• •' || right(regexp_replace(c.phone, '\D', '', 'g'), 4)
    ELSE 'Unverified'
  END AS phone_masked,
  e.trip_id,
  t.name AS trip_name,
  e.campaign_name,
  ca.caller_member_id,
  TRIM(CONCAT(COALESCE(caller.first_name, ''), ' ', COALESCE(caller.last_name, ''))) AS caller_name,
  ca.owner_at_call_time,
  TRIM(CONCAT(COALESCE(owner_then.first_name, ''), ' ', COALESCE(owner_then.last_name, ''))) AS owner_at_call_name,
  e.assigned_to AS current_owner_id,
  TRIM(CONCAT(COALESCE(owner_now.first_name, ''), ' ', COALESCE(owner_now.last_name, ''))) AS current_owner_name,
  ca.provider,
  ca.provider_call_sid,
  ca.attempt_status,
  ca.block_reason,
  ca.leg1_status,
  ca.leg2_status,
  ca.total_duration_sec,
  ca.connected_duration_sec,
  ca.notes_status,
  ca.permission_id,
  cp.decision AS permission_decision,
  cp.decided_at AS permission_decided_at,
  cn.id AS note_id,
  cn.disposition,
  cn.interest_level,
  cn.summary AS note_summary,
  cn.objections,
  cn.next_action,
  cn.created_at AS note_submitted_at,
  ca.started_at,
  ca.ended_at,
  ca.created_at
FROM public.call_attempts ca
JOIN public.enquiries e ON e.id = ca.enquiry_id
JOIN public.customers c ON c.id = ca.customer_id
LEFT JOIN public.customer_contacts cc ON cc.customer_id = ca.customer_id
LEFT JOIN public.trips t ON t.id = e.trip_id
LEFT JOIN public.team_members caller ON caller.id = ca.caller_member_id
LEFT JOIN public.team_members owner_then ON owner_then.id = ca.owner_at_call_time
LEFT JOIN public.team_members owner_now ON owner_now.id = e.assigned_to
LEFT JOIN public.call_permissions cp ON cp.id = ca.permission_id
LEFT JOIN public.call_notes cn ON cn.call_id = ca.id
WHERE
  public.is_manager_or_admin()
  OR (public.is_active_staff() AND ca.caller_member_id = public.current_member_id());

-- ------------------------------------------------------------------------------
-- 7. ATOMIC CALL AUTHORIZATION & RESERVATION RPC (`authorize_and_reserve_call`)
-- Called strictly by `call-dispatch` Edge Function (service_role).
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.authorize_and_reserve_call(
  p_enquiry_id uuid,
  p_caller_member_id uuid,
  p_idempotency_key uuid,
  p_provider text DEFAULT 'exotel'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.call_attempts%ROWTYPE;
  v_flags public.system_flags%ROWTYPE;
  v_caller public.team_members%ROWTYPE;
  v_enq public.enquiries%ROWTYPE;
  v_phone_hash text;
  v_phone_e164 text;
  v_suppressed boolean := false;
  v_perm public.call_permissions%ROWTYPE;
  v_call_id uuid;
  v_call_code text;
  v_block text := NULL;
BEGIN
  -- 1. Idempotency check (prevents duplicate calls from repeated clicks!)
  SELECT * INTO v_existing FROM public.call_attempts WHERE idempotency_key = p_idempotency_key;
  IF FOUND THEN
    RETURN jsonb_build_object(
      'allowed', v_existing.attempt_status <> 'blocked_denied',
      'duplicate', true,
      'call_id', v_existing.id,
      'call_code', v_existing.call_code,
      'attempt_status', v_existing.attempt_status,
      'block_reason', v_existing.block_reason
    );
  END IF;

  SELECT * INTO v_flags FROM public.system_flags WHERE id = 1;
  SELECT * INTO v_caller FROM public.team_members WHERE id = p_caller_member_id;
  SELECT * INTO v_enq FROM public.enquiries WHERE id = p_enquiry_id;

  IF v_caller.id IS NULL OR v_caller.is_active = false THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'Caller account is inactive.');
  END IF;
  IF v_enq.id IS NULL THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'Enquiry not found.');
  END IF;

  SELECT cc.phone_hash, cc.phone_e164 INTO v_phone_hash, v_phone_e164
  FROM public.customer_contacts cc
  WHERE cc.customer_id = v_enq.customer_id;

  -- 2. Sequential policy & consent gates
  IF NOT COALESCE(v_flags.dialing_enabled, false) THEN
    v_block := 'Global dialler kill-switch is OFF.';
  ELSIF v_caller.app_role = 'salesperson' AND v_enq.assigned_to IS DISTINCT FROM v_caller.id THEN
    v_block := 'You can only call enquiries assigned to you.';
  ELSIF v_enq.is_historical_import THEN
    v_block := 'Calling is disabled on historical imported leads.';
  ELSIF v_phone_hash IS NULL OR v_phone_e164 IS NULL THEN
    v_block := 'No verified callable phone number found.';
  END IF;

  IF v_block IS NULL AND v_phone_hash IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.call_suppression_list
      WHERE phone_hash = v_phone_hash AND active = true
    ) INTO v_suppressed;

    IF v_suppressed THEN
      v_block := 'Customer is on the Do Not Call / STOP CALLS list.';
    END IF;
  END IF;

  IF v_block IS NULL THEN
    -- Lock matching permission row atomically to consume single callback
    SELECT * INTO v_perm
    FROM public.call_permissions
    WHERE enquiry_id = v_enq.id
      AND decision IN ('granted', 'scheduled')
      AND consumed_by_call_id IS NULL
      AND (window_end IS NULL OR window_end >= now())
      AND (window_start IS NULL OR window_start <= now())
    ORDER BY decided_at DESC
    LIMIT 1
    FOR UPDATE;

    IF NOT FOUND THEN
      v_block := 'No active unconsumed callback permission (' || COALESCE(v_enq.current_call_permission, 'pending') || ').';
    END IF;
  END IF;

  -- Prevent concurrent live call to same customer
  IF v_block IS NULL AND EXISTS (
    SELECT 1 FROM public.call_attempts
    WHERE customer_id = v_enq.customer_id
      AND attempt_status IN ('reserved', 'dispatching', 'ringing_agent', 'ringing_customer', 'connected')
  ) THEN
    v_block := 'Another call attempt is already active for this customer.';
  END IF;

  -- Record blocked attempt separately (excluded from `calls_placed` metrics!)
  IF v_block IS NOT NULL THEN
    INSERT INTO public.call_attempts (
      enquiry_id, customer_id, caller_member_id, owner_at_call_time,
      idempotency_key, provider, attempt_status, block_reason, notes_status
    )
    VALUES (
      v_enq.id, v_enq.customer_id, v_caller.id, v_enq.assigned_to,
      p_idempotency_key, p_provider, 'blocked_denied', v_block, 'not_required'
    )
    RETURNING id, call_code INTO v_call_id, v_call_code;

    INSERT INTO public.security_audit_logs (event_type, severity, actor_user_id, actor_email, target_type, target_id, summary)
    VALUES ('call_blocked_denied', 'warning', v_caller.auth_user_id, v_caller.email, 'enquiry', v_enq.id::text, v_block);

    RETURN jsonb_build_object(
      'allowed', false,
      'call_id', v_call_id,
      'call_code', v_call_code,
      'reason', v_block
    );
  END IF;

  -- Reserve permission + insert outbound attempt (starts `notes_status = 'pending'`)
  INSERT INTO public.call_attempts (
    enquiry_id, customer_id, caller_member_id, owner_at_call_time,
    idempotency_key, permission_id, provider, attempt_status, notes_status, started_at
  )
  VALUES (
    v_enq.id, v_enq.customer_id, v_caller.id, v_enq.assigned_to,
    p_idempotency_key, v_perm.id, p_provider, 'reserved', 'pending', now()
  )
  RETURNING id, call_code INTO v_call_id, v_call_code;

  UPDATE public.call_permissions
  SET consumed_by_call_id = v_call_id
  WHERE id = v_perm.id;

  -- Mark enquiry permission consumed/expired (fresh opt-in required after 1 attempt)
  UPDATE public.enquiries
  SET current_call_permission = 'expired',
      updated_at = now()
  WHERE id = v_enq.id;

  RETURN jsonb_build_object(
    'allowed', true,
    'call_id', v_call_id,
    'call_code', v_call_code,
    'customer_phone', v_phone_e164,
    'permission_id', v_perm.id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.authorize_and_reserve_call(uuid, uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.authorize_and_reserve_call(uuid, uuid, uuid, text) TO service_role;

-- ------------------------------------------------------------------------------
-- 8. MANDATORY NOTE SUBMISSION & REVISION RPC (`submit_call_note`)
-- Rejects blank/whitespace notes strictly in Postgres!
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_call_note(
  p_call_id uuid,
  p_disposition text,
  p_interest_level text,
  p_summary text,
  p_next_action text,
  p_objections text DEFAULT NULL,
  p_group_size integer DEFAULT NULL,
  p_preferred_date date DEFAULT NULL,
  p_budget_per_pax numeric DEFAULT NULL,
  p_reason text DEFAULT 'Submitted'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_member_id uuid := public.current_member_id();
  v_role text := public.current_app_role();
  v_call public.call_attempts%ROWTYPE;
  v_existing public.call_notes%ROWTYPE;
  v_note_id uuid;
  v_prev jsonb := NULL;
  v_new jsonb;
BEGIN
  IF v_member_id IS NULL OR v_role IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF char_length(btrim(COALESCE(p_summary, ''))) < 5 THEN
    RAISE EXCEPTION 'Call note summary must be at least 5 non-whitespace characters.';
  END IF;
  IF char_length(btrim(COALESCE(p_next_action, ''))) < 3 THEN
    RAISE EXCEPTION 'Next action or closing reason is required.';
  END IF;

  SELECT * INTO v_call FROM public.call_attempts WHERE id = p_call_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Call attempt not found.';
  END IF;

  IF v_role = 'salesperson' AND v_call.caller_member_id IS DISTINCT FROM v_member_id THEN
    RAISE EXCEPTION 'You can only submit notes for calls you placed.';
  END IF;

  SELECT * INTO v_existing FROM public.call_notes WHERE call_id = p_call_id;

  IF FOUND THEN
    v_prev := jsonb_build_object(
      'disposition', v_existing.disposition,
      'interest_level', v_existing.interest_level,
      'summary', v_existing.summary,
      'objections', v_existing.objections,
      'next_action', v_existing.next_action
    );

    UPDATE public.call_notes
    SET disposition = p_disposition,
        interest_level = COALESCE(p_interest_level, 'medium'),
        summary = btrim(p_summary),
        objections = NULLIF(btrim(COALESCE(p_objections, '')), ''),
        group_size = p_group_size,
        preferred_date = p_preferred_date,
        budget_per_pax = p_budget_per_pax,
        next_action = btrim(p_next_action),
        updated_at = now()
    WHERE id = v_existing.id
    RETURNING id INTO v_note_id;
  ELSE
    INSERT INTO public.call_notes (
      call_id, author_member_id, disposition, interest_level,
      summary, objections, group_size, preferred_date, budget_per_pax, next_action
    )
    VALUES (
      p_call_id, v_member_id, p_disposition, COALESCE(p_interest_level, 'medium'),
      btrim(p_summary), NULLIF(btrim(COALESCE(p_objections, '')), ''),
      p_group_size, p_preferred_date, p_budget_per_pax, btrim(p_next_action)
    )
    RETURNING id INTO v_note_id;
  END IF;

  v_new := jsonb_build_object(
    'disposition', p_disposition,
    'interest_level', COALESCE(p_interest_level, 'medium'),
    'summary', btrim(p_summary),
    'objections', NULLIF(btrim(COALESCE(p_objections, '')), ''),
    'next_action', btrim(p_next_action)
  );

  INSERT INTO public.call_note_revisions (note_id, call_id, editor_member_id, previous_payload, new_payload, reason)
  VALUES (v_note_id, p_call_id, v_member_id, v_prev, v_new, COALESCE(NULLIF(btrim(p_reason), ''), 'Submitted'));

  UPDATE public.call_attempts
  SET notes_status = 'submitted'
  WHERE id = p_call_id;

  -- Keep enquiry status loosely synced on positive dispositions without overwriting paid/converted
  UPDATE public.enquiries
  SET status = CASE
      WHEN status IN ('converted', 'paid') THEN status
      WHEN p_disposition IN ('interested', 'proposal_requested') THEN 'interested'
      WHEN p_disposition = 'booking_pending' THEN 'booking_pending'
      WHEN p_disposition = 'not_interested' THEN 'lost'
      ELSE CASE WHEN status = 'new' THEN 'contacted' ELSE status END
    END,
    first_response_at = COALESCE(first_response_at, now()),
    last_outbound_at = now(),
    updated_at = now()
  WHERE id = v_call.enquiry_id;

  RETURN jsonb_build_object('ok', true, 'note_id', v_note_id, 'notes_status', 'submitted');
END;
$$;

REVOKE ALL ON FUNCTION public.submit_call_note(uuid, text, text, text, text, text, integer, date, numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_call_note(uuid, text, text, text, text, text, integer, date, numeric, text) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 9. REVOKE `anon`/`PUBLIC`, ENABLE RLS & STRICT READ-ONLY POLICIES
-- ------------------------------------------------------------------------------
REVOKE ALL ON TABLE
  public.call_permissions,
  public.call_suppression_list,
  public.call_attempts,
  public.call_notes,
  public.call_note_revisions,
  public.call_logbook_view
FROM PUBLIC, anon;

GRANT SELECT ON TABLE
  public.call_permissions,
  public.call_suppression_list,
  public.call_attempts,
  public.call_notes,
  public.call_note_revisions,
  public.call_logbook_view
TO authenticated;

ALTER TABLE public.call_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_suppression_list ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_note_revisions ENABLE ROW LEVEL SECURITY;

-- Zero client INSERT/UPDATE/DELETE policies on provider/consent/revision tables!
DROP POLICY IF EXISTS "call_permissions_select_scoped" ON public.call_permissions;
CREATE POLICY "call_permissions_select_scoped"
  ON public.call_permissions FOR SELECT TO authenticated
  USING (
    public.is_manager_or_admin()
    OR EXISTS (
      SELECT 1 FROM public.enquiries e
      WHERE e.id = call_permissions.enquiry_id
        AND e.assigned_to = public.current_member_id()
    )
  );

DROP POLICY IF EXISTS "call_suppression_select_managers" ON public.call_suppression_list;
CREATE POLICY "call_suppression_select_managers"
  ON public.call_suppression_list FOR SELECT TO authenticated
  USING (public.is_manager_or_admin());

DROP POLICY IF EXISTS "call_attempts_select_scoped" ON public.call_attempts;
CREATE POLICY "call_attempts_select_scoped"
  ON public.call_attempts FOR SELECT TO authenticated
  USING (
    public.is_manager_or_admin()
    OR (public.is_active_staff() AND caller_member_id = public.current_member_id())
  );

DROP POLICY IF EXISTS "call_notes_select_scoped" ON public.call_notes;
CREATE POLICY "call_notes_select_scoped"
  ON public.call_notes FOR SELECT TO authenticated
  USING (
    public.is_manager_or_admin()
    OR (public.is_active_staff() AND author_member_id = public.current_member_id())
  );

DROP POLICY IF EXISTS "call_note_revisions_select_scoped" ON public.call_note_revisions;
CREATE POLICY "call_note_revisions_select_scoped"
  ON public.call_note_revisions FOR SELECT TO authenticated
  USING (
    public.is_manager_or_admin()
    OR (public.is_active_staff() AND editor_member_id = public.current_member_id())
  );

COMMIT;
