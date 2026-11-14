import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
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
  IndianRupee
} from 'lucide-react';
import { getTrips, getBookingsWithDetails, createTrip, updateTrip, getCustomers, deleteTrips } from '../services/api';
import { useDialog } from '../Store';

export default function TripInventory() {
  const { showAlert, showConfirm } = useDialog();
  const [searchParams, setSearchParams] = useSearchParams();
  const tripIdParam = searchParams.get('id');

  const [trips, setTrips] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // View state: null = catalog, object = active experience detail view
  const [selectedExperience, setSelectedExperience] = useState(null);
  const [detailTab, setDetailTab] = useState('Overview');

  // Modal State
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
      console.error("Failed to load experience inventory", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute live occupancy, revenue, and stats for each real trip
  const enrichedTrips = trips.map(t => {
    const matchedTravelers = customers.filter(c => c.interested_trip_id === t.id);
    const count = matchedTravelers.length;
    const capacity = count > 0 ? Math.max(count + 6, 20) : 20;
    const revenue = matchedTravelers.reduce((sum, c) => sum + (parseFloat(c.amount_paid || c.total_amount || 0) || 0), 0);
    const avgRate = count > 0 ? Math.round(revenue / count) : 15000;

    return {
      ...t,
      bookedCount: count,
      capacityMax: capacity,
      totalRevenue: revenue,
      price: avgRate || 15000,
      matchedTravelers: matchedTravelers
    };
  });

  // Filter experiences
  const filteredTrips = enrichedTrips.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          String(t.notes || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || 
                            t.product_category === categoryFilter ||
                            (categoryFilter === 'Expeditions' && (t.product_category === 'Trek' || t.product_category === 'Expedition'));
    return matchesSearch && matchesCategory;
  });

  const totalCatalogRevenue = enrichedTrips.reduce((sum, t) => sum + t.totalRevenue, 0);
  const totalBookedTravelers = enrichedTrips.reduce((sum, t) => sum + t.bookedCount, 0);

  // Auto-select trip if deep-linked via URL parameter ?id=...
  useEffect(() => {
    if (tripIdParam && enrichedTrips.length > 0) {
      const match = enrichedTrips.find(t => String(t.id) === String(tripIdParam));
      if (match) {
        setSelectedExperience(match);
      }
    }
  }, [tripIdParam, trips, customers]);

  const handleBackToCatalog = () => {
    setSelectedExperience(null);
    if (searchParams.get('id')) {
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('id');
      setSearchParams(newParams);
    }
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

  const handleSaveExperience = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    try {
      if (editingTrip) {
        await updateTrip(editingTrip.id, formData);
        showAlert('Updated', `${formData.name} was updated successfully.`, 'success');
      } else {
        await createTrip(formData);
        showAlert('Created', `${formData.name} was published to catalog.`, 'success');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      showAlert('Save Error', err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[460px] gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-[#1E5338]/20 border-t-[#1E5338] animate-spin" />
        <p className="text-xs font-semibold text-[#6B7280]">Loading expedition catalog...</p>
      </div>
    );
  }

  // ─── DEEP-DIVE EXPERIENCE VIEW (FIGMA IMAGE 6 APPLIED TO REAL TRIPS) ───
  if (selectedExperience) {
    const exp = selectedExperience;
    return (
      <div className="flex flex-col gap-6 max-w-[1400px] mx-auto pb-16 font-sans animate-fadeIn">
        
        {/* Back Link */}
        <button
          type="button"
          onClick={handleBackToCatalog}
          className="flex items-center gap-1.5 text-xs text-[#6B7280] hover:text-[#111827] font-medium w-fit cursor-pointer"
        >
          <ArrowLeft size={14} />
          <span>Back to catalog</span>
        </button>

        {/* Hero Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-serif text-[#111827] tracking-tight">
              {exp.name}
            </h1>
            <p className="text-xs text-[#6B7280] mt-1">
              Himalayas / {exp.days || 6} days / {exp.product_category || 'Expedition'} / EXP-{String(exp.id).slice(0, 5)}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="px-3 py-1 rounded-full bg-[#EAF3ED] text-[#1E5338] text-xs font-medium">
              Published
            </span>
            <button
              type="button"
              onClick={() => {
                setEditingTrip(exp);
                setFormData({
                  name: exp.name,
                  product_category: exp.product_category || 'Trek',
                  days: exp.days || 6,
                  nights: exp.nights || 5,
                  notes: exp.notes || '',
                  campaign_start_date: exp.campaign_start_date || '',
                  campaign_end_date: exp.campaign_end_date || ''
                });
                setIsModalOpen(true);
              }}
              className="px-4 py-2 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-semibold shadow-xs"
            >
              Edit experience
            </button>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex items-center gap-6 text-xs border-b border-[#EBECEB] pb-2">
          {['Overview', `Travelers ${exp.bookedCount}`, 'Logistics & Inclusions'].map(tab => (
            <button
              key={tab}
              onClick={() => setDetailTab(tab)}
              className={`font-semibold pb-1 transition-all ${
                detailTab === tab 
                  ? 'border-b-2 border-[#1E5338] text-[#1E5338]' 
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* 2-Column Detail Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column (8 cols = 66%) */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            
            {/* Card 1: Experience Overview */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs">
              <h3 className="text-sm font-semibold text-[#111827] mb-2">Expedition Overview</h3>
              <p className="text-xs text-[#4B5563] leading-relaxed mb-6">
                {exp.notes || `Curated high-altitude expedition across ${exp.name}. Complete trail management, professional guide oversight, and base camp accommodation included.`}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#EBECEB]">
                <div>
                  <h4 className="text-lg font-serif text-[#111827]">{exp.days || 6} days</h4>
                  <span className="text-[11px] text-[#6B7280]">Duration</span>
                </div>
                <div>
                  <h4 className="text-lg font-serif text-[#111827]">{exp.capacityMax} max</h4>
                  <span className="text-[11px] text-[#6B7280]">Batch capacity</span>
                </div>
                <div>
                  <h4 className="text-lg font-serif text-[#111827]">{exp.bookedCount} registered</h4>
                  <span className="text-[11px] text-[#6B7280]">Confirmed pax</span>
                </div>
                <div>
                  <h4 className="text-lg font-serif text-[#111827]">{exp.product_category || 'Trek'}</h4>
                  <span className="text-[11px] text-[#6B7280]">Category</span>
                </div>
              </div>
            </div>

            {/* Card 2: Registered Travelers for this Expedition */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-[#111827]">
                  Registered Travelers ({exp.bookedCount})
                </h3>
              </div>

              {exp.matchedTravelers.length === 0 ? (
                <p className="text-xs text-[#9CA3AF] py-6 text-center">
                  No travelers currently assigned to this expedition.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#EBECEB] text-[11px] font-semibold text-[#8B98A5] uppercase">
                        <th className="pb-2.5">TRAVELER</th>
                        <th className="pb-2.5">STATUS</th>
                        <th className="pb-2.5">AMOUNT (₹)</th>
                        <th className="pb-2.5">PAX</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBECEB]">
                      {exp.matchedTravelers.map((cust) => (
                        <tr key={cust.id} className="hover:bg-[#F8F9FA]">
                          <td className="py-3 font-medium text-[#111827]">
                            <span>{cust.name}</span>
                            <span className="block text-[11px] text-[#6B7280]">{cust.email || cust.phone || 'Direct'}</span>
                          </td>
                          <td className="py-3">
                            <span className="px-2.5 py-0.5 rounded-full bg-[#EAF3ED] text-[#1E5338] text-[11px] font-medium">
                              {cust.status}
                            </span>
                          </td>
                          <td className="py-3 font-semibold text-[#111827]">
                            ₹{parseFloat(cust.amount_paid || cust.total_amount || 0).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 text-[#4B5563]">
                            {cust.group_size || 1} pax
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </div>

          {/* Right Column (4 cols = 33%) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            
            {/* Card 1: Pricing & Real Volume */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col gap-3">
              <span className="text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider">
                FINANCIAL VOLUME (₹)
              </span>

              <div className="flex items-center justify-between text-xs">
                <span className="text-[#6B7280]">Total Route Revenue</span>
                <span className="font-semibold text-[#111827]">₹{exp.totalRevenue.toLocaleString('en-IN')}</span>
              </div>

              <div className="flex items-center justify-between text-xs pb-3 border-b border-[#EBECEB]">
                <span className="text-[#6B7280]">Average Ticket / Pax</span>
                <span className="font-semibold text-[#111827]">₹{exp.price.toLocaleString('en-IN')}</span>
              </div>

              <div className="pt-1">
                <span className="text-[10px] font-semibold text-[#8B98A5] uppercase tracking-wider block">
                  BOOKED OCCUPANCY
                </span>
                <h3 className="text-3xl font-serif text-[#111827] mt-1">
                  {exp.bookedCount} / {exp.capacityMax}
                </h3>
                <span className="text-xs text-[#6B7280]">Total seats allocated</span>
              </div>
            </div>

            {/* Card 2: Operations Support */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col gap-3 text-xs">
              <span className="text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider">
                EXPEDITION PROTOCOLS
              </span>
              <p className="text-[#6B7280] leading-relaxed">
                Trail permits, local guide coordination, and porter logistics are managed directly by Olixora CRM operations.
              </p>
            </div>

          </div>

        </div>

      </div>
    );
  }

  // ─── CATALOG VIEW (FIGMA IMAGE 5 SPEC APPLIED TO REAL TRIPS) ───
  return (
    <div className="flex flex-col gap-6 max-w-[1400px] mx-auto pb-16 font-sans">
      
      {/* ─── 1. HERO HEADER ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#111827] tracking-tight">
            A world of possibility. All organized.
          </h1>
          <p className="text-xs text-[#6B7280] mt-1 font-normal">
            Real inventory across your {trips.length} active expedition routes in India and the Himalayas.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="px-4 py-2 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Plus size={14} />
            <span>Add experience</span>
          </button>
        </div>
      </div>

      {/* ─── 2. TOP 4 METRICS CARDS (REAL DATABASE LOGIC) ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
          <h3 className="text-3xl font-serif text-[#111827]">{trips.length}</h3>
          <span className="text-xs text-[#6B7280]">Total experiences in DB</span>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
          <h3 className="text-3xl font-serif text-[#111827]">{trips.length}</h3>
          <span className="text-xs text-[#6B7280]">Active & Published</span>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
          <h3 className="text-3xl font-serif text-[#111827]">{totalBookedTravelers}</h3>
          <span className="text-xs text-[#6B7280]">Booked travelers assigned</span>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
          <h3 className="text-3xl font-serif text-[#111827]">₹{totalCatalogRevenue.toLocaleString('en-IN')}</h3>
          <span className="text-xs text-[#6B7280]">Total inventory revenue</span>
        </div>
      </div>

      {/* ─── 3. CATEGORY TABS & FILTER BAR ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs">
          {['All', 'Trek', 'Expedition', 'Course', 'Tour'].map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`font-semibold pb-1 border-b-2 transition-all ${
                categoryFilter === cat 
                  ? 'border-[#1E5338] text-[#1E5338]' 
                  : 'border-transparent text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              {cat === 'All' ? `All experiences (${trips.length})` : cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search route name"
              className="pl-8 pr-3 py-1.5 rounded-xl bg-white border border-[#EBECEB] text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1E5338] shadow-2xs w-48"
            />
          </div>
        </div>
      </div>

      {/* ─── 4. MAIN EXPERIENCES TABLE (WITH LIVE CAPACITY PROGRESS BARS) ─── */}
      <div className="bg-white border border-[#EBECEB] rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EBECEB] text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider bg-[#F8F9FA]">
                <th className="py-3 px-4 font-semibold">EXPEDITION ROUTE</th>
                <th className="py-3 px-4 font-semibold">CATEGORY</th>
                <th className="py-3 px-4 font-semibold">DURATION</th>
                <th className="py-3 px-4 font-semibold">CAPACITY BOOKED</th>
                <th className="py-3 px-4 font-semibold">COLLECTED (₹)</th>
                <th className="py-3 px-4 font-semibold">STATUS</th>
                <th className="py-3 px-4 w-10 text-right"></th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#EBECEB]">
              {filteredTrips.map((exp) => {
                const percentBooked = Math.min(100, Math.round((exp.bookedCount / exp.capacityMax) * 100)) || 0;
                return (
                  <tr 
                    key={exp.id}
                    onClick={() => {
                      setSelectedExperience(exp);
                      setSearchParams({ id: exp.id });
                    }}
                    className="hover:bg-[#F8F9FA] transition-colors cursor-pointer group"
                  >
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-[#111827] block group-hover:text-[#1E5338] transition-colors">
                        {exp.name}
                      </span>
                      <span className="text-[#6B7280] text-[11px]">{exp.days || 6} days · Himalayas</span>
                    </td>
                    <td className="py-3.5 px-4 text-[#4B5563]">
                      {exp.product_category || 'Trek'}
                    </td>
                    <td className="py-3.5 px-4 text-[#4B5563]">
                      {exp.days || 6}D / {exp.nights || 5}N
                    </td>
                    <td className="py-3.5 px-4 w-48">
                      <div className="flex items-center justify-between text-[11px] text-[#4B5563] mb-1">
                        <span>{exp.bookedCount} / {exp.capacityMax} pax</span>
                        <span className="font-semibold text-[#1E5338]">{percentBooked}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#EAF3ED] overflow-hidden">
                        <div 
                          style={{ width: `${percentBooked}%` }}
                          className="h-full bg-[#1E5338] rounded-full transition-all"
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#111827]">
                      ₹{exp.totalRevenue.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#EAF3ED] text-[#1E5338]">
                        Active
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <ArrowUpRight size={14} className="text-[#9CA3AF] group-hover:text-[#1E5338] inline-block" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#EBECEB] flex items-center justify-between text-xs text-[#6B7280]">
          <span>Showing {filteredTrips.length} of {trips.length} active routes from database</span>
        </div>
      </div>

      {/* ─── ADD / EDIT EXPERIENCE MODAL ─── */}
      {isModalOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity" onClick={() => setIsModalOpen(false)} />
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-[#EBECEB] p-6 flex flex-col gap-4 z-10 animate-fadeIn my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#EBECEB]">
              <h3 className="text-xl font-serif text-[#111827]">
                {editingTrip ? 'Edit Experience' : 'Add New Experience'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-[#9CA3AF] hover:text-[#111827]">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveExperience} className="flex flex-col gap-3 text-xs">
              <div>
                <label className="text-xs font-semibold text-[#374151] block mb-1">Route Name</label>
                <input 
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Pin Parvati Pass Trek"
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs outline-none focus:border-[#1E5338]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#374151] block mb-1">Category</label>
                  <select
                    value={formData.product_category}
                    onChange={e => setFormData({ ...formData, product_category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs outline-none focus:border-[#1E5338] bg-white"
                  >
                    <option value="Trek">Trek</option>
                    <option value="Expedition">Expedition</option>
                    <option value="Course">Course</option>
                    <option value="Tour">Tour</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#374151] block mb-1">Duration (Days)</label>
                  <input 
                    type="number"
                    min="1"
                    value={formData.days}
                    onChange={e => setFormData({ ...formData, days: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs outline-none focus:border-[#1E5338]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#374151] block mb-1">Overview & Inclusions</label>
                <textarea 
                  rows={3}
                  value={formData.notes}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Itinerary, base camp logistics, terrain overview..."
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs outline-none focus:border-[#1E5338]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EBECEB]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EBECEB] text-xs font-medium text-[#4B5563]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-semibold"
                >
                  Save Route
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
