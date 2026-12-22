import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  RefreshCw,
  Eye,
  AlertCircle,
  Clock,
  CheckCircle2,
  MessageSquare,
  UserCheck,
  Smartphone,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { TextInput } from '@astryxdesign/core/TextInput';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { useAuth } from '../AuthContext';
import { useDialog } from '../Store';
import OlixoraSelect from '../components/OlixoraSelect';
import CallPermissionBadge from '../components/CallPermissionBadge';
import DialerButton from '../components/DialerButton';
import PostCallNotesModal from '../components/PostCallNotesModal';
import {
  ENQUIRY_STATUS_OPTIONS,
  getEnquiriesDirectory,
  getFollowUpTasks,
  getSalesTeamRoster,
  getWhatsAppNumberOwners,
  updateEnquiryStatus,
  reassignEnquiry,
  revealEnquiryPhone,
  completeFollowUpTask,
} from '../services/enquiriesService';
import {
  getSystemFlags,
  setDialingEnabled,
  requestCallPermissionPrompt,
} from '../services/dialerService';

function formatTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function getStatusPillClass(status) {
  if (status === 'paid' || status === 'converted') return 'bg-[#1D3B2C] text-[#F7F4EE] border-[#1D3B2C]';
  if (status === 'interested' || status === 'booking_pending') return 'bg-[#E6EFEA] text-[#1D3B2C] border-[#1D3B2C]/30';
  if (status === 'new' || status === 'needs_review') return 'bg-[#FFEBE5] text-[#C9340E] border-[#FF4A1C]/35';
  if (status === 'lost') return 'bg-[#E9E4DA] text-[#7A857E] border-[#D4CEC2]';
  return 'bg-[#F7F4EE] text-[#1D3B2C] border-[#D4CEC2]';
}

