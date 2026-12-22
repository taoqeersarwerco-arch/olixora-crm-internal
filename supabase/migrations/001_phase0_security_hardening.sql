-- ==============================================================================
-- OLIXORA CRM — PHASE 0: SECURITY HARDENING & RBAC FOUNDATION
-- ==============================================================================
-- Matched strictly to the 9 live tables confirmed via Queries A–E (2026-12-22):
--   bookings, company_settings, content_calendar, crm_activity_logs,
--   customers, invoices, social_moments, team_members, trips
--
-- TEST ON `olixora-crm-staging` FIRST before running on live production!
-- Before running on live production:
--   1. Confirm CSV backups exist outside the repo.
--   2. Verify your own founder email row exists in `public.team_members`
--      with role 'Super Admin' (so removing the frontend bypass won't lock you out!).
--   3. Review the role mapping UPDATE statement below for your real team.
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 1. UPGRADE `team_members` WITH `auth.uid()` LINKING & NORMALIZED `app_role`
-- ------------------------------------------------------------------------------
ALTER TABLE public.team_members
  ADD COLUMN IF NOT EXISTS auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS app_role text NOT NULL DEFAULT 'salesperson',
  ADD COLUMN IF NOT EXISTS display_title text,
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS accepts_leads boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS team_department text NOT NULL DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS working_hours_json jsonb NOT NULL DEFAULT '{"tz":"Asia/Kolkata","days":[1,2,3,4,5,6],"start":"09:30","end":"20:00"}'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'team_members_app_role_check'
  ) THEN
    ALTER TABLE public.team_members
      ADD CONSTRAINT team_members_app_role_check
      CHECK (app_role IN ('super_admin', 'sales_manager', 'salesperson'));
  END IF;
END $$;

-- Ensure case-insensitive unique email index (safe if already unique)
CREATE UNIQUE INDEX IF NOT EXISTS idx_team_members_email_lower
  ON public.team_members (lower(email));

-- Preserve existing friendly job title in `display_title`
UPDATE public.team_members
SET display_title = COALESCE(NULLIF(display_title, ''), NULLIF(role, ''), 'Sales Adviser')
WHERE display_title IS NULL OR display_title = '';

-- Map existing `role` text labels -> backend `app_role` tier
-- EDIT THIS MAPPING if any specific team member needs a different permission tier:
UPDATE public.team_members
SET app_role = CASE
  WHEN lower(COALESCE(role, '')) IN ('super admin', 'founder & super admin', 'founder', 'owner', 'super_admin')
    THEN 'super_admin'
  WHEN lower(COALESCE(role, '')) IN ('operations lead', 'sales manager', 'manager', 'sales_manager')
    THEN 'sales_manager'
  ELSE 'salesperson'
END
WHERE app_role = 'salesperson'; -- safe to re-run; preserves manual promotions

-- Backfill `auth_user_id` automatically for staff who already signed up in Supabase Auth
UPDATE public.team_members tm
SET auth_user_id = u.id
FROM auth.users u
WHERE tm.auth_user_id IS NULL
  AND lower(tm.email) = lower(u.email);

-- ------------------------------------------------------------------------------
-- 2. GLOBAL OPERATIONAL CONTROL (`system_flags`) — WITH EMERGENCY KILL-SWITCH
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.system_flags (
  id integer PRIMARY KEY CHECK (id = 1),
  dialing_enabled boolean NOT NULL DEFAULT false,
  whatsapp_ingestion_enabled boolean NOT NULL DEFAULT true,
  assigned_phone_visibility text NOT NULL DEFAULT 'assigned_only'
    CHECK (assigned_phone_visibility IN ('assigned_only', 'masked_only')),
  max_calls_per_consent integer NOT NULL DEFAULT 1 CHECK (max_calls_per_consent BETWEEN 1 AND 5),
  default_callback_window_min integer NOT NULL DEFAULT 120 CHECK (default_callback_window_min BETWEEN 15 AND 1440),
  alert_thresholds jsonb NOT NULL DEFAULT '{
    "lead_untouched_warn_min": 15,
    "lead_untouched_manager_min": 30,
    "lead_untouched_reassign_min": 60,
    "missing_note_warn_min": 10,
    "missing_note_admin_min": 30,
    "webhook_stall_alert_min": 5
  }'::jsonb,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.system_flags (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- ------------------------------------------------------------------------------
