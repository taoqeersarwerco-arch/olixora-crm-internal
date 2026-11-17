/**
 * Olixora CRM - Organization & Operational Architecture Service
 * 
 * Manages core workspace pillars:
 * 1. Team & Mountain Guides (Field Leaders & CRM Staff)
 * 2. Brand Identity & Basecamps (Transits, Taglines, Logos)
 * 3. Remittance, Invoicing & Mountain Protocols (UPI, Bank Details, Forest Permits)
 * 4. Connected Integrations (Hostinger SMTP, Meta Graph API, Supabase)
 */

import { getCompanySettings, updateCompanySettings } from './api.js';
import { supabase } from './supabase.js';

const ORG_STORAGE_KEY = 'olixora_organization_config_v2';
const GUIDES_STORAGE_KEY = 'olixora_mountain_guides_v1';
const META_STORAGE_KEY = 'olixora_meta_integration_v1';

export const DEFAULT_TRANSIT_HUBS = [
  'DEHRADUN / DEHRADUN',
  'RISHIKESH / JOSHIMATH',
  'SRINAGAR / GULMARG',
  'LEH / LEH'
];

export const DEFAULT_BANK_DETAILS = {
  bank_name: 'HDFC Bank',
  account_name: 'Olixora Travels',
  account_number: '50200089123456',
  ifsc_code: 'HDFC0001234',
  branch: 'Dehradun Alpine Branch',
  upi_id: 'olixora@okaxis',
  gstin: '05AAAAO0000A1Z5'
};

export const DEFAULT_MOUNTAIN_GUIDES = [
  {
    id: 'g-1',
    name: 'Virendra Singh Rawat',
    phone: '+91 98765 43210',
    role: 'Senior High-Altitude Trek Leader',
    base_hub: 'Sankri / Dehradun',
    certifications: 'NIM Uttarkashi (Advance), IMF Certified',
    emergency_contact: '+91 98765 00000',
    assigned_routes: 'Kedarkantha, Har Ki Dun'
  },
  {
    id: 'g-2',
    name: 'Tariq Ahmad Lone',
    phone: '+91 94190 12345',
    role: 'Lead Alpine Ski & Avalanche Instructor',
    base_hub: 'Srinagar / Gulmarg',
    certifications: 'IISM Gulmarg Level 3, Wilderness First Responder',
    emergency_contact: '+91 94190 00000',
    assigned_routes: 'Basic Ski Course – Gulmarg'
  },
  {
    id: 'g-3',
    name: 'Kundan Panwar',
    phone: '+91 97580 98765',
    role: 'Senior Technical Route Marshal',
    base_hub: 'Joshimath / Rishikesh',
    certifications: 'ABVIMAS Manali, Mountain Search & Rescue',
    emergency_contact: '+91 97580 00000',
    assigned_routes: 'Pangarchula Peak, Kuari Pass'
  }
];

export const DEFAULT_META_CONFIG = {
  ig_handle: 'olixora_travels',
  meta_token: '',
  ig_business_id: '',
  auto_sync_24h: true,
  last_tested_at: null
};

/**
 * Loads complete organization configuration (merges local storage with Supabase company_settings)
 */
