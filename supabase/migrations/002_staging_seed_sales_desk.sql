-- ==============================================================================
-- OLIXORA CRM — STAGING SAMPLE SEED FOR PHASE 1 & 2 (STAGING ONLY!)
-- ==============================================================================
-- DO NOT run on live production!
-- Run on `olixora-crm-staging` AFTER `002_enquiries_wa_routing.sql`.
-- Adds fake WA Business numbers mapped to `rep.staging`, fake enquiries
-- (including a REPEAT TRAVELER enquiry for `Test Past Traveler`!), and tasks.
-- ==============================================================================

DO $$
DECLARE
  v_rep_id uuid;
  v_mgr_id uuid;
  v_trip_gulmarg uuid := '11111111-1111-1111-1111-111111111101';
  v_trip_kk uuid      := '11111111-1111-1111-1111-111111111102';
  v_c1 uuid           := '22222222-2222-2222-2222-222222222201';
  v_c2 uuid           := '22222222-2222-2222-2222-222222222202';
  v_c3 uuid           := '22222222-2222-2222-2222-222222222203';
BEGIN
  SELECT id INTO v_rep_id FROM public.team_members WHERE lower(email) = 'rep.staging@example.invalid' LIMIT 1;
  SELECT id INTO v_mgr_id FROM public.team_members WHERE lower(email) = 'manager.staging@example.invalid' LIMIT 1;

  -- Fake WhatsApp Business numbers mapped to rep & shared line
  INSERT INTO public.whatsapp_number_owners (
    wa_phone_number_id, waba_id, display_label, display_number_masked, provider, owner_member_id, fallback_strategy
  ) VALUES
    ('STAGING_WA_REP_01', 'STAGING_WABA_01', 'Rep Staging WA Line', '+91 ••••• •0101', 'meta_cloud', v_rep_id, 'manager_queue'),
    ('STAGING_WA_SHARED', 'STAGING_WABA_01', 'Company Shared WA', '+91 ••••• •9999', 'meta_cloud', NULL, 'manager_queue')
  ON CONFLICT (wa_phone_number_id) DO NOTHING;

  -- Fake contact vault rows (masked to •••• 0001 / 0002 / 0003)
  INSERT INTO public.customer_contacts (customer_id, phone_e164, phone_hash, phone_last4, wa_id, is_phone_verified)
  VALUES
    (v_c1, '+919000000001', encode(digest('+919000000001', 'sha256'), 'hex'), '0001', '919000000001', true),
    (v_c2, '+919000000002', encode(digest('+919000000002', 'sha256'), 'hex'), '0002', '919000000002', true),
    (v_c3, '+919000000003', encode(digest('+919000000003', 'sha256'), 'hex'), '0003', '919000000003', true)
  ON CONFLICT (customer_id) DO NOTHING;

  -- Sample Ad Attribution Map
  INSERT INTO public.ad_campaign_map (ad_id, campaign_id, campaign_label, ad_label, trip_id, department)
  VALUES
    ('META_AD_GULMARG_01', 'META_CAMP_WINTER', 'Gulmarg Ski Winter 2026-27', 'Powder Reel 01', v_trip_gulmarg, 'snow_sports'),
    ('META_AD_KK_03', 'META_CAMP_WINTER', 'Kedarkantha Winter 2026-27', 'Summit Creative 03', v_trip_kk, 'trekking')
  ON CONFLICT (ad_id) DO NOTHING;

  -- Seed 4 sample enquiries ONLY if table is empty
  IF NOT EXISTS (SELECT 1 FROM public.enquiries) THEN
    INSERT INTO public.enquiries (
      customer_id, trip_id, receiving_wa_number_id, source_channel, attribution_status,
      campaign_name, ad_name, ad_id, status, assigned_to, assigned_at, assignment_reason,
      current_call_permission, last_inbound_at, notes_summary
    ) VALUES
      (
        v_c1, v_trip_gulmarg, 'STAGING_WA_REP_01', 'whatsapp', 'meta_ad_attributed',
        'Gulmarg Ski Winter 2026-27', 'Powder Reel 01', 'META_AD_GULMARG_01',
        'new', v_rep_id, now() - interval '25 minutes', 'wa_number_owner',
        'pending', now() - interval '25 minutes', 'Asked for February beginner batch & room sharing.'
      ),
      (
        v_c3, v_trip_gulmarg, 'STAGING_WA_REP_01', 'whatsapp', 'meta_ad_attributed',
        'Gulmarg Ski Winter 2026-27', 'Powder Reel 01', 'META_AD_GULMARG_01',
        'interested', v_rep_id, now() - interval '3 hours', 'wa_number_owner',
        'granted', now() - interval '2 hours', 'Repeat traveler (did Kedarkantha last year) now asking for Gulmarg!'
      ),
      (
        v_c2, v_trip_kk, 'STAGING_WA_REP_01', 'whatsapp', 'meta_ad_attributed',
        'Kedarkantha Winter 2026-27', 'Summit Creative 03', 'META_AD_KK_03',
        'paid', v_rep_id, now() - interval '2 days', 'wa_number_owner',
        'expired', now() - interval '2 days', 'Confirmed & advance ₹1,000 paid.'
      ),
      (
        v_c1, v_trip_kk, 'STAGING_WA_SHARED', 'whatsapp', 'whatsapp_unattributed',
        NULL, NULL, NULL,
        'needs_review', v_mgr_id, now() - interval '1 hour', 'fallback_manager',
        'denied', now() - interval '1 hour', 'Replied WhatsApp only — calling strictly disabled.'
      );
  END IF;

  -- Seed 2 sample follow-up tasks
  IF NOT EXISTS (SELECT 1 FROM public.follow_up_tasks) THEN
    INSERT INTO public.follow_up_tasks (enquiry_id, assigned_to, title, channel, due_at, status)
    SELECT id, assigned_to, 'Share Gulmarg February PDF & ask for callback opt-in', 'whatsapp', now() + interval '2 hours', 'open'
    FROM public.enquiries
    WHERE status = 'new'
    LIMIT 1;

    INSERT INTO public.follow_up_tasks (enquiry_id, assigned_to, title, channel, due_at, status)
    SELECT id, assigned_to, 'Confirm repeat-traveler discount & room preference', 'callback_requires_consent', now() - interval '1 hour', 'open'
    FROM public.enquiries
    WHERE status = 'interested'
    LIMIT 1;
  END IF;
END $$;
