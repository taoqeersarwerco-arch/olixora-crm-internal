import { supabase } from './supabase.js';

export const ENQUIRY_STATUS_OPTIONS = [
  { value: 'new', label: 'New', group: 'open' },
  { value: 'contacted', label: 'Contacted', group: 'open' },
  { value: 'interested', label: 'Said Yes / Interested', group: 'yes' },
  { value: 'booking_pending', label: 'Booking Pending', group: 'yes' },
  { value: 'converted', label: 'Confirmed Booking', group: 'paid' },
  { value: 'paid', label: 'Paid', group: 'paid' },
  { value: 'lost', label: 'Lost', group: 'closed' },
  { value: 'needs_review', label: 'Needs Review', group: 'open' },
];

export const CALL_PERMISSION_META = {
  pending: { label: 'Call Pending', tone: 'warning', canCall: false, hint: 'Waiting for customer opt-in via WhatsApp' },
  granted: { label: 'Call Approved', tone: 'success', canCall: true, hint: 'Verified single-callback permission active' },
  scheduled: { label: 'Callback Scheduled', tone: 'accent', canCall: true, hint: 'Authorized during agreed time window' },
  denied: { label: 'WhatsApp Only', tone: 'danger', canCall: false, hint: 'Customer declined phone calls' },
  revoked: { label: 'STOP CALLS', tone: 'danger', canCall: false, hint: 'Permission withdrawn — strictly blocked' },
  expired: { label: 'Permission Expired', tone: 'neutral', canCall: false, hint: 'Fresh opt-in required before calling again' },
  dnc: { label: 'Do Not Call', tone: 'danger', canCall: false, hint: 'Global suppression list active' },
  needs_review: { label: 'Review Reply', tone: 'warning', canCall: false, hint: 'Ambiguous reply — calls frozen pending review' },
};

export async function getEnquiriesDirectory({ assignedOnly = false, memberId = null, limit = 300 } = {}) {
  let query = supabase
    .from('enquiries_directory_view')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (assignedOnly && memberId) {
    query = query.eq('assigned_to', memberId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function getFollowUpTasks({ assignedOnly = false, memberId = null, limit = 200 } = {}) {
  let query = supabase
    .from('follow_up_tasks')
    .select('*, enquiries:enquiry_id(id, lead_code, status, campaign_name, trip_id, current_call_permission, customers:customer_id(name))')
    .order('due_at', { ascending: true })
    .limit(limit);

  if (assignedOnly && memberId) {
    query = query.eq('assigned_to', memberId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function updateEnquiryStatus(enquiryId, status, extra = {}) {
  const payload = {
    status,
    updated_at: new Date().toISOString(),
    ...extra,
  };
  if (status !== 'new' && !payload.first_response_at && extra.markResponded) {
    payload.first_response_at = new Date().toISOString();
    delete payload.markResponded;
  } else {
    delete payload.markResponded;
  }

  const { data, error } = await supabase
    .from('enquiries')
    .update(payload)
    .eq('id', enquiryId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function reassignEnquiry(enquiryId, memberId) {
  const { data, error } = await supabase
    .from('enquiries')
    .update({
      assigned_to: memberId || null,
      assigned_at: memberId ? new Date().toISOString() : null,
      assignment_reason: memberId ? 'manual' : 'unassigned',
      updated_at: new Date().toISOString(),
    })
    .eq('id', enquiryId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function createFollowUpTask({ enquiryId, assignedTo, title, channel = 'whatsapp', dueAt }) {
  const { data, error } = await supabase
    .from('follow_up_tasks')
    .insert([
      {
        enquiry_id: enquiryId,
        assigned_to: assignedTo || null,
        title: String(title || '').trim(),
        channel,
        due_at: dueAt,
        status: 'open',
      },
    ])
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function completeFollowUpTask(taskId) {
  const { data, error } = await supabase
    .from('follow_up_tasks')
    .update({
      status: 'completed',
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/**
 * Requests raw phone number via scoped RPC (`get_enquiry_contact_phone`).
 * Server enforces `assigned_only` vs `masked_only` and blocks cross-rep reads.
 */
export async function revealEnquiryPhone(enquiryId) {
  const { data, error } = await supabase.rpc('get_enquiry_contact_phone', {
    p_enquiry_id: enquiryId,
  });
  if (error) throw error;
  return data;
}

export async function getWhatsAppNumberOwners() {
  const { data, error } = await supabase
    .from('whatsapp_number_owners')
    .select('*, team_members:owner_member_id(id, first_name, last_name, email, app_role, is_active)')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function getSalesTeamRoster() {
  const { data, error } = await supabase
    .from('team_members')
    .select('id, email, first_name, last_name, app_role, display_title, is_active, accepts_leads')
    .eq('is_active', true)
    .order('first_name', { ascending: true });
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export function computeSalesKpis(enquiries = [], tasks = []) {
  const totalLeads = enquiries.length;
  const handled = enquiries.filter((e) => e.status !== 'new').length;
  const untouched = enquiries.filter((e) => e.status === 'new').length;
  const saidYes = enquiries.filter((e) => ['interested', 'booking_pending', 'converted', 'paid'].includes(e.status)).length;
  const paid = enquiries.filter((e) => e.status === 'paid' || (e.status === 'converted' && Number(e.customer_amount_paid || 0) > 0)).length;
  const callPermitted = enquiries.filter((e) => ['granted', 'scheduled'].includes(e.current_call_permission)).length;
  const blockedDnc = enquiries.filter((e) => ['denied', 'revoked', 'dnc'].includes(e.current_call_permission)).length;

  const now = Date.now();
  const openTasks = (tasks || []).filter((t) => t.status === 'open');
  const overdueTasks = openTasks.filter((t) => new Date(t.due_at).getTime() < now);

  return {
    totalLeads,
    handled,
    untouched,
    callsMade: 0, // Connected to `call_attempts` in Phase 4
    saidYes,
    paid,
    callPermitted,
    blockedDnc,
    openTasksCount: openTasks.length,
    overdueTasksCount: overdueTasks.length,
  };
}
