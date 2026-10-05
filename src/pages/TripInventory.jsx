import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Package, Calendar, MapPin, Search, Plus, ArrowUpRight, X, AlertCircle, Mountain, Snowflake, Map, Sun, Moon, AlignLeft, Type, ArrowRight, User, Trash2 } from 'lucide-react';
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
}

const formatSafeDate = (dateString) => {
  if (!dateString) return 'N/A';
  const d = new Date(dateString);
  if (isNaN(d)) return 'Invalid Date';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

export default function TripInventory() {
  const { showAlert, showConfirm } = useDialog();
  const [trips, setTrips] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  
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
      setTrips(tripsData);
      setBookings(bookingsData);
      setCustomers(customersData);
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
      const tripName = booking.trips?.name || 'Unknown Trip';
      if (!acc[tripName]) acc[tripName] = [];
      acc[tripName].push({
        customer: booking.customers?.name || 'Unknown',
        notes: booking.gear_requirements.notes
      });
    }
    return acc;
  }, {});

  const filteredTrips = trips.filter(trip => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      String(trip?.name || '').toLowerCase().includes(query) ||
      String(trip?.product_category || '').toLowerCase().includes(query)
    );
  });

  return (
    <div className="flex flex-col gap-10 animate-stagger-enter delay-50 pb-20">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-8 border-b border-border">
        <div>
          <span className="eyebrow">Operations</span>
          <h2 className="page-title">Trip & Gear Inventory</h2>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="flex-1 md:flex-none flex items-center gap-3 bg-white px-4 py-2.5 rounded-btn border border-border focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/10 transition-all duration-normal" style={{ boxShadow: 'var(--shadow-sm)' }}>
            <Search size={16} className="text-ink-muted" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search trips..." 
              className="bg-transparent border-none outline-none font-sans text-sm text-ink placeholder-ink-muted w-full md:w-48" 
            />
          </div>
          {isSelectionMode ? (
            <button 
              onClick={() => selectedTrips.length > 0 ? handleDeleteSelectedTrips() : setIsSelectionMode(false)}
              className={`shrink-0 text-sm font-semibold px-4 py-2.5 rounded-btn transition-colors ${selectedTrips.length > 0 ? 'bg-warning/10 text-warning hover:bg-warning/20' : 'bg-surface-alt text-ink-soft hover:bg-surface-alt/80'}`}
            >
              {selectedTrips.length > 0 ? `Delete ${selectedTrips.length} Selected` : 'Cancel Selection'}
            </button>
          ) : (
            <button 
              onClick={() => setIsSelectionMode(true)}
              className="btn-secondary shrink-0 !text-warning !border-warning/30 hover:!bg-warning/10"
            >
              <Trash2 size={16} /> <span className="hidden sm:inline">Delete Expeditions</span>
            </button>
          )}
          <button 
            onClick={() => setIsModalOpen(true)}
            className="btn-primary shrink-0"
          >
            <Plus size={16} /> <span className="hidden sm:inline">Add Expedition</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Trip Showcase */}
        <div className="xl:col-span-2 flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-surface-alt border border-border flex items-center justify-center text-ink">
              <Calendar size={18} />
            </div>
            <h3 className="section-title">Expedition Catalog</h3>
            {!loading && (
              <span className="px-2.5 py-0.5 rounded-full bg-ink/5 text-ink-soft text-xs font-bold border border-border">
                {trips.length} Total
              </span>
            )}
          </div>
          
          {loading ? (
             <div className="text-ink-muted text-center py-20 text-sm">Loading inventory...</div>
          ) : filteredTrips.length === 0 ? (
             <div className="text-ink-muted text-center py-20 text-sm border border-dashed border-border rounded-[16px]">
               No trips found matching your search.
             </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredTrips.map((trip, i) => {
                const isActiveCampaign = trip?.campaign_start_date && new Date(trip.campaign_end_date) >= new Date();
                const assignedCustomersList = customers.filter(c => c && c.interested_trip_id === trip?.id);
                const totalPax = assignedCustomersList.reduce((sum, c) => sum + (parseInt(c?.group_size) || 1), 0);
                const totalRevenue = assignedCustomersList.reduce((sum, c) => sum + (Number(c?.amount_paid) || 0), 0);
                
                return (
                  <div 
                    key={trip.id} 
                    onClick={() => { 
                      if (isSelectionMode) {
                        toggleSelectTrip({ stopPropagation: () => {} }, trip.id);
                      } else {
                        setViewingTrip(trip); setEditingTrip(false); setEditNoCampaign(!trip.campaign_start_date); 
                      }
                    }}
                    className={`group cursor-pointer animate-stagger-enter relative overflow-hidden rounded-[20px] border bg-white shadow-sm hover:shadow-md transition-all duration-normal flex flex-col ${isSelectionMode && selectedTrips.includes(trip.id) ? 'border-accent ring-2 ring-accent/20' : 'border-border'}`}
                    style={{ animationDelay: `${i * 100}ms`, animationFillMode: 'both' }}
                  >
                    {isSelectionMode && (
                      <div className="absolute top-4 left-4 z-20" onClick={(e) => toggleSelectTrip(e, trip.id)}>
                        <input 
                          type="checkbox" 
                          checked={selectedTrips.includes(trip.id)}
                          readOnly
                          className="w-5 h-5 rounded-md border-2 border-white text-accent focus:ring-accent accent-accent shadow-sm pointer-events-none"
                        />
                      </div>
                    )}
                    
                    {/* Visual Header */}
                    <div className="h-40 w-full relative overflow-hidden shrink-0">
                      <img 
                        src={getTripImage(trip)} 
                        alt={trip.name} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out" 
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent" />
                      
                      {!isSelectionMode && (
                        <div className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/20 backdrop-blur border border-white/30 flex items-center justify-center text-white group-hover:bg-white group-hover:text-ink transition-all duration-normal z-10">
                          <ArrowUpRight size={16} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </div>
                      )}
                      
                      <div className="absolute bottom-4 left-4 right-4 z-10">
                        <span className="text-[10px] font-bold tracking-[0.15em] uppercase text-white/90 drop-shadow-sm mb-1 block">
                          {trip.product_category || 'Trek'}
                        </span>
                        <h4 className="font-bold text-lg text-white leading-tight line-clamp-1 drop-shadow-sm">{trip.name}</h4>
                      </div>
                    </div>
                    
                    {/* Content Details */}
                    <div className="p-5 flex flex-col justify-between flex-1">
                      <div className="flex justify-between items-center mb-4">
                        <div className="flex items-center gap-1.5 text-ink-soft text-sm font-medium">
                          <MapPin size={14} className="text-accent" /> {trip.days} Days / {trip.nights} Nights
                        </div>
                        <div className="flex items-center gap-1.5 text-ink-soft text-xs font-semibold bg-surface-alt px-2 py-1 rounded-md border border-border" title={`${totalPax} passengers interested/assigned`}>
                          <User size={12} className="text-accent" /> 
                          {totalPax} {totalPax === 1 ? 'Pax' : 'Pax'}
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between pt-4 border-t border-border/60">
                        <div className="flex flex-col">
                          <span className={`text-[10px] font-bold uppercase tracking-wider ${isActiveCampaign ? 'text-accent' : 'text-ink-muted'}`}>
                            {isActiveCampaign ? 'Active Campaign' : 'Inactive'}
                          </span>
                          <span className="text-xs font-semibold text-ink-soft mt-0.5">
                            {formatSafeDate(trip?.campaign_start_date)} - {formatSafeDate(trip?.campaign_end_date)}
                          </span>
                        </div>
                        <div className="flex flex-col items-end">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                            Revenue
                          </span>
                          <span className="text-xs font-bold text-ink mt-0.5">
                            ₹{totalRevenue.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Gear Requirements */}
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-surface-alt border border-border flex items-center justify-center text-ink">
              <Package size={18} />
            </div>
            <h3 className="section-title">Active Gear Requests</h3>
          </div>
          
          <div className="minimal-card p-6 h-fit">
            {loading ? (
              <div className="text-ink-muted text-center py-10 text-sm">Loading gear data...</div>
            ) : Object.keys(aggregatedGear).length === 0 ? (
              <div className="text-ink-muted text-center py-10 text-sm">No gear requests logged.</div>
            ) : (
              <div className="flex flex-col gap-8">
                {Object.entries(aggregatedGear).map(([tripName, requests]) => (
                  <div key={tripName}>
                    <h4 className="text-xs font-bold text-ink-soft uppercase tracking-wider mb-3">{tripName}</h4>
                    <div className="flex flex-col gap-3">
                      {requests.map((req, i) => (
                        <div key={i} className="p-3 bg-surface-alt border border-border rounded-btn flex flex-col gap-1.5">
                          <span className="font-semibold text-sm text-ink">{req.customer}</span>
                          <span className="text-xs text-ink-soft leading-relaxed">{req.notes}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        
      </div>

      {/* ─── Add Expedition Modal ──────────────────────── */}
      {isModalOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8">
          <div className="modal-backdrop" onClick={() => setIsModalOpen(false)} />
          
          <div className="modal-panel w-full max-w-4xl max-h-[90vh] flex flex-col md:flex-row">
            {/* Left Column (Editorial Image) */}
            <div className="w-full md:w-5/12 relative overflow-hidden flex flex-col justify-between p-8 md:p-10 shrink-0 border-b md:border-b-0 md:border-r border-border min-h-[300px]">
              {/* Background Image & Gradient */}
              <img src="/expedition_cover.jpg" alt="Expedition" className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/40 to-ink/20 mix-blend-multiply" />
              <div className="absolute inset-0 bg-ink/30" />
              
              <div className="relative z-10">
                <span className="text-[10px] font-bold tracking-[0.15em] uppercase text-white/80 mb-3 block">Inventory</span>
                <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-white leading-tight mb-4">Add a new expedition</h2>
                <p className="text-white/80 leading-relaxed text-sm">
                  Create a new product offering in the inventory. Set the duration, category, and optionally campaign dates for tracking leads.
                </p>
              </div>

              <div className="relative z-10 hidden md:flex flex-col gap-6 mt-12">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur border border-white/20 flex items-center justify-center shrink-0">
                    <Package size={18} className="text-white" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-white text-sm">Product Categorization</h4>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur border border-white/20 flex items-center justify-center shrink-0">
                    <Calendar size={18} className="text-white" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-white text-sm">Campaign Planning</h4>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="w-full md:w-7/12 p-6 md:p-10 bg-white relative overflow-y-auto">
              <button 
                onClick={() => setIsModalOpen(false)}
                className="absolute top-4 right-4 btn-ghost !p-2 !rounded-full z-10"
              >
                <X size={18} />
              </button>

              <div className="bg-surface-alt rounded-[20px] p-6 md:p-8 border border-border">
                <form id="create-trip-form" onSubmit={handleCreateTrip} className="flex flex-col gap-5">
                  
                  <div className="flex flex-col gap-2">
                    <label className="input-label">Product Category</label>
                    <div className="grid grid-cols-3 gap-2">
                      {['Trek', 'Ski Course', 'Tour'].map(cat => (
                        <label 
                          key={cat}
                          className={`cursor-pointer px-2 py-3 rounded-btn flex flex-col items-center justify-center gap-1.5 text-center text-xs font-semibold transition-all duration-fast ease-spring active:scale-[0.97] ${
                            newTrip.product_category === cat 
                              ? 'bg-accent text-white shadow-btn border border-accent' 
                              : 'bg-white text-ink-soft border border-border hover:border-border-hover'
                          }`}
                        >
                          <input 
                            type="radio" 
                            className="hidden" 
                            name="product_category" 
                            value={cat} 
                            checked={newTrip.product_category === cat}
                            onChange={e => setNewTrip({...newTrip, product_category: e.target.value})}
                          />
                          {cat === 'Trek' && <Mountain size={16} className={newTrip.product_category === 'Trek' ? 'text-white' : 'text-ink-muted'} />}
                          {cat === 'Ski Course' && <Snowflake size={16} className={newTrip.product_category === 'Ski Course' ? 'text-white' : 'text-ink-muted'} />}
                          {cat === 'Tour' && <Map size={16} className={newTrip.product_category === 'Tour' ? 'text-white' : 'text-ink-muted'} />}
                          <span>{cat}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 mt-2">
                    <label className="input-label">Expedition Name</label>
                    <input 
                      type="text" 
                      required 
                      value={newTrip.name}
                      onChange={e => setNewTrip({...newTrip, name: e.target.value})}
                      className="input-field"
                      placeholder="e.g. Kedarkantha Winter Trek"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-2">
                      <label className="input-label">Days</label>
                      <input 
                        type="number" 
                        required 
                        min="1"
                        value={newTrip.days}
                        onChange={e => setNewTrip({...newTrip, days: parseInt(e.target.value)})}
                        className="input-field"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="input-label">Nights</label>
                      <input 
                        type="number" 
                        required 
                        min="0"
                        value={newTrip.nights}
                        onChange={e => setNewTrip({...newTrip, nights: parseInt(e.target.value)})}
                        className="input-field"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <label className="input-label !mb-0">Campaign Dates (Optional)</label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={noCampaignYet} 
                          onChange={(e) => setNoCampaignYet(e.target.checked)}
                          className="w-4 h-4 rounded border-border text-accent focus:ring-accent accent-accent"
                        />
                        <span className="text-xs font-semibold text-ink-soft">No campaign yet</span>
                      </label>
                    </div>
                    
                    {!noCampaignYet && (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col gap-2">
                          <label className="text-[10px] font-bold text-ink-muted uppercase tracking-wider">Start Date</label>
                          <input 
                            type="date" 
                            value={newTrip.campaign_start_date}
                            onChange={e => setNewTrip({...newTrip, campaign_start_date: e.target.value})}
                            className="input-field"
                            required={!noCampaignYet}
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="text-[10px] font-bold text-ink-muted uppercase tracking-wider">End Date</label>
                          <input 
                            type="date" 
                            value={newTrip.campaign_end_date}
                            onChange={e => setNewTrip({...newTrip, campaign_end_date: e.target.value})}
                            className="input-field"
                            required={!noCampaignYet}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="input-label">Notes (Season Details)</label>
                    <textarea 
                      rows="2"
                      value={newTrip.notes}
                      onChange={e => setNewTrip({...newTrip, notes: e.target.value})}
                      className="input-field resize-none"
                      placeholder="e.g. Weather dependent, subject to permits"
                    />
                  </div>

                  <div className="pt-4 mt-2 border-t border-border/60">
                    <button type="submit" form="create-trip-form" className="btn-primary w-fit">
                      Save Expedition <ArrowRight size={16} />
                    </button>
                  </div>

                </form>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ─── Trip Dashboard Drawer ──────────────────────── */}
      {viewingTrip && (() => {
        const tripCustomers = customers.filter(c => c.interested_trip_id === viewingTrip.id);
        const statusCounts = tripCustomers.reduce((acc, c) => {
          const s = c.status || 'Lead';
          acc[s] = (acc[s] || 0) + 1;
          return acc;
        }, {});

        return createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-end">
            <div className="modal-backdrop" onClick={() => setViewingTrip(null)} />
            <div className="drawer-panel w-full max-w-md h-full flex flex-col bg-white overflow-hidden shadow-2xl">
              
              <div className="relative pt-12 pb-6 px-8 border-b border-border bg-surface-alt">
                <button 
                  onClick={() => setViewingTrip(null)}
                  className="absolute top-4 right-4 btn-ghost !p-2 !rounded-full z-10 bg-white/50 backdrop-blur"
                >
                  <X size={18} />
                </button>
                
                <div className="flex flex-col items-start gap-3">
                  <span className="eyebrow !mb-0">{viewingTrip.product_category || 'Trek'}</span>
                  <h3 className="text-3xl font-bold text-ink tracking-tight">
                    {viewingTrip.name}
                  </h3>

                  {/* Dynamic Status Pills */}
                  <div className="flex flex-wrap gap-2 mb-1">
                    {Object.entries(statusCounts).map(([status, count]) => {
                      let pillClass = "bg-ink/5 border-ink/10 text-ink-soft";
                      const s = status.toLowerCase();
                      if (s.includes('confirm') || s.includes('book')) pillClass = "bg-[#4CAF50]/15 border-[#4CAF50]/30 text-[#2E7D32]";
                      else if (s.includes('past')) pillClass = "bg-[#2196F3]/15 border-[#2196F3]/30 text-[#1565C0]";
                      else if (s.includes('lead') || s.includes('talk')) pillClass = "bg-[#FF9800]/15 border-[#FF9800]/30 text-[#E65100]";
                      
                      return (
                        <span key={status} className={`px-2.5 py-1 border rounded-full text-xs font-semibold ${pillClass}`}>
                          {status}: {count}
                        </span>
                      );
                    })}
                    {Object.keys(statusCounts).length === 0 && (
                      <span className="px-2.5 py-1 bg-ink/5 border border-ink/10 rounded-full text-xs font-semibold text-ink-soft">
                        0 Customers
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 text-ink-soft text-sm font-medium bg-white px-3 py-1 rounded-full border border-border shadow-sm">
                    <MapPin size={14} className="text-accent" /> {viewingTrip.days} Days / {viewingTrip.nights} Nights
                  </div>
                </div>
              </div>

            <div className="p-8 flex-1 overflow-y-auto space-y-8 custom-scrollbar">
              
              {editingTrip ? (
                <form id="update-trip-form" onSubmit={handleUpdateTrip} className="flex flex-col gap-5">
                  <div className="flex flex-col gap-2">
                    <label className="input-label">Product Category</label>
                    <div className="grid grid-cols-3 gap-2">
                      {['Trek', 'Ski Course', 'Tour'].map(cat => (
                        <label 
                          key={cat}
                          className={`cursor-pointer px-2 py-3 rounded-btn flex flex-col items-center justify-center gap-1.5 text-center text-xs font-semibold transition-all ${
                            viewingTrip.product_category === cat ? 'bg-accent text-white shadow-btn' : 'bg-surface-alt text-ink-soft border border-border'
                          }`}
                        >
                          <input type="radio" className="hidden" name="product_category" value={cat} checked={viewingTrip.product_category === cat} onChange={e => setViewingTrip({...viewingTrip, product_category: e.target.value})} />
                          <span>{cat}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="input-label">Expedition Name</label>
                    <input type="text" required value={viewingTrip.name} onChange={e => setViewingTrip({...viewingTrip, name: e.target.value})} className="input-field" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-2">
                      <label className="input-label">Days</label>
                      <input type="number" required min="1" value={viewingTrip.days} onChange={e => setViewingTrip({...viewingTrip, days: parseInt(e.target.value)})} className="input-field" />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="input-label">Nights</label>
                      <input type="number" required min="0" value={viewingTrip.nights} onChange={e => setViewingTrip({...viewingTrip, nights: parseInt(e.target.value)})} className="input-field" />
                    </div>
                  </div>
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <label className="input-label !mb-0">Campaign Dates (Optional)</label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={editNoCampaign} 
                          onChange={(e) => setEditNoCampaign(e.target.checked)}
                          className="w-4 h-4 rounded border-border text-accent focus:ring-accent accent-accent"
                        />
                        <span className="text-xs font-semibold text-ink-soft">No campaign yet</span>
                      </label>
                    </div>
                    
                    {!editNoCampaign && (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col gap-2">
                          <label className="text-[10px] font-bold text-ink-muted uppercase tracking-wider">Start Date</label>
                          <input type="date" required={!editNoCampaign} value={viewingTrip.campaign_start_date || ''} onChange={e => setViewingTrip({...viewingTrip, campaign_start_date: e.target.value})} className="input-field" />
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="text-[10px] font-bold text-ink-muted uppercase tracking-wider">End Date</label>
                          <input type="date" required={!editNoCampaign} value={viewingTrip.campaign_end_date || ''} onChange={e => setViewingTrip({...viewingTrip, campaign_end_date: e.target.value})} className="input-field" />
                        </div>
                      </div>
                    )}
                  </div>
                </form>
              ) : (
                <>
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-ink-soft uppercase tracking-wider">Interested Customers (Leads)</h4>
                    <div className="bg-surface-alt rounded-2xl p-5 border border-border/60 flex flex-col gap-3">
                      {customers.filter(c => c.interested_trip_id === viewingTrip.id).length === 0 ? (
                        <div className="text-sm text-ink-muted text-center py-4">No customers logged interest yet.</div>
                      ) : (
                        customers.filter(c => c.interested_trip_id === viewingTrip.id).map(c => (
                          <div key={c.id} className="flex items-center justify-between p-3 bg-white border border-border rounded-xl">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center text-accent"><User size={14} /></div>
                              <span className="text-sm font-semibold text-ink">{c.name}</span>
                            </div>
                            <span className="text-xs font-medium px-2 py-1 bg-surface-alt border border-border rounded-full text-ink-soft">{c.status}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-ink-soft uppercase tracking-wider">Confirmed Bookings</h4>
                    <div className="bg-surface-alt rounded-2xl p-5 border border-border/60 flex flex-col gap-3">
                      {bookings.filter(b => b.trip_id === viewingTrip.id).length === 0 ? (
                        <div className="text-sm text-ink-muted text-center py-4">No bookings confirmed yet.</div>
                      ) : (
                        bookings.filter(b => b.trip_id === viewingTrip.id).map(b => (
                          <div key={b.id} className="flex items-center justify-between p-3 bg-white border border-border rounded-xl">
                            <span className="text-sm font-semibold text-ink">{b.customers?.name}</span>
                            <span className="text-xs text-ink-soft">Booked: {b.booking_date ? new Date(b.booking_date).toLocaleDateString() : ''}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}

            </div>
            
            <div className="p-6 border-t border-border bg-surface-alt flex gap-3">
              {editingTrip ? (
                <>
                  <button onClick={() => setEditingTrip(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                  <button type="submit" form="update-trip-form" className="btn-primary flex-1 justify-center shadow-btn">Save Changes</button>
                </>
              ) : (
                <button onClick={() => setEditingTrip(true)} className="btn-primary w-full justify-center shadow-btn">Edit Expedition Details</button>
              )}
            </div>
          </div>
        </div>,
        document.body
      )})()}

      {/* Delete Confirmation Modal */}
      {isDeleteConfirmOpen && createPortal(
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="modal-backdrop" onClick={() => setIsDeleteConfirmOpen(false)} />
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 relative z-10 animate-fade-in">
            <h3 className="text-xl font-bold text-ink mb-2">Delete Expeditions</h3>
            <p className="text-sm text-ink-soft mb-6 leading-relaxed">
              Are you sure you want to delete {selectedTrips.length} expedition{selectedTrips.length > 1 ? 's' : ''}? 
              Any customers assigned to these trips will have their interested trip cleared. This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button className="btn-secondary" onClick={() => setIsDeleteConfirmOpen(false)}>Cancel</button>
              <button className="btn-primary !bg-warning hover:!bg-warning/90 !text-white !border-warning" onClick={handleDeleteSelectedTrips}>
                Yes, Delete {selectedTrips.length > 1 ? 'Them' : 'It'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
