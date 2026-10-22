import React, { useEffect, useState } from 'react';
import { Users, Map, Calendar, IndianRupee, TrendingUp, UserCheck, UserPlus, Clock, CheckCircle2 } from 'lucide-react';
import { getCustomers, getTrips, getContentCalendar } from '../services/api';

export default function Dashboard() {
  const [customers, setCustomers] = useState([]);
  const [trips, setTrips] = useState([]);
  const [content, setContent] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Date Filtering State
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    async function loadStats() {
      try {
        setLoading(true);
        const [customersData, tripsData, contentData] = await Promise.all([
          getCustomers(),
          getTrips(),
          getContentCalendar().catch(() => [])
        ]);
        setCustomers(customersData);
        setTrips(tripsData);
        setContent(contentData);
      } catch (err) {
        console.error("Error loading dashboard data", err);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  // Date Filtering Logic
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

  // Calculations
  const totalCustomers = filteredCustomers.length;
  const totalPax = filteredCustomers.reduce((sum, c) => sum + (parseInt(c.group_size) || 1), 0);
  
  // Breakdown
  const leads = filteredCustomers.filter(c => c.status?.toLowerCase().includes('lead') || c.status?.toLowerCase().includes('talk')).length;
  const booked = filteredCustomers.filter(c => c.status?.toLowerCase().includes('book')).length;
  const confirmed = filteredCustomers.filter(c => c.status?.toLowerCase().includes('confirm')).length;
  const pastTravelers = filteredCustomers.filter(c => c.status?.toLowerCase().includes('past')).length;
  
  const totalTrips = trips.length;
  
  // Total Revenue Collected (using amount_paid for now)
  const totalRevenue = filteredCustomers.reduce((sum, c) => {
    const paid = parseFloat(String(c.amount_paid || '0').replace(/[^0-9.-]+/g, ""));
    return sum + (isNaN(paid) ? 0 : paid);
  }, 0);

  // Content Calendar Stats
  const totalContent = content.length;
  const postedContent = content.filter(c => c.status === 'Posted' || c.status === 'Published').length;
  const draftedContent = content.filter(c => c.status === 'Drafted').length;
  const contentProgress = totalContent > 0 ? Math.round((postedContent / totalContent) * 100) : 0;

  if (loading) {
    return <div className="p-12 text-center text-ink-muted">Loading dashboard...</div>;
  }

  return (
    <div className="flex flex-col gap-10 animate-stagger-enter delay-50 pb-20">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-8 border-b border-border">
        <div>
          <span className="eyebrow">Overview</span>
          <h2 className="page-title">Executive Dashboard</h2>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-full border border-border focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20 transition-all shadow-sm">
            <Calendar size={14} className="text-ink-soft shrink-0" />
            <div className="flex items-center">
              <input 
                type="date" 
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="bg-transparent border-none text-xs font-medium text-ink focus:ring-0 px-1 py-0.5 cursor-pointer outline-none w-[110px]"
                title="Start Date"
              />
              <span className="text-ink-muted/50 text-xs px-2">-</span>
              <input 
                type="date" 
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="bg-transparent border-none text-xs font-medium text-ink focus:ring-0 px-1 py-0.5 cursor-pointer outline-none w-[110px]"
                title="End Date"
              />
            </div>
          </div>
          {(startDate || endDate) && (
            <button 
              onClick={() => { setStartDate(''); setEndDate(''); }}
              className="btn-ghost !px-3 !py-1.5 text-xs text-accent hover:text-accent-hover font-semibold"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI Cards */}
        <div className="card-interactive p-6 flex flex-col justify-between gap-6 group hover:border-accent/40">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-ink-soft uppercase tracking-wider">Total Revenue</span>
            <div className="w-8 h-8 rounded-full bg-accent-soft flex items-center justify-center transition-transform duration-fast group-hover:scale-110">
              <IndianRupee size={15} className="text-accent" />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-ink tracking-tight mb-1">₹{totalRevenue.toLocaleString()}</h3>
            <span className="text-[13px] font-medium text-ink-muted">Total collected</span>
          </div>
        </div>

        <div className="card-interactive p-6 flex flex-col justify-between gap-6 group hover:border-accent/40">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-ink-soft uppercase tracking-wider">Total Customers</span>
            <div className="w-8 h-8 rounded-full bg-accent-soft flex items-center justify-center transition-transform duration-fast group-hover:scale-110">
              <Users size={15} className="text-accent" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-3 mb-1">
              <h3 className="text-3xl font-bold text-ink tracking-tight">{totalCustomers}</h3>
              <span className="px-2 py-0.5 rounded-full bg-accent/10 text-accent text-xs font-semibold">{totalPax} Pax</span>
            </div>
            <span className="text-[13px] font-medium text-ink-muted">Listed in Customer 360</span>
          </div>
        </div>

        <div className="card-interactive p-6 flex flex-col justify-between gap-6 group hover:border-accent/40">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-ink-soft uppercase tracking-wider">Listed Trips</span>
            <div className="w-8 h-8 rounded-full bg-accent-soft flex items-center justify-center transition-transform duration-fast group-hover:scale-110">
              <Map size={15} className="text-accent" />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-ink tracking-tight mb-1">{totalTrips}</h3>
            <span className="text-[13px] font-medium text-ink-muted">Active inventory</span>
          </div>
        </div>

        <div className="card-interactive p-6 flex flex-col justify-between gap-6 group hover:border-accent/40">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-ink-soft uppercase tracking-wider">Conversion</span>
            <div className="w-8 h-8 rounded-full bg-accent-soft flex items-center justify-center transition-transform duration-fast group-hover:scale-110">
              <TrendingUp size={15} className="text-accent" />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-ink tracking-tight mb-1">
              {totalCustomers > 0 ? Math.round(((confirmed + booked + pastTravelers) / totalCustomers) * 100) : 0}%
            </h3>
            <span className="text-[13px] font-medium text-ink-muted">Leads to booked ratio</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Pipeline Breakdown */}
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-3">
             <div className="w-9 h-9 rounded-2xl bg-white border border-border flex items-center justify-center text-ink shadow-sm">
               <Users size={18} />
             </div>
             <h3 className="section-title">Pipeline Breakdown</h3>
          </div>
          
          <div className="card-interactive p-6 flex flex-col gap-3">
            
            <div className="group flex items-center justify-between p-4 bg-surface-alt/60 hover:bg-white rounded-xl border border-border hover:border-border-hover hover:shadow-sm transition-all duration-fast">
              <div className="flex items-center gap-4">
                <div className="w-1.5 h-10 rounded-full bg-amber-500" />
                <div>
                  <h4 className="font-semibold text-ink text-sm">Leads / In Talks</h4>
                  <span className="text-[13px] font-medium text-ink-soft">Potential future travelers</span>
                </div>
              </div>
              <span className="text-2xl font-bold text-ink pr-2">{leads}</span>
            </div>

            <div className="group flex items-center justify-between p-4 bg-surface-alt/60 hover:bg-white rounded-xl border border-border hover:border-border-hover hover:shadow-sm transition-all duration-fast">
              <div className="flex items-center gap-4">
                <div className="w-1.5 h-10 rounded-full bg-yellow-400" />
                <div>
                  <h4 className="font-semibold text-ink text-sm">Booked</h4>
                  <span className="text-[13px] font-medium text-ink-soft">In process of confirmation</span>
                </div>
              </div>
              <span className="text-2xl font-bold text-ink pr-2">{booked}</span>
            </div>

            <div className="group flex items-center justify-between p-4 bg-surface-alt/60 hover:bg-white rounded-xl border border-border hover:border-border-hover hover:shadow-sm transition-all duration-fast">
              <div className="flex items-center gap-4">
                <div className="w-1.5 h-10 rounded-full bg-emerald-500" />
                <div>
                  <h4 className="font-semibold text-ink text-sm">Confirmed</h4>
                  <span className="text-[13px] font-medium text-ink-soft">Fully booked and ready</span>
                </div>
              </div>
              <span className="text-2xl font-bold text-ink pr-2">{confirmed}</span>
            </div>

            <div className="group flex items-center justify-between p-4 bg-surface-alt/60 hover:bg-white rounded-xl border border-border hover:border-border-hover hover:shadow-sm transition-all duration-fast">
              <div className="flex items-center gap-4">
                <div className="w-1.5 h-10 rounded-full bg-blue-500" />
                <div>
                  <h4 className="font-semibold text-ink text-sm">Past Travelers</h4>
                  <span className="text-[13px] font-medium text-ink-soft">Completed expeditions</span>
                </div>
              </div>
              <span className="text-2xl font-bold text-ink pr-2">{pastTravelers}</span>
            </div>
            
          </div>
        </div>

        {/* Content Calendar Progress */}
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-3">
             <div className="w-9 h-9 rounded-2xl bg-white border border-border flex items-center justify-center text-ink shadow-sm">
               <TrendingUp size={18} />
             </div>
             <h3 className="section-title">Content Progress</h3>
          </div>
          
          <div className="card-interactive p-8 flex flex-col justify-center gap-10 h-full min-h-[300px]">
            <div className="text-center mt-4">
              <h4 className="text-[80px] leading-none font-black text-ink tracking-tighter mb-2">{contentProgress}%</h4>
              <p className="text-[11px] font-bold text-ink-soft uppercase tracking-widest">Completion Rate</p>
            </div>
            
            <div className="flex flex-col gap-5 mt-auto">
              {/* Dynamic Progress Bar */}
              <div className="w-full bg-surface-alt rounded-full h-3 border border-border overflow-hidden flex shadow-inner">
                <div 
                  className="bg-accent h-full transition-all duration-700 ease-out" 
                  style={{ width: `${contentProgress}%` }}
                />
                <div 
                  className="bg-accent-soft h-full transition-all duration-700 ease-out"
                  style={{ width: `${totalContent > 0 ? Math.round((draftedContent / totalContent) * 100) : 0}%` }}
                  title="Drafted"
                />
              </div>
              
              <div className="flex justify-between items-center text-[13px] font-medium pt-1">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-accent shadow-sm"></div>
                  <span className="text-ink-soft">Posted ({postedContent})</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-accent-soft border border-accent/20"></div>
                  <span className="text-ink-soft">Drafted ({draftedContent})</span>
                </div>
                <div className="flex text-right">
                  <span className="text-ink font-semibold">Total: {totalContent}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
