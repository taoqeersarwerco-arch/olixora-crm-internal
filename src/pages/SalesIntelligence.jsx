import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  AlertTriangle,
  TrendingUp,
  Smartphone,
  RefreshCw,
  RotateCw,
  AlertCircle,
  CheckCircle2,
  PhoneCall,
} from 'lucide-react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { useAuth } from '../AuthContext';
import { useDialog } from '../Store';
import OlixoraSelect from '../components/OlixoraSelect';
import { formatDuration } from '../services/dialerService';
import { getSalesTeamRoster, getWhatsAppNumberOwners } from '../services/enquiriesService';
import {
  getRepPerformance,
  getSalesAlertExceptions,
  getCampaignRoi,
  updateCampaignSpend,
  updateWhatsAppNumberOwner,
  replayWebhookReceipt,
  runReconciliationSweep,
} from '../services/salesIntelligenceService';

export default function SalesIntelligence() {
  const navigate = useNavigate();
  const { isSuperAdmin } = useAuth();
  const { showAlert } = useDialog();

  const [activeTab, setActiveTab] = useState('team');
  const [reps, setReps] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [waNumbers, setWaNumbers] = useState([]);
  const [roster, setRoster] = useState([]);
  const [spendDrafts, setSpendDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [sweeping, setSweeping] = useState(false);

  const loadAll = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const [repRes, alertRes, campRes, waRes, rosterRes] = await Promise.allSettled([
        getRepPerformance(),
        getSalesAlertExceptions(),
        getCampaignRoi(),
        getWhatsAppNumberOwners(),
        getSalesTeamRoster(),
      ]);

      if (repRes.status === 'fulfilled') setReps(repRes.value);
      else setLoadError(repRes.reason?.message || 'Could not load sales intelligence views.');

      if (alertRes.status === 'fulfilled') setAlerts(alertRes.value);
      if (campRes.status === 'fulfilled') {
        setCampaigns(campRes.value);
        const drafts = {};
        campRes.value.forEach((c) => {
          drafts[c.ad_id] = String(c.ad_spend_total || 0);
        });
        setSpendDrafts(drafts);
      }
      if (waRes.status === 'fulfilled') setWaNumbers(waRes.value);
      if (rosterRes.status === 'fulfilled') setRoster(rosterRes.value);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const totals = useMemo(() => {
    return reps.reduce(
      (acc, r) => ({
        assigned: acc.assigned + Number(r.leads_assigned || 0),
        calls: acc.calls + Number(r.calls_placed || 0),
        connected: acc.connected + Number(r.calls_connected || 0),
        missingNotes: acc.missingNotes + Number(r.notes_missing || 0),
        paid: acc.paid + Number(r.paid_bookings || 0),
        revenue: acc.revenue + Number(r.paid_revenue || 0),
      }),
      { assigned: 0, calls: 0, connected: 0, missingNotes: 0, paid: 0, revenue: 0 }
    );
  }, [reps]);

  const handleSaveSpend = async (adId) => {
    if (adId === 'unattributed') return;
    try {
      await updateCampaignSpend(adId, spendDrafts[adId]);
      showAlert('Ad Spend Updated', 'Campaign ROI metrics recalculated.', 'success');
      loadAll();
    } catch (err) {
      showAlert('Update Failed', err?.message || 'Could not save ad spend.', 'error');
    }
  };

  const handleOwnerChange = async (waRowId, ownerId) => {
    try {
      await updateWhatsAppNumberOwner(waRowId, ownerId);
      showAlert('Routing Updated', 'Incoming WhatsApp leads on this line will route to the new owner.', 'success');
      loadAll();
    } catch (err) {
      showAlert('Permission Denied', err?.message || 'Only Super Admin can change WA line ownership.', 'error');
    }
  };

  const handleReplay = async (receiptId) => {
    try {
      await replayWebhookReceipt(receiptId);
      showAlert('Replay Dispatched', 'Webhook receipt queued for reprocessing.', 'success');
      loadAll();
    } catch (err) {
      showAlert('Replay Unavailable', err?.message || 'Deploy wa-queue-worker Edge Function to enable live replay.', 'info');
    }
  };

  const handleSweep = async () => {
    setSweeping(true);
    try {
      const res = await runReconciliationSweep();
      showAlert(
        'Reconciliation Complete',
        `Overdue flagged: ${res?.overdueMarked ?? 0} · Stalled webhooks: ${res?.stalledWebhooks ?? 0} · Calls reconciled: ${res?.reconciledCalls ?? 0}`,
        'success'
      );
      loadAll();
    } catch (err) {
      showAlert('Reconciliation Note', err?.message || 'Deploy reconcile-jobs Edge Function to enable automated sweeps.', 'info');
    } finally {
      setSweeping(false);
    }
  };

  return (
    <div className="space-y-5 animate-tab-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#FF4A1C]">
            Admin Sales Intelligence
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#1D3B2C] tracking-tight mt-0.5">
            Sales Dashboard &amp; Monitoring
          </h1>
          <p className="text-xs sm:text-sm text-[#4E5D55] mt-1">
            Click any metric or rep row to inspect the underlying enquiries, verified call records, and exceptions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={sweeping}
            onClick={handleSweep}
            className="btn-secondary px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCw size={14} className={sweeping ? 'animate-spin' : ''} />
            <span>Reconcile</span>
          </button>
          <button
            type="button"
            onClick={loadAll}
            className="btn-primary px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Top Executive KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="p-3.5 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-sm min-w-0">
          <span className="text-[11px] sm:text-xs font-medium text-[#4E5D55]">Assigned Leads</span>
          <h3 className="kpi-stat-number font-serif font-bold text-[#1D3B2C] mt-2">{totals.assigned}</h3>
        </div>
        <div className="p-3.5 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-sm min-w-0">
          <span className="text-[11px] sm:text-xs font-medium text-[#4E5D55]">Calls Placed</span>
          <h3 className="kpi-stat-number font-serif font-bold text-[#1D3B2C] mt-2">{totals.calls}</h3>
          <span className="text-[10.5px] text-[#7A857E]">{totals.connected} connected</span>
        </div>
        <button
          type="button"
          onClick={() => navigate('/logbook')}
          className="text-left p-3.5 sm:p-5 rounded-2xl bg-[#FFEBE5] border border-[#FF4A1C]/35 shadow-sm min-w-0 cursor-pointer"
        >
          <span className="text-[11px] sm:text-xs font-semibold text-[#9A3412]">Missing Notes</span>
          <h3 className="kpi-stat-number font-serif font-bold text-[#C9340E] mt-2">{totals.missingNotes}</h3>
          <span className="text-[10.5px] text-[#9A3412]">Click to audit →</span>
        </button>
        <div className="p-3.5 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-sm min-w-0">
          <span className="text-[11px] sm:text-xs font-medium text-[#4E5D55]">Paid Bookings</span>
          <h3 className="kpi-stat-number font-serif font-bold text-[#1D3B2C] mt-2">{totals.paid}</h3>
        </div>
        <div className="col-span-2 lg:col-span-1 p-3.5 sm:p-5 rounded-2xl bg-[#1D3B2C] border border-[#1D3B2C] shadow-sm min-w-0">
          <span className="text-[11px] sm:text-xs font-medium text-[#E9E4DA]/80">Attributed Revenue</span>
          <h3 className="kpi-stat-number font-serif font-bold text-[#F7F4EE] mt-2">
            ₹{totals.revenue.toLocaleString('en-IN')}
          </h3>
        </div>
      </div>

      {loadError && (
        <div className="rounded-2xl border border-[#FF4A1C]/40 bg-[#FFEBE5] p-4 flex items-start gap-2.5 text-xs text-[#9A3412]">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Reporting migration needed</p>
            <p className="mt-0.5">{loadError} — Run <code>004_reporting_alerts_roi.sql</code> in staging SQL Editor.</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap p-1 rounded-xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs gap-1 self-start">
        <button
          type="button"
          onClick={() => setActiveTab('team')}
          className={`tab-pill px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'team' ? 'bg-[#1D3B2C] text-[#F7F4EE]' : 'text-[#4E5D55] hover:text-[#1D3B2C]'
          }`}
        >
          <Users size={13} />
          <span>Team Performance</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('alerts')}
          className={`tab-pill px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'alerts' ? 'bg-[#FF4A1C] text-[#F7F4EE]' : 'text-[#9A3412] hover:bg-[#FFEBE5]'
          }`}
        >
          <AlertTriangle size={13} />
          <span>SLA Alerts ({alerts.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('roi')}
          className={`tab-pill px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'roi' ? 'bg-[#1D3B2C] text-[#F7F4EE]' : 'text-[#4E5D55] hover:text-[#1D3B2C]'
          }`}
        >
          <TrendingUp size={13} />
          <span>Campaign ROI</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('routing')}
          className={`tab-pill px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'routing' ? 'bg-[#1D3B2C] text-[#F7F4EE]' : 'text-[#4E5D55] hover:text-[#1D3B2C]'
          }`}
        >
          <Smartphone size={13} />
          <span>WA Number Routing</span>
        </button>
      </div>

      {/* Tab 1: Team Performance */}
      {activeTab === 'team' && (
        <div key="team" className="bg-[#FFFFFF] border border-[#D4CEC2] rounded-2xl shadow-sm overflow-hidden animate-tab-enter">
          {reps.length === 0 ? (
            <div className="p-8">
              <EmptyState isCompact title="No team stats yet" description="Assign enquiries and log calls to populate rep metrics." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F4EE] border-b border-[#D4CEC2] text-[#4E5D55] uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Salesperson</th>
                    <th className="px-3 py-3 font-semibold text-right">Assigned</th>
                    <th className="px-3 py-3 font-semibold text-right">Handled</th>
                    <th className="px-3 py-3 font-semibold text-right">Calls</th>
                    <th className="px-3 py-3 font-semibold text-right">Connected</th>
                    <th className="px-3 py-3 font-semibold text-right">Talk Time</th>
                    <th className="px-3 py-3 font-semibold text-right">Notes OK/Req</th>
                    <th className="px-3 py-3 font-semibold text-right">Missing</th>
                    <th className="px-3 py-3 font-semibold text-right">Overdue</th>
                    <th className="px-3 py-3 font-semibold text-right">Said Yes</th>
                    <th className="px-3 py-3 font-semibold text-right">Paid</th>
                    <th className="px-3 py-3 font-semibold text-right">Conv %</th>
                    <th className="px-4 py-3 font-semibold text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4CEC2]/70">
                  {reps.map((r) => {
                    const totalReq = Number(r.notes_submitted || 0) + Number(r.notes_missing || 0);
                    return (
                      <tr key={r.member_id} className="hover:bg-[#F7F4EE]/60 transition-colors">
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-[#1D3B2C]">{r.rep_name || r.email}</div>
                          <div className="text-[10.5px] text-[#7A857E]">{r.display_title} · {r.app_role}</div>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono font-semibold">
                          <button type="button" onClick={() => navigate('/leads')} className="hover:text-[#FF4A1C] cursor-pointer">{r.leads_assigned}</button>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono">{r.leads_handled}</td>
                        <td className="px-3 py-3.5 text-right font-mono">
                          <button type="button" onClick={() => navigate('/logbook')} className="hover:text-[#FF4A1C] cursor-pointer">{r.calls_placed}</button>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono">{r.calls_connected}</td>
                        <td className="px-3 py-3.5 text-right font-mono">{formatDuration(r.total_talk_sec)}</td>
                        <td className="px-3 py-3.5 text-right font-mono">{r.notes_submitted}/{totalReq}</td>
                        <td className="px-3 py-3.5 text-right font-mono font-bold">
                          <button
                            type="button"
                            onClick={() => navigate('/logbook')}
                            className={`cursor-pointer ${r.notes_missing > 0 ? 'text-[#C9340E]' : 'text-[#4E5D55]'}`}
                          >
                            {r.notes_missing}
                          </button>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono">
                          <button
                            type="button"
                            onClick={() => navigate('/follow-ups')}
                            className={`cursor-pointer ${r.overdue_follow_ups > 0 ? 'text-[#C9340E] font-bold' : 'text-[#4E5D55]'}`}
                          >
                            {r.overdue_follow_ups}
                          </button>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono">{r.said_yes}</td>
                        <td className="px-3 py-3.5 text-right font-mono font-bold text-[#1D3B2C]">{r.paid_bookings}</td>
                        <td className="px-3 py-3.5 text-right font-mono">{r.conversion_pct}%</td>
                        <td className="px-4 py-3.5 text-right font-mono font-bold text-[#1D3B2C]">
                          ₹{Number(r.paid_revenue || 0).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="px-4 py-2.5 bg-[#F7F4EE] border-t border-[#D4CEC2] text-[11px] text-[#4E5D55] flex items-center gap-2">
            <PhoneCall size={12} className="text-[#FF4A1C]" />
            <span>Blocked permission attempts are excluded from <strong>Calls</strong> and audited separately in Logbook → Blocked.</span>
          </div>
        </div>
      )}

      {/* Tab 2: SLA Alerts & Webhook Replay */}
      {activeTab === 'alerts' && (
        <div key="alerts" className="bg-[#FFFFFF] border border-[#D4CEC2] rounded-2xl shadow-sm overflow-hidden animate-tab-enter">
          {alerts.length === 0 ? (
            <div className="p-8">
              <EmptyState isCompact title="Zero active SLA exceptions" description="No untouched leads, missing call notes, overdue tasks, or failed webhooks right now." />
            </div>
          ) : (
            <div className="divide-y divide-[#D4CEC2]/70">
              {alerts.map((al) => (
                <div key={`${al.alert_type}-${al.entity_id}`} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          al.severity === 'critical'
                            ? 'bg-[#FFEBE5] text-[#C9340E] border border-[#FF4A1C]/40'
                            : 'bg-[#F7F4EE] text-[#9A3412] border border-[#FF4A1C]/25'
                        }`}
                      >
                        {al.alert_type.replace(/_/g, ' ')}
                      </span>
                      <span className="text-sm font-bold text-[#1D3B2C]">{al.title}</span>
                      <span className="text-[11px] font-mono text-[#7A857E]">{al.reference_code}</span>
                    </div>
                    <p className="text-xs text-[#4E5D55] mt-1">{al.detail}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {al.alert_type === 'webhook_exception' ? (
                      <button
                        type="button"
                        onClick={() => handleReplay(al.entity_id)}
                        className="btn-primary px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        Safe Replay
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigate(al.alert_type === 'missing_call_note' ? '/logbook' : al.alert_type === 'overdue_follow_up' ? '/follow-ups' : '/leads')}
                        className="btn-secondary px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        Inspect →
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Campaign ROI */}
      {activeTab === 'roi' && (
        <div key="roi" className="bg-[#FFFFFF] border border-[#D4CEC2] rounded-2xl shadow-sm overflow-hidden animate-tab-enter">
          {campaigns.length === 0 ? (
            <div className="p-8">
              <EmptyState isCompact title="No campaign data yet" description="Enquiries linked to Meta Click-to-WhatsApp ads appear here automatically." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F4EE] border-b border-[#D4CEC2] text-[#4E5D55] uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Campaign / Ad</th>
                    <th className="px-3 py-3 font-semibold">Trip</th>
                    <th className="px-3 py-3 font-semibold text-right">Leads</th>
                    <th className="px-3 py-3 font-semibold text-right">Said Yes</th>
                    <th className="px-3 py-3 font-semibold text-right">Paid</th>
                    <th className="px-3 py-3 font-semibold text-right">Revenue</th>
                    <th className="px-3 py-3 font-semibold text-right">Ad Spend (₹)</th>
                    <th className="px-3 py-3 font-semibold text-right">Cost / Lead</th>
                    <th className="px-4 py-3 font-semibold text-right">Cost / Booking</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4CEC2]/70">
                  {campaigns.map((c) => (
                    <tr key={c.ad_id}>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-[#1D3B2C]">{c.campaign_label}</div>
                        <div className="text-[10.5px] text-[#7A857E]">{c.ad_label} · <span className="font-mono">{c.ad_id}</span></div>
                      </td>
                      <td className="px-3 py-3.5 text-[#4E5D55]">{c.trip_name || '—'}</td>
                      <td className="px-3 py-3.5 text-right font-mono">{c.enquiries_count}</td>
                      <td className="px-3 py-3.5 text-right font-mono">{c.said_yes_count}</td>
                      <td className="px-3 py-3.5 text-right font-mono font-bold text-[#1D3B2C]">{c.paid_bookings}</td>
                      <td className="px-3 py-3.5 text-right font-mono font-bold text-[#1D3B2C]">
                        ₹{Number(c.attributed_revenue || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="px-3 py-3.5 text-right">
                        {c.ad_id === 'unattributed' ? (
                          <span className="text-[#7A857E]">—</span>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <input
                              type="number"
                              min="0"
                              value={spendDrafts[c.ad_id] ?? '0'}
                              onChange={(e) => setSpendDrafts((p) => ({ ...p, [c.ad_id]: e.target.value }))}
                              className="w-20 rounded-lg border border-[#D4CEC2] bg-[#F7F4EE]/60 px-2 py-1 text-right text-xs font-mono"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveSpend(c.ad_id)}
                              className="btn-secondary p-1 cursor-pointer"
                              title="Save ad spend"
                            >
                              <CheckCircle2 size={13} />
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono">₹{Number(c.cost_per_lead || 0).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold">₹{Number(c.cost_per_booking || 0).toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 4: WA Business Number -> Salesperson Routing */}
      {activeTab === 'routing' && (
        <div key="routing" className="bg-[#FFFFFF] border border-[#D4CEC2] rounded-2xl shadow-sm overflow-hidden animate-tab-enter">
          {waNumbers.length === 0 ? (
            <div className="p-8">
              <EmptyState isCompact title="No WhatsApp Business numbers mapped" description="Add each salesperson's Meta phone_number_id to auto-assign incoming ad leads directly to them." />
            </div>
          ) : (
            <div className="divide-y divide-[#D4CEC2]/70">
              {waNumbers.map((wa) => (
                <div key={wa.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#1D3B2C]">{wa.display_label}</p>
                    <p className="text-[11px] font-mono text-[#7A857E]">
                      {wa.display_number_masked} · ID: {wa.wa_phone_number_id} · Fallback: {wa.fallback_strategy}
                    </p>
                  </div>
                  <div className="w-[200px]">
                    <OlixoraSelect
                      label="Assigned Owner"
                      value={wa.owner_member_id || ''}
                      onChange={(val) => handleOwnerChange(wa.id, val)}
                      size="sm"
                      isDisabled={!isSuperAdmin}
                      options={[
                        { value: '', label: 'Shared Company Queue' },
                        ...roster.map((m) => ({
                          value: m.id,
                          label: `${m.first_name || ''} ${m.last_name || ''}`.trim() || m.email,
                        })),
                      ]}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
