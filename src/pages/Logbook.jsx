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
} from 'lucide-react';
import { TextInput } from '@astryxdesign/core/TextInput';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import ResponsiveActionButton, { MobileActionBar } from '../components/ResponsiveActionButton';
import OlixoraSelect from '../components/OlixoraSelect';
import { getActivityLogs, LOG_CATEGORIES, ACTION_META } from '../services/activityLogService';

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
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [cloudError, setCloudError] = useState(null);
  const [category, setCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadLogs = async () => {
    setLoading(true);
    const res = await getActivityLogs({ limit: 500 });
    setLogs(res.logs || []);
    setCloudSynced(Boolean(res.cloudSynced));
    setCloudError(res.cloudError || null);
    setLoading(false);
  };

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

      {/* Read-only Ledger */}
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
    </div>
  );
}
