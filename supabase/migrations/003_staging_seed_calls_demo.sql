-- ==============================================================================
-- OLIXORA CRM — STAGING DEMO DATA FOR PHASES 3, 4 & 5 (STAGING ONLY!)
-- ==============================================================================
-- DO NOT run on live production!
-- Run on `olixora-crm-staging` AFTER `003_consent_dialer_calls.sql`.
-- Adds fake permission evidence, 1 connected call WITH notes,
-- 1 answered call WITH `notes_status = 'pending'`, and 1 blocked call attempt!
-- ==============================================================================

DO $$
DECLARE
  v_rep_id uuid;
  v_enq_interested uuid;
  v_enq_new uuid;
  v_enq_denied uuid;
  v_c1 uuid := '22222222-2222-2222-2222-222222222201';
  v_c3 uuid := '22222222-2222-2222-2222-222222222203';
  v_perm_granted uuid;
  v_perm_used uuid;
  v_call_pending uuid;
  v_call_noted uuid;
  v_note_id uuid;
BEGIN
  SELECT id INTO v_rep_id FROM public.team_members WHERE lower(email) = 'rep.staging@example.invalid' LIMIT 1;
  SELECT id INTO v_enq_interested FROM public.enquiries WHERE status = 'interested' LIMIT 1;
  SELECT id INTO v_enq_new FROM public.enquiries WHERE status = 'new' LIMIT 1;
  SELECT id INTO v_enq_denied FROM public.enquiries WHERE current_call_permission = 'denied' LIMIT 1;

  IF v_rep_id IS NULL OR v_enq_interested IS NULL THEN
    RAISE NOTICE 'Skipping demo calls seed — run 002_staging_seed_sales_desk.sql first.';
    RETURN;
  END IF;

  IF EXISTS (SELECT 1 FROM public.call_attempts) THEN
    RAISE NOTICE 'call_attempts already has rows; skipping demo seed.';
    RETURN;
  END IF;

  -- Active callback permission for Repeat Traveler (`interested`)
  INSERT INTO public.call_permissions (
    enquiry_id, customer_id, phone_hash, decision, prompt_version, window_start, window_end, decided_at
  )
  VALUES (
    v_enq_interested, v_c3, encode(digest('+919000000003', 'sha256'), 'hex'),
    'granted', 'v1.0', now() - interval '1 hour', now() + interval '4 hours', now() - interval '1 hour'
  )
  RETURNING id INTO v_perm_granted;

  -- Historical consumed permission for the noted call
  INSERT INTO public.call_permissions (
    enquiry_id, customer_id, phone_hash, decision, prompt_version, window_start, window_end, decided_at
  )
  VALUES (
    v_enq_interested, v_c3, encode(digest('+919000000003', 'sha256'), 'hex'),
    'granted', 'v1.0', now() - interval '1 day', now() - interval '20 hours', now() - interval '1 day'
  )
  RETURNING id INTO v_perm_used;

  -- 1. Connected call WITH submitted note & revision
  INSERT INTO public.call_attempts (
    enquiry_id, customer_id, caller_member_id, owner_at_call_time, idempotency_key,
    permission_id, provider, provider_call_sid, attempt_status,
    leg1_status, leg2_status, total_duration_sec, connected_duration_sec,
    notes_status, started_at, ended_at
  )
  VALUES (
    v_enq_interested, v_c3, v_rep_id, v_rep_id, gen_random_uuid(),
    v_perm_used, 'dry_run', 'STAGING_SID_001', 'completed',
    'completed', 'completed', 248, 222,
    'submitted', now() - interval '3 hours', now() - interval '2 hours 55 minutes'
  )
  RETURNING id INTO v_call_noted;

  INSERT INTO public.call_notes (
    call_id, author_member_id, disposition, interest_level, summary,
    objections, group_size, next_action
  )
  VALUES (
    v_call_noted, v_rep_id, 'interested', 'high',
    'Repeat traveler wants February Gulmarg dates for 2 beginners. Asked about room sharing & ski gear rental.',
    'Checking flight prices from Delhi.', 2, 'Send February itinerary PDF on WhatsApp by 5 PM.'
  )
  RETURNING id INTO v_note_id;

  INSERT INTO public.call_note_revisions (note_id, call_id, editor_member_id, previous_payload, new_payload, reason)
  VALUES (
    v_note_id, v_call_noted, v_rep_id, NULL,
    jsonb_build_object('disposition', 'interested', 'summary', 'Repeat traveler wants February Gulmarg dates for 2 beginners.'),
    'Initial call note'
  );

  -- 2. Connected call where rep closed browser -> `notes_status = 'pending'`!
  INSERT INTO public.call_attempts (
    enquiry_id, customer_id, caller_member_id, owner_at_call_time, idempotency_key,
    permission_id, provider, provider_call_sid, attempt_status,
    leg1_status, leg2_status, total_duration_sec, connected_duration_sec,
    notes_status, started_at, ended_at
  )
  VALUES (
    COALESCE(v_enq_new, v_enq_interested), v_c1, v_rep_id, v_rep_id, gen_random_uuid(),
    v_perm_granted, 'dry_run', 'STAGING_SID_002', 'completed',
    'completed', 'completed', 462, 445,
    'pending', now() - interval '40 minutes', now() - interval '32 minutes'
  )
  RETURNING id INTO v_call_pending;

  -- 3. Blocked attempt (WhatsApp Only / denied) — excluded from `calls_placed`
  IF v_enq_denied IS NOT NULL THEN
    INSERT INTO public.call_attempts (
      enquiry_id, customer_id, caller_member_id, owner_at_call_time, idempotency_key,
      provider, attempt_status, block_reason, notes_status
    )
    VALUES (
      v_enq_denied, v_c1, v_rep_id, v_rep_id, gen_random_uuid(),
      'dry_run', 'blocked_denied', 'No active unconsumed callback permission (denied).', 'not_required'
    );
  END IF;
END $$;
