import { supabase } from './supabase.js';

export const DISPOSITION_OPTIONS = [
  { value: 'interested', label: 'Interested / Said Yes' },
  { value: 'proposal_requested', label: 'Proposal / Itinerary Requested' },
  { value: 'follow_up', label: 'Follow-up Needed' },
  { value: 'booking_pending', label: 'Booking Pending' },
  { value: 'callback_requested', label: 'Callback Requested' },
  { value: 'no_answer', label: 'No Answer' },
  { value: 'not_interested', label: 'Not Interested' },
  { value: 'wrong_number', label: 'Wrong Number' },
];

export const INTEREST_OPTIONS = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
  { value: 'none', label: 'None' },
];

export function formatDuration(seconds) {
  const s = Number(seconds);
  if (!Number.isFinite(s) || s < 0) return '00:00';
  const mins = Math.floor(s / 60);
  const rem = Math.floor(s % 60);
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx`.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export async function getSystemFlags() {
  const { data, error } = await supabase
    .from('system_flags')
    .select('*')
    .eq('id', 1)
    .maybeSingle();
  if (error) throw error;
  return data || { dialing_enabled: false, assigned_phone_visibility: 'assigned_only' };
}

export async function setDialingEnabled(enabled) {
  const { data, error } = await supabase
    .from('system_flags')
    .update({ dialing_enabled: Boolean(enabled), updated_at: new Date().toISOString() })
    .eq('id', 1)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function requestCallPermissionPrompt(enquiryId) {
  const { data, error } = await supabase.functions.invoke('wa-consent-prompt', {
    body: { enquiryId },
  });
  if (error) throw new Error(error.message || 'Failed to send callback permission prompt.');
  if (data && data.ok === false) throw new Error(data.error || 'Could not send consent prompt.');
  return data;
}

export async function dispatchAuthorizedCall(enquiryId, idempotencyKey = generateIdempotencyKey()) {
  const { data, error } = await supabase.functions.invoke('call-dispatch', {
    body: { enquiryId, idempotencyKey },
  });
  if (error) {
    return { ok: false, error: error.message || 'Failed to reach call dispatch service.' };
  }
  return data || { ok: false, error: 'Empty response from call dispatch.' };
}

export async function getCallLogbook({ notesFilter = 'all', limit = 200 } = {}) {
  let query = supabase
    .from('call_logbook_view')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (notesFilter === 'pending') {
    query = query.eq('notes_status', 'pending');
  } else if (notesFilter === 'blocked') {
    query = query.eq('attempt_status', 'blocked_denied');
  } else if (notesFilter === 'submitted') {
    query = query.eq('notes_status', 'submitted');
  }

  const { data, error } = await query;
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function submitCallNotePayload({
  callId,
  disposition,
  interestLevel = 'medium',
  summary,
  nextAction,
  objections = '',
  groupSize = null,
  preferredDate = null,
  budgetPerPax = null,
  reason = 'Submitted',
}) {
  const trimmedSummary = String(summary || '').trim();
  const trimmedNext = String(nextAction || '').trim();
  if (trimmedSummary.length < 5) {
    throw new Error('Please write at least 5 characters summarizing the call.');
  }
  if (trimmedNext.length < 3) {
    throw new Error('Please enter the next action or closing reason.');
  }

  const { data, error } = await supabase.rpc('submit_call_note', {
    p_call_id: callId,
    p_disposition: disposition,
    p_interest_level: interestLevel,
    p_summary: trimmedSummary,
    p_next_action: trimmedNext,
    p_objections: objections || null,
    p_group_size: groupSize ? Number(groupSize) : null,
    p_preferred_date: preferredDate || null,
    p_budget_per_pax: budgetPerPax ? Number(budgetPerPax) : null,
    p_reason: reason,
  });

  if (error) throw error;
  return data;
}

export async function getCallNoteRevisions(callId) {
  const { data, error } = await supabase
    .from('call_note_revisions')
    .select('*, editor:editor_member_id(first_name, last_name, email)')
    .eq('call_id', callId)
    .order('edited_at', { ascending: false });
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export function summarizeCallMetrics(calls = []) {
  const placed = calls.filter((c) => c.attempt_status !== 'blocked_denied');
  const blocked = calls.filter((c) => c.attempt_status === 'blocked_denied');
  const connected = placed.filter((c) => c.attempt_status === 'completed' && Number(c.connected_duration_sec || 0) > 0);
  const pendingNotes = placed.filter((c) => c.notes_status === 'pending');
  const totalConnectedSec = placed.reduce((sum, c) => sum + (Number(c.connected_duration_sec) || 0), 0);

  return {
    callsMade: placed.length,
    blockedCount: blocked.length,
    connectedCount: connected.length,
    pendingNotesCount: pendingNotes.length,
    totalConnectedSec,
  };
}