export default function EnquiriesHub({ mode = 'leads' }) {
  const { member, isManagerOrAdmin, isSuperAdmin } = useAuth();
  const { showAlert } = useDialog();

  const [activeTab, setActiveTab] = useState(mode === 'follow-ups' ? 'follow-ups' : 'leads');
  const [enquiries, setEnquiries] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [roster, setRoster] = useState([]);
  const [waNumbers, setWaNumbers] = useState([]);
  const [systemFlags, setSystemFlags] = useState({ dialing_enabled: false });
  const [revealedPhones, setRevealedPhones] = useState({});
  const [promptingId, setPromptingId] = useState(null);
  const [activeCallNote, setActiveCallNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [permissionFilter, setPermissionFilter] = useState('all');

  useEffect(() => {
    setActiveTab(mode === 'follow-ups' ? 'follow-ups' : 'leads');
  }, [mode]);

  const loadAll = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const assignedOnly = !isManagerOrAdmin;

      const [enqRes, taskRes, rosterRes, waRes, flagsRes] = await Promise.allSettled([
        getEnquiriesDirectory({ assignedOnly, memberId: member?.id }),
        getFollowUpTasks({ assignedOnly, memberId: member?.id }),
        isManagerOrAdmin ? getSalesTeamRoster() : Promise.resolve([]),
        isManagerOrAdmin ? getWhatsAppNumberOwners() : Promise.resolve([]),
        getSystemFlags(),
      ]);

      if (enqRes.status === 'fulfilled') setEnquiries(enqRes.value);
      else setLoadError(enqRes.reason?.message || 'Unable to load enquiries.');

      if (taskRes.status === 'fulfilled') setTasks(taskRes.value);
      if (rosterRes.status === 'fulfilled') setRoster(rosterRes.value);
      if (waRes.status === 'fulfilled') setWaNumbers(waRes.value);
      if (flagsRes.status === 'fulfilled') setSystemFlags(flagsRes.value);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [member?.id, isManagerOrAdmin]);

  const filteredEnquiries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (permissionFilter !== 'all' && e.current_call_permission !== permissionFilter) return false;
      if (!q) return true;
      return (
        String(e.customer_name || '').toLowerCase().includes(q) ||
        String(e.lead_code || '').toLowerCase().includes(q) ||
        String(e.trip_name || '').toLowerCase().includes(q) ||
        String(e.campaign_name || '').toLowerCase().includes(q) ||
        String(e.assigned_name || '').toLowerCase().includes(q)
      );
    });
  }, [enquiries, searchQuery, statusFilter, permissionFilter]);

  const handleStatusChange = async (enquiryId, newStatus) => {
    try {
      await updateEnquiryStatus(enquiryId, newStatus, { markResponded: newStatus !== 'new' });
      setEnquiries((prev) => prev.map((e) => (e.id === enquiryId ? { ...e, status: newStatus } : e)));
      showAlert('Status Updated', `Enquiry moved to "${newStatus.replace('_', ' ')}".`, 'success');
    } catch (err) {
      showAlert('Update Failed', err?.message || 'Could not update enquiry status.', 'error');
    }
  };

  const handleReassign = async (enquiryId, memberId) => {
    try {
      await reassignEnquiry(enquiryId, memberId);
      const target = roster.find((m) => m.id === memberId);
      setEnquiries((prev) =>
        prev.map((e) =>
          e.id === enquiryId
            ? {
                ...e,
                assigned_to: memberId || null,
                assigned_name: target ? `${target.first_name || ''} ${target.last_name || ''}`.trim() : 'Unassigned',
                assignment_reason: memberId ? 'manual' : 'unassigned',
              }
            : e
        )
      );
      showAlert('Lead Reassigned', target ? `Assigned to ${target.first_name || target.email}.` : 'Moved to Unassigned.', 'success');
    } catch (err) {
      showAlert('Reassign Failed', err?.message || 'Could not reassign lead.', 'error');
    }
  };

  const handleRevealPhone = async (enquiryId) => {
    try {
      const res = await revealEnquiryPhone(enquiryId);
      if (res?.allowed && res?.phone) {
        setRevealedPhones((prev) => ({ ...prev, [enquiryId]: res.phone }));
      } else {
        showAlert('Number Restricted', res?.reason || 'Phone number is masked by organization policy.', 'info');
      }
    } catch (err) {
      showAlert('Lookup Failed', err?.message || 'Could not retrieve contact phone.', 'error');
    }
  };

  const handleAskConsent = async (enquiry) => {
    setPromptingId(enquiry.id);
    try {
      const res = await requestCallPermissionPrompt(enquiry.id);
      showAlert('Opt-In Prompt Recorded', res?.message || 'Callback permission prompt dispatched.', 'success');
    } catch (err) {
      showAlert('Consent Prompt Blocked', err?.message || 'Could not send consent prompt.', 'error');
    } finally {
      setPromptingId(null);
    }
  };

  const handleToggleKillSwitch = async () => {
    const next = !systemFlags.dialing_enabled;
    try {
      const updated = await setDialingEnabled(next);
      setSystemFlags(updated);
      showAlert(
        next ? 'Dialler Enabled' : 'Emergency Stop Active',
        next ? 'Authorized calls may now be placed.' : 'All outbound calls are immediately blocked.',
        next ? 'info' : 'success'
      );
    } catch (err) {
      showAlert('Permission Denied', err?.message || 'Only Super Admin can enable calling.', 'error');
    }
  };

  const handleCallStarted = (res, enquiry) => {
    setActiveCallNote({
      id: res.callId,
      callCode: res.callCode,
      customer_name: enquiry.customer_name,
      attempt_status: res.dryRun ? 'completed (dry run)' : 'ringing_agent',
      connected_duration_sec: 0,
    });
    loadAll();
  };

  const handleCompleteTask = async (taskId) => {
    try {
      await completeFollowUpTask(taskId);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: 'completed' } : t)));
    } catch (err) {
      showAlert('Update Failed', err?.message || 'Could not complete task.', 'error');
    }
  };

  const title = isManagerOrAdmin
    ? activeTab === 'follow-ups'
      ? 'Team Follow-ups'
      : 'Lead Inventory'
    : activeTab === 'follow-ups'
      ? 'My Follow-ups'
      : 'My Leads';

  return (
    <div className="space-y-5 animate-tab-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#FF4A1C]">
            {isManagerOrAdmin ? 'Sales Desk' : 'Assigned Queue'}
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#1D3B2C] tracking-tight mt-0.5">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-[#4E5D55] mt-1">
            {isManagerOrAdmin
              ? 'Multi-enquiry tracking across every WhatsApp Business number — repeat travelers stay visible.'
              : 'Every WhatsApp enquiry assigned to you, with permission-guarded calling and notes.'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isManagerOrAdmin && (
            <button
              type="button"
              onClick={handleToggleKillSwitch}
              disabled={!isSuperAdmin && !systemFlags.dialing_enabled}
              className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                systemFlags.dialing_enabled
                  ? 'bg-[#FFEBE5] text-[#C9340E] border-[#FF4A1C]/40'
                  : 'bg-[#FFFFFF] text-[#1D3B2C] border-[#D4CEC2]'
              }`}
              title={systemFlags.dialing_enabled ? 'Click to STOP all outbound calling immediately' : 'Global dialler kill-switch is OFF'}
            >
              <ShieldAlert size={14} />
              <span>{systemFlags.dialing_enabled ? 'Dialler: ON (Stop)' : 'Dialler: OFF'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={loadAll}
            className="btn-secondary px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="inline-flex p-1 rounded-xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('leads')}
          className={`tab-pill px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'leads' ? 'bg-[#1D3B2C] text-[#F7F4EE]' : 'text-[#4E5D55] hover:text-[#1D3B2C]'
          }`}
        >
          <MessageSquare size={13} />
          <span>{isManagerOrAdmin ? 'All Enquiries' : 'My Leads'} ({enquiries.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('follow-ups')}
          className={`tab-pill px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'follow-ups' ? 'bg-[#1D3B2C] text-[#F7F4EE]' : 'text-[#4E5D55] hover:text-[#1D3B2C]'
          }`}
        >
          <Clock size={13} />
          <span>Follow-ups ({tasks.filter((t) => t.status === 'open').length})</span>
        </button>
      </div>

      {loadError && (
        <div className="rounded-2xl border border-[#FF4A1C]/40 bg-[#FFEBE5] p-4 flex items-start gap-2.5 text-xs text-[#9A3412]">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Database migration needed</p>
            <p className="mt-0.5">{loadError} — Run <code>002_enquiries_wa_routing.sql</code> &amp; <code>003_consent_dialer_calls.sql</code> in staging SQL Editor.</p>
          </div>
        </div>
      )}

      {/* Admin WA Number Routing Strip */}
      {isManagerOrAdmin && activeTab === 'leads' && waNumbers.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {waNumbers.map((wa) => (
            <div key={wa.id} className="p-3.5 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#E6EFEA] text-[#1D3B2C] flex items-center justify-center shrink-0">
                  <Smartphone size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1D3B2C] truncate">{wa.display_label}</p>
                  <p className="text-[11px] font-mono text-[#7A857E]">{wa.display_number_masked}</p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-[#1D3B2C] bg-[#F7F4EE] border border-[#D4CEC2] px-2 py-0.5 rounded-full shrink-0">
                {wa.team_members ? wa.team_members.first_name || wa.team_members.email : 'Shared Queue'}
              </span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'leads' ? (
        <div key="leads-panel" className="space-y-3 animate-tab-enter">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
            <div className="flex-1 max-w-sm">
              <TextInput
                label=""
                placeholder="Search name, OLX-LD code, trip, campaign..."
                value={searchQuery}
                onChange={setSearchQuery}
                startIcon={<Search size={15} />}
              />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="w-[165px]">
                <OlixoraSelect
                  label="Status"
                  value={statusFilter}
                  onChange={setStatusFilter}
                  size="sm"
                  options={[
                    { value: 'all', label: 'All statuses' },
                    ...ENQUIRY_STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
                  ]}
                />
              </div>
              <div className="w-[175px]">
                <OlixoraSelect
                  label="Call permission"
                  value={permissionFilter}
                  onChange={setPermissionFilter}
                  size="sm"
                  options={[
                    { value: 'all', label: 'All permissions' },
                    { value: 'pending', label: 'Call Pending' },
                    { value: 'granted', label: 'Call Approved' },
                    { value: 'denied', label: 'WhatsApp Only' },
                    { value: 'revoked', label: 'STOP CALLS' },
                    { value: 'expired', label: 'Expired' },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Directory */}
          <div className="bg-[#FFFFFF] border border-[#D4CEC2] rounded-2xl shadow-sm overflow-hidden">
            {loading && enquiries.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#4E5D55]">Loading enquiries...</div>
            ) : filteredEnquiries.length === 0 ? (
              <div className="py-10 px-4">
                <EmptyState
                  isCompact
                  title="No enquiries match"
                  description="New WhatsApp Business leads will appear here automatically once connected."
                />
              </div>
            ) : (
              <>
                {/* Mobile Cards */}
                <div className="sm:hidden divide-y divide-[#D4CEC2]/70">
                  {filteredEnquiries.map((row) => (
                    <div key={row.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#1D3B2C] truncate">{row.customer_name}</p>
                          <p className="text-[11px] font-mono text-[#7A857E]">
                            {row.lead_code} · {formatTime(row.created_at)}
                          </p>
                        </div>
                        <CallPermissionBadge status={row.current_call_permission} />
                      </div>
                      <p className="text-xs text-[#4E5D55]">
                        <strong>{row.trip_name || 'Trip TBD'}</strong> · {row.campaign_name || 'WhatsApp (unattributed)'}
                      </p>
                      {row.notes_summary && (
                        <p className="text-xs text-[#4E5D55] bg-[#F7F4EE] border border-[#D4CEC2]/80 rounded-xl px-3 py-2">
                          {row.notes_summary}
                        </p>
                      )}
                      <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                        <button
                          type="button"
                          onClick={() => handleRevealPhone(row.id)}
                          className="btn-secondary px-2.5 py-1.5 text-[11px] font-mono font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye size={12} />
                          <span>{revealedPhones[row.id] || row.phone_masked}</span>
                        </button>
                        <div className="flex items-center gap-1.5">
                          {!['denied', 'revoked', 'dnc', 'granted', 'scheduled'].includes(row.current_call_permission) && (
                            <button
                              type="button"
                              disabled={promptingId === row.id}
                              onClick={() => handleAskConsent(row)}
                              className="btn-secondary px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Send size={11} />
                              <span>Ask Opt-In</span>
                            </button>
                          )}
                          <DialerButton
                            enquiry={row}
                            dialingEnabled={systemFlags.dialing_enabled}
                            onCallStarted={handleCallStarted}
                            onBlocked={(msg) => showAlert('Call Blocked', msg, 'info')}
                            compact
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F7F4EE] border-b border-[#D4CEC2] text-[#4E5D55] uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Lead &amp; Customer</th>
                        <th className="px-4 py-3 font-semibold">Trip &amp; Attribution</th>
                        <th className="px-4 py-3 font-semibold">Owner / WA Line</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Call Permission</th>
                        <th className="px-4 py-3 font-semibold text-right">Contact &amp; Call</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D4CEC2]/70">
                      {filteredEnquiries.map((row) => (
                        <tr key={row.id} className="hover:bg-[#F7F4EE]/60 transition-colors">
                          <td className="px-4 py-3.5">
                            <div className="font-bold text-[#1D3B2C]">{row.customer_name}</div>
                            <div className="text-[11px] font-mono text-[#7A857E] flex items-center gap-1.5 mt-0.5">
                              <span>{row.lead_code}</span>
                              {row.customer_lifecycle_status === 'Past Traveler' && (
                                <span className="px-1.5 py-0.5 rounded bg-[#E6EFEA] text-[#1D3B2C] font-sans font-semibold text-[9.5px]">
                                  Repeat Traveler
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-[#1D3B2C]">{row.trip_name || 'Trip TBD'}</div>
                            <div className="text-[11px] text-[#4E5D55] mt-0.5">
                              {row.campaign_name || 'WhatsApp · unattributed'}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            {isManagerOrAdmin && roster.length > 0 ? (
                              <div className="w-[150px]">
                                <OlixoraSelect
                                  label=""
                                  value={row.assigned_to || ''}
                                  onChange={(val) => handleReassign(row.id, val)}
                                  size="sm"
                                  options={[
                                    { value: '', label: 'Unassigned' },
                                    ...roster.map((m) => ({
                                      value: m.id,
                                      label: `${m.first_name || ''} ${m.last_name || ''}`.trim() || m.email,
                                    })),
                                  ]}
                                />
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 font-medium text-[#1D3B2C]">
                                <UserCheck size={13} className="text-[#FF4A1C]" />
                                <span>{row.assigned_name || 'Unassigned'}</span>
                              </div>
                            )}
                            <div className="text-[10.5px] text-[#7A857E] mt-1">
                              {row.wa_number_label || row.assignment_reason}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10.5px] font-semibold mb-1.5 ${getStatusPillClass(row.status)}`}>
                              {ENQUIRY_STATUS_OPTIONS.find((o) => o.value === row.status)?.label || row.status}
                            </span>
                            <div className="w-[140px]">
                              <OlixoraSelect
                                label=""
                                value={row.status}
                                onChange={(val) => handleStatusChange(row.id, val)}
                                size="sm"
                                options={ENQUIRY_STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex flex-col items-start gap-1.5">
                              <CallPermissionBadge status={row.current_call_permission} showHint />
                              {!['denied', 'revoked', 'dnc', 'granted', 'scheduled'].includes(row.current_call_permission) && (
                                <button
                                  type="button"
                                  disabled={promptingId === row.id}
                                  onClick={() => handleAskConsent(row)}
                                  className="text-[10.5px] font-semibold text-[#1D3B2C] hover:text-[#FF4A1C] inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Send size={10} />
                                  <span>{promptingId === row.id ? 'Sending...' : 'Ask Call Permission'}</span>
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleRevealPhone(row.id)}
                                className="btn-secondary px-2.5 py-1.5 text-[11px] font-mono font-semibold inline-flex items-center gap-1 cursor-pointer"
                                title="View phone (assigned leads only)"
                              >
                                <Eye size={12} />
                                <span>{revealedPhones[row.id] || row.phone_masked}</span>
                              </button>
                              <DialerButton
                                enquiry={row}
                                dialingEnabled={systemFlags.dialing_enabled}
                                onCallStarted={handleCallStarted}
                                onBlocked={(msg) => showAlert('Call Blocked', msg, 'info')}
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div key="followups-panel" className="bg-[#FFFFFF] border border-[#D4CEC2] rounded-2xl shadow-sm overflow-hidden animate-tab-enter">
          {tasks.length === 0 ? (
            <div className="py-10 px-4">
              <EmptyState
                isCompact
                title="No follow-ups scheduled"
                description="Tasks for WhatsApp replies and consented callbacks appear here. Tasks never grant calling permission automatically."
              />
            </div>
          ) : (
            <div className="divide-y divide-[#D4CEC2]/70">
              {tasks.map((task) => {
                const isOverdue = task.status === 'open' && new Date(task.due_at).getTime() < Date.now();
                return (
                  <div key={task.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-[#1D3B2C]">{task.title}</span>
                        {task.status === 'completed' ? (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E6EFEA] text-[#1D3B2C]">
                            Completed
                          </span>
                        ) : isOverdue ? (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FFEBE5] text-[#C9340E]">
                            Overdue
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E9E4DA] text-[#1D3B2C]">
                            Open
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#4E5D55] mt-1">
                        {task.enquiries?.customers?.name || 'Lead'} · {task.enquiries?.lead_code || ''} · Due{' '}
                        {formatTime(task.due_at)} ·{' '}
                        <span className="font-mono">{task.channel}</span>
                      </p>
                    </div>
                    {task.status === 'open' && (
                      <button
                        type="button"
                        onClick={() => handleCompleteTask(task.id)}
                        className="btn-primary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                      >
                        <CheckCircle2 size={13} />
                        <span>Mark Done</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <PostCallNotesModal
        callRecord={activeCallNote}
        isOpen={Boolean(activeCallNote)}
        onClose={() => setActiveCallNote(null)}
        onSaved={() => {
          showAlert('Call Note Saved', 'Mandatory post-call report logged permanently.', 'success');
          loadAll();
        }}
      />
    </div>
  );
}