-- 3. APPEND-ONLY `security_audit_logs` (SERVER / ADMIN EVENTS)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.security_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  severity text NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical')),
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email text,
  target_type text,
  target_id text,
  summary text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_security_audit_logs_created_at
  ON public.security_audit_logs (created_at DESC);

-- ------------------------------------------------------------------------------
-- 4. HARDEN `crm_activity_logs` WITH SERVER-STAMPED `actor_user_id` & `source`
-- ------------------------------------------------------------------------------
ALTER TABLE public.crm_activity_logs
  ADD COLUMN IF NOT EXISTS actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'client_ui';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'crm_activity_logs_source_check'
  ) THEN
    ALTER TABLE public.crm_activity_logs
      ADD CONSTRAINT crm_activity_logs_source_check
      CHECK (source IN ('client_ui', 'server', 'db_trigger'));
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.stamp_activity_log_actor()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.actor_user_id := auth.uid();
    NEW.actor_email := COALESCE(auth.jwt() ->> 'email', NEW.actor_email);
    -- Clients may never claim a server/trigger origin
    IF current_user IN ('authenticated', 'anon') THEN
      NEW.source := 'client_ui';
    END IF;
  END IF;
  NEW.created_at := COALESCE(NEW.created_at, now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_stamp_activity_log_actor ON public.crm_activity_logs;
CREATE TRIGGER trg_stamp_activity_log_actor
  BEFORE INSERT ON public.crm_activity_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.stamp_activity_log_actor();

-- ------------------------------------------------------------------------------
-- 5. SECURITY DEFINER RBAC HELPERS (KEYED STRICTLY ON `auth.uid()`)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT tm.app_role
  FROM public.team_members tm
  WHERE tm.auth_user_id = auth.uid()
    AND tm.is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_active_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.team_members tm
    WHERE tm.auth_user_id = auth.uid()
      AND tm.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_manager_or_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_app_role() IN ('super_admin', 'sales_manager'), false);
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_app_role() = 'super_admin', false);
$$;