export async function getOrganizationConfig() {
  let remote = null;
  try {
    remote = await getCompanySettings();
  } catch (e) {
    console.warn('Could not fetch remote company settings:', e);
  }

  let local = {};
  try {
    const raw = localStorage.getItem(ORG_STORAGE_KEY);
    if (raw) local = JSON.parse(raw);
  } catch (e) {}

  return {
    company_name: remote?.company_name || local.company_name || 'Olixora Travels',
    company_tagline: local.company_tagline || 'Plan Less, Explore More',
    company_website: remote?.company_website || local.company_website || 'https://olixoratravels.com',
    company_address: remote?.company_address || local.company_address || 'Dehradun & Leh, India',
    support_email: local.support_email || 'info@olixoratravels.com',
    booking_email: local.booking_email || 'customercare@olixoratravels.com',
    logo_url: remote?.logo_url || local.logo_url || '',
    signature_url: remote?.signature_url || local.signature_url || '',
    terms_text: remote?.terms_text || local.terms_text || 'Standard baton registration operating under regional forest clearance permits and strict Leave-No-Trace (LNT) mountain safety protocols.',
    transit_hubs: Array.isArray(local.transit_hubs) && local.transit_hubs.length > 0 ? local.transit_hubs : DEFAULT_TRANSIT_HUBS,
    bank_details: { ...DEFAULT_BANK_DETAILS, ...(local.bank_details || {}) },
    advance_amount_default: local.advance_amount_default || 500,
    settlement_timing: local.settlement_timing || 'Day 01 Rendezvous arrival via UPI / Cash'
  };
}

/**
 * Saves organization configuration to both Supabase and localStorage
 */
export async function saveOrganizationConfig(config) {
  try {
    localStorage.setItem(ORG_STORAGE_KEY, JSON.stringify(config));
  } catch (e) {}

  // Sync core fields to Supabase company_settings
  try {
    await updateCompanySettings({
      company_name: config.company_name,
      company_website: config.company_website,
      company_address: config.company_address,
      logo_url: config.logo_url,
      signature_url: config.signature_url,
      terms_text: config.terms_text
    });
  } catch (err) {
    console.warn('Supabase company_settings sync error (non-fatal):', err);
  }

  return true;
}

/**
 * Mountain Guides Management
 */
export function getMountainGuides() {
  try {
    const raw = localStorage.getItem(GUIDES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : DEFAULT_MOUNTAIN_GUIDES;
  } catch (e) {
    return DEFAULT_MOUNTAIN_GUIDES;
  }
}

export function saveMountainGuides(guides) {
  try {
    localStorage.setItem(GUIDES_STORAGE_KEY, JSON.stringify(guides));
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Meta Graph API & Instagram Integration Management
 */
export function getMetaConfig() {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    return raw ? JSON.parse(raw) : DEFAULT_META_CONFIG;
  } catch (e) {
    return DEFAULT_META_CONFIG;
  }
}

export function saveMetaConfig(config) {
  try {
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(config));
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Tests connection to Meta Graph API
 * Attempts serverless edge function relay first to bypass browser CORS;
 * falls back to direct fetch if edge function is pending deployment.
 */
export async function testMetaConnection(token, businessId) {
  if (!token || !token.trim()) {
    return { success: false, error: 'Please enter a Meta Graph API Access Token.' };
  }

  // 1. Serverless Edge Function Relay (CORS-free)
  try {
    const { data, error } = await supabase.functions.invoke('sync-instagram-metrics', {
      body: {
        action: 'test_connection',
        customToken: token.trim(),
        igAccountId: businessId ? businessId.trim() : ''
      }
    });

    if (!error && data) {
      return data;
    }
  } catch (_e) {
    // Edge function pending deployment; fallback to direct check
  }

  // 2. Direct browser fetch fallback
  try {
    const url = businessId 
      ? `https://graph.facebook.com/v19.0/${businessId.trim()}?fields=id,username,name,followers_count&access_token=${token.trim()}`
      : `https://graph.facebook.com/v19.0/me?fields=id,name&access_token=${token.trim()}`;

    const res = await fetch(url);
    const data = await res.json();

    if (data.error) {
      return { success: false, error: data.error.message || 'Meta API rejected access token.' };
    }

    return {
      success: true,
      accountName: data.username || data.name || 'Connected Instagram Account',
      accountId: data.id,
      followers: data.followers_count
    };
  } catch (err) {
    return { 
      success: false, 
      error: err.message?.includes('Failed to fetch')
        ? 'Direct browser verification blocked by CORS. Please deploy the Supabase sync-instagram-metrics Edge Function or verify your token.'
        : (err.message || 'Network error verifying Meta token.')
    };
  }
}
