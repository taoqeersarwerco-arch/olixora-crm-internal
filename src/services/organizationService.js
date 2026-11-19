/**
 * Olixora CRM - Organization & Operational Architecture Service
 * 
 * Manages core workspace pillars:
 * 1. Team & Mountain Guides (Field Leaders & CRM Staff with Supabase cloud persistence)
 * 2. Brand Identity & Basecamps (Transits, Taglines, Logos, Signatures)
 * 3. Remittance, Invoicing & Mountain Protocols (UPI, Bank Details, Forest Permits, Dynamic QR)
 * 4. Connected Integrations (Hostinger SMTP, Meta Graph API, Supabase Edge Relay)
 */

import { getCompanySettings, updateCompanySettings } from './api.js';
import { supabase } from './supabase.js';

const ORG_STORAGE_KEY = 'olixora_organization_config_v3';
const GUIDES_STORAGE_KEY = 'olixora_mountain_guides_v2';
const META_STORAGE_KEY = 'olixora_meta_integration_v2';

export const DEFAULT_TRANSIT_HUBS = [
  'DEHRADUN / DEHRADUN',
  'RISHIKESH / JOSHIMATH',
  'SRINAGAR / GULMARG',
  'LEH / LEH',
  'SANKRI / DEHRADUN',
  'MANALI / KULLU'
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
    assigned_routes: 'Kedarkantha, Har Ki Dun',
    status: 'Active'
  },
  {
    id: 'g-2',
    name: 'Tariq Ahmad Lone',
    phone: '+91 94190 12345',
    role: 'Lead Alpine Ski & Avalanche Instructor',
    base_hub: 'Srinagar / Gulmarg',
    certifications: 'IISM Gulmarg Level 3, Wilderness First Responder',
    emergency_contact: '+91 94190 00000',
    assigned_routes: 'Basic Ski Course – Gulmarg',
    status: 'Active'
  },
  {
    id: 'g-3',
    name: 'Kundan Panwar',
    phone: '+91 97580 98765',
    role: 'Senior Technical Route Marshal',
    base_hub: 'Joshimath / Rishikesh',
    certifications: 'ABVIMAS Manali, Mountain Search & Rescue',
    emergency_contact: '+91 97580 00000',
    assigned_routes: 'Pangarchulla Peak, Kuari Pass',
    status: 'Active'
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
 * Loads complete organization configuration (merges Supabase company_settings with local backup)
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
    const raw = typeof window !== 'undefined' ? localStorage.getItem(ORG_STORAGE_KEY) : null;
    if (raw) local = JSON.parse(raw);
  } catch (e) {}

  // Merge remote and local (remote takes precedence when present)
  const bankDetails = {
    ...DEFAULT_BANK_DETAILS,
    ...(local.bank_details || {}),
    ...(remote?.bank_details || {})
  };

  const transitHubs = Array.isArray(remote?.transit_hubs) && remote.transit_hubs.length > 0
    ? remote.transit_hubs
    : (Array.isArray(local.transit_hubs) && local.transit_hubs.length > 0 ? local.transit_hubs : DEFAULT_TRANSIT_HUBS);

  return {
    company_name: remote?.company_name || local.company_name || 'Olixora',
    company_tagline: remote?.company_tagline || local.company_tagline || 'Plan Less, Explore More',
    company_website: remote?.company_website || local.company_website || 'https://olixoratravels.com',
    company_address: remote?.company_address || local.company_address || 'Giridih, Jharkhand - 815301',
    support_email: remote?.support_email || local.support_email || 'info@olixoratravels.com',
    booking_email: remote?.booking_email || local.booking_email || 'customercare@olixoratravels.com',
    logo_url: remote?.logo_url || local.logo_url || '',
    signature_url: remote?.signature_url || local.signature_url || '',
    terms_text: remote?.terms_text || local.terms_text || 'Full Payment to be made on the 1st day or the pickup day. Team Olixora will not compensate or will not be responsible for any issue created/happened due to Nature & Climate changes',
    transit_hubs: transitHubs,
    bank_details: bankDetails,
    advance_amount_default: remote?.advance_amount_default ?? local.advance_amount_default ?? 500,
    settlement_timing: remote?.settlement_timing || local.settlement_timing || 'Day 01 Rendezvous arrival via UPI / Cash',
    meta_config: { ...DEFAULT_META_CONFIG, ...(local.meta_config || {}), ...(remote?.meta_config || {}) }
  };
}

