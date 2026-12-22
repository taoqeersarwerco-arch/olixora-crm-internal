import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollText,
  RefreshCw,
  Check,
  Search,
  Download,
  Lock,
  Mail,
  FileText,
  Users,
  Compass,
  Send,
  ShieldCheck,
  PhoneCall,
  AlertTriangle,
  History,
  PenLine,
} from 'lucide-react';
import { TextInput } from '@astryxdesign/core/TextInput';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import ResponsiveActionButton, { MobileActionBar } from '../components/ResponsiveActionButton';
import OlixoraSelect from '../components/OlixoraSelect';
import PostCallNotesModal from '../components/PostCallNotesModal';
import { getActivityLogs, LOG_CATEGORIES, ACTION_META } from '../services/activityLogService';
import { getCallLogbook, getCallNoteRevisions, formatDuration } from '../services/dialerService';

function getCategoryIcon(category) {
  switch (category) {
    case 'email':
      return Mail;
    case 'invoice':
      return FileText;
    case 'traveler':
      return Users;
    case 'experience':
      return Compass;
    case 'campaign':
      return Send;
    default:
      return ScrollText;
  }
}

function getToneClasses(tone) {
  if (tone === 'danger') {
    return 'bg-[#FFEBE5] text-[#C9340E] border-[#FF4A1C]/35';
  }
  if (tone === 'accent') {
    return 'bg-[#E6EFEA] text-[#1D3B2C] border-[#1D3B2C]/25';
  }
  if (tone === 'success') {
    return 'bg-[#1D3B2C] text-[#F7F4EE] border-[#1D3B2C]';
  }
  return 'bg-[#E9E4DA] text-[#1D3B2C] border-[#D4CEC2]';
}

