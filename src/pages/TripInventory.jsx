import React, { useEffect, useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { 
  Plus, 
  Search, 
  Filter, 
  MapPin, 
  ArrowUpRight, 
  ArrowLeft, 
  Calendar, 
  Users, 
  Compass, 
  Mountain, 
  ShieldCheck, 
  Clock, 
  MoreHorizontal, 
  X, 
  FileText, 
  CheckCircle2,
  ChevronDown,
  IndianRupee,
  Check,
  AlertCircle,
  ArrowRight,
  Edit3,
  ExternalLink,
  Download
} from 'lucide-react';
import { getTrips, getBookingsWithDetails, createTrip, updateTrip, getCustomers, deleteTrips, updateCustomer } from '../services/api';
import { useDialog } from '../Store';
import InvoiceGenerator from '../components/InvoiceGenerator';
import { exportExpeditionRosterCsv, exportInventorySummaryCsv } from '../services/exportService';

export default function TripInventory() {
  const { showAlert, showConfirm } = useDialog();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tripIdParam = searchParams.get('id');

  const [trips, setTrips] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter state for catalog
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Active Experience Deep-Dive state
  const [selectedExperienceId, setSelectedExperienceId] = useState(tripIdParam || null);
  const [detailTab, setDetailTab] = useState('overview'); // 'overview' | 'travelers' | 'logistics'

  // Travelers tab sub-filters
  const [travelerFilter, setTravelerFilter] = useState('all'); // 'all' | 'confirmed' | 'past' | 'leads'
  const [travelerSearch, setTravelerSearch] = useState('');

  // Invoice Studio Modal State
  const [isInvoiceStudioOpen, setIsInvoiceStudioOpen] = useState(false);
  const [invoiceStudioCustomer, setInvoiceStudioCustomer] = useState(null);

  // Modal State for Add / Edit Experience
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    product_category: 'Trek',
    days: 6,
    nights: 5,
    notes: '',
    campaign_start_date: '',
    campaign_end_date: ''
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [tripsData, bookingsData, custData] = await Promise.all([
        getTrips(),
        getBookingsWithDetails().catch(() => []),
        getCustomers().catch(() => [])
      ]);
      setTrips(Array.isArray(tripsData) ? tripsData : []);
      setBookings(Array.isArray(bookingsData) ? bookingsData : []);
      setCustomers(Array.isArray(custData) ? custData : []);
    } catch (err) {
      console.error('Failed to load experience inventory', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Sync selectedExperienceId with URL parameter if present
  useEffect(() => {
    if (tripIdParam) {
      setSelectedExperienceId(tripIdParam);
    }
  }, [tripIdParam]);

  // Compute live occupancy, revenue, and stats for each real trip
  const enrichedTrips = useMemo(() => {
    return trips.map(t => {
      const matchedTravelers = customers.filter(c => c.interested_trip_id === t.id);

      const confirmedAndPast = matchedTravelers.filter(c => {
        const s = String(c?.status || '').toLowerCase();
        return s.includes('confirm') || s.includes('book') || s.includes('past') || s.includes('complete');
      });

      const bookedPax = confirmedAndPast.reduce((sum, c) => sum + (parseInt(c.group_size) || 1), 0);
      const allPax = matchedTravelers.reduce((sum, c) => sum + (parseInt(c.group_size) || 1), 0);
      const capacityMax = Math.max(bookedPax + 6, 20);

      let totalGross = 0;
      let totalDiscount = 0;
      let totalNet = 0;
      let totalCollected = 0;
      let totalBalanceDue = 0;

      confirmedAndPast.forEach(c => {
        const gross = parseFloat(String(c?.total_amount || 0).replace(/[^0-9.-]+/g, '')) || 0;
        const disc = parseFloat(String(c?.budget || 0).replace(/[^0-9.-]+/g, '')) || 0;
        const net = Math.max(0, gross - disc);
        const paid = parseFloat(String(c?.amount_paid || 0).replace(/[^0-9.-]+/g, '')) || 0;
        const due = Math.max(0, net - paid);

        totalGross += gross;
        totalDiscount += disc;
        totalNet += net;
        totalCollected += paid;
        totalBalanceDue += due;
      });

      const avgTicket = bookedPax > 0 ? Math.round(totalNet / bookedPax) : 0;

      return {
        ...t,
        matchedTravelers,
        confirmedAndPast,
        bookedPax,
        allPax,
        capacityMax,
        totalGross,
        totalDiscount,
        totalRevenue: totalNet,
        totalCollected,
        totalBalanceDue,
        price: avgTicket
      };
    });
  }, [trips, customers]);

  // Active Experience is directly derived from enrichedTrips so it always stays 100% in sync with Supabase
  const selectedExperience = useMemo(() => {
    if (!selectedExperienceId) return null;
    return enrichedTrips.find(t => String(t.id) === String(selectedExperienceId)) || null;
  }, [selectedExperienceId, enrichedTrips]);

  // Filter experiences in catalog
  const filteredTrips = enrichedTrips.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          String(t.notes || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || 
                            t.product_category === categoryFilter ||
                            (categoryFilter === 'Expeditions' && (t.product_category === 'Trek' || t.product_category === 'Expedition'));
    return matchesSearch && matchesCategory;
  });

  const totalCatalogNetRevenue = enrichedTrips.reduce((sum, t) => sum + t.totalRevenue, 0);
  const totalCatalogCollected = enrichedTrips.reduce((sum, t) => sum + t.totalCollected, 0);
  const totalCatalogBalanceDue = enrichedTrips.reduce((sum, t) => sum + t.totalBalanceDue, 0);
  const totalBookedPax = enrichedTrips.reduce((sum, t) => sum + t.bookedPax, 0);

  const handleBackToCatalog = () => {
    setSelectedExperienceId(null);
    if (searchParams.get('id')) {
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('id');
      setSearchParams(newParams);
    }
  };

  const handleSelectExperience = (exp) => {
    setSelectedExperienceId(exp.id);
    setDetailTab('overview');
    setSearchParams({ id: exp.id });
  };

  const handleOpenAddModal = () => {
    setEditingTrip(null);
    setFormData({
      name: '',
      product_category: 'Trek',
      days: 6,
      nights: 5,
      notes: '',
      campaign_start_date: '',
      campaign_end_date: ''
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (exp) => {
    setEditingTrip(exp);
    setFormData({
      name: exp.name || '',
      product_category: exp.product_category || 'Trek',
      days: exp.days || 6,
      nights: exp.nights || 5,
      notes: exp.notes || '',
      campaign_start_date: sanitizeDateForPg(exp.campaign_start_date) || '',
      campaign_end_date: sanitizeDateForPg(exp.campaign_end_date) || ''
    });
    setIsModalOpen(true);
  };

  // Robust date sanitizer so empty string "" is NEVER sent to PostgreSQL DATE column
  const sanitizeDateForPg = (val) => {
    if (!val || typeof val !== 'string') return null;
    const trimmed = val.trim();
    if (!trimmed || trimmed === 'null' || trimmed === 'undefined' || trimmed === 'TBD' || trimmed.toLowerCase().includes('confirm')) {
      return null;
    }
    const clean = trimmed.split('T')[0];
    const d = new Date(clean);
    return isNaN(d.getTime()) ? null : clean;
  };

  const handleSaveExperience = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showAlert('Required Field', 'Please provide an expedition route name.', 'warning');
      return;
    }

    const payload = {
      name: formData.name.trim(),
      product_category: formData.product_category || 'Trek',
      days: parseInt(formData.days) || 1,
      nights: parseInt(formData.nights) || Math.max(0, (parseInt(formData.days) || 1) - 1),
      notes: formData.notes ? formData.notes.trim() : '',
      campaign_start_date: sanitizeDateForPg(formData.campaign_start_date),
      campaign_end_date: sanitizeDateForPg(formData.campaign_end_date)
    };

    try {
      if (editingTrip) {
        await updateTrip(editingTrip.id, payload);
        showAlert('Updated', `${payload.name} was updated successfully.`, 'success');
      } else {
        const created = await createTrip(payload);
        showAlert('Created', `${payload.name} was published to catalog.`, 'success');
        if (created?.id) setSelectedExperienceId(created.id);
      }
      setIsModalOpen(false);
      await loadData();
    } catch (err) {
      console.error('Save experience error:', err);
      showAlert('Save Error', err.message || 'Could not save experience.', 'error');
    }
  };

  // One-tap settlement directly from the expedition travelers roster
  const handleSettleCustomer = async (cust) => {
    const gross = parseFloat(cust.total_amount || 0);
    const disc = parseFloat(cust.budget || 0);
    const netRevenue = Math.max(0, gross - disc);
    const paid = parseFloat(cust.amount_paid || 0);
    const balanceDue = Math.max(0, netRevenue - paid);

    const confirmed = await showConfirm(
      'Complete & Settle Transaction',
      `Settle remaining balance of ₹${balanceDue.toLocaleString('en-IN')} for ${cust.name}? This will record full payment (₹${netRevenue.toLocaleString('en-IN')}) and mark traveler as "Past Traveler".`,
      'Complete Settlement'
    );
    if (!confirmed) return;

    try {
      await updateCustomer(cust.id, {
        status: 'Past Traveler',
        amount_paid: netRevenue
      });
      showAlert('Settlement Complete', `${cust.name} marked as Past Traveler with settled payment of ₹${netRevenue.toLocaleString('en-IN')}.`, 'success');
      await loadData();
    } catch (err) {
      showAlert('Settlement Error', err.message || 'Could not settle customer.', 'error');
    }
  };

  if (loading && trips.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[460px] gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-[#FFEBE7] border-t-[#FF6F59] animate-spin" />
        <p className="text-xs font-semibold text-[#5C584F]">Loading expedition inventory & live telemetry...</p>
      </div>
    );
  }

  // Filtered travelers inside the selected experience
  let displayedExpTravelers = [];
  if (selectedExperience) {
    displayedExpTravelers = selectedExperience.matchedTravelers.filter(c => {
      const s = String(c?.status || '').toLowerCase();
      let matchesFilter = true;
      if (travelerFilter === 'confirmed') matchesFilter = s.includes('confirm') || s.includes('book');
      else if (travelerFilter === 'past') matchesFilter = s.includes('past') || s.includes('complete');
      else if (travelerFilter === 'leads') matchesFilter = s.includes('lead') || s.includes('talk');

      const matchesSearch = !travelerSearch.trim() || 
        c.name.toLowerCase().includes(travelerSearch.toLowerCase()) ||
        String(c.email || '').toLowerCase().includes(travelerSearch.toLowerCase()) ||
        String(c.phone || '').includes(travelerSearch);

      return matchesFilter && matchesSearch;
    });
  }

  return (
    <div className="max-w-[1400px] mx-auto pb-24 lg:pb-16 font-sans">
      
      {/* ─── DEEP-DIVE EXPERIENCE VIEW ─── */}
      {selectedExperience ? (
        <div className="flex flex-col gap-6 animate-fadeIn">
          
          {/* Back Link */}
          <button
            type="button"
            onClick={handleBackToCatalog}
            className="flex items-center gap-1.5 text-xs text-[#5C584F] hover:text-[#163E2B] font-medium w-fit cursor-pointer transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Back to catalog</span>
          </button>

          {/* Hero Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-serif text-[#163E2B] tracking-tight">
                {selectedExperience.name}
              </h1>
              <p className="text-xs text-[#5C584F] mt-1">
                Himalayas / {selectedExperience.days || 6} days / {selectedExperience.product_category || 'Expedition'} / EXP-{String(selectedExperience.id).slice(0, 5)}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-full bg-[#FFEBE7] text-[#FF6F59] border border-[#FF6F59]/30 text-xs font-semibold">
                Published
              </span>
              <button
                type="button"
                onClick={() => handleOpenEditModal(selectedExperience)}
                className="icon-btn-primary group"
                title="Edit expedition details"
                aria-label="Edit experience"
              >
                <Edit3 size={18} className="transition-transform duration-200 ease-spring group-hover:-rotate-12 group-hover:scale-110" />
                <span>Edit Expedition</span>
              </button>
            </div>
          </div>

          {/* Sub-Tabs */}
          <div className="flex items-center gap-6 text-xs border-b border-[#E2D9C8] pb-2">
            <button
              onClick={() => setDetailTab('overview')}
              className={`tab-pill font-semibold pb-1.5 cursor-pointer ${
                detailTab === 'overview' 
                  ? 'border-b-2 border-[#163E2B] text-[#163E2B]' 
                  : 'text-[#5C584F] hover:text-[#163E2B]'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setDetailTab('travelers')}
              className={`tab-pill font-semibold pb-1.5 cursor-pointer flex items-center gap-1.5 ${
                detailTab === 'travelers' 
                  ? 'border-b-2 border-[#163E2B] text-[#163E2B]' 
                  : 'text-[#5C584F] hover:text-[#163E2B]'
              }`}
            >
              <span>Travelers</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#F5EFE4] text-[#163E2B] font-bold">
                {selectedExperience.bookedPax} pax
              </span>
            </button>
            <button
              onClick={() => setDetailTab('logistics')}
              className={`tab-pill font-semibold pb-1.5 cursor-pointer ${
                detailTab === 'logistics' 
                  ? 'border-b-2 border-[#163E2B] text-[#163E2B]' 
                  : 'text-[#5C584F] hover:text-[#163E2B]'
              }`}
            >
              Logistics & Inclusions
            </button>
          </div>

          {/* ─── TAB 1: OVERVIEW ─── */}
          {detailTab === 'overview' && (
            <div key="overview" className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-tab-enter">
              
              {/* Left Column (8 cols = 66%) */}
              <div className="lg:col-span-8 flex flex-col gap-6">
                
                {/* Card 1: Experience Overview */}
                <div className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-2xs">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold text-[#163E2B]">Expedition Overview</h3>
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(selectedExperience)}
                      className="text-xs text-[#163E2B] hover:underline font-medium cursor-pointer flex items-center gap-1"
                    >
                      <span>Edit overview</span>
                      <Edit3 size={11} />
                    </button>
                  </div>
                  <p className="text-xs text-[#5C584F] leading-relaxed mb-6">
                    {selectedExperience.notes || `Curated high-altitude expedition across ${selectedExperience.name}. Complete trail management, professional guide oversight, and base camp accommodation included.`}
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#E2D9C8]">
                    <div>
                      <h4 className="text-lg font-serif text-[#163E2B]">{selectedExperience.days || 6} days</h4>
                      <span className="text-[11px] text-[#5C584F]">Duration</span>
                    </div>
                    <div>
                      <h4 className="text-lg font-serif text-[#163E2B]">{selectedExperience.capacityMax} max</h4>
                      <span className="text-[11px] text-[#5C584F]">Batch capacity</span>
                    </div>
                    <div>
                      <h4 className="text-lg font-serif text-[#163E2B]">{selectedExperience.bookedPax} pax</h4>
                      <span className="text-[11px] text-[#5C584F]">Confirmed & Past</span>
                    </div>
                    <div>
                      <h4 className="text-lg font-serif text-[#163E2B]">{selectedExperience.product_category || 'Trek'}</h4>
                      <span className="text-[11px] text-[#5C584F]">Category</span>
                    </div>
                  </div>
                </div>

                {/* Card 2: Registered Travelers Snapshot */}
                <div className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-2xs">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-sm font-semibold text-[#163E2B]">
                        Registered Travelers ({selectedExperience.matchedTravelers.length} groups · {selectedExperience.bookedPax} pax)
                      </h3>
                      <p className="text-xs text-[#5C584F] mt-0.5">Live traveler roster linked with Supabase</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDetailTab('travelers')}
                      className="text-xs font-semibold text-[#163E2B] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>View full roster ({selectedExperience.matchedTravelers.length})</span>
                      <ArrowRight size={12} />
                    </button>
                  </div>

                  {selectedExperience.matchedTravelers.length === 0 ? (
                    <div className="py-8 text-center rounded-xl border border-dashed border-[#E2D9C8] bg-[#F5EFE4]">
                      <p className="text-xs text-[#5C584F]">No travelers currently assigned to this expedition route.</p>
                      <button
                        type="button"
                        onClick={() => navigate('/travelers?new=true')}
                        className="mt-2 text-xs font-semibold text-[#163E2B] hover:underline cursor-pointer"
                      >
                        + Add new traveler to this route
                      </button>
                    </div>
                  ) : (
                    <>
                    {/* Mobile Stacked Cards (<640px) */}
                    <div className="sm:hidden divide-y divide-[#E2D9C8] border border-[#E2D9C8] rounded-xl overflow-hidden">
                      {selectedExperience.matchedTravelers.slice(0, 4).map((cust) => {
                        const total = parseFloat(cust.total_amount || 0);
                        const disc = parseFloat(cust.budget || 0);
                        const net = Math.max(0, total - disc);
                        const paid = parseFloat(cust.amount_paid || 0);
                        const due = Math.max(0, net - paid);

                        return (
                          <div key={cust.id} className="p-3.5 bg-[#FFFFFF] flex flex-col gap-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <span className="font-bold text-xs text-[#163E2B] block truncate">{cust.name}</span>
                                <span className="text-[11px] text-[#5C584F] block truncate">{cust.email || cust.phone || 'Direct'}</span>
                              </div>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                                String(cust.status || '').toLowerCase().includes('confirm')
                                  ? 'bg-[#FFEBE7] text-[#FF6F59]'
                                  : 'bg-[#F5EFE4] text-[#5C584F]'
                              }`}>
                                {cust.status}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[11px] pt-1">
                              <span className="text-[#5C584F]">{cust.group_size || 1} pax · Paid <span className="font-mono font-semibold text-[#163E2B]">₹{paid.toLocaleString('en-IN')}</span></span>
                              {due > 0 ? (
                                <span className="font-mono font-semibold text-[#FF6F59]">₹{due.toLocaleString('en-IN')} due</span>
                              ) : (
                                <span className="font-mono font-medium text-[#163E2B]">Settled</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop/Tablet Table (640px+) */}
                    <div className="hidden sm:block overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#E2D9C8] text-[11px] font-medium text-[#5C584F]">
                            <th className="pb-2.5 font-medium">Traveler</th>
                            <th className="pb-2.5 font-medium">Status</th>
                            <th className="pb-2.5 font-medium">Pax</th>
                            <th className="pb-2.5 font-medium">Paid</th>
                            <th className="pb-2.5 text-right font-medium">Balance due</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2D9C8]">
                          {selectedExperience.matchedTravelers.slice(0, 4).map((cust) => {
                            const total = parseFloat(cust.total_amount || 0);
                            const disc = parseFloat(cust.budget || 0);
                            const net = Math.max(0, total - disc);
                            const paid = parseFloat(cust.amount_paid || 0);
                            const due = Math.max(0, net - paid);

                            return (
                              <tr key={cust.id} className="hover:bg-[#FDFBF7]">
                                <td className="py-3 font-medium text-[#163E2B]">
                                  <span>{cust.name}</span>
                                  <span className="block text-[11px] text-[#5C584F]">{cust.email || cust.phone || 'Direct'}</span>
                                </td>
                                <td className="py-3">
                                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                                    String(cust.status || '').toLowerCase().includes('confirm')
                                      ? 'bg-[#F5EFE4] text-[#163E2B]'
                                      : 'bg-[#F5EFE4] text-[#5C584F]'
                                  }`}>
                                    {cust.status}
                                  </span>
                                </td>
                                <td className="py-3 text-[#5C584F] font-medium">
                                  {cust.group_size || 1} pax
                                </td>
                                <td className="py-3 font-semibold text-[#163E2B] font-mono">
                                  ₹{paid.toLocaleString('en-IN')}
                                </td>
                                <td className="py-3 text-right font-mono font-semibold">
                                  {due > 0 ? (
                                    <span className="text-[#FF6F59]">₹{due.toLocaleString('en-IN')} due</span>
                                  ) : (
                                    <span className="text-[#163E2B] text-[11px] font-medium font-mono">Settled</span>
                                  )}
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

              {/* Right Column (4 cols = 33%) */}
              <div className="lg:col-span-4 flex flex-col gap-6">
                
                {/* Financial Volume Card */}
                <div className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-2xs flex flex-col gap-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#5C584F]">
                      Financial volume (₹)
                    </span>
                    <span className="text-[10px] font-semibold text-[#163E2B] bg-[#F5EFE4] px-2 py-0.5 rounded">
                      Live synced
                    </span>
                  </div>

                  {/* Total Net Revenue */}
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#5C584F]">Total Net Revenue</span>
                    <span className="font-bold text-[#163E2B] font-mono text-sm">
                      ₹{selectedExperience.totalRevenue.toLocaleString('en-IN')}
                    </span>
                  </div>

                  {/* Revenue Collected */}
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#5C584F]">Revenue Collected (Paid)</span>
                    <span className="font-bold text-[#163E2B] font-mono text-sm">
                      ₹{selectedExperience.totalCollected.toLocaleString('en-IN')}
                    </span>
                  </div>

                  {/* Outstanding Balance Left */}
                  <div className="flex items-center justify-between text-xs pb-3 border-b border-[#E2D9C8]">
                    <span className="text-[#5C584F]">Outstanding Balance Left</span>
                    <span className={`font-bold font-mono text-sm ${selectedExperience.totalBalanceDue > 0 ? 'text-[#FF6F59]' : 'text-[#163E2B]'}`}>
                      ₹{selectedExperience.totalBalanceDue.toLocaleString('en-IN')}
                    </span>
                  </div>

                  {/* Average Ticket */}
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#5C584F]">Average Ticket / Pax</span>
                    <span className="font-semibold text-[#163E2B] font-mono">
                      ₹{selectedExperience.price.toLocaleString('en-IN')}
                    </span>
                  </div>

                  {/* Occupancy */}
                  <div className="pt-2 border-t border-[#E2D9C8]/80">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-medium text-[#5C584F]">
                        Booked occupancy
                      </span>
                      <span className="text-xs font-semibold text-[#163E2B]">
                        {Math.round((selectedExperience.bookedPax / selectedExperience.capacityMax) * 100)}%
                      </span>
                    </div>
                    <h3 className="text-2xl font-serif text-[#163E2B] mt-1">
                      {selectedExperience.bookedPax} / {selectedExperience.capacityMax} pax
                    </h3>
                    <div className="w-full bg-[#FFEBE7] h-1.5 rounded-full overflow-hidden mt-2">
                      <div 
                        className="bg-[#FF6F59] h-full rounded-full transition-all"
                        style={{ width: `${Math.min(100, Math.round((selectedExperience.bookedPax / selectedExperience.capacityMax) * 100))}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-[#5C584F] mt-1 block">
                      {selectedExperience.bookedPax} seats allocated ({selectedExperience.matchedTravelers.length} traveler groups)
                    </span>
                  </div>
                </div>

                {/* Operations Support */}
                <div className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-2xs flex flex-col gap-3 text-xs">
                  <div className="flex items-center gap-1.5 text-[#163E2B] font-semibold">
                    <ShieldCheck size={16} />
                    <span className="text-xs text-[#163E2B]">Expedition Protocols</span>
                  </div>
                  <p className="text-[#5C584F] leading-relaxed">
                    Trail permits, local guide coordination, campsite allocations, and porter logistics are managed directly by Olixora CRM operations.
                  </p>
                  <div className="pt-2 border-t border-[#E2D9C8] flex items-center justify-between text-[11px] text-[#5C584F]">
                    <span>Leave-No-Trace (LNT) certified</span>
                    <span>Safety compliant</span>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* ─── TAB 2: TRAVELERS (FULL INTERACTIVE ROSTER) ─── */}
          {detailTab === 'travelers' && (
            <div key="travelers" className="flex flex-col gap-4 bg-[#FFFFFF] p-6 rounded-2xl border border-[#E2D9C8] shadow-2xs animate-tab-enter">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-serif font-bold text-[#163E2B]">
                    Assigned Travelers Roster
                  </h3>
                  <p className="text-xs text-[#5C584F] mt-0.5">
                    {selectedExperience.bookedPax} total passengers booked · ₹{selectedExperience.totalRevenue.toLocaleString('en-IN')} net revenue
                  </p>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  {/* Search */}
                  <div className="relative w-full sm:w-52">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={travelerSearch}
                      onChange={e => setTravelerSearch(e.target.value)}
                      placeholder="Search traveler..."
                      className="w-full h-11 sm:h-9 pl-8 pr-3 rounded-xl border border-[#E2D9C8] bg-[#FDFBF7] text-xs text-[#163E2B] placeholder:text-[#8C857B] outline-none focus:border-[#163E2B]"
                    />
                  </div>

                  {/* Export Roster button */}
                  <button
                    type="button"
                    onClick={() => {
                      exportExpeditionRosterCsv(selectedExperience, displayedExpTravelers);
                      showAlert('Roster Exported', `Manifest for ${selectedExperience.name} (${displayedExpTravelers.length} travelers) exported to CSV with complete medical, invoice, and contact records.`, 'success');
                    }}
                    className="icon-btn-secondary group"
                    title={`Export ${selectedExperience.name} operational roster to CSV`}
                    aria-label="Export roster manifest"
                  >
                    <Download size={18} className="transition-transform duration-200 ease-spring group-hover:translate-y-0.5" />
                    <span className="hidden sm:inline">Export Roster</span>
                  </button>

                  {/* Add Traveler button */}
                  <button
                    type="button"
                    onClick={() => navigate('/travelers?new=true')}
                    className="icon-btn-primary group"
                    title="Add traveler to this expedition"
                    aria-label="Add traveler"
                  >
                    <Plus size={18} strokeWidth={2.4} className="transition-transform duration-200 ease-spring group-hover:rotate-90" />
                    <span>Add Traveler</span>
                  </button>
                </div>
              </div>

              {/* Status Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto text-[11px] pb-1">
                <button
                  type="button"
                  onClick={() => setTravelerFilter('all')}
                  className={`px-3 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    travelerFilter === 'all'
                      ? 'bg-[#163E2B] text-[#FDFBF7] font-semibold shadow-2xs'
                      : 'bg-[#F5EFE4] text-[#5C584F] hover:text-[#163E2B]'
                  }`}
                >
                  All ({selectedExperience.matchedTravelers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTravelerFilter('confirmed')}
                  className={`px-3 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    travelerFilter === 'confirmed'
                      ? 'bg-[#163E2B] text-[#FDFBF7] font-semibold shadow-2xs'
                      : 'bg-[#F5EFE4] text-[#5C584F] hover:text-[#163E2B]'
                  }`}
                >
                  Confirmed ({selectedExperience.matchedTravelers.filter(c => (c.status || '').toLowerCase().includes('confirm')).length})
                </button>
                <button
                  type="button"
                  onClick={() => setTravelerFilter('past')}
                  className={`px-3 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    travelerFilter === 'past'
                      ? 'bg-[#163E2B] text-[#FDFBF7] font-semibold shadow-2xs'
                      : 'bg-[#F5EFE4] text-[#5C584F] hover:text-[#163E2B]'
                  }`}
                >
                  Past Travelers ({selectedExperience.matchedTravelers.filter(c => (c.status || '').toLowerCase().includes('past')).length})
                </button>
                <button
                  type="button"
                  onClick={() => setTravelerFilter('leads')}
                  className={`px-3 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    travelerFilter === 'leads'
                      ? 'bg-[#163E2B] text-[#FDFBF7] font-semibold shadow-2xs'
                      : 'bg-[#F5EFE4] text-[#5C584F] hover:text-[#163E2B]'
                  }`}
                >
                  Leads / In Talks ({selectedExperience.matchedTravelers.filter(c => !(c.status || '').toLowerCase().includes('confirm') && !(c.status || '').toLowerCase().includes('past')).length})
                </button>
              </div>

              {/* Assigned Travelers Roster (Mobile Cards + Desktop Table) */}
              <div className="sm:hidden border border-[#E2D9C8] rounded-xl divide-y divide-[#E2D9C8] overflow-hidden">
                {displayedExpTravelers.length === 0 ? (
                  <div className="py-8 px-4 text-center text-xs text-[#8C857B]">
                    No travelers match this filter.
                  </div>
                ) : (
                  displayedExpTravelers.map((cust) => {
                    const total = parseFloat(cust.total_amount || 0);
                    const disc = parseFloat(cust.budget || 0);
                    const net = Math.max(0, total - disc);
                    const paid = parseFloat(cust.amount_paid || 0);
                    const due = Math.max(0, net - paid);
                    const invNumber = cust.invoice_number || (cust.invoice_pdf_url?.match(/INV-\d+/i)?.[0]?.toUpperCase()) || `INV-${String(cust.id).slice(0, 5)}`;

                    return (
                      <div key={cust.id} className="p-3.5 bg-[#FFFFFF] flex flex-col gap-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span
                              onClick={() => navigate('/travelers')}
                              className="font-bold text-sm text-[#163E2B] block truncate cursor-pointer"
                            >
                              {cust.name}
                            </span>
                            <span className="text-[11px] text-[#5C584F] block truncate">
                              {cust.group_size || 1} pax · {cust.phone || cust.email || 'Direct'}
                            </span>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                            String(cust.status || '').toLowerCase().includes('confirm')
                              ? 'bg-[#FFEBE7] text-[#FF6F59]'
                              : (String(cust.status || '').toLowerCase().includes('past')
                                  ? 'bg-[#F5EFE4] text-[#5C584F]'
                                  : 'bg-[#FFEBE7]/70 text-[#163E2B]')
                          }`}>
                            {cust.status}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-[#5C584F]">
                          <span>
                            {cust.travel_start_date
                              ? `${cust.travel_start_date}${cust.travel_end_date ? ` → ${cust.travel_end_date}` : ''}`
                              : 'Dates TBC'}
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-[#163E2B]">
                            Paid ₹{paid.toLocaleString('en-IN')} / ₹{net.toLocaleString('en-IN')}
                          </span>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[#E2D9C8]/70 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setInvoiceStudioCustomer(cust);
                              setIsInvoiceStudioOpen(true);
                            }}
                            className="text-[11px] font-semibold text-[#163E2B] flex items-center gap-1 cursor-pointer"
                          >
                            <FileText size={13} />
                            <span>{invNumber}</span>
                          </button>

                          {due > 0 ? (
                            <button
                              type="button"
                              onClick={() => handleSettleCustomer(cust)}
                              className="h-9 px-3 rounded-xl bg-[#163E2B] text-[#FDFBF7] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer active:scale-95"
                            >
                              <Check size={13} />
                              <span>Settle ₹{due.toLocaleString('en-IN')}</span>
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#163E2B] font-semibold">Paid in full</span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Roster Table (Desktop/Tablet) */}
              <div className="hidden sm:block overflow-x-auto border border-[#E2D9C8] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2D9C8] text-[11px] font-medium text-[#5C584F] bg-[#FDFBF7]">
                      <th className="py-2.5 px-4 font-medium">Traveler</th>
                      <th className="py-2.5 px-4 font-medium">Status</th>
                      <th className="py-2.5 px-4 font-medium">Dates</th>
                      <th className="py-2.5 px-4 font-medium">Financial summary</th>
                      <th className="py-2.5 px-4 font-medium">Invoice</th>
                      <th className="py-2.5 px-4 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2D9C8]">
                    {displayedExpTravelers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-xs text-[#5C584F]">
                          No travelers match this filter.
                        </td>
                      </tr>
                    ) : (
                      displayedExpTravelers.map((cust) => {
                        const total = parseFloat(cust.total_amount || 0);
                        const disc = parseFloat(cust.budget || 0);
                        const net = Math.max(0, total - disc);
                        const paid = parseFloat(cust.amount_paid || 0);
                        const due = Math.max(0, net - paid);
                        const invNumber = cust.invoice_number || (cust.invoice_pdf_url?.match(/INV-\d+/i)?.[0]?.toUpperCase()) || `INV-${String(cust.id).slice(0, 5)}`;

                        return (
                          <tr key={cust.id} className="row-interactive hover:bg-[#FDFBF7] transition-all">
                            <td className="py-3.5 px-4">
                              <span 
                                onClick={() => navigate('/travelers')}
                                className="font-semibold text-[#163E2B] hover:text-[#163E2B] cursor-pointer block"
                                title="Open in Customer 360"
                              >
                                {cust.name}
                              </span>
                              <span className="text-[#5C584F] text-[11px] block">
                                {cust.group_size || 1} pax · {cust.email || cust.phone || 'Direct'}
                              </span>
                            </td>

                            <td className="py-3.5 px-4">
                              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                                String(cust.status || '').toLowerCase().includes('confirm')
                                  ? 'bg-[#F5EFE4] text-[#163E2B]'
                                  : (String(cust.status || '').toLowerCase().includes('past')
                                      ? 'bg-[#F5EFE4] text-[#5C584F]'
                                      : 'bg-[#FFEBE7] text-[#FF6F59]')
                              }`}>
                                {cust.status}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-[#5C584F] text-[11px] whitespace-nowrap">
                              {cust.travel_start_date ? (
                                `${cust.travel_start_date}${cust.travel_end_date ? ` to ${cust.travel_end_date}` : ''}`
                              ) : (
                                <span className="text-[#FF6F59] bg-[#FFEBE7] px-1.5 py-0.5 rounded border border-[#FF6F59]/35 text-[10px] font-medium">
                                  Dates to be confirmed
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="text-xs">
                                <div>
                                  Paid: <span className="font-mono font-semibold text-[#163E2B]">₹{paid.toLocaleString('en-IN')}</span> / Net: <span className="font-mono font-semibold text-[#163E2B]">₹{net.toLocaleString('en-IN')}</span>
                                </div>
                                {disc > 0 && (
                                  <span className="text-[10px] text-[#163E2B] block">
                                    Incl. ₹{disc.toLocaleString('en-IN')} disc.
                                  </span>
                                )}
                                <div className="text-[11px] font-mono mt-0.5">
                                  {due > 0 ? (
                                    <span className="text-[#FF6F59] font-bold">₹{due.toLocaleString('en-IN')} balance due</span>
                                  ) : (
                                    <span className="text-[#163E2B] font-medium font-mono">Paid in full</span>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <span className="font-mono text-xs text-[#163E2B] block">
                                {invNumber}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setInvoiceStudioCustomer(cust);
                                  setIsInvoiceStudioOpen(true);
                                }}
                                className="mt-1 text-[11px] font-semibold text-[#163E2B] hover:underline flex items-center gap-1 cursor-pointer"
                              >
                                <FileText size={11} />
                                <span>Open Invoice</span>
                              </button>
                            </td>

                            <td className="py-3.5 px-4 text-right">
                              {due > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => handleSettleCustomer(cust)}
                                  className="px-3 py-1 rounded-lg bg-[#163E2B] hover:bg-[#163E2B] text-[#FDFBF7] text-xs font-semibold shadow-2xs cursor-pointer active:scale-95 inline-flex items-center gap-1"
                                  title={`Settle ₹${due.toLocaleString('en-IN')} for ${cust.name}`}
                                >
                                  <Check size={12} strokeWidth={2.8} />
                                  <span>Settle</span>
                                </button>
                              ) : (
                                <span className="text-[11px] text-[#5C584F] font-medium">
                                  Complete
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ─── TAB 3: LOGISTICS & INCLUSIONS ─── */}
          {detailTab === 'logistics' && (
            <div key="logistics" className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-tab-enter">
              
              {/* Card 1: Equipment & Gear Inclusions */}
              <div className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-2xs flex flex-col gap-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#E2D9C8]">
                  <div className="flex items-center gap-2">
                    <Mountain size={18} className="text-[#163E2B]" />
                    <h3 className="text-sm font-semibold text-[#163E2B]">Standard Route Inclusions</h3>
                  </div>
                  <span className="text-[10px] font-bold text-[#163E2B] bg-[#F5EFE4] px-2 py-0.5 rounded-full">
                    Verified Standard
                  </span>
                </div>

                <div className="flex flex-col gap-2.5 text-xs text-[#5C584F]">
                  {[
                    'Certified Mountaineering / Ski Lead Guides & Camp Staff',
                    'Regional Forest Clearance & National Park Entry Permits',
                    'All Meals on Route (Hot Breakfast, Trail Lunches, Evening Tea & Snacks, Dinner)',
                    'High-Altitude 4-Season Dome Tents & -10°C Sleeping Bags',
                    'Microspikes, Crampons, and Gaiters for snow/ice terrain',
                    'Emergency First-Aid Kit, Pulse Oximeter, and Portable Oxygen Cylinder'
                  ].map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2.5">
                      <div className="w-4 h-4 rounded-full bg-[#F5EFE4] text-[#163E2B] flex items-center justify-center shrink-0 mt-0.5">
                        <Check size={11} strokeWidth={3} />
                      </div>
                      <span className="leading-relaxed">{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Card 2: Regulatory Protocols & Operational Notes */}
              <div className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-2xs flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-[#E2D9C8] mb-4">
                    <div className="flex items-center gap-2">
                      <ShieldCheck size={18} className="text-[#163E2B]" />
                      <h3 className="text-sm font-semibold text-[#163E2B]">Regulatory Clearances & Safety</h3>
                    </div>
                    <span className="text-[10px] font-bold text-[#FF6F59] bg-[#FFEBE7] px-2 py-0.5 rounded-full">
                      Govt Regulations
                    </span>
                  </div>

                  <p className="text-xs text-[#5C584F] leading-relaxed mb-4">
                    Operating strictly under National Park & Forest Department regulations. Includes mandatory baton check-ins, local ranger registration, and strict Leave-No-Trace (LNT) mountain protocol.
                  </p>

                  <div className="p-3.5 rounded-xl bg-[#FDFBF7] border border-[#E2D9C8] text-xs">
                    <span className="font-semibold text-[#163E2B] block mb-1">Operational Schedule Briefing:</span>
                    <p className="text-[#5C584F] text-[11px] leading-relaxed">
                      {selectedExperience.notes || 'Standard expedition itinerary with zero route alterations. Acclimatization schedules enforced at all high-altitude camps.'}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E2D9C8] flex items-center justify-between">
                  <span className="text-[11px] text-[#5C584F]">Managed via Olixora Operations</span>
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(selectedExperience)}
                    className="text-xs font-semibold text-[#163E2B] hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <span>Edit logistics notes</span>
                    <Edit3 size={12} />
                  </button>
                </div>
              </div>

            </div>
          )}

        </div>
      ) : (

        /* ─── CATALOG VIEW (ALL EXPEDITION ROUTES) ─── */
        <div className="flex flex-col gap-6 animate-fadeIn">
          
          {/* 1. HERO HEADER */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#163E2B] tracking-tight">
                A world of possibility. All organized.
              </h1>
              <p className="text-xs text-[#5C584F] mt-1 font-normal">
                Real inventory across your {trips.length} active expedition routes in India and the Himalayas.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  exportInventorySummaryCsv(trips, customers);
                  showAlert('Inventory Exported', `Expedition catalog and capacity metrics for ${trips.length} routes exported to CSV.`, 'success');
                }}
                className="icon-btn-secondary group"
                title="Export catalog inventory & capacity metrics to CSV"
                aria-label="Export catalog inventory to CSV"
              >
                <Download size={18} className="transition-transform duration-200 ease-spring group-hover:translate-y-0.5" />
                <span className="hidden sm:inline">Export Catalog</span>
              </button>

              <button
                type="button"
                onClick={handleOpenAddModal}
                className="icon-btn-primary group"
                title="Publish new expedition experience"
                aria-label="Add experience"
              >
                <Plus size={19} strokeWidth={2.4} className="transition-transform duration-200 ease-spring group-hover:rotate-90" />
                <span>Add Experience</span>
              </button>
            </div>
          </div>

          {/* 2. TOP 4 METRICS CARDS (COMPACT 2x2 ON MOBILE, 4-COL ON DESKTOP) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-2xs flex flex-col justify-between min-h-[96px] sm:min-h-[112px]">
              <h3 className="text-2xl sm:text-3xl font-serif font-bold text-[#163E2B]">{trips.length}</h3>
              <span className="text-[11px] sm:text-xs text-[#5C584F]">Total routes</span>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-2xs flex flex-col justify-between min-h-[96px] sm:min-h-[112px]">
              <h3 className="text-2xl sm:text-3xl font-serif font-bold text-[#163E2B]">{totalBookedPax}</h3>
              <span className="text-[11px] sm:text-xs text-[#5C584F]">Booked pax</span>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-2xs flex flex-col justify-between min-h-[96px] sm:min-h-[112px]">
              <h3 className="text-2xl sm:text-3xl font-serif font-bold text-[#163E2B]">₹{totalCatalogCollected.toLocaleString('en-IN')}</h3>
              <span className="text-[11px] sm:text-xs text-[#5C584F]">Revenue collected</span>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-2xs flex flex-col justify-between min-h-[96px] sm:min-h-[112px]">
              <h3 className="text-2xl sm:text-3xl font-serif font-bold text-[#163E2B]">₹{totalCatalogBalanceDue.toLocaleString('en-IN')}</h3>
              <span className="text-[11px] sm:text-xs text-[#5C584F] flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF6F59]" />
                Balance due
              </span>
            </div>
          </div>

          {/* 3. CATEGORY TABS & FILTER BAR */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-4 text-xs overflow-x-auto pb-1">
              {['All', 'Trek', 'Expedition', 'Course', 'Tour'].map(cat => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`tab-pill font-semibold pb-1 border-b-2 cursor-pointer whitespace-nowrap ${
                    categoryFilter === cat 
                      ? 'border-[#163E2B] text-[#163E2B]' 
                      : 'border-transparent text-[#5C584F] hover:text-[#163E2B]'
                  }`}
                >
                  {cat === 'All' ? `All experiences (${trips.length})` : cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative w-full sm:w-52">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search route name..."
                  className="w-full h-11 sm:h-9 pl-8 pr-3 rounded-xl bg-[#FFFFFF] border border-[#E2D9C8] text-xs text-[#163E2B] placeholder:text-[#8C857B] focus:outline-none focus:border-[#163E2B] shadow-2xs"
                />
              </div>
            </div>
          </div>

          {/* 4. MAIN EXPERIENCES LIST (MOBILE CARDS + DESKTOP TABLE) */}
          <div className="bg-[#FFFFFF] border border-[#E2D9C8] rounded-2xl shadow-2xs overflow-hidden">
            {/* Mobile Cards (<640px) */}
            <div className="sm:hidden divide-y divide-[#E2D9C8]/70">
              {filteredTrips.map((exp) => {
                const percentBooked = Math.min(100, Math.round((exp.bookedPax / exp.capacityMax) * 100)) || 0;
                return (
                  <div
                    key={exp.id}
                    onClick={() => handleSelectExperience(exp)}
                    className="p-4 flex flex-col gap-2.5 active:bg-[#F5EFE4]/70 cursor-pointer transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-bold text-sm text-[#163E2B] block truncate">{exp.name}</span>
                        <span className="text-[11px] text-[#5C584F]">
                          {exp.product_category || 'Trek'} · {exp.days || 6}D / {exp.nights || 5}N
                        </span>
                      </div>
                      <ArrowUpRight size={15} className="shrink-0 mt-0.5" />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[11px] text-[#5C584F] mb-1">
                        <span>{exp.bookedPax} / {exp.capacityMax} pax</span>
                        <span className="font-bold text-[#163E2B]">{percentBooked}% booked</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#FFEBE7] overflow-hidden">
                        <div style={{ width: `${percentBooked}%` }} className="h-full bg-[#FF6F59] rounded-full" />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="font-mono text-xs font-bold text-[#163E2B]">
                        ₹{exp.totalCollected.toLocaleString('en-IN')}{' '}
                        <span className="font-sans font-normal text-[10px] text-[#8C857B]">
                          / ₹{exp.totalRevenue.toLocaleString('en-IN')} net
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FFEBE7] text-[#FF6F59] border border-[#FF6F59]/30">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF6F59]" />
                        Active
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop/Tablet Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2D9C8] text-[11px] font-semibold text-[#5C584F] bg-[#FDFBF7]">
                    <th className="py-2.5 px-4 font-semibold">Expedition route</th>
                    <th className="py-2.5 px-4 font-semibold">Category</th>
                    <th className="py-2.5 px-4 font-semibold">Duration</th>
                    <th className="py-2.5 px-4 font-semibold">Capacity booked</th>
                    <th className="py-2.5 px-4 font-semibold">Collected (₹)</th>
                    <th className="py-2.5 px-4 font-semibold">Status</th>
                    <th className="py-2.5 px-4 w-10 text-right"></th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E2D9C8]">
                  {filteredTrips.map((exp) => {
                    const percentBooked = Math.min(100, Math.round((exp.bookedPax / exp.capacityMax) * 100)) || 0;
                    return (
                      <tr 
                        key={exp.id}
                        onClick={() => handleSelectExperience(exp)}
                        className="row-interactive hover:bg-[#FDFBF7] transition-all cursor-pointer group"
                        title={`View ${exp.name} details & registered travelers`}
                      >
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-[#163E2B] block group-hover:text-[#163E2B] transition-colors">
                            {exp.name}
                          </span>
                          <span className="text-[#5C584F] text-[11px]">{exp.days || 6} days · {exp.product_category || 'Expedition'}</span>
                        </td>
                        <td className="py-3.5 px-4 text-[#5C584F]">
                          {exp.product_category || 'Trek'}
                        </td>
                        <td className="py-3.5 px-4 text-[#5C584F]">
                          {exp.days || 6}D / {exp.nights || 5}N
                        </td>
                        <td className="py-3.5 px-4 w-48">
                          <div className="flex items-center justify-between text-[11px] text-[#5C584F] mb-1">
                            <span>{exp.bookedPax} / {exp.capacityMax} pax</span>
                            <span className="font-semibold text-[#163E2B]">{percentBooked}%</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-[#FFEBE7] overflow-hidden">
                            <div 
                              style={{ width: `${percentBooked}%` }}
                              className="h-full bg-[#FF6F59] rounded-full transition-all"
                            />
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-[#163E2B] font-mono block">
                            ₹{exp.totalCollected.toLocaleString('en-IN')}
                          </span>
                          <span className="text-[10px] text-[#8C857B] block">
                            ₹{exp.totalRevenue.toLocaleString('en-IN')} net
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FFEBE7] text-[#FF6F59] border border-[#FF6F59]/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#FF6F59]" />
                            Active
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <ArrowUpRight size={14} className="inline-block" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-[#E2D9C8] flex items-center justify-between text-xs text-[#8C857B]">
              <span>Showing {filteredTrips.length} of {trips.length} active routes from database</span>
            </div>
          </div>

        </div>
      )}

      {/* ─── ADD / EDIT EXPERIENCE MODAL (SHARED AT ROOT LEVEL) ─── */}
      {isModalOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-6 overflow-hidden">
          <div className="fixed inset-0 bg-[#163E2B]/60 backdrop-blur-md animate-backdrop-fade" onClick={() => setIsModalOpen(false)} />
          <div className="relative w-full max-w-lg bg-[#FFFFFF] rounded-t-3xl sm:rounded-2xl shadow-2xl border border-[#E2D9C8] p-5 sm:p-6 max-h-[92dvh] overflow-y-auto flex flex-col gap-4 z-10 animate-modal-sheet sm:animate-modal-desktop sm:my-auto safe-bottom">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2D9C8]">
              <h3 className="text-xl font-serif font-bold text-[#163E2B]">
                {editingTrip ? 'Edit Experience' : 'Add New Experience'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="icon-btn-row" aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveExperience} className="flex flex-col gap-3.5 text-xs">
              <div>
                <label className="text-xs font-semibold text-[#5C584F] block mb-1">Route Name</label>
                <input 
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Pangarchula Peak Trek"
                  className="w-full h-11 sm:h-10 px-3.5 rounded-xl border border-[#E2D9C8] bg-[#FDFBF7] text-xs text-[#163E2B] outline-none focus:border-[#163E2B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#5C584F] block mb-1">Category</label>
                  <select
                    value={formData.product_category}
                    onChange={e => setFormData({ ...formData, product_category: e.target.value })}
                    className="w-full h-11 sm:h-10 px-3.5 rounded-xl border border-[#E2D9C8] text-xs text-[#163E2B] outline-none focus:border-[#163E2B] bg-[#FDFBF7] cursor-pointer"
                  >
                    <option value="Trek">Trek</option>
                    <option value="Expedition">Expedition</option>
                    <option value="Course">Course</option>
                    <option value="Tour">Tour</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#5C584F] block mb-1">Duration (Days)</label>
                  <input 
                    type="number"
                    min="1"
                    value={formData.days}
                    onChange={e => setFormData({ ...formData, days: parseInt(e.target.value) || 1, nights: Math.max(0, (parseInt(e.target.value) || 1) - 1) })}
                    className="w-full h-11 sm:h-10 px-3.5 rounded-xl border border-[#E2D9C8] bg-[#FDFBF7] text-xs text-[#163E2B] outline-none focus:border-[#163E2B]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#5C584F] block mb-1">Overview &amp; Inclusions</label>
                <textarea 
                  rows={4}
                  value={formData.notes}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Itinerary, base camp logistics, terrain overview, permit protocols..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2D9C8] bg-[#FDFBF7] text-xs text-[#163E2B] outline-none focus:border-[#163E2B] leading-relaxed"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2 pt-3 border-t border-[#E2D9C8]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="icon-btn-secondary w-full sm:w-auto justify-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="icon-btn-primary w-full sm:w-auto justify-center"
                >
                  Save Route
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ─── INVOICE STUDIO MODAL (DIRECT ACTION FROM EXPEDITION ROSTER) ─── */}
      {isInvoiceStudioOpen && (
        <InvoiceGenerator
          isOpen={isInvoiceStudioOpen}
          onClose={() => {
            setIsInvoiceStudioOpen(false);
            setInvoiceStudioCustomer(null);
          }}
          customer={invoiceStudioCustomer}
          trips={trips}
          customers={customers}
          onInvoiceSaved={() => loadData()}
        />
      )}

    </div>
  );
}
