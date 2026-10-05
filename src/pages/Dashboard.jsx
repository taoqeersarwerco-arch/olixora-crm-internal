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
          <div className="flex items-center gap-2 w-full sm:w-auto bg-surface-alt p-1 rounded-btn border border-border shadow-sm">
            <div className="relative flex items-center">
              <Calendar size={14} className="absolute left-3 text-ink-muted" />
              <input 
                type="date" 
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="bg-transparent border-none text-sm font-medium text-ink focus:ring-0 pl-8 pr-2 py-1.5 cursor-pointer outline-none"
                title="Start Date"
              />
            </div>
            <span className="text-ink-muted/50 text-xs">-</span>
            <div className="relative flex items-center">
              <input 
                type="date" 
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="bg-transparent border-none text-sm font-medium text-ink focus:ring-0 px-2 py-1.5 cursor-pointer outline-none"
                title="End Date"
              />
            </div>
          </div>
          {(startDate || endDate) && (
            <button 
              onClick={() => { setStartDate(''); setEndDate(''); }}
              className="text-xs font-semibold text-accent hover:text-accent-hover transition-colors"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* KPI Cards */}
        <div className="minimal-card p-6 flex flex-col gap-4 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-ink-soft uppercase tracking-wider">Total Revenue</span>
            <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent border border-accent/20">
              <IndianRupee size={18} />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-ink">₹{totalRevenue.toLocaleString()}</h3>
            <span className="text-xs font-medium text-ink-muted mt-1 inline-block">Total collected</span>
          </div>
        </div>

        <div className="minimal-card p-6 flex flex-col gap-4 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-ink-soft uppercase tracking-wider">Total Customers</span>
            <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-600 border border-blue-500/20">
              <Users size={18} />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-ink mb-1">{totalCustomers}</h3>
            <div className="mb-2">
              <span className="px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-700 text-xs font-bold border border-blue-500/20">
                {totalPax} Total Travelers
              </span>
            </div>
            <span className="text-xs font-medium text-ink-muted inline-block">Listed in Customer 360</span>
          </div>
        </div>

        <div className="minimal-card p-6 flex flex-col gap-4 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-ink-soft uppercase tracking-wider">Listed Trips</span>
            <div className="w-10 h-10 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-600 border border-orange-500/20">
              <Map size={18} />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-ink">{totalTrips}</h3>
            <span className="text-xs font-medium text-ink-muted mt-1 inline-block">Active inventory</span>
          </div>
        </div>

        <div className="minimal-card p-6 flex flex-col gap-4 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-ink-soft uppercase tracking-wider">Conversion</span>
            <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center text-green-600 border border-green-500/20">
              <TrendingUp size={18} />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-ink">
              {totalCustomers > 0 ? Math.round(((confirmed + booked + pastTravelers) / totalCustomers) * 100) : 0}%
            </h3>
            <span className="text-xs font-medium text-ink-muted mt-1 inline-block">Leads to booked ratio</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Pipeline Breakdown */}
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-3">
             <div className="w-9 h-9 rounded-full bg-surface-alt border border-border flex items-center justify-center text-ink">
               <Users size={18} />
             </div>
             <h3 className="section-title">Pipeline Breakdown</h3>
          </div>
          
          <div className="bg-white rounded-[20px] border border-border p-6 shadow-sm flex flex-col gap-4">
            
            <div className="flex items-center justify-between p-4 bg-[#FF9800]/5 border border-[#FF9800]/20 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#FF9800]/10 rounded-full flex items-center justify-center text-[#E65100]"><UserPlus size={18} /></div>
                <div>
                  <h4 className="font-bold text-ink text-sm">Leads / In Talks</h4>
                  <span className="text-xs font-medium text-ink-soft">Potential future travelers</span>
                </div>
              </div>
              <span className="text-2xl font-bold text-ink">{leads}</span>
            </div>

            <div className="flex items-center justify-between p-4 bg-[#FBC02D]/5 border border-[#FBC02D]/20 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#FBC02D]/10 rounded-full flex items-center justify-center text-[#F57F17]"><Clock size={18} /></div>
                <div>
                  <h4 className="font-bold text-ink text-sm">Booked</h4>
                  <span className="text-xs font-medium text-ink-soft">In process of confirmation</span>
                </div>
              </div>
              <span className="text-2xl font-bold text-ink">{booked}</span>
            </div>

            <div className="flex items-center justify-between p-4 bg-[#4CAF50]/5 border border-[#4CAF50]/20 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#4CAF50]/10 rounded-full flex items-center justify-center text-[#2E7D32]"><CheckCircle2 size={18} /></div>
                <div>
                  <h4 className="font-bold text-ink text-sm">Confirmed</h4>
                  <span className="text-xs font-medium text-ink-soft">Fully booked and ready</span>
                </div>
              </div>
              <span className="text-2xl font-bold text-ink">{confirmed}</span>
            </div>

            <div className="flex items-center justify-between p-4 bg-[#2196F3]/5 border border-[#2196F3]/20 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#2196F3]/10 rounded-full flex items-center justify-center text-[#1565C0]"><UserCheck size={18} /></div>
                <div>
                  <h4 className="font-bold text-ink text-sm">Past Travelers</h4>
                  <span className="text-xs font-medium text-ink-soft">Completed expeditions</span>
                </div>
              </div>
              <span className="text-2xl font-bold text-ink">{pastTravelers}</span>
            </div>
            
          </div>
        </div>

        {/* Content Calendar Progress */}
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-3">
             <div className="w-9 h-9 rounded-full bg-surface-alt border border-border flex items-center justify-center text-ink">
               <TrendingUp size={18} />
             </div>
             <h3 className="section-title">Content Progress</h3>
          </div>
          
          <div className="bg-white rounded-[20px] border border-border p-8 shadow-sm flex flex-col justify-center gap-8 h-full min-h-[300px]">
            <div className="text-center">
              <h4 className="text-6xl font-black text-ink tracking-tight mb-2">{contentProgress}%</h4>
              <p className="text-sm font-semibold text-ink-soft uppercase tracking-wider">Completion Rate</p>
            </div>
            
            {/* Dynamic Progress Bar */}
            <div className="w-full bg-surface-alt rounded-full h-8 border border-border overflow-hidden flex relative shadow-inner">
              <div 
                className="bg-accent h-full transition-all duration-1000 ease-out" 
                style={{ width: `${contentProgress}%` }}
              />
              <div 
                className="bg-warning h-full transition-all duration-1000 ease-out"
                style={{ width: `${totalContent > 0 ? Math.round((draftedContent / totalContent) * 100) : 0}%` }}
                title="Drafted"
              />
            </div>
            
            <div className="flex justify-between items-center text-sm font-medium pt-4 border-t border-border">
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-accent"></div>
                  <span className="text-ink-soft">Posted</span>
                </div>
                <span className="text-xl font-bold text-ink mt-1">{postedContent}</span>
              </div>
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-warning"></div>
                  <span className="text-ink-soft">Drafted</span>
                </div>
                <span className="text-xl font-bold text-ink mt-1">{draftedContent}</span>
              </div>
              <div className="flex flex-col text-right">
                <span className="text-ink-soft">Total</span>
                <span className="text-xl font-bold text-ink mt-1">{totalContent}</span>
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
