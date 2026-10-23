import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { 
  Package, 
  Calendar, 
  MapPin, 
  Search, 
  Plus, 
  ArrowUpRight, 
  X, 
  AlertCircle, 
  Mountain, 
  Snowflake, 
  Map, 
  Sun, 
  Moon, 
  AlignLeft, 
  Type, 
  ArrowRight, 
  User, 
  Trash2,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Compass,
  Sliders,
  Sparkles
} from 'lucide-react';
import { getTrips, getBookingsWithDetails, createTrip, updateTrip, getCustomers, deleteTrips } from '../services/api';
import { useDialog } from '../Store';

const getTripImage = (trip) => {
  const name = String(trip?.name || '').toLowerCase();
  const cat = String(trip?.product_category || '').toLowerCase();
  if (name.includes('ski') || name.includes('winter') || name.includes('snow') || cat.includes('ski')) {
    return "https://images.unsplash.com/photo-1551524164-687a55dd1126?q=80&w=800&auto=format&fit=crop";
  } else if (name.includes('everest') || name.includes('base camp') || name.includes('nepal')) {
    return "https://images.unsplash.com/photo-1544735716-392fe2489ffa?q=80&w=800&auto=format&fit=crop";
  } else if (name.includes('kuari') || name.includes('trek') || cat.includes('trek')) {
    return "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=800&auto=format&fit=crop";
  } else if (name.includes('city') || cat.includes('city') || cat.includes('tour')) {
    return "https://images.unsplash.com/photo-1449844908441-8829872d2607?q=80&w=800&auto=format&fit=crop";
  }
  return "https://images.unsplash.com/photo-1506461883276-594a12b11cb3?q=80&w=800&auto=format&fit=crop";
};

