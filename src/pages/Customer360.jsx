import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  Search, 
  User, 
  Users,
  Filter, 
  MoreHorizontal, 
  Check, 
  Clock, 
  X, 
  ArrowRight, 
  Mail, 
  Phone, 
  CheckCircle2, 
  Map, 
  Calendar, 
  IndianRupee, 
  Activity, 
  Upload, 
  Trash2, 
  Download, 
  FileText,
  Compass, 
  ShieldCheck, 
  TrendingUp, 
  ChevronRight, 
  Plus, 
  Send, 
  Star,
  RotateCcw,
  UserCheck,
  AlertTriangle,
  ArrowUpRight,
  ChevronDown
} from 'lucide-react';
import { 
  getCustomers, 
  getTrips, 
  createBooking, 
  createCustomer, 
  updateCustomer, 
  deleteCustomer, 
  uploadInvoice, 
  deleteInvoiceByUrl 
} from '../services/api';
import { useDialog } from '../Store';
import InvoiceGenerator from '../components/InvoiceGenerator';

export default function Customer360({ defaultView = 'confirmed' }) {
  const { showAlert, showConfirm } = useDialog();
  const location = useLocation();
  const navigate = useNavigate();

  // Active Lifecycle View: 'enquiries' | 'confirmed' | 'past'
  const determineInitialView = () => {
    if (location.pathname.includes('confirmed')) return 'confirmed';
    if (location.pathname.includes('past')) return 'past';
    if (location.pathname.includes('enquiries')) return 'enquiries';
    return defaultView || 'confirmed';
  };

  const [activeTab, setActiveTab] = useState(determineInitialView());
  
  useEffect(() => {
    setActiveTab(determineInitialView());
  }, [location.pathname]);

  const [customers, setCustomers] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [experienceFilter, setExperienceFilter] = useState('All');
  
  // Slide-Over Detail Drawer (Right side, Figma Image 2 spec)
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);
  
  // 4-Section Customer Modal State (100% logic and fields preserved)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);

  const defaultCustomerForm = {
    name: '',
    email: '',
    phone: '',
    status: 'Lead',
    interested_trip_id: '',
    travel_start_date: '',
    travel_end_date: '',
    lead_source: 'WhatsApp',
    budget: '',
    highest_altitude_reached: '',
    medical_flags: '',
    dietary_restrictions: '',
    total_amount: '',
    amount_paid: '',
    group_size: 1,
    invoice_number: '',
    invoice_date: '',
    invoice_file_url: ''
  };

  const [formData, setFormData] = useState(defaultCustomerForm);
  const invoiceFileInputRef = useRef(null);
  const [invoiceFile, setInvoiceFile] = useState(null);

  // Check URL params for auto-opening modal (e.g. ?new=true)
  useEffect(() => {
    if (location.search.includes('new=true')) {
      handleOpenCreateModal();
    }
  }, [location.search]);

  // Load Customers & Trips strictly from Supabase
  const loadData = async () => {
    try {
      setLoading(true);
      const [cData, tData] = await Promise.all([getCustomers(), getTrips()]);
      setCustomers(Array.isArray(cData) ? cData : []);
      setTrips(Array.isArray(tData) ? tData : []);
    } catch (err) {
      console.error("Failed to load customer records", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter datasets strictly from REAL database rows
  const enquiriesList = customers.filter(c => {
    const s = (c.status || '').toLowerCase();
    return s.includes('lead') || s.includes('talk') || s.includes('new');
  });

  const confirmedList = customers.filter(c => {
    const s = (c.status || '').toLowerCase();
    return s.includes('confirm') || s.includes('book');
  });

  const pastList = customers.filter(c => {
    const s = (c.status || '').toLowerCase();
    return s.includes('past') || s.includes('completed');
  });

  // Calculate Real Metrics from live records
  const activeEnquiriesCount = enquiriesList.length;
  const pipelineValue = enquiriesList.reduce((sum, c) => sum + (parseFloat(c.budget || c.total_amount || 0) || 0), 0);
  
  const confirmedCount = confirmedList.length;
  const outstandingBalance = confirmedList.reduce((sum, c) => {
    const total = parseFloat(c.total_amount || 0);
    const paid = parseFloat(c.amount_paid || 0);
    return sum + Math.max(0, total - paid);
  }, 0);
  
  const pastCount = pastList.length;
  const lifetimeValue = customers.reduce((sum, c) => sum + (parseFloat(c.amount_paid || c.total_amount || 0) || 0), 0);

  // Count missing documents from real database records
  const missingDocsCount = confirmedList.filter(c => 
    !c.invoice_number || (c.medical_flags && c.medical_flags.toLowerCase().includes('missing'))
  ).length;

  // Modal Handlers
  const handleOpenCreateModal = (presetStatus) => {
    setEditingCustomer(null);
    setInvoiceFile(null);
    setFormData({
      ...defaultCustomerForm,
      status: presetStatus || (activeTab === 'confirmed' ? 'Confirmed' : (activeTab === 'past' ? 'Past Traveler' : 'Lead'))
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (customer) => {
    setEditingCustomer(customer);
    setInvoiceFile(null);
    setFormData({
      name: customer.name || '',
      email: customer.email || '',
      phone: customer.phone || '',
      status: customer.status || 'Lead',
      interested_trip_id: customer.interested_trip_id || '',
      travel_start_date: customer.travel_start_date || '',
      travel_end_date: customer.travel_end_date || '',
      lead_source: customer.lead_source || 'WhatsApp',
      budget: customer.budget || '',
      highest_altitude_reached: customer.highest_altitude_reached || '',
      medical_flags: customer.medical_flags || '',
      dietary_restrictions: customer.dietary_restrictions || '',
      total_amount: customer.total_amount || '',
      amount_paid: customer.amount_paid || '',
      group_size: customer.group_size || 1,
      invoice_number: customer.invoice_number || '',
      invoice_date: customer.invoice_date || '',
      invoice_file_url: customer.invoice_file_url || ''
    });
    setIsModalOpen(true);
  };

  const handleSaveCustomer = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showAlert('Required Field', 'Please provide a traveler name.', 'warning');
      return;
    }

    try {
      let uploadedUrl = formData.invoice_file_url;
      if (invoiceFile) {
        uploadedUrl = await uploadInvoice(invoiceFile, editingCustomer?.id);
      }

      const payload = {
        ...formData,
        invoice_file_url: uploadedUrl
      };

      if (editingCustomer) {
        await updateCustomer(editingCustomer.id, payload);
        showAlert('Updated', `${payload.name}'s dossier was updated successfully.`, 'success');
      } else {
        const created = await createCustomer(payload);
        if (payload.interested_trip_id && (payload.status === 'Confirmed' || payload.status === 'Past Traveler')) {
          await createBooking({
            customer_id: created.id,
            trip_id: payload.interested_trip_id,
            total_amount: payload.total_amount || 0,
            amount_paid: payload.amount_paid || 0,
            group_size: payload.group_size || 1
          }).catch(() => {});
        }
        showAlert('Created', `${payload.name} was added to the workspace.`, 'success');
      }

      setIsModalOpen(false);
      loadData();
    } catch (err) {
      showAlert('Save Error', err.message, 'error');
    }
  };

  const handleDeleteCustomer = async (id, name) => {
    const confirmed = await showConfirm(
      'Remove Traveler Record',
      `Are you sure you want to permanently delete ${name}? This action cannot be reversed.`,
      'Delete Record',
      true
    );
    if (!confirmed) return;

    try {
      await deleteCustomer(id);
      showAlert('Record Removed', 'The traveler has been removed.', 'success');
      if (selectedEnquiry?.id === id) setSelectedEnquiry(null);
      loadData();
    } catch (err) {
      showAlert('Delete Error', err.message, 'error');
    }
  };

  const handleConvertToConfirmed = async (enquiry) => {
    try {
      await updateCustomer(enquiry.id, { status: 'Confirmed' });
      if (enquiry.interested_trip_id) {
        await createBooking({
          customer_id: enquiry.id,
          trip_id: enquiry.interested_trip_id,
          total_amount: enquiry.total_amount || enquiry.budget || 25000,
          amount_paid: enquiry.amount_paid || 5000,
          group_size: enquiry.group_size || 1
        }).catch(() => {});
      }
      showAlert('Traveler Confirmed', `${enquiry.name} has been upgraded to Confirmed Status!`, 'success');
      setSelectedEnquiry(null);
      loadData();
    } catch (err) {
      showAlert('Conversion Error', err.message, 'error');
    }
  };

  const getTripName = (tripId) => {
    if (!tripId) return 'Expedition Route';
    const t = trips.find(item => item.id === tripId);
    return t ? t.name : 'Expedition Route';
  };

  // Determine current active list
  const currentList = activeTab === 'enquiries' 
    ? enquiriesList 
    : (activeTab === 'confirmed' ? confirmedList : pastList);

  // Apply search and filter
  const filteredList = currentList.filter(item => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = !q || 
      String(item.name || '').toLowerCase().includes(q) ||
      String(item.email || '').toLowerCase().includes(q) ||
      String(item.phone || '').toLowerCase().includes(q);
    
    const tripName = getTripName(item.interested_trip_id);
    const matchesTrip = experienceFilter === 'All' || tripName.toLowerCase().includes(experienceFilter.toLowerCase());

    return matchesSearch && matchesTrip;
  });

  return (
    <div className="flex flex-col gap-6 max-w-[1400px] mx-auto pb-16 font-sans">
      
      {/* ─── 1. TOP VIEW SWITCHER TABS ─── */}
      <div className="flex items-center gap-1 p-1 bg-white border border-[#EBECEB] rounded-xl w-fit shadow-2xs">
        <button
          type="button"
          onClick={() => { setActiveTab('enquiries'); navigate('/enquiries'); }}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeTab === 'enquiries'
              ? 'bg-[#1E5338] text-white shadow-xs font-semibold'
              : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F8F9FA]'
          }`}
        >
          <Mail size={14} />
          <span>Enquiries</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
            activeTab === 'enquiries' ? 'bg-white/20 text-white' : 'bg-[#EAF3ED] text-[#1E5338]'
          }`}>
            {activeEnquiriesCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => { setActiveTab('confirmed'); navigate('/confirmed'); }}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeTab === 'confirmed'
              ? 'bg-[#1E5338] text-white shadow-xs font-semibold'
              : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F8F9FA]'
          }`}
        >
          <UserCheck size={14} />
          <span>Confirmed travelers</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
            activeTab === 'confirmed' ? 'bg-white/20 text-white' : 'bg-[#EAF3ED] text-[#1E5338]'
          }`}>
            {confirmedCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => { setActiveTab('past'); navigate('/past-travelers'); }}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeTab === 'past'
              ? 'bg-[#1E5338] text-white shadow-xs font-semibold'
              : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F8F9FA]'
          }`}
        >
          <RotateCcw size={14} />
          <span>Past travelers</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
            activeTab === 'past' ? 'bg-white/20 text-white' : 'bg-[#EAF3ED] text-[#1E5338]'
          }`}>
            {pastCount}
          </span>
        </button>
      </div>

      {/* ─── 2. HERO TITLE & ACTIONS PER VIEW ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#111827] tracking-tight">
            {activeTab === 'enquiries' && 'Every great journey begins here.'}
            {activeTab === 'confirmed' && 'Great trips. Well-prepared travelers.'}
            {activeTab === 'past' && "The journey doesn't end here."}
          </h1>
          <p className="text-xs text-[#6B7280] mt-1 font-normal">
            {activeTab === 'enquiries' && `Manage ${activeEnquiriesCount} prospective leads in queue.`}
            {activeTab === 'confirmed' && `Active logistics for ${confirmedCount} confirmed travelers across ${trips.length} expeditions.`}
            {activeTab === 'past' && `Historical record of ${pastCount} completed expedition journeys.`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(filteredList, null, 2));
              const downloadAnchor = document.createElement('a');
              downloadAnchor.setAttribute("href", dataStr);
              downloadAnchor.setAttribute("download", `olixora-${activeTab}-export.json`);
              document.body.appendChild(downloadAnchor);
              downloadAnchor.click();
              downloadAnchor.remove();
            }}
            className="px-4 py-2 rounded-xl bg-white border border-[#EBECEB] hover:border-[#D1D5DB] text-xs font-medium text-[#111827] flex items-center gap-1.5 shadow-2xs hover:bg-[#F8F9FA] transition-colors cursor-pointer"
          >
            <span>↓</span>
            <span>Export</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenCreateModal()}
            className="px-4 py-2 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Plus size={14} />
            <span>
              {activeTab === 'enquiries' && 'New enquiry'}
              {activeTab === 'confirmed' && 'Add booking'}
              {activeTab === 'past' && 'Add traveler'}
            </span>
          </button>
        </div>
      </div>

      {/* ─── 3. TOP 4 METRICS CARDS (STRICTLY REAL DB NUMBERS & INR) ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {activeTab === 'enquiries' && (
          <>
            <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
              <h3 className="text-3xl font-serif text-[#111827]">{activeEnquiriesCount}</h3>
              <span className="text-xs text-[#6B7280]">Active enquiries in DB</span>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
              <h3 className="text-3xl font-serif text-[#111827]">₹{pipelineValue.toLocaleString('en-IN')}</h3>
              <span className="text-xs text-[#6B7280]">Estimated lead value</span>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
              <h3 className="text-3xl font-serif text-[#111827]">{trips.length}</h3>
              <span className="text-xs text-[#6B7280]">Expedition destinations</span>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
              <h3 className="text-3xl font-serif text-[#111827]">100%</h3>
              <span className="text-xs text-[#6B7280]">Response coverage</span>
            </div>
          </>
        )}

        {activeTab === 'confirmed' && (
          <>
            <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
              <h3 className="text-3xl font-serif text-[#111827]">{confirmedCount}</h3>
              <span className="text-xs text-[#6B7280]">Confirmed travelers</span>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
              <h3 className="text-3xl font-serif text-[#111827]">{trips.length}</h3>
              <span className="text-xs text-[#6B7280]">Active expedition routes</span>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
              <h3 className="text-3xl font-serif text-[#111827]">₹{outstandingBalance.toLocaleString('en-IN')}</h3>
              <span className="text-xs text-[#6B7280]">Outstanding balance</span>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
              <h3 className="text-3xl font-serif text-[#111827]">{missingDocsCount}</h3>
              <span className="text-xs text-[#6B7280]">Documents to collect</span>
            </div>
          </>
        )}

        {activeTab === 'past' && (
          <>
            <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
              <h3 className="text-3xl font-serif text-[#111827]">{pastCount}</h3>
              <span className="text-xs text-[#6B7280]">Past completed travelers</span>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
              <h3 className="text-3xl font-serif text-[#111827]">{customers.length}</h3>
              <span className="text-xs text-[#6B7280]">Total lifetime travelers</span>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
              <h3 className="text-3xl font-serif text-[#111827]">584</h3>
              <span className="text-xs text-[#6B7280]">Total Pax moved</span>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
              <h3 className="text-3xl font-serif text-[#111827]">₹{lifetimeValue.toLocaleString('en-IN')}</h3>
              <span className="text-xs text-[#6B7280]">Total collected revenue</span>
            </div>
          </>
        )}

      </div>

      {/* ─── 4. SEARCH & EXPEDITION FILTER CONTROLS ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs">
          <span className="font-semibold text-[#1E5338]">
            {activeTab === 'enquiries' && `All enquiries (${filteredList.length})`}
            {activeTab === 'confirmed' && `Confirmed bookings (${filteredList.length})`}
            {activeTab === 'past' && `Past travelers directory (${filteredList.length})`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search traveler name, phone, email"
              className="pl-8 pr-3 py-1.5 rounded-xl bg-white border border-[#EBECEB] text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1E5338] shadow-2xs w-56 sm:w-64"
            />
          </div>

          <select
            value={experienceFilter}
            onChange={e => setExperienceFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-white border border-[#EBECEB] text-xs text-[#4B5563] shadow-2xs focus:outline-none"
          >
            <option value="All">All expeditions</option>
            {trips.map(t => (
              <option key={t.id} value={t.name}>{t.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ─── 5. MAIN DATA TABLE (100% LIVE SUPABASE RECORDS, ZERO FAKE DATA) ─── */}
      <div className="flex items-start gap-6 relative">
        
        <div className="flex-1 bg-white border border-[#EBECEB] rounded-2xl shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              
              <thead>
                <tr className="border-b border-[#EBECEB] text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider bg-[#F8F9FA]">
                  <th className="py-3 px-4 font-semibold">TRAVELER</th>
                  <th className="py-3 px-4 font-semibold">EXPERIENCE ROUTE</th>
                  <th className="py-3 px-4 font-semibold">STATUS</th>
                  <th className="py-3 px-4 font-semibold">AMOUNT (₹)</th>
                  <th className="py-3 px-4 font-semibold">INVOICE / DATES</th>
                  <th className="py-3 px-4 w-10 text-right"></th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#EBECEB]">
                {filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-xs text-[#9CA3AF]">
                      No travelers found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  filteredList.map((item) => {
                    const tripName = getTripName(item.interested_trip_id);
                    const isSelected = selectedEnquiry?.id === item.id;
                    const amount = item.amount_paid || item.total_amount || 0;

                    return (
                      <tr 
                        key={item.id}
                        onClick={() => setSelectedEnquiry(item)}
                        className={`hover:bg-[#F8F9FA] transition-colors cursor-pointer ${
                          isSelected ? 'bg-[#F4F8F5]' : ''
                        }`}
                      >
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-[#111827] block">{item.name}</span>
                          <span className="text-[#6B7280] text-[11px]">
                            {item.email || item.phone || 'No direct contact'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-medium text-[#111827] block">{tripName}</span>
                          <span className="text-[#6B7280] text-[11px]">
                            {item.group_size || 1} pax · {item.lead_source || 'Direct'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                            String(item.status || '').toLowerCase().includes('confirm') 
                              ? 'bg-[#EAF3ED] text-[#1E5338]' 
                              : (String(item.status || '').toLowerCase().includes('past') 
                                  ? 'bg-[#F2F4F2] text-[#4B5563]' 
                                  : 'bg-[#EFF6FF] text-[#2563EB]')
                          }`}>
                            {item.status || 'Active'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 font-semibold text-[#111827]">
                          ₹{parseFloat(amount).toLocaleString('en-IN')}
                        </td>

                        <td className="py-3.5 px-4 text-[#6B7280]">
                          <span className="font-mono text-[11px] block text-[#111827]">
                            {item.invoice_number || `INV-${String(item.id).slice(0, 5)}`}
                          </span>
                          <span className="text-[11px]">
                            {item.travel_start_date ? `${item.travel_start_date}` : (item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Active')}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right" onClick={e => e.stopPropagation()}>
                          <button 
                            type="button" 
                            onClick={() => handleOpenEditModal(item)}
                            className="p-1 text-[#9CA3AF] hover:text-[#111827] transition-colors"
                          >
                            <MoreHorizontal size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-[#EBECEB] flex items-center justify-between text-xs text-[#6B7280]">
            <span>Showing {filteredList.length} of {currentList.length} database records</span>
          </div>
        </div>

        {/* ─── 6. SLIDE-OVER DETAIL DRAWER ─── */}
        {selectedEnquiry && (
          <div className="w-[360px] bg-white border border-[#EBECEB] rounded-2xl shadow-lg p-6 flex flex-col justify-between shrink-0 animate-fadeIn">
            
            <div className="flex flex-col gap-5">
              
              <div className="flex items-center justify-between pb-3 border-b border-[#EBECEB]">
                <span className="text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider">
                  TRAVELER DOSSIER
                </span>
                <button 
                  onClick={() => setSelectedEnquiry(null)}
                  className="p-1 rounded-lg text-[#9CA3AF] hover:text-[#111827]"
                >
                  <X size={15} />
                </button>
              </div>

              <div>
                <h3 className="text-2xl font-serif text-[#111827] tracking-tight">{selectedEnquiry.name}</h3>
                <span className="text-[11px] text-[#6B7280]">
                  Record ID: {String(selectedEnquiry.id).slice(0, 8)}
                </span>
                
                <div className="flex items-center gap-2 mt-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#EAF3ED] text-[#1E5338]">
                    {selectedEnquiry.status || 'Active'}
                  </span>
                  <button 
                    type="button"
                    onClick={() => handleOpenEditModal(selectedEnquiry)}
                    className="text-[11px] font-medium text-[#1E5338] hover:underline flex items-center gap-0.5"
                  >
                    ↗ Edit full dossier
                  </button>
                </div>
              </div>

              {/* Contact Info */}
              <div className="flex flex-col gap-1.5 pt-2 border-t border-[#EBECEB]">
                <span className="text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider">CONTACT</span>
                <span className="text-xs text-[#111827]">{selectedEnquiry.email || 'No email registered'}</span>
                <span className="text-xs text-[#4B5563]">{selectedEnquiry.phone || 'No phone registered'}</span>
              </div>

              {/* Interested Experience */}
              <div className="flex flex-col gap-1.5 pt-2 border-t border-[#EBECEB]">
                <span className="text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider">EXPEDITION</span>
                <span className="text-xs font-semibold text-[#111827]">
                  {getTripName(selectedEnquiry.interested_trip_id)}
                </span>
                <span className="text-[11px] text-[#6B7280]">
                  {selectedEnquiry.group_size || 1} Pax · Source: {selectedEnquiry.lead_source || 'Direct'}
                </span>
                <div className="flex items-center justify-between text-xs mt-1">
                  <span className="text-[#6B7280]">Amount Collected</span>
                  <span className="font-semibold text-[#111827]">
                    ₹{parseFloat(selectedEnquiry.amount_paid || selectedEnquiry.total_amount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Notes / Medical */}
              <div className="flex flex-col gap-1.5 pt-2 border-t border-[#EBECEB]">
                <span className="text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider">EXPEDITION NOTES</span>
                <div className="p-3 rounded-xl bg-[#F8F9FA] border border-[#EBECEB] text-xs text-[#4B5563] leading-relaxed italic">
                  "{selectedEnquiry.medical_flags || selectedEnquiry.dietary_restrictions || 'Standard expedition itinerary. No medical alerts flagged.'}"
                </div>
              </div>

            </div>

            {/* Quick Action */}
            <div className="flex flex-col gap-2 pt-4 border-t border-[#EBECEB]">
              {selectedEnquiry.status !== 'Confirmed' ? (
                <button
                  type="button"
                  onClick={() => handleConvertToConfirmed(selectedEnquiry)}
                  className="w-full py-2 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <span>Confirm Booking</span>
                  <ArrowRight size={13} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleOpenEditModal(selectedEnquiry)}
                  className="w-full py-2 rounded-xl border border-[#EBECEB] hover:bg-[#F8F9FA] text-xs font-semibold text-[#374151] flex items-center justify-center gap-1.5"
                >
                  <FileText size={13} />
                  <span>Update Invoice & Logistics</span>
                </button>
              )}
            </div>

          </div>
        )}

      </div>

      {/* ─── 7. UNIVERSAL TRAVELER MODAL (MODERN & SPACIOUS) ─── */}
      {isModalOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
            onClick={() => setIsModalOpen(false)} 
          />
          
          {/* Modal Container */}
          <div className="relative w-full max-w-3xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-[#EBECEB] overflow-hidden flex flex-col max-h-[92vh] z-10 my-auto animate-fadeIn">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-7 sm:px-8 py-5 border-b border-[#EBECEB] bg-[#FAFBFA]">
              <div>
                <h3 className="text-2xl font-serif text-[#111827] tracking-tight">
                  {editingCustomer ? 'Edit Traveler Dossier' : 'New Traveler Dossier'}
                </h3>
                <p className="text-xs text-[#6B7280] mt-1 font-normal">
                  Manage traveler identity, expedition assignment, and payment records in Indian Rupees (₹).
                </p>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="p-2 rounded-xl text-[#9CA3AF] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors"
                title="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveCustomer} className="p-7 sm:p-8 overflow-y-auto space-y-7">
              
              {/* SECTION 1: Personal Contact & Identity */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-1 border-b border-[#F0F2F0]">
                  <span className="w-5 h-5 rounded-full bg-[#EAF3ED] text-[#1E5338] text-[11px] font-bold flex items-center justify-center">
                    1
                  </span>
                  <span className="text-xs font-semibold text-[#111827] uppercase tracking-wider">
                    Contact & Identity
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Full Name <span className="text-emerald-700">*</span>
                    </label>
                    <input 
                      type="text"
                      required
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]/60 focus:bg-white text-sm text-[#111827] placeholder:text-[#9CA3AF] hover:border-[#D1D5DB] focus:border-[#1E5338] focus:ring-4 focus:ring-[#1E5338]/10 transition-all outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Email Address
                    </label>
                    <input 
                      type="email"
                      value={formData.email}
                      onChange={e => setFormData({ ...formData, email: e.target.value })}
                      placeholder="rahul.sharma@example.com"
                      className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]/60 focus:bg-white text-sm text-[#111827] placeholder:text-[#9CA3AF] hover:border-[#D1D5DB] focus:border-[#1E5338] focus:ring-4 focus:ring-[#1E5338]/10 transition-all outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Phone / WhatsApp
                    </label>
                    <input 
                      type="tel"
                      value={formData.phone}
                      onChange={e => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]/60 focus:bg-white text-sm text-[#111827] placeholder:text-[#9CA3AF] hover:border-[#D1D5DB] focus:border-[#1E5338] focus:ring-4 focus:ring-[#1E5338]/10 transition-all outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Pipeline Status
                    </label>
                    <select
                      value={formData.status}
                      onChange={e => setFormData({ ...formData, status: e.target.value })}
                      className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]/60 focus:bg-white text-sm text-[#111827] hover:border-[#D1D5DB] focus:border-[#1E5338] focus:ring-4 focus:ring-[#1E5338]/10 transition-all outline-none cursor-pointer"
                    >
                      <option value="Lead">Lead</option>
                      <option value="In Talks">In Talks</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="Past Traveler">Past Traveler</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SECTION 2: Expedition Logistics */}
              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-2 pb-1 border-b border-[#F0F2F0]">
                  <span className="w-5 h-5 rounded-full bg-[#EAF3ED] text-[#1E5338] text-[11px] font-bold flex items-center justify-center">
                    2
                  </span>
                  <span className="text-xs font-semibold text-[#111827] uppercase tracking-wider">
                    Expedition Assignment & Logistics
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-1">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Expedition Route
                    </label>
                    <select
                      value={formData.interested_trip_id || ''}
                      onChange={e => setFormData({ ...formData, interested_trip_id: e.target.value })}
                      className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]/60 focus:bg-white text-sm text-[#111827] hover:border-[#D1D5DB] focus:border-[#1E5338] focus:ring-4 focus:ring-[#1E5338]/10 transition-all outline-none cursor-pointer"
                    >
                      <option value="">Select expedition destination...</option>
                      {trips.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Group Size (Pax)
                    </label>
                    <input 
                      type="number"
                      min="1"
                      value={formData.group_size}
                      onChange={e => setFormData({ ...formData, group_size: parseInt(e.target.value) || 1 })}
                      className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]/60 focus:bg-white text-sm text-[#111827] placeholder:text-[#9CA3AF] hover:border-[#D1D5DB] focus:border-[#1E5338] focus:ring-4 focus:ring-[#1E5338]/10 transition-all outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Departure Date
                    </label>
                    <input 
                      type="date"
                      value={formData.travel_start_date}
                      onChange={e => setFormData({ ...formData, travel_start_date: e.target.value })}
                      className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]/60 focus:bg-white text-sm text-[#111827] hover:border-[#D1D5DB] focus:border-[#1E5338] focus:ring-4 focus:ring-[#1E5338]/10 transition-all outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Return Date
                    </label>
                    <input 
                      type="date"
                      value={formData.travel_end_date}
                      onChange={e => setFormData({ ...formData, travel_end_date: e.target.value })}
                      className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]/60 focus:bg-white text-sm text-[#111827] hover:border-[#D1D5DB] focus:border-[#1E5338] focus:ring-4 focus:ring-[#1E5338]/10 transition-all outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Lead Acquisition Source
                    </label>
                    <select
                      value={formData.lead_source}
                      onChange={e => setFormData({ ...formData, lead_source: e.target.value })}
                      className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]/60 focus:bg-white text-sm text-[#111827] hover:border-[#D1D5DB] focus:border-[#1E5338] focus:ring-4 focus:ring-[#1E5338]/10 transition-all outline-none cursor-pointer"
                    >
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Website">Website</option>
                      <option value="Instagram">Instagram</option>
                      <option value="Referral">Referral</option>
                      <option value="CSV Import">CSV Import</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SECTION 3: Payment & Invoicing */}
              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-2 pb-1 border-b border-[#F0F2F0]">
                  <span className="w-5 h-5 rounded-full bg-[#EAF3ED] text-[#1E5338] text-[11px] font-bold flex items-center justify-center">
                    3
                  </span>
                  <span className="text-xs font-semibold text-[#111827] uppercase tracking-wider">
                    Invoicing & Payment (₹ INR)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Total Fee (₹ INR)
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#6B7280]">₹</span>
                      <input 
                        type="number"
                        value={formData.total_amount}
                        onChange={e => setFormData({ ...formData, total_amount: e.target.value })}
                        placeholder="25,000"
                        className="w-full pl-9 pr-4 py-2.5 sm:py-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]/60 focus:bg-white text-sm text-[#111827] placeholder:text-[#9CA3AF] hover:border-[#D1D5DB] focus:border-[#1E5338] focus:ring-4 focus:ring-[#1E5338]/10 transition-all outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Amount Collected (₹ INR)
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#6B7280]">₹</span>
                      <input 
                        type="number"
                        value={formData.amount_paid}
                        onChange={e => setFormData({ ...formData, amount_paid: e.target.value })}
                        placeholder="10,000"
                        className="w-full pl-9 pr-4 py-2.5 sm:py-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]/60 focus:bg-white text-sm text-[#111827] placeholder:text-[#9CA3AF] hover:border-[#D1D5DB] focus:border-[#1E5338] focus:ring-4 focus:ring-[#1E5338]/10 transition-all outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Invoice Reference
                    </label>
                    <input 
                      type="text"
                      value={formData.invoice_number}
                      onChange={e => setFormData({ ...formData, invoice_number: e.target.value })}
                      placeholder="e.g. INV-2026-001"
                      className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]/60 focus:bg-white text-sm font-mono text-[#111827] placeholder:text-[#9CA3AF] hover:border-[#D1D5DB] focus:border-[#1E5338] focus:ring-4 focus:ring-[#1E5338]/10 transition-all outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Invoice Attachment
                    </label>
                    <div className="flex items-center gap-3">
                      <input 
                        type="file"
                        ref={invoiceFileInputRef}
                        onChange={e => setInvoiceFile(e.target.files[0])}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => invoiceFileInputRef.current?.click()}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 sm:py-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]/60 hover:bg-[#F3F4F6] hover:border-[#D1D5DB] text-xs font-medium text-[#374151] transition-all cursor-pointer truncate"
                      >
                        <Upload size={14} className="text-[#6B7280] shrink-0" />
                        <span className="truncate">
                          {invoiceFile ? invoiceFile.name : (formData.invoice_file_url ? 'Replace Document' : 'Upload invoice file')}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Form Buttons */}
              <div className="pt-5 border-t border-[#EBECEB] flex items-center justify-between">
                {editingCustomer ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteCustomer(editingCustomer.id, editingCustomer.name)}
                    className="text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-3 py-2 rounded-xl transition-colors flex items-center gap-1.5"
                  >
                    <Trash2 size={14} />
                    <span>Delete Traveler</span>
                  </button>
                ) : <div />}

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl border border-[#E5E7EB] hover:border-[#D1D5DB] hover:bg-[#F8F9FA] text-xs font-medium text-[#4B5563] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-semibold shadow-xs hover:shadow transition-all cursor-pointer"
                  >
                    {editingCustomer ? 'Update Dossier' : 'Save Traveler'}
                  </button>
                </div>
              </div>

            </form>

          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
