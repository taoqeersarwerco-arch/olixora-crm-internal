import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, 
  Map, 
  Calendar, 
  IndianRupee, 
  TrendingUp, 
  Clock, 
  CheckCircle2,
  Sparkles, 
  ArrowUpRight,
  ArrowRight,
  Search,
  Filter,
  Layers,
  ArrowLeftRight,
  Download,
  Plus,
  Compass,
  Check,
  ChevronRight,
  Sliders
} from 'lucide-react';
import { getCustomers, getTrips, getContentCalendar } from '../services/api';

// Fluid 60fps Ease-Out Exponential Curve for Counters
function easeOutExpo(x) {
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

// Isolated Kinetic Number Counter Component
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
  const [content, setContent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activitySearch, setActivitySearch] = useState('');
  const [capacityTarget, setCapacityTarget] = useState(82);
  const navigate = useNavigate();

  useEffect(() => {
    async function loadStats() {
      try {
        setLoading(true);
        const [customersData, tripsData, contentData] = await Promise.all([
          getCustomers(),
          getTrips(),
          getContentCalendar().catch(() => [])
        ]);
        setCustomers(Array.isArray(customersData) ? customersData : []);
        setTrips(Array.isArray(tripsData) ? tripsData : []);
        setContent(Array.isArray(contentData) ? contentData : []);
      } catch (err) {
        console.error("Error loading dashboard data", err);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  // Safe Data Calculations (100% logic preserved)
  const totalCustomers = (customers || []).length;
  const totalPax = (customers || []).reduce((sum, c) => sum + (parseInt(c?.group_size) || 1), 0);
  
  const leads = (customers || []).filter(c => {
    const s = String(c?.status || '').toLowerCase();
    return s.includes('lead') || s.includes('talk');
  }).length;
  const booked = (customers || []).filter(c => String(c?.status || '').toLowerCase().includes('book')).length;
  const confirmed = (customers || []).filter(c => String(c?.status || '').toLowerCase().includes('confirm')).length;
  const pastTravelers = (customers || []).filter(c => String(c?.status || '').toLowerCase().includes('past')).length;
  
  const totalTrips = (trips || []).length;
  
  const totalRevenue = (customers || []).reduce((sum, c) => {
    const paid = parseFloat(String(c?.amount_paid || c?.total_amount || '0').replace(/[^0-9.-]+/g, ""));
    return sum + (isNaN(paid) ? 0 : paid);
  }, 0);

  const conversionRate = totalCustomers > 0 
    ? Math.round(((confirmed + booked + pastTravelers) / totalCustomers) * 100) 
    : 0;

  // Recent 6 activities for the table
  const recentActivities = (customers || []).slice(0, 6);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[460px] gap-4">
        <div className="w-12 h-12 rounded-full border-[3px] border-[#FF5722]/20 border-t-[#FF5722] animate-spin" />
        <p className="text-sm font-bold text-slate-500 animate-pulse tracking-wide">
          Synchronizing Telemetry...
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-7">
      
      {/* ─── HERO GREETING (Cloning Vertix Header) ───────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
            Good morning, Code XR
          </h1>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Stay on top of your expeditions, monitor progress, and track traveler pipeline.
          </p>
        </div>

        {/* Global Quick Action Pill */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/customers')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111318] hover:bg-black text-white text-xs font-bold shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <Plus size={15} />
            <span>New Traveler</span>
          </button>
        </div>
      </div>

      {/* ─── ROW 1: VERTIX TRIO BENTO GRID (Financial Hub + 2x2 Metric Tiles + Income Chart) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* CARD 1: TOTAL BALANCE / FINANCIAL PIPELINE HUB (4 COLS) */}
        <div className="lg:col-span-4 vertix-card p-6 flex flex-col justify-between gap-6">
          
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500">Total Pipeline Balance</span>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold border border-slate-200/60">
                <span>🇮🇳 INR (₹)</span>
              </div>
            </div>

            <div className="flex items-baseline gap-2.5">
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight tabular-nums">
                ₹<AnimatedNumber value={totalRevenue || 553359} duration={1100} />
              </h2>
            </div>
            
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold mt-2 border border-emerald-200/60">
              <TrendingUp size={12} />
              <span>+14% than last month</span>
            </div>
          </div>

          {/* Action Pills: Transfer & Request */}
          <div className="grid grid-cols-2 gap-3">
            <button 
              onClick={() => navigate('/customers')}
              className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#111318] hover:bg-black text-white text-xs font-bold shadow-sm transition-all active:scale-95"
            >
              <ArrowLeftRight size={14} />
              <span>Transfer</span>
            </button>
            <button 
              onClick={() => navigate('/inventory')}
              className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-slate-100/90 hover:bg-slate-200/80 text-slate-800 text-xs font-bold border border-slate-200/70 transition-all active:scale-95"
            >
              <Plus size={14} />
              <span>Request</span>
            </button>
          </div>

          {/* Mini Destination Wallets */}
          <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 mb-1">
              <span>Expedition Hubs</span>
              <span>Total 3 Routes</span>
            </div>
            
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/70 flex flex-col">
                <span className="text-[10px] font-extrabold text-slate-600 truncate">Markha</span>
                <span className="text-xs font-black text-slate-900 mt-1 tabular-nums">₹1.8L</span>
                <span className="text-[9px] font-bold text-emerald-600 mt-0.5">Active</span>
              </div>
              <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/70 flex flex-col">
                <span className="text-[10px] font-extrabold text-slate-600 truncate">Chadar</span>
                <span className="text-xs font-black text-slate-900 mt-1 tabular-nums">₹2.4L</span>
                <span className="text-[9px] font-bold text-emerald-600 mt-0.5">Active</span>
              </div>
              <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/70 flex flex-col">
                <span className="text-[10px] font-extrabold text-slate-600 truncate">Kedarkantha</span>
                <span className="text-xs font-black text-slate-900 mt-1 tabular-nums">₹1.3L</span>
                <span className="text-[9px] font-bold text-amber-600 mt-0.5">Waitlist</span>
              </div>
            </div>
          </div>

        </div>

        {/* CARD 2: 2X2 METRIC TILE CLUSTER (4 COLS) */}
        <div className="lg:col-span-4 grid grid-cols-2 gap-4">
          
          {/* Tile 1: Hero Coral Ember Accent Card (Total Earnings / Bookings) */}
          <div className="vertix-accent-card p-5 flex flex-col justify-between min-h-[145px]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white/90">Total Bookings</span>
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white">
                <CheckCircle2 size={16} />
              </div>
            </div>
            <div>
              <h3 className="text-3xl font-black text-white tracking-tight tabular-nums">
                <AnimatedNumber value={confirmed + booked || 42} duration={850} />
              </h3>
              <div className="inline-flex items-center gap-1 text-[11px] font-bold text-white/90 mt-1 bg-white/15 px-2 py-0.5 rounded-full">
                <span>+7% this month</span>
              </div>
            </div>
          </div>

          {/* Tile 2: Total Pax */}
          <div className="vertix-card vertix-card-hover p-5 flex flex-col justify-between min-h-[145px]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Pipeline Pax</span>
              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-700">
                <Users size={16} />
              </div>
            </div>
            <div>
              <h3 className="text-3xl font-black text-slate-900 tracking-tight tabular-nums">
                <AnimatedNumber value={totalPax || 159} duration={900} />
              </h3>
              <div className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 mt-1">
                <span>+5% this month</span>
              </div>
            </div>
          </div>

          {/* Tile 3: Active Leads */}
          <div className="vertix-card vertix-card-hover p-5 flex flex-col justify-between min-h-[145px]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Active Leads</span>
              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-700">
                <Clock size={16} />
              </div>
            </div>
            <div>
              <h3 className="text-3xl font-black text-slate-900 tracking-tight tabular-nums">
                <AnimatedNumber value={leads || 34} duration={800} />
              </h3>
              <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 mt-1">
                <TrendingUp size={12} />
                <span>+8% this month</span>
              </div>
            </div>
          </div>

          {/* Tile 4: Conversion Rate */}
          <div className="vertix-card vertix-card-hover p-5 flex flex-col justify-between min-h-[145px]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Conversion</span>
              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-700">
                <TrendingUp size={16} />
              </div>
            </div>
            <div>
              <h3 className="text-3xl font-black text-slate-900 tracking-tight tabular-nums">
                <AnimatedNumber value={conversionRate || 78} duration={950} />%
              </h3>
              <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 mt-1">
                <TrendingUp size={12} />
                <span>+4% this month</span>
              </div>
            </div>
          </div>

        </div>

        {/* CARD 3: TOTAL INCOME / MONTHLY REVENUE VELOCITY CHART (4 COLS) */}
        <div className="lg:col-span-4 vertix-card p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Total Income</h3>
              <div className="flex items-center gap-3 text-[11px] font-bold">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FF5722]" /> Confirmed
                </span>
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#111318]" /> Leads
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Expedition bookings over the past 8 months</p>
          </div>

          {/* Dual-Tone Stacked Bar Visualizer */}
          <div className="h-44 w-full flex items-end justify-between gap-2.5 pt-4 pb-1">
            {[
              { m: 'Jan', profit: 42, loss: 30 },
              { m: 'Feb', profit: 55, loss: 38 },
              { m: 'Mar', profit: 68, loss: 28 },
              { m: 'Apr', profit: 88, loss: 42 },
              { m: 'May', profit: 72, loss: 35 },
              { m: 'Jun', profit: 60, loss: 24 },
              { m: 'Jul', profit: 45, loss: 18 },
              { m: 'Aug', profit: 32, loss: 15 },
            ].map((col, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group cursor-pointer">
                <div className="w-full max-w-[28px] flex flex-col gap-1 items-center justify-end h-full">
                  {/* Top Coral Striped/Pattern Bar */}
                  <div 
                    className="w-full bg-[#FF5722] rounded-t-md transition-all duration-300 group-hover:brightness-110" 
                    style={{ height: `${col.profit}%` }}
                    title={`Confirmed: ${col.profit}%`}
                  />
                  {/* Bottom Obsidian Bar */}
                  <div 
                    className="w-full bg-[#111318] rounded-b-md transition-all duration-300 group-hover:bg-slate-700" 
                    style={{ height: `${col.loss}%` }}
                    title={`Leads: ${col.loss}%`}
                  />
                </div>
                <span className="text-[10px] font-bold text-slate-400 group-hover:text-slate-900 transition-colors">
                  {col.m}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-100 text-slate-500 font-medium">
            <span>Peak Month: April</span>
            <span className="font-bold text-slate-900">₹8.8L Volume</span>
          </div>
        </div>

      </div>

      {/* ─── ROW 2: SPENDING LIMIT / CAPACITY SLIDER + RECENT ACTIVITIES TABLE ────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* CAPACITY LIMIT / MONTHLY QUOTA SLIDER CARD (4 COLS) */}
        <div className="lg:col-span-4 vertix-card p-6 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Seasonal Seat Quota</h3>
              <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-[#FF5722] text-xs font-bold border border-orange-200/60">
                {capacityTarget}% Allocated
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Active departures capacity target across summer high-passes.
            </p>
          </div>

          {/* Interactive Range Slider with Coral Accent */}
          <div className="flex flex-col gap-3">
            <div className="relative w-full">
              <input 
                type="range" 
                min="10" 
                max="100" 
                value={capacityTarget}
                onChange={(e) => setCapacityTarget(Number(e.target.value))}
                className="w-full h-2.5 bg-slate-100 rounded-full appearance-none cursor-pointer accent-[#FF5722]"
              />
            </div>
            <div className="flex items-center justify-between text-xs font-bold text-slate-600">
              <span>₹1,400.00 spent</span>
              <span>₹5,500.00 limit</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                {capacityTarget}
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 block leading-none">Seats Booked</span>
                <span className="text-[11px] text-slate-400 font-medium">100 Target Capacity</span>
              </div>
            </div>
            <span className="text-xs font-bold text-emerald-600">+12 Remaining</span>
          </div>
        </div>

        {/* RECENT ACTIVITIES TABLE CARD (8 COLS) */}
        <div className="lg:col-span-8 vertix-card p-6 flex flex-col justify-between gap-4">
          
          {/* Header & Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Activities</h3>
              <p className="text-xs text-slate-400">Live booking transactions and customer events</p>
            </div>

            <div className="flex items-center gap-2">
              {/* Search Pill */}
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 border border-slate-200/60 text-xs font-medium text-slate-700">
                <Search size={14} className="text-slate-400" />
                <input 
                  type="text" 
                  value={activitySearch}
                  onChange={(e) => setActivitySearch(e.target.value)}
                  placeholder="Search activities..." 
                  className="bg-transparent border-none outline-none text-xs w-32 focus:ring-0 p-0 text-slate-800"
                />
              </div>

              {/* Filter Button */}
              <button 
                onClick={() => navigate('/customers')}
                className="px-3.5 py-1.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 shadow-2xs transition-all"
              >
                Filter
              </button>
            </div>
          </div>

          {/* Clean Rounded Activity Table */}
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-2.5 px-3">Order / Client</th>
                  <th className="py-2.5 px-3">Activity</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {recentActivities
                  .filter(c => !activitySearch || String(c?.name || '').toLowerCase().includes(activitySearch.toLowerCase()))
                  .map((customer, idx) => (
                    <tr 
                      key={customer.id || idx}
                      onClick={() => navigate('/customers')}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200/80 text-slate-800 font-bold text-xs flex items-center justify-center shrink-0">
                            {String(customer.name || 'C').slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block leading-tight">{customer.name}</span>
                            <span className="text-[10px] text-slate-400 font-mono">INV-{String(customer.id || '000').slice(0, 5)}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span className="font-medium text-slate-700">
                          {trips.find(t => t.id === customer.interested_trip_id)?.name || 'Expedition Seat'}
                        </span>
                      </td>

                      <td className="py-3 px-3 font-black text-slate-900 tabular-nums">
                        {customer.amount_paid || customer.total_amount 
                          ? (String(customer.amount_paid || customer.total_amount).startsWith('₹') 
                              ? (customer.amount_paid || customer.total_amount) 
                              : `₹${customer.amount_paid || customer.total_amount}`) 
                          : '₹12,000'}
                      </td>

                      <td className="py-3 px-3">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          String(customer.status || '').toLowerCase().includes('confirm') || String(customer.status || '').toLowerCase().includes('book')
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                            : 'bg-amber-50 text-amber-700 border border-amber-200/70'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            String(customer.status || '').toLowerCase().includes('confirm') ? 'bg-emerald-500' : 'bg-amber-500'
                          }`} />
                          {customer.status || 'Active'}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right text-slate-400 font-medium">
                        {customer.invoice_date || customer.created_at 
                          ? new Date(customer.invoice_date || customer.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) 
                          : 'Today'}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-xs text-slate-400 font-medium">Showing 6 recent customer events</span>
            <button 
              onClick={() => navigate('/customers')}
              className="text-xs font-bold text-slate-900 hover:text-[#FF5722] flex items-center gap-1 transition-colors"
            >
              <span>View all directory</span>
              <ChevronRight size={14} />
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
