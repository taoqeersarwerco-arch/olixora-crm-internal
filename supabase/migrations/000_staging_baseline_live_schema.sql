-- ==============================================================================
-- OLIXORA CRM — STAGING BASELINE ONLY (DO NOT RUN ON LIVE PRODUCTION!)
-- ==============================================================================
-- Mirrors the exact 9 live tables & columns reported by Queries A–E on 2026-12-22
-- so you can test Phase 0 migrations safely inside `olixora-crm-staging`.
-- Uses SYNTHETIC / FAKE data only. Never put real customer records here.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. trips
CREATE TABLE IF NOT EXISTS public.trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  name text NOT NULL,
  product_category text NOT NULL,
  days integer NOT NULL,
  nights integer NOT NULL,
  campaign_start_date date,
  campaign_end_date date,
  notes text
);

-- 2. customers
CREATE TABLE IF NOT EXISTS public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  name text NOT NULL,
  email text,
  phone text,
  status text NOT NULL DEFAULT 'Lead',
  interested_trip_id uuid REFERENCES public.trips(id) ON DELETE SET NULL,
  travel_start_date date,
  travel_end_date date,
  lead_source text,
  budget text,
  highest_altitude_reached text,
  medical_flags text,
  dietary_restrictions text,
  total_amount numeric,
  amount_paid numeric,
  group_size integer DEFAULT 1,
  invoice_number text,
  invoice_date date,
  invoice_file_url text,
  invoice_pdf_url text
);

-- 3. bookings
CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  trip_id uuid NOT NULL REFERENCES public.trips(id) ON DELETE RESTRICT,
  payment_status text NOT NULL DEFAULT 'pending',
  gear_requirements jsonb
);

-- 4. invoices
CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_number varchar NOT NULL,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  invoice_date date NOT NULL,
  pdf_url text NOT NULL,
  snapshot jsonb NOT NULL,
  created_at timestamptz DEFAULT CURRENT_TIMESTAMP,
  amount_total integer NOT NULL DEFAULT 0,
  trip_id uuid REFERENCES public.trips(id) ON DELETE SET NULL
);

-- 5. company_settings
CREATE TABLE IF NOT EXISTS public.company_settings (
  id integer PRIMARY KEY DEFAULT 1,
  company_name varchar DEFAULT 'Olixora',
  company_website varchar DEFAULT 'www.olixoratravels.com',
  company_address text DEFAULT 'Giridih, Jharkhand - 815301',
  logo_url text,
  signature_url text,
  terms_text text DEFAULT 'Full Payment to be made on the 1st day or the pickup day. Team Olixora will not compensate or will not be responsible for any issue created/happened due to Nature & Climate changes',
  updated_at timestamptz DEFAULT CURRENT_TIMESTAMP
);

-- 6. content_calendar
CREATE TABLE IF NOT EXISTS public.content_calendar (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  post_id text NOT NULL,
  date date,
  product text,
  content_pillar text,
  post_type text,
  social_moment text,
  content_theme text,
  visual_brief text,
  status text NOT NULL DEFAULT 'Idea',
  instagram_url text,
  instagram_media_id varchar,
  likes_count integer DEFAULT 0,
  comments_count integer DEFAULT 0,
  shares_count integer DEFAULT 0,
  views_count integer DEFAULT 0,
  engagement_rate numeric DEFAULT 0.00,
  last_synced_at timestamptz,
  trip_id uuid REFERENCES public.trips(id) ON DELETE SET NULL
);

-- 7. social_moments
CREATE TABLE IF NOT EXISTS public.social_moments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  title text,
  notes text
);

-- 8. team_members
CREATE TABLE IF NOT EXISTS public.team_members (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  email text NOT NULL UNIQUE,
  first_name text,
  last_name text,
  role text DEFAULT 'Operations',
  created_at timestamptz DEFAULT now()
);

-- 9. crm_activity_logs
CREATE TABLE IF NOT EXISTS public.crm_activity_logs (
  id text PRIMARY KEY,
  action text NOT NULL,
  category text NOT NULL,
  entity_type text,
  entity_id text,
  entity_name text,
  invoice_number text,
  recipient_email text,
  actor_email text,
  summary text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Storage buckets (matching live Query E)
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true), ('invoices', 'invoices', true)
ON CONFLICT (id) DO NOTHING;

-- Synthetic Seed Data (FAKE RECORDS FOR STAGING TESTING ONLY)
INSERT INTO public.company_settings (id, company_name)
VALUES (1, 'Olixora (Staging)')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.trips (id, name, product_category, days, nights, campaign_start_date, campaign_end_date, notes)
VALUES
  ('11111111-1111-1111-1111-111111111101', 'Gulmarg Basic Ski Course', 'Ski Course', 7, 6, '2027-01-10', '2027-03-15', 'Staging test trip'),
  ('11111111-1111-1111-1111-111111111102', 'Kedarkantha Winter Trek', 'Trek', 5, 4, '2026-12-01', '2027-02-28', 'Staging test trip')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.customers (id, name, email, phone, status, interested_trip_id, lead_source, total_amount, amount_paid, group_size)
VALUES
  ('22222222-2222-2222-2222-222222222201', 'Test Traveler One', 'test1@example.invalid', '+919000000001', 'Lead', '11111111-1111-1111-1111-111111111101', 'WhatsApp', 18000, 0, 2),
  ('22222222-2222-2222-2222-222222222202', 'Test Traveler Two', 'test2@example.invalid', '+919000000002', 'Confirmed', '11111111-1111-1111-1111-111111111102', 'Meta Ads', 12000, 1000, 2),
  ('22222222-2222-2222-2222-222222222203', 'Test Past Traveler', 'test3@example.invalid', '+919000000003', 'Past Traveler', '11111111-1111-1111-1111-111111111102', 'Referral', 6000, 6000, 1)
ON CONFLICT (id) DO NOTHING;

-- Replace these synthetic emails with your real test accounts in Supabase Auth > Users
INSERT INTO public.team_members (email, first_name, last_name, role)
VALUES
  ('admin.staging@example.invalid', 'Staging', 'Admin', 'Super Admin'),
  ('manager.staging@example.invalid', 'Staging', 'Manager', 'Operations Lead'),
  ('rep.staging@example.invalid', 'Staging', 'Rep', 'Booking Agent')
ON CONFLICT (email) DO NOTHING;