const formatSafeDate = (dateString) => {
  if (!dateString) return 'Unscheduled';
  const d = new Date(dateString);
  if (isNaN(d)) return 'Invalid Date';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

// SVG Radial Progress Ring Component (Cloning Vertix Reference 3 gauge)
function RadialGauge({ percentage = 0, size = 96, strokeWidth = 8, color = "#FF5722", trackColor = "#E2E8F0" }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedPercent = Math.min(100, Math.max(0, percentage));
  const strokeDashoffset = circumference - (clampedPercent / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Track circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Progress arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      {/* Central numeral */}
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-base font-black text-obsidian tracking-tight">
          {clampedPercent}%
        </span>
      </div>
    </div>
  );
}

export default function TripInventory() {
  const { showAlert, showConfirm } = useDialog();
  const [trips, setTrips] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewingTrip, setViewingTrip] = useState(null);
  const [editingTrip, setEditingTrip] = useState(false);
  const [newTrip, setNewTrip] = useState({
    name: '',
    product_category: 'Trek',
    days: 1,
    nights: 0,
    notes: '',
    campaign_start_date: '',
    campaign_end_date: ''
  });
  const [noCampaignYet, setNoCampaignYet] = useState(false);
  const [editNoCampaign, setEditNoCampaign] = useState(false);
  const [selectedTrips, setSelectedTrips] = useState([]);
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  // Vertix Reference 3 Automation Switches State
  const [automations, setAutomations] = useState({
    autoWaitlist: true,
    medicalScreening: true,
    guideLock: true,
    gearPing: false
  });

  const toggleAutomation = (key) => {
    setAutomations(prev => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  async function fetchInventory() {
    try {
      setLoading(true);
      const [tripsData, bookingsData, customersData] = await Promise.all([
        getTrips(),
        getBookingsWithDetails(),
        getCustomers()
      ]);
      setTrips(tripsData || []);
      setBookings(bookingsData || []);
      setCustomers(customersData || []);
    } catch (error) {
      console.error("Error fetching inventory:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateTrip(e) {
    e.preventDefault();
    try {
      const tripData = { ...newTrip };
      if (noCampaignYet) {
        tripData.campaign_start_date = null;
        tripData.campaign_end_date = null;
      }
      const created = await createTrip(tripData);
      setTrips([...trips, created]);
      setIsModalOpen(false);
      setNewTrip({ name: '', product_category: 'Trek', days: 1, nights: 0, notes: '', campaign_start_date: '', campaign_end_date: '' });
      setNoCampaignYet(false);
      showAlert('Expedition Added', `Created ${created.name} successfully!`, 'success');
    } catch (error) {
      showAlert('Error', "Failed to schedule trip: " + error.message, 'error');
    }
  }

  async function handleUpdateTrip(e) {
    e.preventDefault();
    try {
      const tripData = { ...viewingTrip };
      if (editNoCampaign) {
        tripData.campaign_start_date = null;
        tripData.campaign_end_date = null;
      }
      const updated = await updateTrip(viewingTrip.id, tripData);
      setTrips(trips.map(t => t.id === updated.id ? updated : t));
      setEditingTrip(false);
      showAlert('Updated', `Expedition details saved!`, 'success');
    } catch (error) {
      showAlert('Error', "Failed to update trip: " + error.message, 'error');
    }
  }

  async function handleDeleteSelectedTrips() {
    if (selectedTrips.length === 0) return;
    const confirmed = await showConfirm('Delete Expeditions', `Are you sure you want to permanently delete ${selectedTrips.length} selected expeditions?`, 'Delete', true);
    if (!confirmed) return;

    try {
      await deleteTrips(selectedTrips);
      setTrips(trips.filter(t => !selectedTrips.includes(t.id)));
      setCustomers(customers.map(c => 
        selectedTrips.includes(c.interested_trip_id) ? { ...c, interested_trip_id: null } : c
      ));
      setSelectedTrips([]);
      setIsSelectionMode(false);
      showAlert('Deleted', 'Expeditions removed from catalog.', 'success');
    } catch (error) {
      showAlert('Error', "Failed to delete trips: " + error.message, 'error');
    }
  }

  const toggleSelectTrip = (e, tripId) => {
    e.stopPropagation();
    if (selectedTrips.includes(tripId)) {
      setSelectedTrips(selectedTrips.filter(id => id !== tripId));
    } else {
      setSelectedTrips([...selectedTrips, tripId]);
    }
  };

  // Aggregate gear requirements from all bookings
  const aggregatedGear = bookings.reduce((acc, booking) => {
    if (booking && booking.gear_requirements && booking.gear_requirements.notes) {
      const tripName = booking.trips?.name || 'General Expedition';
      if (!acc[tripName]) acc[tripName] = [];
      acc[tripName].push({
        customer: booking.customers?.name || 'Unknown Adventurer',
        notes: booking.gear_requirements.notes
      });
    }
    return acc;
  }, {});

  const filteredTrips = trips.filter(trip => {
    const matchesSearch = !searchQuery || (
      String(trip?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(trip?.product_category || '').toLowerCase().includes(searchQuery.toLowerCase())
    );
    const matchesCategory = categoryFilter === 'All' || trip?.product_category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  // Calculate high-level capacity totals
  const totalSlotsCapacity = trips.length * 16;
  const totalAssignedPax = customers.reduce((sum, c) => sum + (parseInt(c?.group_size) || 1), 0);
  const fleetOccupancy = totalSlotsCapacity > 0 ? Math.round((totalAssignedPax / totalSlotsCapacity) * 100) : 0;

  return (
    <div className="flex flex-col gap-8 pb-20 animate-fadeIn">
      
      {/* ── Top Header Section (Vertix Aesthetic) ───────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-coral animate-pulse" />
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Expedition Operations</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-obsidian tracking-tight">Expeditions & Inventory</h1>
          <p className="text-xs md:text-sm text-slate-500 mt-1 font-medium">
            Schedule departures, monitor radial slot goals, and review gear requisitions.
          </p>
        </div>

        {/* Top Action Pills */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Capsule Input */}
          <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-slate-200/80 shadow-xs focus-within:border-coral focus-within:ring-2 focus-within:ring-coral/10 w-full sm:w-56 transition-all">
            <Search size={14} className="text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search expeditions..."
              className="bg-transparent border-none outline-none font-sans text-xs font-semibold text-slate-800 placeholder-slate-400 w-full p-0"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-700">
                <X size={13} />
              </button>
            )}
          </div>

          {isSelectionMode ? (
            <button 
              onClick={() => selectedTrips.length > 0 ? handleDeleteSelectedTrips() : setIsSelectionMode(false)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all shadow-xs ${
                selectedTrips.length > 0 ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Trash2 size={13} />
              <span>{selectedTrips.length > 0 ? `Delete (${selectedTrips.length})` : 'Cancel'}</span>
            </button>
          ) : (
            <button 
              onClick={() => setIsSelectionMode(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-slate-700 border border-slate-200/80 text-xs font-semibold hover:bg-slate-50 transition-all shadow-xs"
            >
              <Trash2 size={13} className="text-slate-400" />
              <span className="hidden sm:inline">Manage Catalog</span>
            </button>
          )}

          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-obsidian hover:bg-black text-white text-xs font-bold transition-all shadow-sm active:scale-95"
          >
            <Plus size={14} />
            <span>Add Expedition</span>
          </button>
        </div>
      </div>

      {/* ── Vertix Reference 3 Top Section: 2 Columns ────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column (7 cols): Total Active Expeditions & Slot Velocity */}
        <div className="lg:col-span-7 vertix-card rounded-squircle p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Fleet Booking Velocity</span>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <TrendingUp size={12} /> +14.2% YoY
              </span>
            </div>

            <div className="flex items-baseline gap-3 mb-1">
              <h2 className="text-3xl font-black text-obsidian tracking-tight">
                {trips.length} Active Expeditions
              </h2>
              <span className="text-xs font-bold text-slate-400">
                ({fleetOccupancy}% Occupancy)
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              {totalAssignedPax} total passengers locked across mountain departures this season.
            </p>
          </div>

          {/* Dual-tone Departure Density Stacked Bar Chart */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-3">
              <span>Monthly Departure Velocity</span>
              <div className="flex items-center gap-3 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-coral" />
                  <span>Confirmed</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-obsidian" />
                  <span>Pipeline</span>
                </div>
              </div>
            </div>

            {/* Visual Bars for Months */}
            <div className="grid grid-cols-6 gap-3 items-end h-32 pt-4">
              {[
                { month: 'May', confirmed: 65, pipeline: 20 },
                { month: 'Jun', confirmed: 80, pipeline: 15 },
                { month: 'Jul', confirmed: 45, pipeline: 30 },
                { month: 'Aug', confirmed: 90, pipeline: 10 },
                { month: 'Sep', confirmed: 75, pipeline: 20 },
                { month: 'Oct', confirmed: 85, pipeline: 12 },
              ].map((bar, idx) => (
                <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end group">
                  <div className="w-full flex flex-col justify-end gap-1 h-24 rounded-lg overflow-hidden p-0.5 bg-slate-100 group-hover:bg-slate-200/80 transition-colors">
                    {/* Pipeline dark top */}
                    <div 
                      className="w-full bg-obsidian rounded-sm transition-all duration-700" 
                      style={{ height: `${bar.pipeline}%` }}
                      title={`Pipeline: ${bar.pipeline}%`}
                    />
                    {/* Confirmed coral bottom */}
                    <div 
                      className="w-full bg-coral rounded-sm transition-all duration-700" 
                      style={{ height: `${bar.confirmed}%` }}
                      title={`Confirmed: ${bar.confirmed}%`}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-slate-500">{bar.month}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Vertix Reference 3 Automation & Guardrail Switches */}
        <div className="lg:col-span-5 vertix-card rounded-squircle p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Automations</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <h3 className="text-xl font-black text-obsidian tracking-tight mb-1">
              Safety & Seat Guardrails
            </h3>
            <p className="text-xs text-slate-500 font-medium mb-5">
              Active system triggers protecting mountain departure capacity.
            </p>

            {/* List of 4 Coral Switch Controls */}
            <div className="space-y-4">
              
              {/* Switch 1 */}
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-2xl hover:bg-slate-50 transition-colors">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-obsidian">Auto-fill Waitlist from Leads</span>
                  <span className="text-[11px] text-slate-400">Pings oldest lead when a booked slot opens</span>
                </div>
                <div 
                  onClick={() => toggleAutomation('autoWaitlist')}
                  className={`vertix-switch shrink-0 ${automations.autoWaitlist ? 'vertix-switch-active' : ''}`}
                >
                  <div className={`vertix-switch-thumb ${automations.autoWaitlist ? 'vertix-switch-thumb-active' : ''}`} />
                </div>
              </div>

              {/* Switch 2 */}
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-2xl hover:bg-slate-50 transition-colors">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-obsidian">Altitude Medical Pre-screening</span>
                  <span className="text-[11px] text-slate-400">Mandate doctor certificate for above 12,000 ft</span>
                </div>
                <div 
                  onClick={() => toggleAutomation('medicalScreening')}
                  className={`vertix-switch shrink-0 ${automations.medicalScreening ? 'vertix-switch-active' : ''}`}
                >
                  <div className={`vertix-switch-thumb ${automations.medicalScreening ? 'vertix-switch-thumb-active' : ''}`} />
                </div>
              </div>

              {/* Switch 3 */}
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-2xl hover:bg-slate-50 transition-colors">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-obsidian">Expedition Guide Auto-lock</span>
                  <span className="text-[11px] text-slate-400">Lock lead Sherpa once departure reaches 75%</span>
                </div>
                <div 
                  onClick={() => toggleAutomation('guideLock')}
                  className={`vertix-switch shrink-0 ${automations.guideLock ? 'vertix-switch-active' : ''}`}
                >
                  <div className={`vertix-switch-thumb ${automations.guideLock ? 'vertix-switch-thumb-active' : ''}`} />
                </div>
              </div>

              {/* Switch 4 */}
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-2xl hover:bg-slate-50 transition-colors">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-obsidian">Automated WhatsApp Gear Ping</span>
                  <span className="text-[11px] text-slate-400">Sends gear list 14 days before start date</span>
                </div>
                <div 
                  onClick={() => toggleAutomation('gearPing')}
                  className={`vertix-switch shrink-0 ${automations.gearPing ? 'vertix-switch-active' : ''}`}
                >
                  <div className={`vertix-switch-thumb ${automations.gearPing ? 'vertix-switch-thumb-active' : ''}`} />
                </div>
              </div>

            </div>
          </div>
        </div>

      </div>

      {/* ── Category Filter Continuous Capsule Bar ───────────────── */}
      <div className="flex items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-white rounded-full border border-slate-200/80 shadow-xs">
          {['All', 'Trek', 'Ski Course', 'Tour'].map((cat) => {
            const count = cat === 'All' 
              ? trips.length 
              : trips.filter(t => t.product_category === cat).length;
            const isActive = categoryFilter === cat;

            return (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                  isActive ? 'bg-obsidian text-white shadow-xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <span>{cat}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <span className="text-xs font-bold text-slate-400">
          Showing {filteredTrips.length} active goals
        </span>
      </div>

      {/* ── Bottom Section: 5 Radial Progress Gauge Cards (Vertix Ref 3) ──── */}
      {loading ? (
        <div className="vertix-card rounded-squircle p-16 text-center text-slate-400 text-xs font-bold flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-coral border-t-transparent animate-spin" />
          <span>Loading expedition inventory...</span>
        </div>
      ) : filteredTrips.length === 0 ? (
        <div className="vertix-card rounded-squircle p-16 text-center text-slate-500 text-sm">
          No expeditions match your current search or category filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredTrips.map((trip, idx) => {
            const assignedCustomers = customers.filter(c => c && c.interested_trip_id === trip.id);
            const totalPax = assignedCustomers.reduce((sum, c) => sum + (parseInt(c?.group_size) || 1), 0);
            const totalRevenue = assignedCustomers.reduce((sum, c) => sum + (Number(c?.amount_paid) || 0), 0);
            
            // Capacity target (default 16 seats for expeditions)
            const targetCapacity = 16;
            const percentage = Math.min(100, Math.round((totalPax / targetCapacity) * 100));
            const isSelected = selectedTrips.includes(trip.id);

            return (
              <div
                key={trip.id}
                onClick={() => {
                  if (isSelectionMode) {
                    toggleSelectTrip({ stopPropagation: () => {} }, trip.id);
                  } else {
                    setViewingTrip(trip);
                    setEditingTrip(false);
                    setEditNoCampaign(!trip.campaign_start_date);
                  }
                }}
                className={`vertix-card vertix-card-hover rounded-squircle p-6 flex flex-col justify-between cursor-pointer relative group ${
                  isSelected ? 'ring-2 ring-coral' : ''
                }`}
              >
                {/* Top Row: Category pill + Days */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                      {trip.product_category || 'Trek'}
                    </span>

                    {isSelectionMode ? (
                      <input 
                        type="checkbox" 
                        checked={isSelected}
                        onChange={(e) => toggleSelectTrip(e, trip.id)}
                        className="rounded border-slate-300 text-coral focus:ring-coral w-4 h-4 cursor-pointer"
                      />
                    ) : (
                      <span className="text-xs font-bold text-slate-400">
                        {trip.days}D / {trip.nights}N
                      </span>
                    )}
                  </div>

                  {/* Radial Progress Ring Centerpiece (Vertix Ref 3) */}
                  <div className="flex flex-col items-center justify-center my-3">
                    <RadialGauge 
                      percentage={percentage} 
                      size={100} 
                      strokeWidth={8} 
                      color="#FF5722" 
                      trackColor="#F1F5F9"
                    />
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-2">
                      Slot Goal
                    </span>
                  </div>

                  {/* Trip Title & Departure Date */}
                  <div className="text-center mt-2 mb-4">
                    <h3 className="text-base font-extrabold text-obsidian tracking-tight line-clamp-1 group-hover:text-coral transition-colors">
                      {trip.name}
                    </h3>
                    <p className="text-xs text-slate-400 font-semibold mt-0.5">
                      {formatSafeDate(trip.campaign_start_date)} - {formatSafeDate(trip.campaign_end_date)}
                    </p>
                  </div>
                </div>

                {/* Bottom Row: Seat count & Revenue badge */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Occupancy</span>
                    <span className="text-xs font-black text-obsidian">
                      {totalPax} of {targetCapacity} Seats
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Revenue</span>
                    <span className="text-xs font-extrabold text-coral">
                      ₹{totalRevenue.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* ── Active Gear Requests Section ─────────────────────────── */}
      <div className="vertix-card rounded-squircle p-6 mt-4">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-200 text-coral flex items-center justify-center">
              <Package size={16} />
            </div>
            <div>
              <h3 className="text-sm font-black text-obsidian">Active Mountain Gear Requests</h3>
              <p className="text-[11px] text-slate-400">Aggregated equipment requirements logged across booked travelers</p>
            </div>
          </div>
          <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
            {Object.keys(aggregatedGear).length} Expeditions
          </span>
        </div>

        {Object.keys(aggregatedGear).length === 0 ? (
          <div className="text-center py-6 text-xs text-slate-400 font-semibold">
            No custom gear requests currently logged for upcoming expeditions.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(aggregatedGear).map(([tripName, reqs]) => (
              <div key={tripName} className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/70">
                <span className="text-xs font-black text-obsidian block mb-2 truncate">{tripName}</span>
                <div className="space-y-2">
                  {reqs.map((req, i) => (
                    <div key={i} className="text-xs bg-white p-2.5 rounded-xl border border-slate-100">
                      <div className="font-bold text-slate-700">{req.customer}</div>
                      <div className="text-slate-500 text-[11px] mt-0.5 leading-relaxed">{req.notes}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Add Expedition Modal ─────────────────────────────────── */}
      {isModalOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 animate-fadeIn">
          <div className="modal-backdrop" onClick={() => setIsModalOpen(false)} />
          
          <div className="modal-panel w-full max-w-4xl max-h-[90vh] flex flex-col md:flex-row overflow-hidden rounded-squircle bg-white shadow-2xl">
            {/* Left Column Image */}
            <div className="w-full md:w-5/12 relative overflow-hidden flex flex-col justify-between p-8 shrink-0 border-b md:border-b-0 md:border-r border-slate-100 min-h-[260px]">
              <img src="/expedition_cover.jpg" alt="Expedition" className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/20" />
              
              <div className="relative z-10">
                <span className="text-[10px] font-bold tracking-widest uppercase text-coral mb-2 block">Catalog Master</span>
                <h2 className="text-2xl md:text-3xl font-extrabold text-white leading-tight mb-2">
                  Add Expedition
                </h2>
                <p className="text-white/80 text-xs leading-relaxed">
                  Schedule a new mountain trek, ski clinic, or wilderness tour in the Olixora inventory.
                </p>
              </div>

              <div className="relative z-10 hidden md:flex flex-col gap-3 mt-6">
                <div className="flex items-center gap-2.5 text-white/90 text-xs font-semibold">
                  <Mountain size={14} className="text-coral" />
                  <span>Category & Itinerary</span>
                </div>
                <div className="flex items-center gap-2.5 text-white/90 text-xs font-semibold">
                  <Calendar size={14} className="text-coral" />
                  <span>Departure Window</span>
                </div>
              </div>
            </div>

            {/* Right Column Form */}
            <div className="w-full md:w-7/12 p-6 md:p-8 bg-white relative overflow-y-auto custom-scrollbar">
              <button 
                onClick={() => setIsModalOpen(false)}
                className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 z-10"
              >
                <X size={18} />
              </button>

              <form id="create-trip-form" onSubmit={handleCreateTrip} className="flex flex-col gap-4">
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-700">Product Category</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['Trek', 'Ski Course', 'Tour'].map(cat => (
                      <button
                        type="button"
                        key={cat}
                        onClick={() => setNewTrip({...newTrip, product_category: cat})}
                        className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                          newTrip.product_category === cat 
                            ? 'bg-obsidian text-white border-obsidian' 
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-700">Expedition Name *</label>
                  <input 
                    type="text" 
                    required 
                    value={newTrip.name}
                    onChange={e => setNewTrip({...newTrip, name: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none"
                    placeholder="e.g. Kedarkantha Winter Summit"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-slate-700">Days</label>
                    <input 
                      type="number" 
                      required 
                      min="1"
                      value={newTrip.days}
                      onChange={e => setNewTrip({...newTrip, days: parseInt(e.target.value) || 1})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-slate-700">Nights</label>
                    <input 
                      type="number" 
                      required 
                      min="0"
                      value={newTrip.nights}
                      onChange={e => setNewTrip({...newTrip, nights: parseInt(e.target.value) || 0})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">Departure Window</label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-500">
                      <input 
                        type="checkbox" 
                        checked={noCampaignYet} 
                        onChange={(e) => setNoCampaignYet(e.target.checked)}
                        className="rounded border-slate-300 text-coral focus:ring-coral w-3.5 h-3.5"
                      />
                      <span>Unscheduled</span>
                    </label>
                  </div>
                  
                  {!noCampaignYet && (
                    <div className="grid grid-cols-2 gap-3">
                      <input 
                        type="date" 
                        value={newTrip.campaign_start_date}
                        onChange={e => setNewTrip({...newTrip, campaign_start_date: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none"
                        required={!noCampaignYet}
                      />
                      <input 
                        type="date" 
                        value={newTrip.campaign_end_date}
                        onChange={e => setNewTrip({...newTrip, campaign_end_date: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none"
                        required={!noCampaignYet}
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-700">Notes / Logistics</label>
                  <textarea 
                    rows="2"
                    value={newTrip.notes}
                    onChange={e => setNewTrip({...newTrip, notes: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 resize-none focus:outline-none"
                    placeholder="e.g. Crampons required, altitude sickness protocols apply"
                  />
                </div>

                <div className="mt-4 flex justify-end gap-2.5">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50">
                    Cancel
                  </button>
                  <button type="submit" className="px-6 py-2 rounded-full bg-obsidian hover:bg-black text-white text-xs font-bold shadow-sm">
                    Save Expedition
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Trip Details & Edit Drawer ───────────────────────────── */}
      {viewingTrip && (() => {
        const tripCustomers = customers.filter(c => c.interested_trip_id === viewingTrip.id);
        const statusCounts = tripCustomers.reduce((acc, c) => {
          const s = c.status || 'Lead';
          acc[s] = (acc[s] || 0) + 1;
          return acc;
        }, {});

        return createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-end animate-fadeIn">
            <div className="modal-backdrop" onClick={() => setViewingTrip(null)} />
            <div className="drawer-panel w-full max-w-md h-full flex flex-col bg-white shadow-2xl overflow-hidden">
              
              {/* Header */}
              <div className="relative pt-10 pb-6 px-8 border-b border-slate-100 bg-slate-50/70">
                <button 
                  onClick={() => setViewingTrip(null)}
                  className="absolute top-4 right-4 p-2 rounded-full bg-white text-slate-400 hover:text-slate-700 shadow-xs"
                >
                  <X size={18} />
                </button>
                
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-coral block mb-1">
                  {viewingTrip.product_category || 'Trek'}
                </span>
                <h3 className="text-xl font-black text-obsidian tracking-tight">
                  {viewingTrip.name}
                </h3>
                
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {Object.entries(statusCounts).map(([status, count]) => (
                    <span key={status} className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-slate-200 text-slate-700">
                      {status}: {count}
                    </span>
                  ))}
                </div>
              </div>

              {/* Scrollable Body */}
              <div className="p-6 flex-1 overflow-y-auto space-y-6 custom-scrollbar">
                {editingTrip ? (
                  <form id="update-trip-form" onSubmit={handleUpdateTrip} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-700">Product Category</label>
                      <div className="grid grid-cols-3 gap-2">
                        {['Trek', 'Ski Course', 'Tour'].map(cat => (
                          <button
                            type="button"
                            key={cat}
                            onClick={() => setViewingTrip({...viewingTrip, product_category: cat})}
                            className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                              viewingTrip.product_category === cat 
                                ? 'bg-obsidian text-white border-obsidian' 
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-slate-700">Expedition Name</label>
                      <input 
                        type="text" 
                        required 
                        value={viewingTrip.name} 
                        onChange={e => setViewingTrip({...viewingTrip, name: e.target.value})} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1">
                        <label className="text-xs font-bold text-slate-700">Days</label>
                        <input 
                          type="number" 
                          required 
                          min="1"
                          value={viewingTrip.days} 
                          onChange={e => setViewingTrip({...viewingTrip, days: parseInt(e.target.value) || 1})} 
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-xs font-bold text-slate-700">Nights</label>
                        <input 
                          type="number" 
                          required 
                          min="0"
                          value={viewingTrip.nights} 
                          onChange={e => setViewingTrip({...viewingTrip, nights: parseInt(e.target.value) || 0})} 
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-700">Departure Window</label>
                        <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-500">
                          <input 
                            type="checkbox" 
                            checked={editNoCampaign} 
                            onChange={(e) => setEditNoCampaign(e.target.checked)}
                            className="rounded border-slate-300 text-coral focus:ring-coral w-3.5 h-3.5"
                          />
                          <span>Unscheduled</span>
                        </label>
                      </div>
                      
                      {!editNoCampaign && (
                        <div className="grid grid-cols-2 gap-3">
                          <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Start Date</label>
                            <input 
                              type="date" 
                              required={!editNoCampaign}
                              value={viewingTrip.campaign_start_date ? viewingTrip.campaign_start_date.split('T')[0] : ''} 
                              onChange={e => setViewingTrip({...viewingTrip, campaign_start_date: e.target.value})} 
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral" 
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">End Date</label>
                            <input 
                              type="date" 
                              required={!editNoCampaign}
                              value={viewingTrip.campaign_end_date ? viewingTrip.campaign_end_date.split('T')[0] : ''} 
                              onChange={e => setViewingTrip({...viewingTrip, campaign_end_date: e.target.value})} 
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral" 
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-slate-700">Notes / Logistics</label>
                      <textarea 
                        rows="2"
                        value={viewingTrip.notes || ''} 
                        onChange={e => setViewingTrip({...viewingTrip, notes: e.target.value})} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold resize-none focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral"
                        placeholder="e.g. Crampons required, altitude sickness protocols apply"
                      />
                    </div>
                  </form>
                ) : (
                  <>
                    {/* Expedition Timing & Logistics */}
                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Expedition Schedule & Notes</span>
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-slate-400 font-bold uppercase">Departure Window</span>
                          <span className="font-bold text-obsidian">
                            {viewingTrip.campaign_start_date 
                              ? `${formatSafeDate(viewingTrip.campaign_start_date)} - ${formatSafeDate(viewingTrip.campaign_end_date)}`
                              : 'Unscheduled / Open Window'}
                          </span>
                        </div>
                        {viewingTrip.notes && (
                          <div className="pt-2 border-t border-slate-200/60">
                            <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Logistics / Season Notes</span>
                            <p className="text-slate-700 leading-relaxed font-medium">{viewingTrip.notes}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Assigned Adventurers</span>
                      <div className="space-y-2">
                        {tripCustomers.length === 0 ? (
                          <div className="text-center py-4 text-xs text-slate-400 font-semibold bg-slate-50 rounded-2xl border border-slate-100">
                            No adventurers assigned to this expedition yet.
                          </div>
                        ) : (
                          tripCustomers.map(c => (
                            <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                              <span className="text-xs font-bold text-obsidian">{c.name}</span>
                              <span className="text-[10px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded-full border border-slate-200">
                                {c.status}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Confirmed Bookings</span>
                      <div className="space-y-2">
                        {bookings.filter(b => b.trip_id === viewingTrip.id).length === 0 ? (
                          <div className="text-center py-4 text-xs text-slate-400 font-semibold bg-slate-50 rounded-2xl border border-slate-100">
                            No paid bookings logged yet.
                          </div>
                        ) : (
                          bookings.filter(b => b.trip_id === viewingTrip.id).map(b => (
                            <div key={b.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                              <span className="text-xs font-bold text-obsidian">{b.customers?.name}</span>
                              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                Confirmed
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Drawer Footer */}
              <div className="p-4 border-t border-slate-100 bg-slate-50/80 flex gap-2">
                {editingTrip ? (
                  <>
                    <button onClick={() => setEditingTrip(false)} className="flex-1 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-600">Cancel</button>
                    <button type="submit" form="update-trip-form" className="flex-1 py-2 rounded-full bg-coral text-white text-xs font-bold">Save Changes</button>
                  </>
                ) : (
                  <button onClick={() => setEditingTrip(true)} className="w-full py-2.5 rounded-full bg-obsidian text-white text-xs font-bold shadow-sm">Edit Expedition</button>
                )}
              </div>
            </div>
          </div>,
          document.body
        );
      })()}

    </div>
  );
}
