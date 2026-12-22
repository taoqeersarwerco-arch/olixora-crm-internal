import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PhoneCall,
  RefreshCw,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  FileWarning,
} from 'lucide-react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { useAuth } from '../AuthContext';
import CallPermissionBadge from '../components/CallPermissionBadge';
import PostCallNotesModal from '../components/PostCallNotesModal';
import {
  getEnquiriesDirectory,
  getFollowUpTasks,
  completeFollowUpTask,
  computeSalesKpis,
} from '../services/enquiriesService';
import {
  getCallLogbook,
  summarizeCallMetrics,
  formatDuration,
} from '../services/dialerService';

function formatRelative(iso) {
  if (!iso) return '—';
  const diffMin = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export default function SalespersonDashboard() {
  const navigate = useNavigate();
  const { member, isManagerOrAdmin } = useAuth();
  const [enquiries, setEnquiries] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [calls, setCalls] = useState([]);
  const [noteModalCall, setNoteModalCall] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadWorkspace = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const [enqRes, taskRes, callRes] = await Promise.allSettled([
        getEnquiriesDirectory({ assignedOnly: !isManagerOrAdmin, memberId: member?.id }),
        getFollowUpTasks({ assignedOnly: !isManagerOrAdmin, memberId: member?.id }),
        getCallLogbook({ limit: 200 }),
      ]);

      if (enqRes.status === 'fulfilled') setEnquiries(enqRes.value);
      else setLoadError(enqRes.reason?.message || 'Unable to load assigned leads.');

      if (taskRes.status === 'fulfilled') setTasks(taskRes.value);
      if (callRes.status === 'fulfilled') setCalls(callRes.value);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [member?.id, isManagerOrAdmin]);

  const kpis = useMemo(() => computeSalesKpis(enquiries, tasks), [enquiries, tasks]);
  const callStats = useMemo(() => summarizeCallMetrics(calls), [calls]);
  const pendingNoteCalls = useMemo(() => calls.filter((c) => c.notes_status === 'pending'), [calls]);
  const untouchedLeads = useMemo(() => enquiries.filter((e) => e.status === 'new').slice(0, 5), [enquiries]);
  const openTasks = useMemo(() => tasks.filter((t) => t.status === 'open').slice(0, 5), [tasks]);

  const handleCompleteTask = async (taskId) => {
    try {
      await completeFollowUpTask(taskId);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: 'completed' } : t)));
    } catch (err) {
      setLoadError(err?.message || 'Could not update follow-up task.');
    }
  };

  const displayName = member?.first_name || member?.email?.split('@')[0] || 'Adviser';

  return (
    <div className="space-y-5 sm:space-y-6 animate-tab-enter">
      {/* Sticky Red Notes Pending Alert Banner */}
      {pendingNoteCalls.length > 0 && (
        <div className="rounded-2xl border border-[#FF4A1C]/50 bg-[#FFEBE5] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start sm:items-center gap-2.5 text-xs text-[#9A3412]">
            <FileWarning size={17} className="text-[#FF4A1C] shrink-0 mt-0.5 sm:mt-0" />
            <span>
              <strong>{pendingNoteCalls.length} Call {pendingNoteCalls.length === 1 ? 'Note' : 'Notes'} Pending:</strong>{' '}
              Complete your mandatory call report for{' '}
              <strong>{pendingNoteCalls[0].customer_name}</strong> ({pendingNoteCalls[0].call_code}).
            </span>
          </div>
          <button
            type="button"
            onClick={() => setNoteModalCall(pendingNoteCalls[0])}
            className="btn-primary px-3 py-1.5 text-xs font-semibold shrink-0 cursor-pointer"
          >
            Write Note Now
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#FF4A1C]">
            {isManagerOrAdmin ? 'Sales Desk Overview' : 'Salesperson Focus Mode'}
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#1D3B2C] tracking-tight mt-0.5">
            Welcome back, {displayName}.
          </h1>
          <p className="text-xs sm:text-sm text-[#4E5D55] mt-1">
            {isManagerOrAdmin
              ? 'Live funnel across assigned WhatsApp enquiries, verified calls, notes compliance, and follow-ups.'
              : 'Your assigned WhatsApp leads, call queue, conversions, and daily follow-ups.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadWorkspace}
            className="btn-secondary px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(isManagerOrAdmin ? '/leads' : '/my-leads')}
            className="btn-primary px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Open Leads</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Schema/Load Error Notice */}
      {loadError && (
        <div className="rounded-2xl border border-[#FF4A1C]/40 bg-[#FFEBE5] p-4 flex items-start gap-2.5 text-xs text-[#9A3412]">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Could not load Sales Desk data</p>
            <p className="mt-0.5 opacity-90">
              {loadError} — If testing on staging, make sure <code>002_enquiries_wa_routing.sql</code> &amp; <code>003_consent_dialer_calls.sql</code> have been executed.
            </p>
          </div>
        </div>
      )}

      {/* 5 Focused Sales Funnel KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="p-3.5 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-sm flex flex-col justify-between min-w-0 min-h-[96px]">
          <span className="text-[11px] sm:text-xs font-medium text-[#4E5D55]">
            {isManagerOrAdmin ? 'All Leads' : 'My Leads'}
          </span>
          <h3 className="kpi-stat-number font-serif font-bold text-[#1D3B2C] mt-2">{kpis.totalLeads}</h3>
          <span className="text-[10.5px] text-[#7A857E] mt-1.5">{kpis.untouched} awaiting first reply</span>
        </div>

        <div className="p-3.5 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-sm flex flex-col justify-between min-w-0 min-h-[96px]">
          <span className="text-[11px] sm:text-xs font-medium text-[#4E5D55]">Handled</span>
          <h3 className="kpi-stat-number font-serif font-bold text-[#1D3B2C] mt-2">{kpis.handled}</h3>
          <span className="text-[10.5px] text-[#7A857E] mt-1.5">
            {kpis.totalLeads > 0 ? Math.round((kpis.handled / kpis.totalLeads) * 100) : 0}% worked
          </span>
        </div>

        <div className="p-3.5 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-sm flex flex-col justify-between min-w-0 min-h-[96px]">
          <span className="text-[11px] sm:text-xs font-medium text-[#4E5D55]">Calls Made</span>
          <h3 className="kpi-stat-number font-serif font-bold text-[#1D3B2C] mt-2">{callStats.callsMade}</h3>
          <span className="text-[10.5px] text-[#7A857E] mt-1.5">
            {callStats.connectedCount} connected · {formatDuration(callStats.totalConnectedSec)}
          </span>
        </div>

        <div className="p-3.5 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-sm flex flex-col justify-between min-w-0 min-h-[96px]">
          <span className="text-[11px] sm:text-xs font-medium text-[#4E5D55]">Said Yes</span>
          <h3 className="kpi-stat-number font-serif font-bold text-[#1D3B2C] mt-2">{kpis.saidYes}</h3>
          <span className="text-[10.5px] text-[#7A857E] mt-1.5">Interested / booking pending</span>
        </div>

        <div className="col-span-2 lg:col-span-1 p-3.5 sm:p-5 rounded-2xl bg-[#1D3B2C] border border-[#1D3B2C] shadow-sm flex flex-col justify-between min-w-0 min-h-[96px]">
          <span className="text-[11px] sm:text-xs font-medium text-[#E9E4DA]/80">Paid</span>
          <h3 className="kpi-stat-number font-serif font-bold text-[#F7F4EE] mt-2">{kpis.paid}</h3>
          <span className="text-[10.5px] text-[#FF4A1C] font-semibold mt-1.5">
            {kpis.totalLeads > 0 ? Math.round((kpis.paid / kpis.totalLeads) * 100) : 0}% conversion
          </span>
        </div>
      </div>

      {/* Action Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Untouched Leads */}
        <div className="bg-[#FFFFFF] border border-[#D4CEC2] rounded-2xl shadow-sm overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#D4CEC2] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare size={16} className="text-[#FF4A1C]" />
              <h2 className="text-sm font-bold text-[#1D3B2C]">New / Untouched Leads</h2>
            </div>
            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#FFEBE5] text-[#FF4A1C]">
              {untouchedLeads.length}
            </span>
          </div>

          {loading ? (
            <div className="p-6 text-center text-xs text-[#4E5D55]">Loading leads...</div>
          ) : untouchedLeads.length === 0 ? (
            <div className="p-6">
              <EmptyState
                isCompact
                title="All caught up"
                description="No untouched leads waiting right now."
              />
            </div>
          ) : (
            <div className="divide-y divide-[#D4CEC2]/70">
              {untouchedLeads.map((lead) => (
                <button
                  key={lead.id}
                  type="button"
                  onClick={() => navigate(isManagerOrAdmin ? '/leads' : '/my-leads')}
                  className="w-full text-left px-4 py-3.5 hover:bg-[#F7F4EE] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-[#1D3B2C] truncate">{lead.customer_name}</span>
                      <span className="text-[10.5px] font-mono text-[#7A857E]">{lead.lead_code}</span>
                    </div>
                    <p className="text-xs text-[#4E5D55] truncate mt-0.5">
                      {lead.trip_name || 'Trip TBD'} · {lead.phone_masked} · {formatRelative(lead.created_at)}
                    </p>
                  </div>
                  <CallPermissionBadge status={lead.current_call_permission} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Due Follow-ups */}
        <div className="bg-[#FFFFFF] border border-[#D4CEC2] rounded-2xl shadow-sm overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#D4CEC2] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-[#FF4A1C]" />
              <h2 className="text-sm font-bold text-[#1D3B2C]">Follow-ups Due</h2>
            </div>
            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#E9E4DA] text-[#1D3B2C]">
              {kpis.overdueTasksCount > 0 ? `${kpis.overdueTasksCount} overdue` : `${openTasks.length} open`}
            </span>
          </div>

          {loading ? (
            <div className="p-6 text-center text-xs text-[#4E5D55]">Loading follow-ups...</div>
          ) : openTasks.length === 0 ? (
            <div className="p-6">
              <EmptyState
                isCompact
                title="No pending follow-ups"
                description="Scheduled WhatsApp follow-ups and consented callback reminders appear here."
              />
            </div>
          ) : (
            <div className="divide-y divide-[#D4CEC2]/70">
              {openTasks.map((task) => {
                const isOverdue = new Date(task.due_at).getTime() < Date.now();
                return (
                  <div key={task.id} className="px-4 py-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1D3B2C]">{task.title}</p>
                      <p className={`text-[11px] mt-0.5 ${isOverdue ? 'text-[#C9340E] font-semibold' : 'text-[#4E5D55]'}`}>
                        {task.enquiries?.customers?.name || 'Lead'} · {task.enquiries?.lead_code || ''} ·{' '}
                        {isOverdue ? 'Overdue' : new Date(task.due_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCompleteTask(task.id)}
                      className="btn-secondary px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <CheckCircle2 size={12} />
                      <span>Done</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer Status Strip */}
      <div className="rounded-2xl border border-[#D4CEC2] bg-[#F7F4EE] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#4E5D55]">
        <div className="flex items-center gap-2">
          <PhoneCall size={14} className="text-[#FF4A1C] shrink-0" />
          <span>
            <strong className="text-[#1D3B2C]">Verified Call Monitoring:</strong> Blocked attempts ({callStats.blockedCount}) stay separate from placed calls ({callStats.callsMade}).
          </span>
        </div>
        <button
          type="button"
          onClick={() => navigate('/logbook')}
          className="text-[11px] font-bold text-[#1D3B2C] hover:text-[#FF4A1C] cursor-pointer shrink-0"
        >
          Open Call Logbook →
        </button>
      </div>

      <PostCallNotesModal
        callRecord={noteModalCall}
        isOpen={Boolean(noteModalCall)}
        onClose={() => setNoteModalCall(null)}
        onSaved={loadWorkspace}
      />
    </div>
  );
}