/**
 * Saves organization configuration to both Supabase and localStorage.
 * Handles database schema migration gracefully with zero runtime crashes.
 */
export async function saveOrganizationConfig(config) {
  // 1. Persist to localStorage immediately
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(ORG_STORAGE_KEY, JSON.stringify(config));
    }
  } catch (e) {}

  // 2. Attempt saving to Supabase company_settings
  try {
    // Try full extended update first (if columns exist in Supabase)
    const fullPayload = {
      company_name: config.company_name,
      company_tagline: config.company_tagline,
      company_website: config.company_website,
      company_address: config.company_address,
      support_email: config.support_email,
      booking_email: config.booking_email,
      logo_url: config.logo_url,
      signature_url: config.signature_url,
      terms_text: config.terms_text,
      transit_hubs: config.transit_hubs,
      bank_details: config.bank_details,
      advance_amount_default: config.advance_amount_default,
      settlement_timing: config.settlement_timing,
      meta_config: config.meta_config
    };

    try {
      await updateCompanySettings(fullPayload);
      return { success: true, mode: 'cloud' };
    } catch (schemaErr) {
      // If extended columns are not yet created in Supabase SQL editor, fall back to base columns
      console.warn('Extended columns not yet in Supabase schema. Falling back to base columns update:', schemaErr.message);
      
      const basePayload = {
        company_name: config.company_name,
        company_website: config.company_website,
        company_address: config.company_address,
        logo_url: config.logo_url,
        signature_url: config.signature_url,
        terms_text: config.terms_text
      };
      
      await updateCompanySettings(basePayload);
      return { success: true, mode: 'hybrid' };
    }
  } catch (err) {
    console.warn('Supabase company_settings sync failed; retained in local storage:', err.message);
    return { success: true, mode: 'local' };
  }
}

/**
 * Mountain Guides Cloud & Local Synchronized Management
 */
export async function getMountainGuides() {
  // 1. Try fetching from Supabase mountain_guides table
  try {
    const { data, error } = await supabase
      .from('mountain_guides')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data) && data.length > 0) {
      // Cache to localStorage
      if (typeof window !== 'undefined') {
        localStorage.setItem(GUIDES_STORAGE_KEY, JSON.stringify(data));
      }
      return data;
    }
  } catch (e) {
    // Table not created yet or network offline
  }

  // 2. Fallback to localStorage
  try {
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem(GUIDES_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    }
  } catch (e) {}

  return DEFAULT_MOUNTAIN_GUIDES;
}

export async function saveMountainGuides(guidesList) {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(GUIDES_STORAGE_KEY, JSON.stringify(guidesList));
    } catch (e) {}
  }
  return true;
}

export async function saveMountainGuide(guideData) {
  // 1. Try Supabase first
  try {
    const payload = {
      name: guideData.name,
      phone: guideData.phone,
      role: guideData.role || 'High-Altitude Expedition Leader',
      base_hub: guideData.base_hub || 'Sankri / Dehradun',
      certifications: guideData.certifications || '',
      emergency_contact: guideData.emergency_contact || '',
      assigned_routes: guideData.assigned_routes || '',
      status: guideData.status || 'Active'
    };

    if (guideData.id && !String(guideData.id).startsWith('guide-') && !String(guideData.id).startsWith('g-')) {
      // Existing UUID
      const { data, error } = await supabase
        .from('mountain_guides')
        .update(payload)
        .eq('id', guideData.id)
        .select()
        .single();
      if (!error && data) return data;
    } else {
      // New insert
      const { data, error } = await supabase
        .from('mountain_guides')
        .insert([payload])
        .select()
        .single();
      if (!error && data) return data;
    }
  } catch (e) {
    console.warn('Supabase mountain_guides write skipped:', e.message);
  }

  // 2. Local Storage Sync
  try {
    const existing = await getMountainGuides();
    let updated;
    const cleanId = guideData.id || `guide-${Date.now()}`;
    const cleanItem = { ...guideData, id: cleanId };

    if (existing.some(g => g.id === cleanId)) {
      updated = existing.map(g => g.id === cleanId ? cleanItem : g);
    } else {
      updated = [cleanItem, ...existing];
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem(GUIDES_STORAGE_KEY, JSON.stringify(updated));
    }
    return cleanItem;
  } catch (e) {
    return guideData;
  }
}

