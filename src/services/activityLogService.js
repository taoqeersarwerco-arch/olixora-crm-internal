import { supabase } from './supabase.js';

const LOGBOOK_STORAGE_KEY = 'olixora_crm_activity_logbook_v1';
const MAX_LOCAL_LOGS = 2000;

export const LOG_CATEGORIES = [
  { id: 'all', label: 'All activity' },
  { id: 'traveler', label: 'Travelers' },
  { id: 'invoice', label: 'Invoices' },
  { id: 'email', label: 'Emails & Vouchers' },
  { id: 'experience', label: 'Experiences' },
  { id: 'campaign', label: 'Campaigns' },
];

export const ACTION_META = {
  TRAVELER_CREATED: { label: 'Traveler Added', category: 'traveler', tone: 'success' },
  TRAVELER_UPDATED: { label: 'Traveler Updated', category: 'traveler', tone: 'neutral' },
  STATUS_CHANGED: { label: 'Status Changed', category: 'traveler', tone: 'accent' },
  TRAVELER_DELETED: { label: 'Traveler Deleted', category: 'traveler', tone: 'danger' },
  INVOICE_GENERATED: { label: 'Invoice Generated', category: 'invoice', tone: 'accent' },
  INVOICE_SAVED: { label: 'Invoice Saved', category: 'invoice', tone: 'success' },
  VOUCHER_EMAILED: { label: 'Voucher Emailed', category: 'email', tone: 'success' },
  CAMPAIGN_SENT: { label: 'Campaign Dispatched', category: 'campaign', tone: 'accent' },
  EXPERIENCE_CREATED: { label: 'Experience Created', category: 'experience', tone: 'success' },
  EXPERIENCE_UPDATED: { label: 'Experience Updated', category: 'experience', tone: 'neutral' },
  EXPERIENCE_DELETED: { label: 'Experience Deleted', category: 'experience', tone: 'danger' },
};

function readLocalLogs() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOGBOOK_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function appendLocalLog(entry) {
  if (typeof window === 'undefined') return;
  try {
    const existing = readLocalLogs();
    const deduped = [entry, ...existing.filter((item) => item.id !== entry.id)];
    window.localStorage.setItem(
      LOGBOOK_STORAGE_KEY,
      JSON.stringify(deduped.slice(0, MAX_LOCAL_LOGS))
    );
  } catch {
    // Never block primary CRM workflow on storage quota
  }
}

async function resolveActorEmail() {
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.user?.email || 'operator@olixora.local';
  } catch {
    return 'operator@olixora.local';
  }
}

/**
 * Append-only audit logger. Never updates or deletes existing records.
 * Persists immediately to localStorage and inserts into Supabase `crm_activity_logs` when available.
 */
export async function logActivity({
  action,
  category,
  entityType = 'record',
  entityId = null,
  entityName = '',
  invoiceNumber = '',
  recipientEmail = '',
  summary = '',
  metadata = {},
} = {}) {
  const meta = ACTION_META[action] || { label: action || 'CRM Action', category: category || 'traveler', tone: 'neutral' };
  const actorEmail = await resolveActorEmail();
  const createdAt = new Date().toISOString();
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const entry = {
    id,
    action: action || 'CRM_ACTION',
    category: category || meta.category,
    entity_type: entityType,
    entity_id: entityId ? String(entityId) : null,
    entity_name: entityName || '',
    invoice_number: invoiceNumber || '',
    recipient_email: recipientEmail || '',
    actor_email: actorEmail,
    summary: summary || meta.label,
    metadata: metadata && typeof metadata === 'object' ? metadata : {},
    created_at: createdAt,
    sync_status: 'local',
  };

  appendLocalLog(entry);

  try {
    const { error } = await supabase.from('crm_activity_logs').insert([
      {
        id: entry.id,
        action: entry.action,
        category: entry.category,
        entity_type: entry.entity_type,
        entity_id: entry.entity_id,
        entity_name: entry.entity_name,
        invoice_number: entry.invoice_number,
        recipient_email: entry.recipient_email,
        actor_email: entry.actor_email,
        summary: entry.summary,
        metadata: entry.metadata,
        created_at: entry.created_at,
      },
    ]);
    if (!error) {
      entry.sync_status = 'cloud';
      appendLocalLog(entry);
    }
  } catch {
    // Keep local append-only record if table/network is unavailable
  }

  return entry;
}

/**
 * Read-only logbook fetcher. Merges Supabase `crm_activity_logs` with local append-only cache.
 * Exposes NO update or delete APIs so logbook history cannot be written off.
 */
export async function getActivityLogs({ limit = 500 } = {}) {
  const localLogs = readLocalLogs();
  let cloudLogs = [];
  let cloudSynced = false;
  let cloudError = null;

  try {
    const { data, error } = await supabase
      .from('crm_activity_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      cloudError = error.message;
    } else if (Array.isArray(data)) {
      cloudSynced = true;
      cloudLogs = data.map((row) => ({ ...row, sync_status: 'cloud' }));
    }
  } catch (err) {
    cloudError = err?.message || 'Unable to reach cloud logbook table.';
  }

  const byId = new Map();
  for (const row of cloudLogs) {
    if (row?.id) byId.set(row.id, row);
  }
  for (const row of localLogs) {
    if (row?.id && !byId.has(row.id)) {
      byId.set(row.id, row);
    }
  }

  const merged = Array.from(byId.values()).sort(
    (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
  );

  return {
    logs: merged.slice(0, limit),
    cloudSynced,
    cloudError,
  };
}
