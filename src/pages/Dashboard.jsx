import React, { useEffect, useState, useRef } from 'react';
import { 
  Users, 
  Map, 
  Calendar, 
  IndianRupee, 
  TrendingUp, 
  Clock, 
  CheckCircle2,
  Sparkles,
  BarChart3,
  Layers,
  Compass,
  ArrowUpRight,
  Activity
} from 'lucide-react';
import { getCustomers, getTrips, getContentCalendar } from '../services/api';

// Fluid 60fps Ease-Out Exponential Curve for Counters
function easeOutExpo(x) {
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

// Custom Hook for Kinetic Number Counting (0 -> Target)
function useCountUp(target, duration = 1000) {
  const [count, setCount] = useState(0);
  const startRef = useRef(0);
  const frameRef = useRef(null);

  useEffect(() => {
    const startVal = startRef.current;
    const endVal = Number(target) || 0;
    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeOutExpo(progress);
      const current = startVal + (endVal - startVal) * eased;
      
      setCount(current);

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(animate);
      } else {
        startRef.current = endVal;
        setCount(endVal);
      }
    };

    frameRef.current = requestAnimationFrame(animate);

    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [target, duration]);

  return count;
}

export default function Dashboard() {
  const [customers, setCustomers] = useState([]);
  const [trips, setTrips] = useState([]);
  const [content, setContent] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Date Filtering State
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activePreset, setActivePreset] = useState('all');

  useEffect(() => {
    async function loadStats() {
      try {
        setLoading(true);
        const [customersData, tripsData, contentData] = await Promise.all([
          getCustomers(),
          getTrips(),
          getContentCalendar().catch(() => [])
        ]);
        setCustomers(customersData || []);
        setTrips(tripsData || []);
        setContent(contentData || []);
      } catch (err) {
        console.error("Error loading dashboard data", err);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  // Quick Date Preset Handlers
  const handlePreset = (preset) => {
    setActivePreset(preset);
    const now = new Date();
    
    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'this-month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
      setStartDate(firstDay);
      setEndDate(lastDay);
    } else if (preset === 'last-30') {
      const thirtyAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const today = now.toISOString().split('T')[0];
      setStartDate(thirtyAgo);
      setEndDate(today);
    } else if (preset === 'this-year') {
      const firstDay = `${now.getFullYear()}-01-01`;
      const today = now.toISOString().split('T')[0];
      setStartDate(firstDay);
      setEndDate(today);
    }
  };

  const handleCustomDateChange = (type, val) => {
    setActivePreset('custom');
    if (type === 'start') setStartDate(val);
    if (type === 'end') setEndDate(val);
  };

  // Cursor Spotlight Position Tracker
  const handleCardMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty('--mouse-x', `${x}px`);
    e.currentTarget.style.setProperty('--mouse-y', `${y}px`);
  };

  // Date Filtering Logic (Preserved 100% intact)
  const filteredCustomers = customers.filter(c => {
    if (!startDate && !endDate) return true;
    
    // Fallback logic: Use invoice_date if available, else travel_start_date, else created_at
    const dateToUse = c.invoice_date || c.travel_start_date || c.created_at;
    if (!dateToUse) return false;
    
    const d = new Date(dateToUse);
    if (startDate && new Date(startDate) > d) return false;
    if (endDate) {
      const endD = new Date(endDate);
      endD.setHours(23, 59, 59, 999);
      if (endD < d) return false;
    }
    return true;
  });

  // Calculations (Preserved 100% intact)
  const totalCustomers = filteredCustomers.length;
  const totalPax = filteredCustomers.reduce((sum, c) => sum + (parseInt(c.group_size) || 1), 0);
  
  // Breakdown (Preserved 100% intact)
  const leads = filteredCustomers.filter(c => c.status?.toLowerCase().includes('lead') || c.status?.toLowerCase().includes('talk')).length;
  const booked = filteredCustomers.filter(c => c.status?.toLowerCase().includes('book')).length;
  const confirmed = filteredCustomers.filter(c => c.status?.toLowerCase().includes('confirm')).length;
  const pastTravelers = filteredCustomers.filter(c => c.status?.toLowerCase().includes('past')).length;
  
  const totalTrips = trips.length;
  
  // Total Revenue Collected (Preserved 100% intact)
  const totalRevenue = filteredCustomers.reduce((sum, c) => {
    const paid = parseFloat(String(c.amount_paid || '0').replace(/[^0-9.-]+/g, ""));
    return sum + (isNaN(paid) ? 0 : paid);
  }, 0);

  // Content Calendar Stats (Preserved 100% intact)
  const totalContent = content.length;
  const postedContent = content.filter(c => c.status === 'Posted' || c.status === 'Published').length;
  const draftedContent = content.filter(c => c.status === 'Drafted').length;
  const plannedContent = Math.max(0, totalContent - postedContent - draftedContent);
  const contentProgress = totalContent > 0 ? Math.round((postedContent / totalContent) * 100) : 0;

  // Funnel Proportions
  const funnelSum = leads + booked + confirmed + pastTravelers;
  const leadsPct = funnelSum > 0 ? Math.round((leads / funnelSum) * 100) : 0;
  const bookedPct = funnelSum > 0 ? Math.round((booked / funnelSum) * 100) : 0;
  const confirmedPct = funnelSum > 0 ? Math.round((confirmed / funnelSum) * 100) : 0;
  const pastPct = funnelSum > 0 ? Math.max(0, 100 - leadsPct - bookedPct - confirmedPct) : 0;

  const avgRevPerPax = totalPax > 0 ? Math.round(totalRevenue / totalPax) : 0;
  const conversionRate = totalCustomers > 0 ? Math.round(((confirmed + booked + pastTravelers) / totalCustomers) * 100) : 0;

  // Kinetic Animated Counters
  const animatedRevenue = useCountUp(totalRevenue, 1100);
  const animatedCustomers = useCountUp(totalCustomers, 900);
  const animatedPax = useCountUp(totalPax, 900);
  const animatedTrips = useCountUp(totalTrips, 750);
  const animatedConversion = useCountUp(conversionRate, 950);
  const animatedProgress = useCountUp(contentProgress, 1200);
  const animatedLeads = useCountUp(leads, 800);
  const animatedBooked = useCountUp(booked, 800);
  const animatedConfirmed = useCountUp(confirmed, 850);
  const animatedPast = useCountUp(pastTravelers, 900);

  // Radial Ring Gauge constants (radius: 54, circumference ~339.29)
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (animatedProgress / 100) * circumference;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[460px] gap-4">
        <div className="w-12 h-12 rounded-full border-[3px] border-blue-600/20 border-t-blue-600 animate-spin" />
        <p className="text-sm font-semibold text-slate-500 animate-pulse tracking-wide">
          Synchronizing Executive Telemetry...
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 pb-16">
      
      {/* Executive Header Section */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5 pb-6 border-b border-slate-300/40">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-700 text-[11px] font-bold tracking-wide uppercase shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
              Live Telemetry
            </span>
            <span className="text-xs text-slate-500 font-semibold">Olixora Expedition Cloud</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">Executive Overview</h1>
        </div>

        {/* Quick Date Presets & Custom Picker */}
        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          {/* Preset Buttons */}
          <div className="inline-flex items-center p-1 rounded-2xl bg-slate-200/60 border border-slate-300/50 shadow-inner">
            <button
              onClick={() => handlePreset('all')}
              className={`px-3 py-1 text-xs font-bold rounded-xl transition-all duration-150 ${
                activePreset === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Time
            </button>
            <button
              onClick={() => handlePreset('this-month')}
              className={`px-3 py-1 text-xs font-bold rounded-xl transition-all duration-150 ${
                activePreset === 'this-month'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              This Month
            </button>
            <button
              onClick={() => handlePreset('last-30')}
              className={`px-3 py-1 text-xs font-bold rounded-xl transition-all duration-150 ${
                activePreset === 'last-30'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              30 Days
            </button>
            <button
              onClick={() => handlePreset('this-year')}
              className={`px-3 py-1 text-xs font-bold rounded-xl transition-all duration-150 ${
                activePreset === 'this-year'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              YTD
            </button>
          </div>

          {/* Date Picker Input Dock */}
          <div className="flex items-center gap-1.5 bg-white px-3.5 py-1.5 rounded-2xl border border-slate-200 shadow-sm focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/10 transition-all">
            <Calendar size={13} className="text-slate-400 shrink-0" />
            <input 
              type="date" 
              value={startDate}
              onChange={e => handleCustomDateChange('start', e.target.value)}
              className="bg-transparent border-none text-xs font-semibold text-slate-700 focus:ring-0 p-0 cursor-pointer outline-none w-[105px]"
              title="Start Date"
            />
            <span className="text-slate-300 text-xs px-0.5 font-bold">→</span>
            <input 
              type="date" 
              value={endDate}
              onChange={e => handleCustomDateChange('end', e.target.value)}
              className="bg-transparent border-none text-xs font-semibold text-slate-700 focus:ring-0 p-0 cursor-pointer outline-none w-[105px]"
              title="End Date"
            />
          </div>

          {(startDate || endDate) && (
            <button 
              onClick={() => handlePreset('all')}
              className="px-3 py-1.5 text-xs text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl font-bold transition-colors border border-rose-200/60 shadow-2xs"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* 4 Double-Bezel Bento KPI Cards with Spotlight Glow */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Total Revenue */}
        <div 
          onMouseMove={handleCardMouseMove}
          className="double-bezel-outer spotlight-card group"
        >
          <div className="spotlight-glow" />
          <div className="double-bezel-inner p-6 flex flex-col justify-between h-full relative z-10">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Revenue</span>
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-emerald-600 group-hover:scale-110 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-200 shadow-sm">
                <IndianRupee size={17} />
              </div>
            </div>

            <div className="space-y-1">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight tabular-nums">
                ₹{Math.round(animatedRevenue).toLocaleString()}
              </h2>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                <span className="text-slate-500 font-medium">Yield per traveler</span>
                <span className="font-bold text-slate-800 tabular-nums">₹{avgRevPerPax.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Total Customers & Pax */}
        <div 
          onMouseMove={handleCardMouseMove}
          className="double-bezel-outer spotlight-card group"
        >
          <div className="spotlight-glow" />
          <div className="double-bezel-inner p-6 flex flex-col justify-between h-full relative z-10">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Travelers (360)</span>
              <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200/70 flex items-center justify-center text-blue-600 group-hover:scale-110 group-hover:bg-blue-600 group-hover:text-white transition-all duration-200 shadow-sm">
                <Users size={17} />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-baseline gap-2.5">
                <h2 className="text-3xl font-black text-slate-900 tracking-tight tabular-nums">
                  {Math.round(animatedCustomers)}
                </h2>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-blue-50 border border-blue-200/70 text-blue-700 text-xs font-extrabold tracking-tight">
                  {Math.round(animatedPax)} Pax
                </span>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                <span className="text-slate-500 font-medium">Pipeline active</span>
                <span className="font-bold text-slate-800 tabular-nums">{confirmed + booked} Booked</span>
              </div>
            </div>
          </div>
        </div>

        {/* Listed Trips */}
        <div 
          onMouseMove={handleCardMouseMove}
          className="double-bezel-outer spotlight-card group"
        >
          <div className="spotlight-glow" />
          <div className="double-bezel-inner p-6 flex flex-col justify-between h-full relative z-10">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Inventory Trips</span>
              <div className="w-10 h-10 rounded-2xl bg-violet-50 border border-violet-200/70 flex items-center justify-center text-violet-600 group-hover:scale-110 group-hover:bg-violet-600 group-hover:text-white transition-all duration-200 shadow-sm">
                <Map size={17} />
              </div>
            </div>

            <div className="space-y-1">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight tabular-nums">
                {Math.round(animatedTrips)}
              </h2>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                <span className="text-slate-500 font-medium">Catalog status</span>
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-600">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live Routes
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Conversion Rate */}
        <div 
          onMouseMove={handleCardMouseMove}
          className="double-bezel-outer spotlight-card group"
        >
          <div className="spotlight-glow" />
          <div className="double-bezel-inner p-6 flex flex-col justify-between h-full relative z-10">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Conversion Rate</span>
              <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200/70 flex items-center justify-center text-amber-600 group-hover:scale-110 group-hover:bg-amber-600 group-hover:text-white transition-all duration-200 shadow-sm">
                <TrendingUp size={17} />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-baseline gap-2">
                <h2 className="text-3xl font-black text-slate-900 tracking-tight tabular-nums">
                  {Math.round(animatedConversion)}%
                </h2>
                <span className="text-xs font-bold text-slate-500">Won Ratio</span>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                <span className="text-slate-500 font-medium">Stage progression</span>
                <span className="font-bold text-slate-800">{confirmed + booked + pastTravelers} / {totalCustomers}</span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Main Grid: Pipeline Funnel + Content Progress Ring */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Pipeline Breakdown (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600 shadow-2xs">
                <Layers size={16} />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 leading-none">Pipeline Distribution</h2>
                <span className="text-xs text-slate-500">Traveler lifecycle and progression status</span>
              </div>
            </div>
            <span className="text-xs font-bold text-slate-600 bg-white border border-slate-200 px-3 py-1 rounded-xl shadow-2xs">
              {funnelSum} Total Leads
            </span>
          </div>
          
          <div 
            onMouseMove={handleCardMouseMove}
            className="double-bezel-outer spotlight-card"
          >
            <div className="spotlight-glow" />
            <div className="double-bezel-inner p-6 flex flex-col gap-6 relative z-10">
              
              {/* Visual Continuous Segmented Funnel Track */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                  <span>Multi-Stage Funnel Flow</span>
                  <span className="text-slate-800">{funnelSum > 0 ? '100% Normalized' : '0 Entries'}</span>
                </div>
                <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden flex p-0.5 border border-slate-200 shadow-inner">
                  {leadsPct > 0 && (
                    <div 
                      className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-l-full transition-all duration-700 hover:brightness-110" 
                      style={{ width: `${leadsPct}%` }}
                      title={`Leads / In Talks: ${leads} (${leadsPct}%)`}
                    />
                  )}
                  {bookedPct > 0 && (
                    <div 
                      className="h-full bg-gradient-to-r from-yellow-300 to-yellow-400 transition-all duration-700 hover:brightness-110" 
                      style={{ width: `${bookedPct}%` }}
                      title={`Booked: ${booked} (${bookedPct}%)`}
                    />
                  )}
                  {confirmedPct > 0 && (
                    <div 
                      className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all duration-700 hover:brightness-110" 
                      style={{ width: `${confirmedPct}%` }}
                      title={`Confirmed: ${confirmed} (${confirmedPct}%)`}
                    />
                  )}
                  {pastPct > 0 && (
                    <div 
                      className="h-full bg-gradient-to-r from-blue-400 to-blue-600 rounded-r-full transition-all duration-700 hover:brightness-110" 
                      style={{ width: `${pastPct}%` }}
                      title={`Past Travelers: ${pastTravelers} (${pastPct}%)`}
                    />
                  )}
                </div>
                
                {/* Funnel Segment Legend */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-bold text-slate-500">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-xs" /> Leads {leadsPct}%</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-yellow-400 shadow-xs" /> Booked {bookedPct}%</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-xs" /> Confirmed {confirmedPct}%</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-xs" /> Past {pastPct}%</span>
                </div>
              </div>

              {/* Individual Pipeline Stage Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                
                {/* Stage 1: Leads */}
                <div className="group p-4 bg-white/70 hover:bg-white rounded-2xl border border-slate-200/80 hover:border-amber-400/80 hover:shadow-md transition-all duration-200">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-xs" />
                      <span className="text-xs font-bold text-slate-800">Leads / In Talks</span>
                    </div>
                    <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      {leadsPct}% share
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="text-2xl font-black text-slate-900 tracking-tight tabular-nums">
                      {Math.round(animatedLeads)}
                    </span>
                    <span className="text-[11px] text-slate-400 font-semibold">In discussion</span>
                  </div>
                </div>

                {/* Stage 2: Booked */}
                <div className="group p-4 bg-white/70 hover:bg-white rounded-2xl border border-slate-200/80 hover:border-yellow-400/80 hover:shadow-md transition-all duration-200">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-yellow-400 shadow-xs" />
                      <span className="text-xs font-bold text-slate-800">Booked</span>
                    </div>
                    <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-yellow-100 text-yellow-800">
                      {bookedPct}% share
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="text-2xl font-black text-slate-900 tracking-tight tabular-nums">
                      {Math.round(animatedBooked)}
                    </span>
                    <span className="text-[11px] text-slate-400 font-semibold">Awaiting deposit</span>
                  </div>
                </div>

                {/* Stage 3: Confirmed */}
                <div className="group p-4 bg-white/70 hover:bg-white rounded-2xl border border-slate-200/80 hover:border-emerald-400/80 hover:shadow-md transition-all duration-200">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-xs" />
                      <span className="text-xs font-bold text-slate-800">Confirmed</span>
                    </div>
                    <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      {confirmedPct}% share
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="text-2xl font-black text-slate-900 tracking-tight tabular-nums">
                      {Math.round(animatedConfirmed)}
                    </span>
                    <span className="text-[11px] text-slate-400 font-semibold">Expedition ready</span>
                  </div>
                </div>

                {/* Stage 4: Past Travelers */}
                <div className="group p-4 bg-white/70 hover:bg-white rounded-2xl border border-slate-200/80 hover:border-blue-400/80 hover:shadow-md transition-all duration-200">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-xs" />
                      <span className="text-xs font-bold text-slate-800">Past Travelers</span>
                    </div>
                    <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800">
                      {pastPct}% share
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="text-2xl font-black text-slate-900 tracking-tight tabular-nums">
                      {Math.round(animatedPast)}
                    </span>
                    <span className="text-[11px] text-slate-400 font-semibold">Completed journeys</span>
                  </div>
                </div>

              </div>

            </div>
          </div>
        </div>

        {/* Content Progress: Executive Radial Ring Gauge (5 Cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600 shadow-2xs">
                <Compass size={16} />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 leading-none">Content Production</h2>
                <span className="text-xs text-slate-500">Expedition publishing velocity</span>
              </div>
            </div>
            <span className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200/80 px-3 py-1 rounded-xl shadow-2xs">
              {totalContent} Assets Total
            </span>
          </div>
          
          <div 
            onMouseMove={handleCardMouseMove}
            className="double-bezel-outer spotlight-card h-full min-h-[380px]"
          >
            <div className="spotlight-glow" />
            <div className="double-bezel-inner p-6 flex flex-col justify-between h-full relative z-10">
              
              {/* Top Half: Radial Circular Gauge with Animated Count */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-2">
                {/* Radial Progress Ring SVG */}
                <div className="relative w-40 h-40 flex items-center justify-center shrink-0">
                  <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 128 128">
                    {/* Background Track */}
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      className="text-slate-100"
                      strokeWidth="10"
                      stroke="currentColor"
                      fill="transparent"
                    />
                    {/* Animated Progress Stroke */}
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      className="text-blue-600 transition-all duration-300 ease-out"
                      strokeWidth="10"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="transparent"
                    />
                  </svg>

                  {/* Inner Count Up Display */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-4xl font-black text-slate-900 tracking-tight leading-none tabular-nums">
                      {Math.round(animatedProgress)}%
                    </span>
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mt-1">
                      Published
                    </span>
                  </div>
                </div>

                {/* Status breakdown pills next to ring */}
                <div className="flex flex-col gap-2.5 w-full sm:w-auto">
                  <div className="flex items-center justify-between sm:justify-start gap-4 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 shadow-2xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.4)]" />
                      <span className="text-xs font-bold text-slate-700">Posted</span>
                    </div>
                    <span className="text-xs font-black text-slate-900 tabular-nums">{postedContent}</span>
                  </div>

                  <div className="flex items-center justify-between sm:justify-start gap-4 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 shadow-2xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-xs" />
                      <span className="text-xs font-bold text-slate-700">Drafted</span>
                    </div>
                    <span className="text-xs font-black text-slate-900 tabular-nums">{draftedContent}</span>
                  </div>

                  <div className="flex items-center justify-between sm:justify-start gap-4 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 shadow-2xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-slate-400 shadow-xs" />
                      <span className="text-xs font-bold text-slate-700">Planned</span>
                    </div>
                    <span className="text-xs font-black text-slate-900 tabular-nums">{plannedContent}</span>
                  </div>
                </div>
              </div>

              {/* Bottom: Command Centre Marketing Banner */}
              <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-blue-50/90 via-indigo-50/60 to-transparent border border-blue-100 flex items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-500/25">
                    <Sparkles size={16} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-900">Command Centre Marketing</span>
                    <span className="text-[11px] text-slate-500 font-medium">
                      {postedContent} of {totalContent} scheduled posts active
                    </span>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-blue-700 shrink-0 px-2.5 py-1 rounded-lg bg-blue-100/70 border border-blue-200/60">
                  {contentProgress >= 80 ? 'Optimal' : 'Active'}
                </span>
              </div>

            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