export async function deleteMountainGuide(guideId) {
  // 1. Try Supabase
  try {
    if (!String(guideId).startsWith('guide-') && !String(guideId).startsWith('g-')) {
      await supabase.from('mountain_guides').delete().eq('id', guideId);
    }
  } catch (e) {
    console.warn('Supabase mountain_guides delete skipped:', e.message);
  }

  // 2. Remove from localStorage
  try {
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem(GUIDES_STORAGE_KEY);
      if (raw) {
        const list = JSON.parse(raw);
        const filtered = list.filter(g => g.id !== guideId);
        localStorage.setItem(GUIDES_STORAGE_KEY, JSON.stringify(filtered));
      }
    }
  } catch (e) {}

  return true;
}

/**
 * Meta Graph API & Instagram Integration Management
 */
export function getMetaConfig() {
  try {
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem(META_STORAGE_KEY);
      return raw ? JSON.parse(raw) : DEFAULT_META_CONFIG;
    }
    return DEFAULT_META_CONFIG;
  } catch (e) {
    return DEFAULT_META_CONFIG;
  }
}

export function saveMetaConfig(config) {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(META_STORAGE_KEY, JSON.stringify(config));
    }
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Tests connection to Meta Graph API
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
  } catch (_e) {}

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

/**
 * Generates an official NPCI compliant UPI payment string & live QR code image URL
 */
export function generateUpiPaymentDetails({
  upiId = 'olixora@okaxis',
  payeeName = 'Olixora Travels',
  amount = null,
  transactionNote = 'Olixora Mountain Expedition Booking'
}) {
  const cleanUpi = (upiId || 'olixora@okaxis').trim();
  const cleanName = (payeeName || 'Olixora Travels').trim();
  const cleanNote = (transactionNote || 'Expedition Advance').trim();

  let upiUrl = `upi://pay?pa=${encodeURIComponent(cleanUpi)}&pn=${encodeURIComponent(cleanName)}&tn=${encodeURIComponent(cleanNote)}&cu=INR`;
  if (amount && Number(amount) > 0) {
    upiUrl += `&am=${encodeURIComponent(Number(amount).toFixed(2))}`;
  }

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(upiUrl)}`;

  return {
    upiUrl,
    qrImageUrl,
    cleanUpi,
    cleanName
  };
}

/**
 * Dispatches a test diagnostic verification email through Hostinger SMTP Relay
 */
export async function sendHostingerDiagnosticPing(recipientEmail) {
  if (!recipientEmail || !recipientEmail.includes('@')) {
    return { success: false, error: 'Please enter a valid test recipient email address.' };
  }

  try {
    const testHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #1E3B2B; border-radius: 16px; background-color: #0E1512; color: #F1F5F9;">
        <div style="color: #34D399; font-size: 11px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase;">Olixora Alpine Operations</div>
        <h2 style="color: #FFFFFF; font-size: 20px; margin: 8px 0 12px 0;">SMTP Edge Relay: Diagnostics Passed</h2>
        <p style="color: #94A3B8; font-size: 13px; line-height: 1.6;">
          This is an official automated test ping dispatched from your Olixora CRM Organization Hub via <strong>smtp.hostinger.com:465</strong>.
        </p>
        <div style="background-color: #131D18; border: 1px solid #1F3328; border-radius: 8px; padding: 12px; font-size: 11px; color: #CBD5E1; margin: 16px 0;">
          <div><strong>Relay Host:</strong> smtp.hostinger.com (Port 465 SSL)</div>
          <div><strong>Sender:</strong> bookings@olixoratravels.com</div>
          <div><strong>Timestamp:</strong> ${new Date().toISOString()}</div>
        </div>
        <div style="font-size: 10px; color: #64748B;">Plan Less, Explore More. • © ${new Date().getFullYear()} Olixora</div>
      </div>
    `;

    const { data, error } = await supabase.functions.invoke('send-booking-invoice', {
      body: {
        to: recipientEmail.trim(),
        subject: '✓ Olixora Hostinger SMTP Diagnostics Test Passed',
        htmlBody: testHtml,
        plainText: 'Olixora SMTP Relay Diagnostics Passed. Hostinger SMTP is active and operating normally.'
      }
    });

    if (error) throw error;
    if (data && data.success) {
      return { success: true, message: `Test email successfully dispatched to ${recipientEmail} via Hostinger SMTP.` };
    } else if (data && data.error) {
      throw new Error(data.error);
    }
    return { success: true, message: `Dispatched test email to ${recipientEmail}.` };
  } catch (err) {
    return {
      success: false,
      error: err.message || 'SMTP diagnostic ping failed. Please verify Hostinger credentials in Supabase Edge Secrets.'
    };
  }
}