-- Safe RPC called by the CRM on sign-in.
-- Links `auth_user_id` on first login ONLY if an invited active row matches the
-- authenticated user's verified email — NO hardcoded founder email exception!
CREATE OR REPLACE FUNCTION public.get_my_membership()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text := lower(COALESCE(auth.jwt() ->> 'email', ''));
  v_row public.team_members%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_row
  FROM public.team_members
  WHERE auth_user_id = v_uid
  LIMIT 1;

  IF NOT FOUND AND v_email <> '' THEN
    UPDATE public.team_members
    SET auth_user_id = v_uid,
        updated_at = now()
    WHERE lower(email) = v_email
      AND auth_user_id IS NULL
      AND is_active = true
    RETURNING * INTO v_row;
  END IF;

  IF v_row.id IS NULL OR v_row.is_active = false THEN
    RETURN NULL;
  END IF;

  RETURN jsonb_build_object(
    'id', v_row.id,
    'auth_user_id', v_row.auth_user_id,
    'email', v_row.email,
    'first_name', v_row.first_name,
    'last_name', v_row.last_name,
    'role', COALESCE(v_row.display_title, v_row.role),
    'display_title', COALESCE(v_row.display_title, v_row.role),
    'app_role', v_row.app_role,
    'is_active', v_row.is_active,
    'accepts_leads', v_row.accepts_leads,
    'team_department', v_row.team_department
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_membership() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_membership() TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 6. REVOKE ALL BROAD `anon` / `PUBLIC` GRANTS ON ALL 9 LIVE + 2 NEW TABLES
-- ------------------------------------------------------------------------------
REVOKE ALL ON TABLE
  public.bookings,
  public.company_settings,
  public.content_calendar,
  public.crm_activity_logs,
  public.customers,
  public.invoices,
  public.social_moments,
  public.team_members,
  public.trips,
  public.system_flags,
  public.security_audit_logs
FROM PUBLIC, anon;

-- Grant narrow runtime privileges to `authenticated` (RLS further restricts rows)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.bookings,
  public.company_settings,
  public.content_calendar,
  public.customers,
  public.invoices,
  public.social_moments,
  public.team_members,
  public.trips
TO authenticated;

GRANT SELECT, INSERT ON TABLE public.crm_activity_logs TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.system_flags TO authenticated;
GRANT SELECT, INSERT ON TABLE public.security_audit_logs TO authenticated;

-- ------------------------------------------------------------------------------
-- 7. ENABLE ROW LEVEL SECURITY ON EVERY LIVE + NEW TABLE
-- ------------------------------------------------------------------------------
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_calendar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_moments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_audit_logs ENABLE ROW LEVEL SECURITY;

-- Drop old permissive / hardcoded-email policies observed in Query B
DROP POLICY IF EXISTS "Allow authenticated append on crm_activity_logs" ON public.crm_activity_logs;
DROP POLICY IF EXISTS "Allow authenticated read on crm_activity_logs" ON public.crm_activity_logs;
DROP POLICY IF EXISTS "Allow Super Admin to delete team members" ON public.team_members;
DROP POLICY IF EXISTS "Allow Super Admin to insert team members" ON public.team_members;
DROP POLICY IF EXISTS "Allow Super Admin to update team members" ON public.team_members;
DROP POLICY IF EXISTS "Allow authenticated users to read team members" ON public.team_members;

-- ------------------------------------------------------------------------------
-- 8. STRICT ROLE-BASED POLICIES
-- ------------------------------------------------------------------------------

-- `team_members`: active staff can view roster; only `super_admin` manages roles/members
DROP POLICY IF EXISTS "team_members_select_active_staff" ON public.team_members;
CREATE POLICY "team_members_select_active_staff"
  ON public.team_members FOR SELECT TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "team_members_insert_super_admin" ON public.team_members;
CREATE POLICY "team_members_insert_super_admin"
  ON public.team_members FOR INSERT TO authenticated
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "team_members_update_super_admin" ON public.team_members;
CREATE POLICY "team_members_update_super_admin"
  ON public.team_members FOR UPDATE TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "team_members_delete_super_admin" ON public.team_members;
CREATE POLICY "team_members_delete_super_admin"
  ON public.team_members FOR DELETE TO authenticated
  USING (public.is_super_admin());

-- `system_flags`: active staff read; super_admin full update; sales_manager emergency STOP only
DROP POLICY IF EXISTS "system_flags_select_active_staff" ON public.system_flags;
CREATE POLICY "system_flags_select_active_staff"
  ON public.system_flags FOR SELECT TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "system_flags_update_super_admin" ON public.system_flags;
CREATE POLICY "system_flags_update_super_admin"
  ON public.system_flags FOR UPDATE TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "system_flags_emergency_stop_manager" ON public.system_flags;
CREATE POLICY "system_flags_emergency_stop_manager"
  ON public.system_flags FOR UPDATE TO authenticated
  USING (public.current_app_role() = 'sales_manager')
  WITH CHECK (public.current_app_role() = 'sales_manager' AND dialing_enabled = false);

-- `company_settings`: active staff read; only `super_admin` writes
DROP POLICY IF EXISTS "company_settings_select_active_staff" ON public.company_settings;
CREATE POLICY "company_settings_select_active_staff"
  ON public.company_settings FOR SELECT TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "company_settings_write_super_admin" ON public.company_settings;
CREATE POLICY "company_settings_write_super_admin"
  ON public.company_settings FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- `trips`: active staff read; managers/admins write
DROP POLICY IF EXISTS "trips_select_active_staff" ON public.trips;
CREATE POLICY "trips_select_active_staff"
  ON public.trips FOR SELECT TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "trips_write_managers" ON public.trips;
CREATE POLICY "trips_write_managers"
  ON public.trips FOR INSERT TO authenticated
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "trips_update_managers" ON public.trips;
CREATE POLICY "trips_update_managers"
  ON public.trips FOR UPDATE TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "trips_delete_super_admin" ON public.trips;
CREATE POLICY "trips_delete_super_admin"
  ON public.trips FOR DELETE TO authenticated
  USING (public.is_super_admin());

-- `customers`: managers/admins full access; salesperson access moves to `enquiries` in Phase 1
-- (No DELETE for salesperson or anon)
DROP POLICY IF EXISTS "customers_select_managers" ON public.customers;
CREATE POLICY "customers_select_managers"
  ON public.customers FOR SELECT TO authenticated
  USING (public.is_manager_or_admin());

DROP POLICY IF EXISTS "customers_insert_managers" ON public.customers;
CREATE POLICY "customers_insert_managers"
  ON public.customers FOR INSERT TO authenticated
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "customers_update_managers" ON public.customers;
CREATE POLICY "customers_update_managers"
  ON public.customers FOR UPDATE TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "customers_delete_super_admin" ON public.customers;
CREATE POLICY "customers_delete_super_admin"
  ON public.customers FOR DELETE TO authenticated
  USING (public.is_super_admin());

-- `bookings`: managers/admins read/write; only `super_admin` deletes
DROP POLICY IF EXISTS "bookings_select_managers" ON public.bookings;
CREATE POLICY "bookings_select_managers"
  ON public.bookings FOR SELECT TO authenticated
  USING (public.is_manager_or_admin());

DROP POLICY IF EXISTS "bookings_insert_managers" ON public.bookings;
CREATE POLICY "bookings_insert_managers"
  ON public.bookings FOR INSERT TO authenticated
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "bookings_update_managers" ON public.bookings;
CREATE POLICY "bookings_update_managers"
  ON public.bookings FOR UPDATE TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "bookings_delete_super_admin" ON public.bookings;
CREATE POLICY "bookings_delete_super_admin"
  ON public.bookings FOR DELETE TO authenticated
  USING (public.is_super_admin());

-- `invoices`: managers/admins read/insert/update; NO client delete (preserve financial history)
DROP POLICY IF EXISTS "invoices_select_managers" ON public.invoices;
CREATE POLICY "invoices_select_managers"
  ON public.invoices FOR SELECT TO authenticated
  USING (public.is_manager_or_admin());

DROP POLICY IF EXISTS "invoices_insert_managers" ON public.invoices;
CREATE POLICY "invoices_insert_managers"
  ON public.invoices FOR INSERT TO authenticated
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "invoices_update_managers" ON public.invoices;
CREATE POLICY "invoices_update_managers"
  ON public.invoices FOR UPDATE TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

-- `content_calendar` & `social_moments`: managers/admins manage
DROP POLICY IF EXISTS "content_calendar_managers_all" ON public.content_calendar;
CREATE POLICY "content_calendar_managers_all"
  ON public.content_calendar FOR ALL TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "social_moments_managers_all" ON public.social_moments;
CREATE POLICY "social_moments_managers_all"
  ON public.social_moments FOR ALL TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

-- `crm_activity_logs`: immutable append-only; managers read all, reps read own
DROP POLICY IF EXISTS "activity_logs_select_role_scoped" ON public.crm_activity_logs;
CREATE POLICY "activity_logs_select_role_scoped"
  ON public.crm_activity_logs FOR SELECT TO authenticated
  USING (
    public.is_manager_or_admin()
    OR (public.is_active_staff() AND actor_user_id = auth.uid())
  );

DROP POLICY IF EXISTS "activity_logs_insert_client_ui_only" ON public.crm_activity_logs;
CREATE POLICY "activity_logs_insert_client_ui_only"
  ON public.crm_activity_logs FOR INSERT TO authenticated
  WITH CHECK (
    public.is_active_staff()
    AND source = 'client_ui'
  );

-- `security_audit_logs`: super_admin reads all; no client UPDATE or DELETE ever
DROP POLICY IF EXISTS "security_audit_logs_select_super_admin" ON public.security_audit_logs;
CREATE POLICY "security_audit_logs_select_super_admin"
  ON public.security_audit_logs FOR SELECT TO authenticated
  USING (public.is_super_admin());

DROP POLICY IF EXISTS "security_audit_logs_insert_active_staff" ON public.security_audit_logs;
CREATE POLICY "security_audit_logs_insert_active_staff"
  ON public.security_audit_logs FOR INSERT TO authenticated
  WITH CHECK (public.is_active_staff() AND actor_user_id = auth.uid());

-- ------------------------------------------------------------------------------
-- 9. STORAGE BUCKET SIZE & MIME LIMITS
-- Note: `invoices.public` stays unchanged in Phase 0 so existing stored PDF URLs
-- remain readable until signed-URL support ships in Phase 0b.
-- ------------------------------------------------------------------------------
UPDATE storage.buckets
SET file_size_limit = 5242880, -- 5 MB
    allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp']
WHERE id = 'avatars';

UPDATE storage.buckets
SET file_size_limit = 10485760, -- 10 MB
    allowed_mime_types = ARRAY['application/pdf']
WHERE id = 'invoices';

COMMIT;
