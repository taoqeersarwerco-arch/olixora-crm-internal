import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, 
  Map, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowRight,
  Plus, 
  Check, 
  CheckCircle2, 
  ChevronDown, 
  Compass, 
  Clock, 
  FileText,
  AlertCircle,
  AlertTriangle,
  IndianRupee,
  Calendar,
  Download,
  RefreshCw
} from 'lucide-react';
import { getCustomersPaginated, getTripsPaginated, getWorkspaceExportDataWithMeta, updateCustomer } from '../services/api';
import {
  computeCollectedRevenue,
  computeMonthlySeries,
} from '../services/dashboardMetrics';
import { useDialog } from '../Store';
import { exportCustomersToCsv, exportInventorySummaryCsv } from '../services/exportService';
import RevenueLineChart from '../components/RevenueLineChart';
import ThreeMotionBackdrop from '../components/ThreeMotionBackdrop';
import ResponsiveActionButton, { MobileActionBar } from '../components/ResponsiveActionButton';
import { useScrollRevealGroup } from '../lib/motionEngine';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';

// Fluid 60fps Ease-Out Exponential Curve for Counters
function easeOutExpo(x) {
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

// Kinetic Animated Number Counter
function AnimatedNumber({ value = 0, duration = 900 }) {
  const [displayValue, setDisplayValue] = useState(0);
  const startRef = useRef(0);
  const frameRef = useRef(null);

  useEffect(() => {
    const startVal = startRef.current;
    const endVal = Number(value) || 0;
    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeOutExpo(progress);
      const current = Math.round(startVal + (endVal - startVal) * eased);
      
      setDisplayValue(current);

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(animate);
      } else {
        startRef.current = endVal;
        setDisplayValue(endVal);
      }
    };

    frameRef.current = requestAnimationFrame(animate);

    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [value, duration]);

  return <>{displayValue}</>;
}