function formatTimestamp(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export default function Logbook() {
  const [activeTab, setActiveTab] = useState('calls');
  const [logs, setLogs] = useState([]);
  const [calls, setCalls] = useState([]);
  const [callsError, setCallsError] = useState(null);
  const [noteModalCall, setNoteModalCall] = useState(null);
  const [revisionsByCall, setRevisionsByCall] = useState({});
  const [expandedRevisions, setExpandedRevisions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [cloudError, setCloudError] = useState(null);
  const [category, setCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadLogs = async () => {
    setLoading(true);
    const [actRes, callRes] = await Promise.allSettled([
      getActivityLogs({ limit: 500 }),
      getCallLogbook({ limit: 250 }),
    ]);

    if (actRes.status === 'fulfilled') {
      setLogs(actRes.value.logs || []);
      setCloudSynced(Boolean(actRes.value.cloudSynced));
      setCloudError(actRes.value.cloudError || null);
    }

    if (callRes.status === 'fulfilled') {
      setCalls(callRes.value || []);
      setCallsError(null);
    } else {
      setCalls([]);
      setCallsError(callRes.reason?.message || 'Call Logbook table not deployed yet.');
    }
    setLoading(false);
  };

  const toggleRevisions = async (callId) => {
    if (expandedRevisions === callId) {
      setExpandedRevisions(null);
      return;
    }
    setExpandedRevisions(callId);
    if (!revisionsByCall[callId]) {
      try {
        const list = await getCallNoteRevisions(callId);
        setRevisionsByCall((prev) => ({ ...prev, [callId]: list }));
      } catch {
        setRevisionsByCall((prev) => ({ ...prev, [callId]: [] }));
      }
    }
  };

  const filteredCalls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return calls.filter((c) => {
      if (activeTab === 'pending' && c.notes_status !== 'pending') return false;
      if (activeTab === 'blocked' && c.attempt_status !== 'blocked_denied') return false;
      if (activeTab === 'calls' && c.attempt_status === 'blocked_denied') return false;
      if (!q) return true;
      return (
        String(c.customer_name || '').toLowerCase().includes(q) ||
        String(c.call_code || '').toLowerCase().includes(q) ||
        String(c.lead_code || '').toLowerCase().includes(q) ||
        String(c.caller_name || '').toLowerCase().includes(q) ||
        String(c.trip_name || '').toLowerCase().includes(q) ||
        String(c.note_summary || '').toLowerCase().includes(q)
      );
    });
  }, [calls, activeTab, searchQuery]);

  const pendingCallsCount = useMemo(() => calls.filter((c) => c.notes_status === 'pending').length, [calls]);
  const blockedCallsCount = useMemo(() => calls.filter((c) => c.attempt_status === 'blocked_denied').length, [calls]);

  useEffect(() => {
    loadLogs();
  }, []);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (logs || []).filter((row) => {
      if (category !== 'all' && row.category !== category) return false;
      if (!q) return true;
      return (
        String(row.summary || '').toLowerCase().includes(q) ||
        String(row.entity_name || '').toLowerCase().includes(q) ||
        String(row.invoice_number || '').toLowerCase().includes(q) ||
        String(row.recipient_email || '').toLowerCase().includes(q) ||
        String(row.actor_email || '').toLowerCase().includes(q) ||
        String(row.action || '').toLowerCase().includes(q)
      );
    });
  }, [logs, category, searchQuery]);

  const handleExportCsv = () => {
    const headers = ['Timestamp', 'Action', 'Category', 'Entity', 'Invoice #', 'Recipient Email', 'Operator', 'Summary', 'Sync'];
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = filteredLogs.map((r) => [
      r.created_at,
      r.action,
      r.category,
      r.entity_name,
      r.invoice_number,
      r.recipient_email,
      r.actor_email,
      r.summary,
      r.sync_status || 'local',
    ]);
    const csv = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `olixora-activity-logbook-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6 max-w-[1400px] mx-auto pb-24 lg:pb-12 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#1D3B2C] tracking-tight">
              CRM Activity Logbook
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E6EFEA] text-[#1D3B2C] border border-[#1D3B2C]/20">
              <Lock size={11} />
              <span>Read-only · Append-only</span>
            </span>
          </div>
          <p className="text-xs text-[#4E5D55] mt-1 font-normal">
            Permanent audit trail of travelers created, invoices generated, email vouchers dispatched, and deletions.
          </p>
        </div>

        <MobileActionBar>
          <ResponsiveActionButton
            label="Refresh"
            mobileIconOnly
            variant="secondary"
            size="md"
            isLoading={loading}
            icon={<RefreshCw size={17} />}
            activeIcon={<Check size={17} />}
            tooltip="Refresh activity logbook"
            onClick={loadLogs}
          />
          <ResponsiveActionButton
            label="Export Audit CSV"
            mobileLabel="Export"
            variant="primary"
            size="md"
            icon={<Download size={17} />}
            activeIcon={<Check size={17} />}
            tooltip="Export read-only audit logbook to CSV"
            onClick={handleExportCsv}
          />
        </MobileActionBar>
      </div>

      {/* Segmented Audit Tabs */}
      <div className="flex flex-wrap p-1 rounded-xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs gap-1 self-start">
        <button
          type="button"
          onClick={() => setActiveTab('calls')}
          className={`tab-pill px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'calls' ? 'bg-[#1D3B2C] text-[#F7F4EE]' : 'text-[#4E5D55] hover:text-[#1D3B2C]'
          }`}
        >
          <PhoneCall size={13} />
          <span>Calls &amp; Notes ({calls.filter((c) => c.attempt_status !== 'blocked_denied').length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('pending')}
          className={`tab-pill px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'pending' ? 'bg-[#FF4A1C] text-[#F7F4EE]' : 'text-[#9A3412] hover:bg-[#FFEBE5]'
          }`}
        >
          <AlertTriangle size={13} />
          <span>Notes Pending ({pendingCallsCount})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('blocked')}
          className={`tab-pill px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'blocked' ? 'bg-[#1D3B2C] text-[#F7F4EE]' : 'text-[#4E5D55] hover:text-[#1D3B2C]'
          }`}
        >
          <Lock size={13} />
          <span>Blocked ({blockedCallsCount})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('activity')}
          className={`tab-pill px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'activity' ? 'bg-[#1D3B2C] text-[#F7F4EE]' : 'text-[#4E5D55] hover:text-[#1D3B2C]'
          }`}
        >
          <ScrollText size={13} />
          <span>CRM Activity ({logs.length})</span>
        </button>
      </div>

      {/* Sync status banner */}
      <div className="px-4 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#D4CEC2] text-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[#4E5D55]">
          <ShieldCheck size={15} className="text-[#1D3B2C] shrink-0" />
          <span>
            {cloudSynced
              ? 'Synced with cloud `crm_activity_logs` + immutable local browser trail.'
              : 'Recording in immutable local browser audit trail (run `supabase/add_activity_logbook.sql` in Supabase for cross-device cloud sync).'}
          </span>
        </div>
        {cloudError && !cloudSynced && (
          <span className="text-[11px] font-mono text-[#7A857E] truncate max-w-full">
            {cloudError}
          </span>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-xs font-semibold text-[#1D3B2C]">
          Showing {filteredLogs.length} immutable {filteredLogs.length === 1 ? 'entry' : 'entries'}
        </span>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto min-w-0">
          <div className="flex-1 min-w-[170px] sm:flex-none sm:w-72">
            <TextInput
              type="search"
              label="Search logbook"
              isLabelHidden
              size="sm"
              hasClear
              startIcon={<Search size={14} />}
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search traveler, invoice #, email..."
              width="100%"
            />
          </div>

          <div className="w-[175px] sm:w-[200px] shrink-0">
            <OlixoraSelect
              label="Filter activity category"
              value={category}
              onChange={setCategory}
              size="sm"
              options={LOG_CATEGORIES.map((c) => ({ value: c.id, label: c.label }))}
            />
          </div>
        </div>
      </div>

      {/* Calls & Notes Ledger OR Legacy Activity Ledger */}
      {activeTab !== 'activity' ? (
        <div key={activeTab} className="bg-[#FFFFFF] border border-[#D4CEC2] rounded-2xl shadow-2xs overflow-hidden animate-tab-enter">
          {callsError ? (
            <div className="p-6 text-xs text-[#9A3412] bg-[#FFEBE5]/60">
              {callsError} — Run <code>003_consent_dialer_calls.sql</code> (and optionally <code>003_staging_seed_calls_demo.sql</code>) in staging SQL Editor.
            </div>
          ) : loading && calls.length === 0 ? (
            <div className="py-12 px-4 text-center text-xs text-[#4E5D55]">Loading verified call history...</div>
          ) : filteredCalls.length === 0 ? (
            <div className="py-10 px-4">
              <EmptyState
                isCompact
                title={activeTab === 'pending' ? 'Zero missing call notes' : 'No call records yet'}
                description="Server-verified Exotel calls, immutable durations, and mandatory salesperson notes appear here."
              />
            </div>
          ) : (
            <div className="divide-y divide-[#D4CEC2]/70">
              {filteredCalls.map((call) => {
                const isPending = call.notes_status === 'pending';
                const isBlocked = call.attempt_status === 'blocked_denied';
                const revs = revisionsByCall[call.id] || [];
                return (
                  <div key={call.id} className="p-4 sm:p-5 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#1D3B2C]">{call.customer_name}</span>
                        <span className="text-[11px] font-mono text-[#7A857E]">{call.call_code} · {call.lead_code}</span>
                        <span className="text-[11px] font-mono text-[#4E5D55]">{call.phone_masked}</span>
                        {isBlocked ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFEBE5] text-[#C9340E] border border-[#FF4A1C]/35">
                            Blocked · Denied
                          </span>
                        ) : isPending ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFEBE5] text-[#C9340E] border border-[#FF4A1C]/40">
                            Notes Pending
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E6EFEA] text-[#1D3B2C] border border-[#1D3B2C]/25">
                            {call.disposition?.replace('_', ' ') || 'Submitted'}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-[#7A857E] font-mono">
                        {formatTimestamp(call.started_at || call.created_at)}
                      </span>
                    </div>

                    <div className="text-xs text-[#4E5D55] flex flex-wrap gap-x-4 gap-y-1">
                      <span>Caller: <strong className="text-[#1D3B2C]">{call.caller_name || '—'}</strong></span>
                      {call.owner_at_call_name && call.owner_at_call_name !== call.current_owner_name && (
                        <span>Owner then: <strong>{call.owner_at_call_name}</strong> → Now: <strong>{call.current_owner_name || 'Unassigned'}</strong></span>
                      )}
                      <span>Trip: <strong>{call.trip_name || 'TBD'}</strong></span>
                      {!isBlocked && (
                        <span>
                          Connected: <strong className="font-mono text-[#1D3B2C]">{formatDuration(call.connected_duration_sec || 0)}</strong>{' '}
                          <span className="text-[#7A857E]">(Total {formatDuration(call.total_duration_sec || 0)})</span>
                        </span>
                      )}
                      <span>Status: <strong className="font-mono">{call.attempt_status}</strong></span>
                    </div>

                    {isBlocked && call.block_reason && (
                      <p className="text-xs text-[#9A3412] bg-[#FFEBE5]/60 rounded-xl px-3 py-2">
                        {call.block_reason}
                      </p>
                    )}

                    {!isBlocked && call.note_summary && (
                      <div className="rounded-xl bg-[#F7F4EE] border border-[#D4CEC2]/80 px-3.5 py-2.5 text-xs text-[#1D3B2C] space-y-1">
                        <p>{call.note_summary}</p>
                        <p className="text-[11px] text-[#4E5D55]">
                          <strong>Next action:</strong> {call.next_action}
                        </p>
                      </div>
                    )}

                    {!isBlocked && (
                      <div className="flex items-center gap-2 pt-0.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setNoteModalCall(call)}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                            isPending ? 'btn-primary' : 'btn-secondary'
                          }`}
                        >
                          <PenLine size={12} />
                          <span>{isPending ? 'Write Mandatory Note' : 'Edit Note (Adds Revision)'}</span>
                        </button>
                        {call.note_id && (
                          <button
                            type="button"
                            onClick={() => toggleRevisions(call.id)}
                            className="btn-secondary px-3 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <History size={12} />
                            <span>{expandedRevisions === call.id ? 'Hide Revisions' : 'View Revisions'}</span>
                          </button>
                        )}
                      </div>
                    )}

                    {expandedRevisions === call.id && (
                      <div className="rounded-xl border border-[#D4CEC2] bg-[#FFFFFF] p-3 text-[11px] space-y-1.5">
                        {revs.length === 0 ? (
                          <p className="text-[#7A857E]">No revision records loaded.</p>
                        ) : (
                          revs.map((rev) => (
                            <div key={rev.id} className="border-b border-[#D4CEC2]/50 last:border-b-0 pb-1.5 last:pb-0">
                              <span className="font-mono text-[#7A857E]">{formatTimestamp(rev.edited_at)}</span> ·{' '}
                              <strong className="text-[#1D3B2C]">{rev.editor?.first_name || rev.editor?.email || 'Staff'}</strong> —{' '}
                              <span>{rev.reason}</span>
                              {rev.new_payload?.summary && (
                                <p className="text-[#4E5D55] mt-0.5">“{rev.new_payload.summary}”</p>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <PostCallNotesModal
            callRecord={noteModalCall}
            isOpen={Boolean(noteModalCall)}
            onClose={() => setNoteModalCall(null)}
            onSaved={loadLogs}
          />
        </div>
      ) : (
      <div key={category} className="bg-[#FFFFFF] border border-[#D4CEC2] rounded-2xl shadow-2xs overflow-hidden animate-tab-enter">
        {loading && logs.length === 0 ? (
          <div className="py-12 px-4 text-center text-xs text-[#4E5D55]">
            Loading immutable audit logbook...
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="py-10 px-4">
            <EmptyState
              isCompact
              title="No logged actions yet"
              description="Major CRM actions (adding travelers, generating invoices, emailing vouchers, editing routes, and deletions) will appear here permanently."
            />
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="sm:hidden divide-y divide-[#D4CEC2]/70">
              {filteredLogs.map((row) => {
                const meta = ACTION_META[row.action] || { label: row.action, tone: 'neutral' };
                const Icon = getCategoryIcon(row.category);
                return (
                  <div key={row.id} className="p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getToneClasses(meta.tone)}`}>
                        <Icon size={11} />
                        <span>{meta.label}</span>
                      </span>
                      <span className="text-[10.5px] font-mono text-[#7A857E]">
                        {formatTimestamp(row.created_at)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#1D3B2C] leading-snug">
                      {row.summary}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#4E5D55]">
                      {row.invoice_number && (
                        <span className="font-mono font-semibold text-[#1D3B2C]">#{row.invoice_number}</span>
                      )}
                      {row.recipient_email && (
                        <span className="truncate max-w-full">To: {row.recipient_email}</span>
                      )}
                      <span className="text-[#7A857E]">By: {row.actor_email || 'Operator'}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#E9E4DA] border-b border-[#D4CEC2] text-[11px] font-semibold text-[#4E5D55]">
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Summary &amp; Details</th>
                    <th className="py-3 px-4">Invoice / Recipient</th>
                    <th className="py-3 px-4">Operator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4CEC2]/70">
                  {filteredLogs.map((row) => {
                    const meta = ACTION_META[row.action] || { label: row.action, tone: 'neutral' };
                    const Icon = getCategoryIcon(row.category);
                    return (
                      <tr key={row.id} className="hover:bg-[#E9E4DA]/45 transition-colors">
                        <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-[#4E5D55]">
                          {formatTimestamp(row.created_at)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${getToneClasses(meta.tone)}`}>
                            <Icon size={12} />
                            <span>{meta.label}</span>
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#1D3B2C] font-medium">
                          {row.summary}
                        </td>
                        <td className="py-3 px-4 text-[11px] text-[#4E5D55]">
                          {row.invoice_number && (
                            <span className="font-mono font-semibold text-[#1D3B2C] block">#{row.invoice_number}</span>
                          )}
                          {row.recipient_email && (
                            <span className="text-[#4E5D55] block truncate max-w-[220px]">{row.recipient_email}</span>
                          )}
                          {!row.invoice_number && !row.recipient_email && '—'}
                        </td>
                        <td className="py-3 px-4 text-[11px] text-[#4E5D55] whitespace-nowrap">
                          {row.actor_email || 'Operator'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
      )}
    </div>
  );
}
