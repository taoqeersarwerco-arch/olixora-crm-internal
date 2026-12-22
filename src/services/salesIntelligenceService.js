import { supabase } from './supabase.js';

export async function getRepPerformance() {
  const { data, error } = await supabase
    .from('sales_rep_performance_view')
    .select('*');
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function getSalesAlertExceptions() {
  const { data, error } = await supabase
    .from('sales_alert_exceptions_view')
    .select('*')
    .order('detected_at', { ascending: true });
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function getCampaignRoi() {
  const { data, error } = await supabase
    .from('campaign_roi_view')
    .select('*');
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function updateCampaignSpend(adId, spendTotal) {
  const amount = Math.max(0, Number(spendTotal) || 0);
  const { data, error } = await supabase
    .from('ad_campaign_map')
    .update({ ad_spend_total: amount, updated_at: new Date().toISOString() })
    .eq('ad_id', adId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateWhatsAppNumberOwner(rowId, ownerMemberId) {
  const { data, error } = await supabase
    .from('whatsapp_number_owners')
    .update({
      owner_member_id: ownerMemberId || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', rowId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function replayWebhookReceipt(receiptId) {
  const { data, error } = await supabase.functions.invoke('wa-queue-worker', {
    body: { receiptId },
  });
  if (error) throw new Error(error.message || 'Replay request failed.');
  return data;
}

export async function runReconciliationSweep() {
  const { data, error } = await supabase.functions.invoke('reconcile-jobs', {
    body: {},
  });
  if (error) throw new Error(error.message || 'Reconciliation request failed.');
  return data;
}