export default function Dashboard() {
  const [customers, setCustomers] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [isPartialLoad, setIsPartialLoad] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [timeRange, setTimeRange] = useState('This month');
  const [isTimeDropdownOpen, setIsTimeDropdownOpen] = useState(false);
  const [chartTimeframe, setChartTimeframe] = useState('Past 6 months');
  const [chartMetric, setChartMetric] = useState('revenue'); // 'revenue' | 'bookings'
  const [isChartDropdownOpen, setIsChartDropdownOpen] = useState(false);

  // Persistent Checklist via localStorage (starts clean, user-managed)
  const [checklist, setChecklist] = useState(() => {
    try {
      const saved = localStorage.getItem('olixora_ops_checklist_v2');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const persistChecklist = (updated) => {
    setChecklist(updated);
    try {
      localStorage.setItem('olixora_ops_checklist_v2', JSON.stringify(updated));
    } catch {}
  };

  const handleToggleTask = (id) => {
    persistChecklist(checklist.map(t => t.id === id ? { ...t, done: !t.done } : t));
  };

  const handleAddTask = (e) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    const next = [
      { id: Date.now(), title: trimmed, meta: 'Added today', done: false },
      ...checklist
    ];
    persistChecklist(next);
    setNewTaskTitle('');
  };

  const handleDeleteTask = (id, e) => {
    e.stopPropagation();
    persistChecklist(checklist.filter(t => t.id !== id));
  };

  const { showAlert, showConfirm } = useDialog();
  const [settlementView, setSettlementView] = useState('due7'); // 'due7' | 'upcoming' | 'overdue' | 'checklist'
  const [settlingId, setSettlingId] = useState(null);

  const navigate = useNavigate();

  const loadStats = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setLoadError(null);
      const [customersRes, tripsRes] = await Promise.all([
        getCustomersPaginated(),
        getTripsPaginated()
      ]);
      setCustomers(Array.isArray(customersRes?.rows) ? customersRes.rows : []);
      setTrips(Array.isArray(tripsRes?.rows) ? tripsRes.rows : []);
      setIsPartialLoad(!customersRes?.isComplete || !tripsRes?.isComplete);
    } catch (err) {
      console.error("Error loading dashboard data", err);
      setLoadError(err?.message || 'Unable to load dashboard telemetry from Supabase.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  // Safe date parser without timezone distortion
  const parseDateOnly = (dateStr) => {
    if (!dateStr) return null;
    const str = String(dateStr).split('T')[0];
    const parts = str.split('-');
    if (parts.length === 3) {
      return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    }
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? null : d;
  };

  const formatDateShort = (d) => {
    if (!d) return '—';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  // Trips fast map
  const tripsMap = useMemo(() => {
    const map = {};
    (trips || []).forEach(t => {
      if (t?.id) map[t.id] = t.name;
    });
    return map;
  }, [trips]);

  // Derivation: Confirmed travelers with pending balances & calculated rendezvous due dates
  const confirmedTravelersWithBalance = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return (customers || [])
      .filter(c => {
        const s = String(c?.status || '').toLowerCase();
        return s.includes('confirm') || s.includes('book');
      })
      .map(c => {
        const total = parseFloat(String(c?.total_amount || 0).replace(/[^0-9.-]+/g, '')) || 0;
        const discount = parseFloat(String(c?.budget || 0).replace(/[^0-9.-]+/g, '')) || 0;
        const netTotal = Math.max(0, total - discount);
        const paid = parseFloat(String(c?.amount_paid || 0).replace(/[^0-9.-]+/g, '')) || 0;
        const balanceDue = Math.max(0, netTotal - paid);

        const dStr = c.travel_start_date || c.pickup_date || c.invoice_date;
        const dueDate = parseDateOnly(dStr);
        let diffDays = null;
        if (dueDate) {
          const dueMidnight = new Date(dueDate);
          dueMidnight.setHours(0, 0, 0, 0);
          diffDays = Math.round((dueMidnight - today) / (1000 * 60 * 60 * 24));
        }

        const tripName = tripsMap[c.interested_trip_id] || c.customized_trip_name || c.trip_name || 'Expedition';

        return {
          ...c,
          tripName,
          dueDate,
          dueDateFormatted: formatDateShort(dueDate),
          diffDays,
          netTotal,
          amountPaidNum: paid,
          balanceDue
        };
      })
      .filter(c => c.balanceDue > 0);
  }, [customers, tripsMap]);

  // Settlements due in next 7 days (diffDays >= 0 and <= 7)
  const settlementsDueIn7Days = useMemo(() => {
    return confirmedTravelersWithBalance
      .filter(c => c.diffDays !== null && c.diffDays >= 0 && c.diffDays <= 7)
      .sort((a, b) => (a.diffDays ?? 999) - (b.diffDays ?? 999));
  }, [confirmedTravelersWithBalance]);

  // All upcoming settlements from today forward
  const upcomingSettlements = useMemo(() => {
    return confirmedTravelersWithBalance
      .filter(c => c.diffDays !== null && c.diffDays >= 0)
      .sort((a, b) => (a.diffDays ?? 999) - (b.diffDays ?? 999));
  }, [confirmedTravelersWithBalance]);

  // Overdue settlements (past departure date but balance remains unpaid)
  const overdueSettlements = useMemo(() => {
    return confirmedTravelersWithBalance
      .filter(c => c.diffDays !== null && c.diffDays < 0)
      .sort((a, b) => (b.diffDays ?? -999) - (a.diffDays ?? -999));
  }, [confirmedTravelersWithBalance]);

  // Action: Settle Traveler balance on one tap
  const handleSettleTraveler = async (c) => {
    const confirmed = await showConfirm(
      'Confirm Balance Settlement',
      `Settle remaining balance of ₹${c.balanceDue.toLocaleString('en-IN')} for ${c.name} (${c.tripName})?\n\nThis will record full payment (₹${c.netTotal.toLocaleString('en-IN')}) and transition customer status to "Past Traveler".`,
      'Complete Settlement',
      false
    );
    if (!confirmed) return;

    try {
      setSettlingId(c.id);
      await updateCustomer(c.id, {
        amount_paid: c.netTotal,
        status: 'Past Traveler'
      });
      showAlert(
        'Settlement Completed',
        `Payment of ₹${c.balanceDue.toLocaleString('en-IN')} for ${c.name} recorded. Customer status updated to Past Traveler.`,
        'success'
      );
      await loadStats(true);
    } catch (err) {
      console.error('Settlement error:', err);
      showAlert('Settlement Failed', err.message || 'Could not update customer record.', 'error');
    } finally {
      setSettlingId(null);
    }
  };

  // Filter active customer pool based on selected timeRange
  const nowRef = new Date();
  const curMonth = nowRef.getMonth();
  const curYear = nowRef.getFullYear();
  const curQuarter = Math.floor(curMonth / 3);

  const activeCustomerPool = (customers || []).filter(c => {
    if (timeRange === 'All time') return true;
    const dateStr = c.created_at || c.invoice_date;
    if (!dateStr) return true;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return true;
    if (timeRange === 'This month') {
      return d.getMonth() === curMonth && d.getFullYear() === curYear;
    }
    if (timeRange === 'This quarter') {
      return Math.floor(d.getMonth() / 3) === curQuarter && d.getFullYear() === curYear;
    }
    if (timeRange === 'Year to Date') {
      return d.getFullYear() === curYear;
    }
    return true;
  });

  const displayCustomers = activeCustomerPool.length > 0 ? activeCustomerPool : (customers || []);
  const totalCustomers = displayCustomers.length;
  
  const leads = displayCustomers.filter(c => {
    const s = String(c?.status || '').toLowerCase();
    return s.includes('lead') || s.includes('talk') || s.includes('new');
  }).length;

  const confirmed = displayCustomers.filter(c => {
    const s = String(c?.status || '').toLowerCase();
    return s.includes('confirm') || s.includes('book');
  }).length;

  const pastTravelers = displayCustomers.filter(c => {
    const s = String(c?.status || '').toLowerCase();
    return s.includes('past') || s.includes('completed');
  }).length;

  const totalPax = displayCustomers.reduce((sum, c) => sum + (parseInt(c?.group_size) || 1), 0);

  const totalRevenue = computeCollectedRevenue(displayCustomers);

  const conversionRate = totalCustomers > 0 
    ? Math.round(((confirmed + pastTravelers) / totalCustomers) * 100) 
    : 100;

  // Live Monthly Revenue & Bookings Breakdown derived 100% from recorded payments & eligible booking statuses
  const monthlyRevenue = useMemo(() => {
    const monthsCount = chartTimeframe === 'Past 3 months' ? 3 : (chartTimeframe === 'Past 12 months' ? 12 : 6);
    return computeMonthlySeries(customers, monthsCount, parseDateOnly);
  }, [customers, chartTimeframe]);

  // Real Expeditions with calculated traveler occupancy & dates from the database
  const displayDepartures = (trips || []).slice(0, 5).map((trip) => {
    const matchedTravelers = (customers || []).filter(c => c.interested_trip_id === trip.id);
    const count = matchedTravelers.length;
    const capacity = count > 0 ? Math.max(count + 4, 16) : 16;
    const missingDocs = matchedTravelers.filter(c =>
      !c.invoice_number || (c.medical_flags && c.medical_flags.toLowerCase().includes('missing'))
    ).length;

    const startD = parseDateOnly(trip.campaign_start_date) ||
      matchedTravelers.map(c => parseDateOnly(c.travel_start_date)).filter(Boolean).sort((a, b) => a - b)[0] ||
      null;
    const endD = parseDateOnly(trip.campaign_end_date);
    const departureLabel = startD
      ? (endD ? `${formatDateShort(startD)} – ${formatDateShort(endD)}` : formatDateShort(startD))
      : `${trip.days || 6}D / ${trip.nights || 5}N · Dates TBC`;

    return {
      id: trip.id,
      name: trip.name,
      departure: departureLabel,
      travelers: `${count} / ${capacity}`,
      readiness: missingDocs > 0 ? `${missingDocs} docs missing` : 'Ready to go',
      type: missingDocs > 0 ? 'warning' : 'success'
    };
  });

  const handleExport = async () => {
    try {
      setExporting(true);
      const data = await getWorkspaceExportDataWithMeta();
      
      // 1. Export comprehensive Customer Directory Master (.csv)
      if (Array.isArray(data?.customers)) {
        exportCustomersToCsv(data.customers, data.trips || [], { 
          directoryScope: 'master-directory',
          filename: `olixora-customers-master-${new Date().toISOString().split('T')[0]}.csv` 
        });
      }

      // 2. Export Inventory & Capacity Overview (.csv)
      if (Array.isArray(data?.trips)) {
        exportInventorySummaryCsv(data.trips, data.customers || [], {
          filename: `olixora-inventory-master-${new Date().toISOString().split('T')[0]}.csv`
        });
      }

      // 3. Export Complete Workspace Developer JSON Backup (.json)
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `olixora-workspace-report-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);

      if (data.isPartial) {
        showAlert(
          'Partial Workspace Exported',
          `Exported available records, but some reads were incomplete (${data.errors.join('; ') || 'pagination limit reached'}). Do not treat totals as complete.`,
          'warning'
        );
      } else {
        showAlert('Workspace Exported', 'Master customer directory (.csv), expedition inventory (.csv), and workspace backup (.json) exported successfully.', 'success');
      }
    } catch (err) {
      showAlert("Export Error", "Failed to export: " + err.message, "error");
    } finally {
      setExporting(false);
    }
  };

  const openTasksCount = checklist.filter(t => !t.done).length;
  const dashboardRef = useRef(null);
  useScrollRevealGroup(dashboardRef, `${timeRange}-${settlementView}-${loading}`);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[460px] gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-[#FFEBE5] border-t-[#FF4A1C] animate-spin" />
        <p className="text-xs font-semibold text-[#4E5D55]">Connecting to live database telemetry...</p>
      </div>
    );
  }

  if (loadError && customers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[420px] gap-3 max-w-md mx-auto text-center p-6 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2]">
        <AlertCircle size={28} className="text-[#FF4A1C]" />
        <h2 className="text-lg font-bold text-[#1D3B2C]">Could not load dashboard telemetry</h2>
        <p className="text-xs text-[#4E5D55]">{loadError}</p>
        <Button label="Retry" variant="primary" size="sm" onClick={() => loadStats(false)} />
      </div>
    );
  }

  return (
    <div ref={dashboardRef} className="flex flex-col gap-6 max-w-[1400px] mx-auto pb-24 lg:pb-12 font-sans">
      {(loadError || isPartialLoad) && (
        <div className="px-4 py-2.5 rounded-xl bg-[#FFEBE5] border border-[#FF4A1C]/40 text-xs text-[#1D3B2C] flex items-center justify-between gap-3">
          <span>
            {loadError
              ? `Live refresh failed (${loadError}). Showing previously loaded data.`
              : 'Partial dataset loaded — pagination limit reached; totals may be incomplete.'}
          </span>
          <Button label="Retry" variant="secondary" size="sm" onClick={() => loadStats(false)} />
        </div>
      )}
      
      {/* ─── 1. HERO HEADER ROW (OPERATIONAL CONTEXT + 3D TOPOGRAPHIC BACKDROP) ─── */}
      <div className="relative rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] px-5 py-5 sm:px-6 sm:py-6 overflow-hidden shadow-2xs" data-motion-card>
        <ThreeMotionBackdrop className="absolute inset-0 opacity-85" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#1D3B2C] tracking-tight">
            Expedition Operations — {new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
          </h1>
          <p className="text-xs text-[#4E5D55] mt-1 font-normal">
            Live logistics status across {totalCustomers} travelers and {trips.length} active routes.
          </p>
        </div>

        <MobileActionBar>
          <ResponsiveActionButton
            label="Export"
            mobileIconOnly
            variant="secondary"
            size="md"
            isLoading={exporting}
            icon={<Download size={17} />}
            activeIcon={<Check size={17} />}
            tooltip="Export master workspace report (.csv & .json)"
            onClick={handleExport}
          />
          <ResponsiveActionButton
            label="New enquiry"
            mobileLabel="Enquiry"
            variant="primary"
            size="md"
            icon={<Plus size={18} />}
            tooltip="Add new expedition enquiry"
            onClick={() => navigate('/enquiries?new=true')}
          />
        </MobileActionBar>
        </div>
      </div>

      {/* ─── 2. SECTION SUB-HEADER & FILTER ROW ─── */}
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-serif font-bold text-[#1D3B2C] tracking-tight">
          Overview
        </h2>

        <div className="relative">
          <button
            type="button"
            onClick={() => setIsTimeDropdownOpen(!isTimeDropdownOpen)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#C4BDB0] text-xs font-semibold text-[#1D3B2C] cursor-pointer transition-colors shadow-2xs"
          >
            <span>{timeRange}</span>
            <ChevronDown size={15} className={`transition-transform duration-200 ${isTimeDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {isTimeDropdownOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setIsTimeDropdownOpen(false)} />
              <div className="absolute right-0 mt-1.5 w-40 bg-[#FFFFFF] border border-[#D4CEC2] rounded-xl shadow-lg p-1 z-20 text-xs animate-dropdown">
                {['This month', 'This quarter', 'Year to Date', 'All time'].map(opt => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setTimeRange(opt);
                      setIsTimeDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      timeRange === opt ? 'bg-[#E9E4DA] text-[#1D3B2C] font-semibold' : 'text-[#4E5D55] hover:bg-[#E9E4DA] hover:text-[#1D3B2C]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ─── 3. FOUR TOP KPI METRIC CARDS ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        
        {/* Card 1: Active Leads */}
        <div 
          onClick={() => navigate('/enquiries')}
          className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#C4BDB0] shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <span className="text-xs font-medium text-[#4E5D55]">Active leads</span>
          <div className="mt-2.5">
            <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#1D3B2C] tracking-tight tabular-nums leading-none">
              <AnimatedNumber value={leads} />
            </h3>
            <div className="text-[11px] text-[#7A857E] mt-2 font-medium truncate flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF4A1C] shrink-0" />
              <span>{leads > 0 ? `${leads} awaiting triage` : 'Queue cleared'}</span>
            </div>
          </div>
        </div>

        {/* Card 2: Confirmed Travelers */}
        <div 
          onClick={() => navigate('/confirmed')}
          className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#C4BDB0] shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <span className="text-xs font-medium text-[#4E5D55]">Confirmed bookings</span>
          <div className="mt-2.5">
            <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#1D3B2C] tracking-tight tabular-nums leading-none">
              <AnimatedNumber value={confirmed} />
            </h3>
            <div className="text-[11px] text-[#7A857E] mt-2 font-medium truncate flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF4A1C] shrink-0" />
              <span>{conversionRate}% conversion</span>
            </div>
          </div>
        </div>

        {/* Card 3: Total Booking Revenue (INR ₹) */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-sm flex flex-col justify-between">
          <span className="text-xs font-medium text-[#4E5D55]">Pipeline revenue</span>
          <div className="mt-2.5">
            <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#1D3B2C] tracking-tight tabular-nums leading-none">
              ₹{totalRevenue.toLocaleString('en-IN')}
            </h3>
            <div className="text-[11px] text-[#7A857E] mt-2 font-medium truncate">
              ₹{(totalRevenue / 100000).toFixed(2)} Lakhs gross collected
            </div>
          </div>
        </div>

        {/* Card 4: Pipeline Pax / Expeditions */}
        <div 
          onClick={() => navigate('/experiences')}
          className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#C4BDB0] shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <span className="text-xs font-medium text-[#4E5D55]">Travelers &amp; capacity</span>
          <div className="mt-2.5">
            <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#1D3B2C] tracking-tight tabular-nums leading-none">
              <AnimatedNumber value={totalPax} />
            </h3>
            <div className="text-[11px] text-[#7A857E] mt-2 font-medium truncate">
              {pastTravelers} past · {trips.length} active routes
            </div>
          </div>
        </div>

      </div>

      {/* ─── 4. MIDDLE SECTION: BOOKING PERFORMANCE LINE CHART & CONVERSION FUNNEL ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
        
        {/* Left: Booking Performance Smooth SVG Line Chart (65% width) */}
        <div className="lg:col-span-8 p-5 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-sm flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-serif font-bold text-[#1D3B2C]">Booking performance</h2>
              <p className="text-xs text-[#4E5D55] mt-0.5">
                {chartMetric === 'revenue'
                  ? 'Live revenue collected across recorded CRM transactions (₹)'
                  : 'Live booking volume across recorded CRM transactions'}
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              {/* Metric Switcher */}
              <div className="flex items-center bg-[#E9E4DA] p-0.5 rounded-xl border border-[#D4CEC2] text-[11px]">
                <button
                  type="button"
                  onClick={() => setChartMetric('revenue')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                    chartMetric === 'revenue' ? 'bg-[#1D3B2C] text-[#F7F4EE] shadow-2xs' : 'text-[#4E5D55] hover:text-[#1D3B2C]'
                  }`}
                >
                  Revenue (₹)
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric('bookings')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                    chartMetric === 'bookings' ? 'bg-[#1D3B2C] text-[#F7F4EE] shadow-2xs' : 'text-[#4E5D55] hover:text-[#1D3B2C]'
                  }`}
                >
                  Bookings
                </button>
              </div>

              {/* Timeframe Selector */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsChartDropdownOpen(!isChartDropdownOpen)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#D4CEC2] hover:border-[#C4BDB0] text-[11px] font-semibold text-[#1D3B2C] bg-[#FFFFFF] transition-colors cursor-pointer"
                >
                  <span>{chartTimeframe}</span>
                  <ChevronDown size={14} className={`transition-transform duration-200 ${isChartDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {isChartDropdownOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setIsChartDropdownOpen(false)} />
                    <div className="absolute right-0 mt-1.5 w-36 bg-[#FFFFFF] border border-[#D4CEC2] rounded-xl shadow-lg p-1 z-20 text-xs animate-dropdown">
                      {['Past 3 months', 'Past 6 months', 'Past 12 months'].map(opt => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setChartTimeframe(opt);
                            setIsChartDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                            chartTimeframe === opt ? 'bg-[#E9E4DA] text-[#1D3B2C] font-semibold' : 'text-[#4E5D55] hover:bg-[#E9E4DA] hover:text-[#1D3B2C]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Smooth Animated Coral Rocket SVG Line Chart */}
          <RevenueLineChart
            data={monthlyRevenue}
            metric={chartMetric}
            animationKey={chartTimeframe}
          />
        </div>

        {/* Right: Traveler Pipeline Breakdown */}
        <div className="lg:col-span-4 p-5 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-serif font-bold text-[#1D3B2C]">Traveler pipeline breakdown</h2>
            <p className="text-xs text-[#4E5D55] mt-0.5">Distribution across active workspace</p>
          </div>

          {/* Pipeline Funnel Bars (Coral Rocket Graph) */}
          <div className="flex flex-col gap-4 my-auto py-4">
            
            {/* Total Travelers in DB */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#4E5D55]">Total workspace records</span>
                <span className="font-bold text-[#1D3B2C] tabular-nums">{totalCustomers}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#FFEBE5] overflow-hidden">
                <div className="h-full bg-[#FF4A1C]/45 rounded-full w-full transition-all duration-500 ease-spring" />
              </div>
            </div>

            {/* Past Completed Journeys */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#4E5D55]">Completed travelers</span>
                <span className="font-bold text-[#1D3B2C] tabular-nums">{pastTravelers}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#FFEBE5] overflow-hidden">
                <div 
                  style={{ width: `${Math.round((pastTravelers / (totalCustomers || 1)) * 100)}%` }}
                  className="h-full bg-[#FF4A1C]/65 rounded-full transition-all duration-500 ease-spring" 
                />
              </div>
            </div>

            {/* Confirmed Bookings */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#4E5D55]">Confirmed bookings</span>
                <span className="font-bold text-[#1D3B2C] tabular-nums">{confirmed}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#FFEBE5] overflow-hidden">
                <div 
                  style={{ width: `${Math.round((confirmed / (totalCustomers || 1)) * 100)}%` }}
                  className="h-full bg-[#FF4A1C] rounded-full transition-all duration-500 ease-spring" 
                />
              </div>
            </div>

            {/* Active Inquiries / Leads */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#4E5D55]">Prospective leads</span>
                <span className="font-bold text-[#1D3B2C] tabular-nums">{leads}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#FFEBE5] overflow-hidden">
                <div 
                  style={{ width: `${leads > 0 ? Math.max(6, Math.round((leads / (totalCustomers || 1)) * 100)) : 0}%` }}
                  className="h-full bg-[#FF4A1C]/85 rounded-full transition-all duration-500 ease-spring" 
                />
              </div>
            </div>

          </div>

          <div className="pt-3 border-t border-[#D4CEC2] flex items-center justify-between text-[11px] text-[#4E5D55]">
            <span>Conversion rate: <strong className="text-[#1D3B2C] font-bold">{conversionRate}%</strong></span>
            <button
              type="button"
              onClick={() => navigate('/confirmed')}
              className="text-[#1D3B2C] font-semibold cursor-pointer hover:underline flex items-center gap-1"
            >
              <span>View confirmed</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>

      </div>

      {/* ─── 5. BOTTOM SECTION: ACTIVE EXPEDITIONS & OPERATIONS ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Active Expeditions (65% width) */}
        <div className="lg:col-span-8 p-4 sm:p-6 rounded-xl bg-[#FFFFFF] border border-[#D4CEC2]">
          <div className="flex items-center justify-between mb-4 gap-2">
            <div>
              <h2 className="text-base font-serif font-bold text-[#1D3B2C]">Active expeditions</h2>
              <p className="text-xs text-[#4E5D55] mt-0.5">Live routes from inventory</p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/experiences')}
              className="text-xs font-semibold text-[#1D3B2C] flex items-center gap-1 cursor-pointer hover:underline shrink-0"
            >
              <span>View all ({trips.length})</span>
              <ArrowUpRight size={14} />
            </button>
          </div>

          {/* Mobile Stacked Expedition Cards (<640px) */}
          {displayDepartures.length === 0 ? (
            <div className="py-10 px-4 text-center rounded-xl border border-dashed border-[#D4CEC2] bg-[#E9E4DA]/50 flex flex-col items-center gap-2.5">
              <p className="text-xs text-[#4E5D55]">No active expedition routes in inventory yet.</p>
              <button
                type="button"
                onClick={() => navigate('/experiences')}
                className="icon-btn-secondary h-9 text-xs"
              >
                <Plus size={14} />
                <span>Add Experience</span>
              </button>
            </div>
          ) : (
          <>
          <div className="sm:hidden flex flex-col gap-2.5">
            {displayDepartures.map((item) => (
              <div
                key={item.id}
                onClick={() => navigate(item.id ? `/experiences?id=${item.id}` : '/experiences')}
                className="p-3.5 rounded-xl bg-[#E9E4DA] border border-[#D4CEC2] active:scale-[0.985] transition-transform cursor-pointer flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-xs text-[#1D3B2C] leading-snug">{item.name}</span>
                  <ArrowUpRight size={14} className="shrink-0 mt-0.5" />
                </div>
                <div className="flex items-center justify-between text-[11px] gap-2 flex-wrap">
                  <span className="text-[#4E5D55]">{item.departure}</span>
                  <span className="font-mono font-semibold text-[#1D3B2C]">{item.travelers}</span>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-semibold bg-[#FFEBE5] text-[#FF4A1C] border border-[#FF4A1C]/30 w-fit">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF4A1C]" />
                  {item.readiness}
                </span>
              </div>
            ))}
          </div>

          {/* Desktop/Tablet Table (640px+) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D4CEC2] text-[11px] font-semibold text-[#4E5D55]">
                  <th className="pb-2.5 font-semibold">Expedition</th>
                  <th className="pb-2.5 font-semibold">Departure</th>
                  <th className="pb-2.5 font-semibold">Travelers</th>
                  <th className="pb-2.5 font-semibold">Readiness</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4CEC2]">
                {displayDepartures.map((item) => (
                  <tr 
                    key={item.id} 
                    onClick={() => navigate(item.id ? `/experiences?id=${item.id}` : '/experiences')}
                    className="hover:bg-[#E9E4DA] transition-colors cursor-pointer group"
                    title={`View ${item.name} details & registered travelers`}
                  >
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-[#1D3B2C] block">
                          {item.name}
                        </span>
                        <ArrowUpRight size={13} className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-[#4E5D55] whitespace-nowrap">
                      {item.departure}
                    </td>
                    <td className="py-3 pr-4 text-[#1D3B2C] whitespace-nowrap font-mono">
                      {item.travelers}
                    </td>
                    <td className="py-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold bg-[#FFEBE5] text-[#FF4A1C] border border-[#FF4A1C]/30">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF4A1C]" />
                        {item.readiness}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
          )}
        </div>

        {/* Right: Operations & Upcoming Settlements (35% width) */}
        <div className="lg:col-span-4 p-5 sm:p-6 rounded-xl bg-[#FFFFFF] border border-[#D4CEC2] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-base font-serif font-bold text-[#1D3B2C]">Operations &amp; settlements</h2>
                <p className="text-[11px] text-[#4E5D55] mt-0.5">Payables due on rendezvous · Tasks</p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-[#FFEBE5] text-[#FF4A1C] border border-[#FF4A1C]/30">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF4A1C]" />
                {settlementsDueIn7Days.length > 0 ? `${settlementsDueIn7Days.length} due in 7d` : 'Up to date'}
              </span>
            </div>

            {/* Segmented View Selector */}
            <div className="flex items-center gap-1 p-1 bg-[#E9E4DA] border border-[#D4CEC2] rounded-xl mb-3 overflow-x-auto text-[11px] no-scrollbar">
              <button
                type="button"
                onClick={() => setSettlementView('due7')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  settlementView === 'due7'
                    ? 'bg-[#FFFFFF] text-[#1D3B2C] shadow-xs font-semibold'
                    : 'text-[#4E5D55] hover:text-[#1D3B2C]'
                }`}
              >
                Due in 7d ({settlementsDueIn7Days.length})
              </button>
              <button
                type="button"
                onClick={() => setSettlementView('upcoming')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  settlementView === 'upcoming'
                    ? 'bg-[#FFFFFF] text-[#1D3B2C] shadow-xs font-semibold'
                    : 'text-[#4E5D55] hover:text-[#1D3B2C]'
                }`}
              >
                Upcoming ({upcomingSettlements.length})
              </button>
              {overdueSettlements.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSettlementView('overdue')}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    settlementView === 'overdue'
                      ? 'bg-[#FFFFFF] text-[#FF4A1C] shadow-xs font-semibold'
                      : 'text-[#FF4A1C] hover:text-[#1D3B2C]'
                  }`}
                >
                  Overdue ({overdueSettlements.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => setSettlementView('checklist')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  settlementView === 'checklist'
                    ? 'bg-[#FFFFFF] text-[#1D3B2C] shadow-xs font-semibold'
                    : 'text-[#4E5D55] hover:text-[#1D3B2C]'
                }`}
              >
                Tasks ({openTasksCount})
              </button>
            </div>

            {/* Content Body */}
            <div className="flex flex-col gap-2 my-2 max-h-[360px] overflow-y-auto pr-0.5">
              {settlementView === 'due7' && (
                settlementsDueIn7Days.length > 0 ? (
                  settlementsDueIn7Days.map((c) => (
                    <div 
                      key={c.id}
                      className="p-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] hover:bg-[#FFFFFF] hover:border-[#1D3B2C]/30 transition-colors flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span 
                              onClick={() => navigate('/travelers')}
                              className="text-xs font-semibold text-[#1D3B2C] truncate hover:underline cursor-pointer"
                              title="View in Customer 360"
                            >
                              {c.name}
                            </span>
                            {c.diffDays === 0 ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#FFEBE5] text-[#FF4A1C] border border-[#FF4A1C]/30">
                                Due Today
                              </span>
                            ) : c.diffDays > 0 && c.diffDays <= 7 ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#FFEBE5] text-[#FF4A1C] border border-[#FF4A1C]/30">
                                Due in {c.diffDays}d
                              </span>
                            ) : c.diffDays < 0 ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#FFEBE5] text-[#FF4A1C] border border-[#FF4A1C]/30">
                                Overdue {Math.abs(c.diffDays)}d
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#E9E4DA] text-[#4E5D55]">
                                In {c.diffDays}d
                              </span>
                            )}
                          </div>

                          <div className="text-[11px] text-[#4E5D55] truncate mt-0.5 flex items-center gap-1">
                            <Compass size={12} className="shrink-0" />
                            <span className="truncate">{c.tripName}</span>
                            <span>·</span>
                            <span className="shrink-0 font-mono text-[10px] text-[#7A857E]">{c.dueDateFormatted}</span>
                          </div>
                        </div>

                        {/* Settle Action Button */}
                        <button
                          type="button"
                          onClick={() => handleSettleTraveler(c)}
                          disabled={settlingId === c.id}
                          className="h-9 px-3 rounded-xl bg-[#1D3B2C] hover:bg-[#142B1F] text-[#F7F4EE] text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all shrink-0 active:scale-95 disabled:opacity-50 cursor-pointer"
                          title={`Settle ₹${c.balanceDue.toLocaleString('en-IN')} remaining balance for ${c.name}`}
                        >
                          {settlingId === c.id ? (
                            <span className="w-3.5 h-3.5 border-2 border-[#E9E4DA]/30 border-t-[#FF4A1C] rounded-full animate-spin" />
                          ) : (
                            <Check size={14} strokeWidth={2.5} />
                          )}
                          <span>Settle</span>
                        </button>
                      </div>

                      {/* Financial Details Row */}
                      <div className="flex items-center justify-between pt-2 border-t border-[#D4CEC2]/80 text-[11px]">
                        <div className="text-[#4E5D55]">
                          Paid: <span className="font-mono text-[#1D3B2C]">₹{c.amountPaidNum.toLocaleString('en-IN')}</span>
                          <span className="mx-1 text-[#7A857E]">/</span>
                          Net: <span className="font-mono text-[#1D3B2C]">₹{c.netTotal.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="font-bold text-[#1D3B2C] font-mono text-xs">
                          ₹{c.balanceDue.toLocaleString('en-IN')} due
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-8 px-4 text-center rounded-xl border border-dashed border-[#D4CEC2] bg-[#E9E4DA]/60 flex flex-col items-center justify-center">
                    <div className="w-11 h-11 rounded-xl bg-[#FFEBE5] flex items-center justify-center mb-2">
                      <CheckCircle2 size={22} />
                    </div>
                    <p className="text-xs font-semibold text-[#1D3B2C]">All clear for the next 7 days</p>
                    <p className="text-[11px] text-[#4E5D55] mt-0.5 max-w-[240px]">
                      No traveler settlements are due in the next 7 days.
                    </p>
                    {upcomingSettlements.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSettlementView('upcoming')}
                        className="mt-3 text-[11px] font-semibold text-[#1D3B2C] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <span>Next upcoming: {upcomingSettlements[0].name} ({upcomingSettlements[0].dueDateFormatted})</span>
                        <ArrowRight size={13} />
                      </button>
                    )}
                  </div>
                )
              )}

              {settlementView === 'upcoming' && (
                upcomingSettlements.length > 0 ? (
                  upcomingSettlements.map((c) => (
                    <div 
                      key={c.id}
                      className="p-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] hover:bg-[#FFFFFF] hover:border-[#1D3B2C]/30 transition-all flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span 
                              onClick={() => navigate('/travelers')}
                              className="text-xs font-semibold text-[#1D3B2C] truncate hover:underline cursor-pointer"
                              title="View in Customer 360"
                            >
                              {c.name}
                            </span>
                            {c.diffDays === 0 ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#FFEBE5] text-[#FF4A1C] border border-[#FF4A1C]/30">
                                Due Today
                              </span>
                            ) : c.diffDays > 0 && c.diffDays <= 7 ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#FFEBE5] text-[#FF4A1C] border border-[#FF4A1C]/30">
                                Due in {c.diffDays}d
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#E9E4DA] text-[#4E5D55]">
                                In {c.diffDays}d
                              </span>
                            )}
                          </div>

                          <div className="text-[11px] text-[#4E5D55] truncate mt-0.5 flex items-center gap-1">
                            <Compass size={12} className="shrink-0" />
                            <span className="truncate">{c.tripName}</span>
                            <span>·</span>
                            <span className="shrink-0 font-mono text-[10px] text-[#7A857E]">{c.dueDateFormatted}</span>
                          </div>
                        </div>

                        {/* Settle Action Button */}
                        <button
                          type="button"
                          onClick={() => handleSettleTraveler(c)}
                          disabled={settlingId === c.id}
                          className="h-9 px-3 rounded-xl bg-[#1D3B2C] hover:bg-[#142B1F] text-[#F7F4EE] text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all shrink-0 active:scale-95 disabled:opacity-50 cursor-pointer"
                          title={`Settle ₹${c.balanceDue.toLocaleString('en-IN')} remaining balance for ${c.name}`}
                        >
                          {settlingId === c.id ? (
                            <span className="w-3.5 h-3.5 border-2 border-[#E9E4DA]/30 border-t-[#FF4A1C] rounded-full animate-spin" />
                          ) : (
                            <Check size={14} strokeWidth={2.5} />
                          )}
                          <span>Settle</span>
                        </button>
                      </div>

                      {/* Financial Details Row */}
                      <div className="flex items-center justify-between pt-2 border-t border-[#D4CEC2]/80 text-[11px]">
                        <div className="text-[#4E5D55]">
                          Paid: <span className="font-mono text-[#1D3B2C]">₹{c.amountPaidNum.toLocaleString('en-IN')}</span>
                          <span className="mx-1 text-[#7A857E]">/</span>
                          Net: <span className="font-mono text-[#1D3B2C]">₹{c.netTotal.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="font-bold text-[#1D3B2C] font-mono text-xs">
                          ₹{c.balanceDue.toLocaleString('en-IN')} due
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-8 px-4 text-center rounded-xl border border-dashed border-[#D4CEC2] bg-[#E9E4DA]/60 text-xs text-[#4E5D55]">
                    No upcoming traveler settlements found.
                  </div>
                )
              )}

              {settlementView === 'overdue' && (
                overdueSettlements.length > 0 ? (
                  overdueSettlements.map((c) => (
                    <div 
                      key={c.id}
                      className="p-3 rounded-xl border border-[#FF4A1C]/35 bg-[#FFEBE5]/70 hover:bg-[#FFFFFF] transition-all flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span 
                              onClick={() => navigate('/travelers')}
                              className="text-xs font-semibold text-[#1D3B2C] truncate hover:underline cursor-pointer"
                              title="View in Customer 360"
                            >
                              {c.name}
                            </span>
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#FFEBE5] text-[#FF4A1C] border border-[#FF4A1C]/35">
                              Overdue {Math.abs(c.diffDays)}d
                            </span>
                          </div>

                          <div className="text-[11px] text-[#4E5D55] truncate mt-0.5 flex items-center gap-1">
                            <Compass size={12} className="shrink-0" />
                            <span className="truncate">{c.tripName}</span>
                            <span>·</span>
                            <span className="shrink-0 font-mono text-[10px] text-[#7A857E]">{c.dueDateFormatted}</span>
                          </div>
                        </div>

                        {/* Settle Action Button */}
                        <button
                          type="button"
                          onClick={() => handleSettleTraveler(c)}
                          disabled={settlingId === c.id}
                          className="h-9 px-3 rounded-xl bg-[#1D3B2C] hover:bg-[#142B1F] text-[#F7F4EE] text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all shrink-0 active:scale-95 disabled:opacity-50 cursor-pointer"
                          title={`Settle ₹${c.balanceDue.toLocaleString('en-IN')} remaining balance for ${c.name}`}
                        >
                          {settlingId === c.id ? (
                            <span className="w-3.5 h-3.5 border-2 border-[#E9E4DA]/30 border-t-[#FF4A1C] rounded-full animate-spin" />
                          ) : (
                            <Check size={14} strokeWidth={2.5} />
                          )}
                          <span>Settle</span>
                        </button>
                      </div>

                      {/* Financial Details Row */}
                      <div className="flex items-center justify-between pt-2 border-t border-[#D4CEC2]/80 text-[11px]">
                        <div className="text-[#4E5D55]">
                          Paid: <span className="font-mono text-[#1D3B2C]">₹{c.amountPaidNum.toLocaleString('en-IN')}</span>
                          <span className="mx-1 text-[#7A857E]">/</span>
                          Net: <span className="font-mono text-[#1D3B2C]">₹{c.netTotal.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="font-bold text-[#FF4A1C] font-mono text-xs">
                          ₹{c.balanceDue.toLocaleString('en-IN')} due
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-8 px-4 text-center rounded-xl border border-dashed border-[#D4CEC2] bg-[#E9E4DA]/60 text-xs text-[#4E5D55]">
                    No overdue settlements.
                  </div>
                )
              )}

              {settlementView === 'checklist' && (
                <div className="flex flex-col gap-2">
                  <form onSubmit={handleAddTask} className="flex items-center gap-1.5">
                    <div className="flex-1">
                      <TextInput
                        label="Add operational task"
                        isLabelHidden
                        size="sm"
                        value={newTaskTitle}
                        onChange={setNewTaskTitle}
                        placeholder="Add operational task..."
                        width="100%"
                      />
                    </div>
                    <Button
                      type="submit"
                      label="Add"
                      variant="primary"
                      size="sm"
                      isDisabled={!newTaskTitle.trim()}
                      startContent={<Plus size={14} />}
                    />
                  </form>

                  {checklist.length === 0 ? (
                    <div className="py-6 px-4 text-center rounded-xl border border-dashed border-[#D4CEC2] bg-[#E9E4DA]/60 text-xs text-[#4E5D55]">
                      No operational tasks yet. Add one above.
                    </div>
                  ) : (
                    checklist.map((task) => (
                      <div 
                        key={task.id}
                        onClick={() => handleToggleTask(task.id)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-2 select-none ${
                          task.done 
                            ? 'bg-[#E9E4DA] border-[#D4CEC2] opacity-60' 
                            : 'bg-[#FFFFFF] border-[#D4CEC2] hover:border-[#1D3B2C]/30 hover:shadow-2xs'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className={`w-5 h-5 rounded-md mt-0.5 flex items-center justify-center transition-colors shrink-0 ${
                            task.done 
                              ? 'bg-[#1D3B2C] text-[#F7F4EE]' 
                              : 'border border-[#D4CEC2] bg-[#FFFFFF]'
                          }`}>
                            {task.done && <Check size={12} strokeWidth={3} />}
                          </div>

                          <div className="flex flex-col text-left min-w-0">
                            <span className={`text-xs font-medium ${task.done ? 'line-through text-[#7A857E]' : 'text-[#1D3B2C]'}`}>
                              {task.title}
                            </span>
                            <span className="text-[11px] text-[#4E5D55] mt-0.5">
                              {task.meta}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteTask(task.id, e)}
                          aria-label="Remove task"
                          className="text-[11px] text-[#7A857E] hover:text-[#FF4A1C] px-1.5 py-0.5 rounded cursor-pointer shrink-0"
                        >
                          ×
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-[#D4CEC2] flex items-center justify-between text-[11px] text-[#7A857E]">
            <span>Synced with Supabase live</span>
            <span className="font-mono text-[10px]">Due = Rendezvous Date</span>
          </div>
        </div>

      </div>

    </div>
  );
}
