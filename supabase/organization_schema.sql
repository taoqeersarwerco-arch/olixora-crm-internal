-- ==============================================================================
-- Olixora CRM - Organization & Mountain Operations Schema Migration
-- ==============================================================================
-- Run this script in the Supabase SQL Editor (Dashboard > SQL Editor > New Query)
-- to enable persistent, cloud-synchronized organization settings and mountain guides.
-- ==============================================================================

-- 1. EXTEND COMPANY SETTINGS TABLE
-- Ensures company_settings has columns for full brand identity, remittance, and operational hubs.
CREATE TABLE IF NOT EXISTS company_settings (
  id INT PRIMARY KEY DEFAULT 1,
  company_name VARCHAR(255) DEFAULT 'Olixora',
  company_tagline VARCHAR(255) DEFAULT 'Plan Less, Explore More',
  company_website VARCHAR(255) DEFAULT 'https://olixoratravels.com',
  company_address TEXT DEFAULT 'Giridih, Jharkhand - 815301',
  support_email VARCHAR(255) DEFAULT 'info@olixoratravels.com',
  booking_email VARCHAR(255) DEFAULT 'customercare@olixoratravels.com',
  logo_url TEXT,
  signature_url TEXT,
  terms_text TEXT DEFAULT 'Full Payment to be made on the 1st day or the pickup day. Team Olixora will not compensate or will not be responsible for any issue created/happened due to Nature & Climate changes',
  transit_hubs JSONB DEFAULT '["DEHRADUN / DEHRADUN", "RISHIKESH / JOSHIMATH", "SRINAGAR / GULMARG", "LEH / LEH", "SANKRI / DEHRADUN"]'::jsonb,
  bank_details JSONB DEFAULT '{
    "bank_name": "HDFC Bank",
    "account_name": "Olixora Travels",
    "account_number": "50200089123456",
    "ifsc_code": "HDFC0001234",
    "branch": "Dehradun Alpine Branch",
    "upi_id": "olixora@okaxis",
    "gstin": "05AAAAO0000A1Z5"
  }'::jsonb,
  advance_amount_default INT DEFAULT 500,
  settlement_timing VARCHAR(255) DEFAULT 'Day 01 Rendezvous arrival via UPI / Cash',
  meta_config JSONB DEFAULT '{
    "ig_handle": "olixora_travels",
    "meta_token": "",
    "ig_business_id": "",
    "auto_sync_24h": true
  }'::jsonb,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- If company_settings already exists with basic columns, safely alter to add the extended columns
DO $$ 
BEGIN 
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'company_settings' AND column_name = 'company_tagline') THEN
    ALTER TABLE company_settings ADD COLUMN company_tagline VARCHAR(255) DEFAULT 'Plan Less, Explore More';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'company_settings' AND column_name = 'support_email') THEN
    ALTER TABLE company_settings ADD COLUMN support_email VARCHAR(255) DEFAULT 'info@olixoratravels.com';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'company_settings' AND column_name = 'booking_email') THEN
    ALTER TABLE company_settings ADD COLUMN booking_email VARCHAR(255) DEFAULT 'customercare@olixoratravels.com';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'company_settings' AND column_name = 'transit_hubs') THEN
    ALTER TABLE company_settings ADD COLUMN transit_hubs JSONB DEFAULT '["DEHRADUN / DEHRADUN", "RISHIKESH / JOSHIMATH", "SRINAGAR / GULMARG", "LEH / LEH", "SANKRI / DEHRADUN"]'::jsonb;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'company_settings' AND column_name = 'bank_details') THEN
    ALTER TABLE company_settings ADD COLUMN bank_details JSONB DEFAULT '{
      "bank_name": "HDFC Bank",
      "account_name": "Olixora Travels",
      "account_number": "50200089123456",
      "ifsc_code": "HDFC0001234",
      "branch": "Dehradun Alpine Branch",
      "upi_id": "olixora@okaxis",
      "gstin": "05AAAAO0000A1Z5"
    }'::jsonb;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'company_settings' AND column_name = 'advance_amount_default') THEN
    ALTER TABLE company_settings ADD COLUMN advance_amount_default INT DEFAULT 500;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'company_settings' AND column_name = 'settlement_timing') THEN
    ALTER TABLE company_settings ADD COLUMN settlement_timing VARCHAR(255) DEFAULT 'Day 01 Rendezvous arrival via UPI / Cash';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'company_settings' AND column_name = 'meta_config') THEN
    ALTER TABLE company_settings ADD COLUMN meta_config JSONB DEFAULT '{
      "ig_handle": "olixora_travels",
      "meta_token": "",
      "ig_business_id": "",
      "auto_sync_24h": true
    }'::jsonb;
  END IF;
END $$;

-- 2. CREATE MOUNTAIN GUIDES TABLE
CREATE TABLE IF NOT EXISTS mountain_guides (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(200) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  role VARCHAR(150) DEFAULT 'High-Altitude Expedition Leader',
  base_hub VARCHAR(150) DEFAULT 'Sankri / Dehradun',
  certifications TEXT,
  emergency_contact VARCHAR(50),
  assigned_routes TEXT,
  status VARCHAR(50) DEFAULT 'Active',
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Seed default initial mountain guides if empty
INSERT INTO mountain_guides (name, phone, role, base_hub, certifications, emergency_contact, assigned_routes, status)
SELECT 'Virendra Singh Rawat', '+91 98765 43210', 'Senior High-Altitude Trek Leader', 'Sankri / Dehradun', 'NIM Uttarkashi (Advance), IMF Certified', '+91 98765 00000', 'Kedarkantha, Har Ki Dun', 'Active'
WHERE NOT EXISTS (SELECT 1 FROM mountain_guides WHERE name = 'Virendra Singh Rawat');

INSERT INTO mountain_guides (name, phone, role, base_hub, certifications, emergency_contact, assigned_routes, status)
SELECT 'Tariq Ahmad Lone', '+91 94190 12345', 'Lead Alpine Ski & Avalanche Instructor', 'Srinagar / Gulmarg', 'IISM Gulmarg Level 3, Wilderness First Responder', '+91 94190 00000', 'Basic Ski Course – Gulmarg', 'Active'
WHERE NOT EXISTS (SELECT 1 FROM mountain_guides WHERE name = 'Tariq Ahmad Lone');

INSERT INTO mountain_guides (name, phone, role, base_hub, certifications, emergency_contact, assigned_routes, status)
SELECT 'Kundan Panwar', '+91 97580 98765', 'Senior Technical Route Marshal', 'Joshimath / Rishikesh', 'ABVIMAS Manali, Mountain Search & Rescue', '+91 97580 00000', 'Pangarchulla Peak, Kuari Pass', 'Active'
WHERE NOT EXISTS (SELECT 1 FROM mountain_guides WHERE name = 'Kundan Panwar');

-- 3. DISABLE RLS FOR INTERNAL CRM USAGE
ALTER TABLE company_settings DISABLE ROW LEVEL SECURITY;
ALTER TABLE mountain_guides DISABLE ROW LEVEL SECURITY;
ALTER TABLE team_members DISABLE ROW LEVEL SECURITY;

-- 4. GRANT PERMISSIONS
GRANT ALL ON TABLE company_settings TO anon, authenticated, service_role;
GRANT ALL ON TABLE mountain_guides TO anon, authenticated, service_role;
GRANT ALL ON TABLE team_members TO anon, authenticated, service_role;
