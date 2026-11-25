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
  ChevronDown,
  Edit3,
  Inbox,
  ExternalLink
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
import InvoiceGenerator, { BOOKING_TYPES, TIER_OPTIONS } from '../components/InvoiceGenerator';
import CampaignComposerModal from '../components/CampaignComposerModal';
import { 
  getNextInvoiceId, 
  recordGeneratedInvoiceId, 
  saveTravelerInvoiceSettings, 
  getTravelerInvoiceSettings 
} from '../services/invoiceService';
import { 
  exportCustomersToCsv, 
  exportCampaignAudienceCsv,
  resolvePackageDescription,
  resolvePickupLocation,
  resolveCustomerTrip
} from '../services/exportService';

export default function Customer360({ defaultView = 'all' }) {
  const { showAlert, showConfirm } = useDialog();
  const location = useLocation();
  const navigate = useNavigate();

  // Active Lifecycle View: 'all' | 'enquiries' | 'confirmed' | 'past'
  const determineInitialView = () => {
    if (location.pathname.includes('confirmed')) return 'confirmed';
    if (location.pathname.includes('past')) return 'past';
    if (location.pathname.includes('enquiries')) return 'enquiries';
    if (location.pathname.includes('travelers') || location.pathname.includes('all') || location.pathname.includes('customers')) return 'all';
    return defaultView || 'all';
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
  
  // Invoice Studio Modal State (Test Mode Sandbox)
  const [isInvoiceStudioOpen, setIsInvoiceStudioOpen] = useState(false);
  const [invoiceStudioCustomer, setInvoiceStudioCustomer] = useState(null);

  // Email Campaign Studio & Audience Selection State
  const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);
  const [selectedCustomerIds, setSelectedCustomerIds] = useState([]);
  
  // 4-Section Customer Modal State (100% logic and fields preserved)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);

  // Robust Export Dropdown State
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const exportMenuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setIsExportMenuOpen(false);
      }
    }
    if (isExportMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isExportMenuOpen]);

  const defaultCustomerForm = {
    name: '',
    email: '',
    phone: '',
    status: 'Confirmed',
    interested_trip_id: '',
    booking_type: 'GENERAL',
    course_tier: 'None',
    pickup_location: '',
    package_desc: '',
    travel_start_date: '',
    travel_end_date: '',
    dates_unconfirmed: false,
    lead_source: 'WhatsApp',
    budget: '',
    discount: '',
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

  // Calculate Real Metrics from live records (accounting for discounts in budget field)
  const activeEnquiriesCount = enquiriesList.length;
  const pipelineValue = enquiriesList.reduce((sum, c) => {
    const total = parseFloat(c.total_amount || 0);
    const disc = parseFloat(c.budget || 0);
    return sum + Math.max(0, total - disc);
  }, 0);
  
  const confirmedCount = confirmedList.length;
  const outstandingBalance = confirmedList.reduce((sum, c) => {
    const total = parseFloat(c.total_amount || 0);
    const disc = parseFloat(c.budget || 0);
    const netTotal = Math.max(0, total - disc);
    const paid = parseFloat(c.amount_paid || 0);
    return sum + Math.max(0, netTotal - paid);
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
    const initialStatus = presetStatus || (activeTab === 'confirmed' ? 'Confirmed' : (activeTab === 'past' ? 'Past Traveler' : 'Lead'));
    const nextAutoInvoiceId = getNextInvoiceId(customers);
    
    setFormData({
      ...defaultCustomerForm,
      status: initialStatus,
      invoice_number: nextAutoInvoiceId,
      booking_type: 'GENERAL',
      course_tier: 'None',
      dates_unconfirmed: false,
      discount: ''
    });
    setIsModalOpen(true);
  };

  // Helper to sanitize dates for Postgres DATE column (never returns "")
  const sanitizeDateForPg = (val, fallback = null) => {
    if (!val || typeof val !== 'string') return fallback;
    const trimmed = val.trim();
    if (!trimmed || trimmed === 'TBD' || trimmed === 'null' || trimmed === 'undefined' || trimmed.toLowerCase().includes('confirm')) {
      return fallback;
    }
    const clean = trimmed.split('T')[0];
    const d = new Date(clean);
    return isNaN(d.getTime()) ? fallback : clean;
  };

  const handleOpenEditModal = (customer) => {
    setEditingCustomer(customer);
    setInvoiceFile(null);
    const isDatesUnconfirmed = !customer.travel_start_date || customer.travel_start_date === 'TBD';
    const discountVal = customer.budget || '';
    const savedSettings = getTravelerInvoiceSettings(customer.id) || {};
    const trip = trips.find(t => t.id === customer.interested_trip_id);

    // Look for existing invoice number on customer record or attached PDF or settings
    let existingInvoiceId = (customer.invoice_number || '').trim();
    if (!existingInvoiceId && customer.invoice_pdf_url) {
      const match = customer.invoice_pdf_url.match(/INV-\d+/i);
      if (match) existingInvoiceId = match[0].toUpperCase();
    }
    if (!existingInvoiceId && savedSettings.invoiceId) {
      existingInvoiceId = savedSettings.invoiceId;
    }

    setFormData({
      name: customer.name || '',
      email: customer.email || '',
      phone: customer.phone || '',
      status: customer.status || 'Lead',
      interested_trip_id: customer.interested_trip_id || '',
      booking_type: savedSettings.bookingType || 'GENERAL',
      course_tier: savedSettings.selectedTier || 'None',
      pickup_location: savedSettings.pickupLocation || (trip?.location ? `${trip.location.toUpperCase()} / ${trip.location.toUpperCase()}` : 'DEHRADUN / DEHRADUN'),
      package_desc: savedSettings.packageDesc || (trip ? `${trip.name} Expedition` : (customer.trip || '')),
      travel_start_date: customer.travel_start_date || '',
      travel_end_date: customer.travel_end_date || '',
      dates_unconfirmed: isDatesUnconfirmed,
      lead_source: customer.lead_source || 'WhatsApp',
      budget: discountVal,
      discount: discountVal,
      highest_altitude_reached: customer.highest_altitude_reached || '',
      medical_flags: customer.medical_flags || '',
      dietary_restrictions: customer.dietary_restrictions || '',
      total_amount: customer.total_amount || '',
      amount_paid: customer.amount_paid || '',
      group_size: customer.group_size || 1,
      invoice_number: existingInvoiceId || getNextInvoiceId(customers),
      invoice_date: sanitizeDateForPg(customer.invoice_date) || '',
      invoice_file_url: customer.invoice_file_url || ''
    });
    setIsModalOpen(true);
  };

  const handleSaveCustomer = async (e, openInvoiceAfter = false) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!formData.name.trim()) {
      showAlert('Required Field', 'Please provide a traveler name.', 'warning');
      return;
    }

    try {
      let uploadedUrl = formData.invoice_file_url;
      if (invoiceFile) {
        uploadedUrl = await uploadInvoice(invoiceFile, editingCustomer?.id);
      }

      const totalVal = parseFloat(formData.total_amount) || 0;
      const discountVal = parseFloat(formData.discount) || 0;
      const netVal = Math.max(0, totalVal - discountVal);
      
      // Auto-settle full revenue if marked as Past Traveler
      let finalAmountPaid = formData.amount_paid;
      if (formData.status === 'Past Traveler') {
        if (!finalAmountPaid || parseFloat(finalAmountPaid) === 0 || parseFloat(finalAmountPaid) < netVal) {
          finalAmountPaid = netVal;
        }
      }

      const cleanInvoiceId = (formData.invoice_number || '').trim() || getNextInvoiceId(customers);

      // Safe Postgres Date handling: NEVER pass empty string "" to a DATE column!
      const safeInvoiceDate = sanitizeDateForPg(formData.invoice_date) || 
        (!formData.dates_unconfirmed && sanitizeDateForPg(formData.travel_start_date)) || 
        (editingCustomer?.invoice_date ? sanitizeDateForPg(editingCustomer.invoice_date) : null) ||
        new Date().toISOString().split('T')[0];

      const payload = {
        name: formData.name.trim(),
        email: formData.email ? formData.email.trim() : null,
        phone: formData.phone ? formData.phone.trim() : null,
        status: formData.status,
        interested_trip_id: formData.interested_trip_id || null,
        travel_start_date: formData.dates_unconfirmed ? null : sanitizeDateForPg(formData.travel_start_date),
        travel_end_date: formData.dates_unconfirmed ? null : sanitizeDateForPg(formData.travel_end_date),
        lead_source: formData.lead_source || 'WhatsApp',
        budget: formData.discount ? String(formData.discount).trim() : '',
        highest_altitude_reached: formData.highest_altitude_reached || '',
        medical_flags: formData.medical_flags || '',
        dietary_restrictions: formData.dietary_restrictions || '',
        total_amount: !isNaN(parseFloat(formData.total_amount)) ? parseFloat(formData.total_amount) : 0,
        amount_paid: !isNaN(parseFloat(finalAmountPaid)) ? parseFloat(finalAmountPaid) : 0,
        group_size: formData.group_size ? parseInt(formData.group_size) : 1,
        invoice_number: cleanInvoiceId,
        invoice_date: safeInvoiceDate,
        invoice_file_url: uploadedUrl || null
      };

      let savedCustomer = null;
      if (editingCustomer) {
        savedCustomer = await updateCustomer(editingCustomer.id, payload);
        showAlert('Updated', `${payload.name}'s dossier was updated successfully.`, 'success');
      } else {
        savedCustomer = await createCustomer(payload);
        if (payload.interested_trip_id && (payload.status === 'Confirmed' || payload.status === 'Past Traveler')) {
          await createBooking({
            customer_id: savedCustomer.id,
            trip_id: payload.interested_trip_id,
            total_amount: payload.total_amount || 0,
            amount_paid: payload.amount_paid || 0,
            group_size: payload.group_size || 1
          }).catch(() => {});
        }
        showAlert('Created', `${payload.name} was added to the workspace.`, 'success');
      }

      // Persist traveler-specific invoice settings & advance sequence
      if (savedCustomer && savedCustomer.id) {
        saveTravelerInvoiceSettings(savedCustomer.id, {
          bookingType: formData.booking_type || 'GENERAL',
          selectedTier: formData.course_tier || 'None',
          pickupLocation: formData.pickup_location || '',
          packageDesc: formData.package_desc || ''
        });
        recordGeneratedInvoiceId(cleanInvoiceId);
      }

      setIsModalOpen(false);
      await loadData();

      if (openInvoiceAfter && savedCustomer) {
        setInvoiceStudioCustomer(savedCustomer);
        setIsInvoiceStudioOpen(true);
      }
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

  // Settle Traveler to Past Traveler with discount applied automatically
  const handleSettleCustomer = async (customer) => {
    const total = parseFloat(customer.total_amount || 0);
    const discount = parseFloat(customer.budget || 0);
    const netRevenue = Math.max(0, total - discount);
    
    const confirmed = await showConfirm(
      'Complete & Settle Transaction',
      `Move ${customer.name} to Past Travelers and finalize collected revenue at ₹${netRevenue.toLocaleString('en-IN')}${discount > 0 ? ` (Total ₹${total.toLocaleString('en-IN')} - ₹${discount.toLocaleString('en-IN')} discount)` : ''}?`,
      'Settle as Past Traveler'
    );
    if (!confirmed) return;

    try {
      await updateCustomer(customer.id, {
        status: 'Past Traveler',
        amount_paid: netRevenue
      });
      showAlert('Settlement Complete', `${customer.name} marked as Past Traveler with settled revenue ₹${netRevenue.toLocaleString('en-IN')}.`, 'success');
      loadData();
      if (selectedEnquiry?.id === customer.id) {
        setSelectedEnquiry(prev => ({ ...prev, status: 'Past Traveler', amount_paid: netRevenue }));
      }
    } catch (err) {
      showAlert('Settlement Error', err.message, 'error');
    }
  };

  // Quick Status change directly from the Customer List
  const handleQuickStatusChange = async (customer, newStatus) => {
    if (newStatus === 'Past Traveler') {
      return handleSettleCustomer(customer);
    }
    try {
      await updateCustomer(customer.id, { status: newStatus });
      showAlert('Status Updated', `${customer.name} moved to ${newStatus}.`, 'success');
      loadData();
      if (selectedEnquiry?.id === customer.id) {
        setSelectedEnquiry(prev => ({ ...prev, status: newStatus }));
      }
    } catch (err) {
      showAlert('Update Error', err.message, 'error');
    }
  };

  const getTripName = (tripId) => {
    if (!tripId) return 'Expedition Route';
    const t = trips.find(item => item.id === tripId);
    return t ? t.name : 'Expedition Route';
  };

  // Determine current active list (All database travelers vs lifecycle views)
  const currentList = activeTab === 'all'
    ? customers
    : (activeTab === 'enquiries' 
        ? enquiriesList 
        : (activeTab === 'confirmed' ? confirmedList : pastList));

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
      <div className="flex items-center gap-1 p-1 bg-[#FFFDF9] border border-[#E6DFD1] rounded-xl w-full sm:w-fit overflow-x-auto no-scrollbar shadow-2xs">
        {/* Collective Master Directory Tab: Culmination of all database travelers */}
        <button
          type="button"
          onClick={() => { setActiveTab('all'); navigate('/travelers'); }}
          className={`tab-pill shrink-0 flex items-center gap-2 px-3 py-1.5 sm:px-3.5 rounded-lg text-xs font-medium cursor-pointer transition-all ${
            activeTab === 'all'
              ? 'bg-[#163E2B] text-[#FDFBF7] shadow-xs font-semibold'
              : 'text-[#2F4C3D] hover:text-[#163E2B] hover:bg-[#FDFBF7]'
          }`}
        >
          <Users size={14} className="shrink-0" />
          <span className="hidden sm:inline">All travelers</span>
          <span className="sm:hidden">All</span>
          <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full transition-all ${
            activeTab === 'all' ? 'bg-[#FFFDF9]/20 text-[#FDFBF7]' : 'bg-[#E8F0EC] text-[#163E2B]'
          }`}>
            {customers.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => { setActiveTab('enquiries'); navigate('/enquiries'); }}
          className={`tab-pill shrink-0 flex items-center gap-2 px-3 py-1.5 sm:px-3.5 rounded-lg text-xs font-medium cursor-pointer transition-all ${
            activeTab === 'enquiries'
              ? 'bg-[#163E2B] text-[#FDFBF7] shadow-xs font-semibold'
              : 'text-[#2F4C3D] hover:text-[#163E2B] hover:bg-[#FDFBF7]'
          }`}
        >
          <Mail size={14} className="shrink-0" />
          <span className="hidden sm:inline">Enquiries</span>
          <span className="sm:hidden">Leads</span>
          <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full transition-all ${
            activeTab === 'enquiries' ? 'bg-[#FFFDF9]/20 text-[#FDFBF7]' : 'bg-[#E8F0EC] text-[#163E2B]'
          }`}>
            {activeEnquiriesCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => { setActiveTab('confirmed'); navigate('/confirmed'); }}
          className={`tab-pill shrink-0 flex items-center gap-2 px-3 py-1.5 sm:px-3.5 rounded-lg text-xs font-medium cursor-pointer transition-all ${
            activeTab === 'confirmed'
              ? 'bg-[#163E2B] text-[#FDFBF7] shadow-xs font-semibold'
              : 'text-[#2F4C3D] hover:text-[#163E2B] hover:bg-[#FDFBF7]'
          }`}
        >
          <UserCheck size={14} className="shrink-0" />
          <span className="hidden sm:inline">Confirmed travelers</span>
          <span className="sm:hidden">Confirmed</span>
          <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full transition-all ${
            activeTab === 'confirmed' ? 'bg-[#FFFDF9]/20 text-[#FDFBF7]' : 'bg-[#E8F0EC] text-[#163E2B]'
          }`}>
            {confirmedCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => { setActiveTab('past'); navigate('/past-travelers'); }}
          className={`tab-pill shrink-0 flex items-center gap-2 px-3 py-1.5 sm:px-3.5 rounded-lg text-xs font-medium cursor-pointer transition-all ${
            activeTab === 'past'
              ? 'bg-[#163E2B] text-[#FDFBF7] shadow-xs font-semibold'
              : 'text-[#2F4C3D] hover:text-[#163E2B] hover:bg-[#FDFBF7]'
          }`}
        >
          <RotateCcw size={14} className="shrink-0" />
          <span className="hidden sm:inline">Past travelers</span>
          <span className="sm:hidden">Past</span>
          <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full transition-all ${
            activeTab === 'past' ? 'bg-[#FFFDF9]/20 text-[#FDFBF7]' : 'bg-[#E8F0EC] text-[#163E2B]'
          }`}>
            {pastCount}
          </span>
        </button>
      </div>

      {/* ─── DYNAMIC TAB CONTENT (SMOOTH FLUID CROSSFADE) ─── */}
      <div key={activeTab} className="animate-tab-enter flex flex-col gap-6">

      {/* ─── 2. HERO TITLE & ACTIONS PER VIEW ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#163E2B] tracking-tight">
            {activeTab === 'all' && 'Every traveler who walked the trail with us.'}
            {activeTab === 'enquiries' && 'Every great journey begins here.'}
            {activeTab === 'confirmed' && 'Great trips. Well-prepared travelers.'}
            {activeTab === 'past' && "The journey doesn't end here."}
          </h1>
          <p className="text-xs text-[#6B8074] mt-1 font-normal">
            {activeTab === 'all' && `Culmination of all ${customers.length} travelers and prospective leads in the CRM database.`}
            {activeTab === 'enquiries' && `Manage ${activeEnquiriesCount} prospective leads in queue.`}
            {activeTab === 'confirmed' && `Active logistics for ${confirmedCount} confirmed travelers across ${trips.length} expeditions.`}
            {activeTab === 'past' && `Historical record of ${pastCount} completed expedition journeys.`}
          </p>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Email Campaign Studio Dynamic Icon Button */}
          <button
            type="button"
            onClick={() => setIsCampaignModalOpen(true)}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FFFDF9] border border-[#E6DFD1] hover:border-[#163E2B]/30 hover:bg-[#F7F3EA] text-[#163E2B] flex items-center justify-center shadow-2xs transition-all active:scale-90 cursor-pointer group relative"
            title={`Launch Email Campaign Studio (${selectedCustomerIds.length > 0 ? selectedCustomerIds.length : filteredList.length} recipients)`}
            aria-label="Email Campaign Studio"
          >
            <Send size={16} className="text-[#163E2B] transition-transform duration-200 ease-out group-hover:rotate-12 group-hover:scale-110" />
            {selectedCustomerIds.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FF6F59] text-[#FDFBF7] text-[9px] font-bold flex items-center justify-center ring-2 ring-[#FDFBF7]">
                {selectedCustomerIds.length}
              </span>
            )}
          </button>

          {/* Invoice Studio Icon Button */}
          <button
            type="button"
            onClick={() => {
              setInvoiceStudioCustomer(null);
              setIsInvoiceStudioOpen(true);
            }}
            className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FFFDF9] border border-[#E6DFD1] hover:border-[#163E2B]/30 hover:bg-[#F7F3EA] text-[#163E2B] flex items-center justify-center shadow-2xs transition-all active:scale-90 cursor-pointer group"
            title="Invoice Studio (Test Sandbox)"
            aria-label="Invoice Studio"
          >
            <FileText size={17} className="text-[#163E2B] transition-transform duration-200 ease-out group-hover:scale-110 group-hover:-rotate-6" />
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#FF6F59] ring-2 ring-[#FDFBF7]" title="Test Sandbox Mode" />
          </button>

          {/* Robust Export Dropdown */}
          <div className="relative" ref={exportMenuRef}>
            <button
              type="button"
              onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FFFDF9] border border-[#E6DFD1] hover:border-[#163E2B]/30 hover:bg-[#F7F3EA] text-[#163E2B] flex items-center justify-center shadow-2xs transition-all active:scale-90 cursor-pointer group"
              title="Export customer directory to CSV or JSON"
              aria-label="Export customer directory"
            >
              <Download size={17} className="text-[#163E2B] transition-transform duration-200 ease-out group-hover:translate-y-0.5" />
            </button>

            {isExportMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-64 rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-xl p-1.5 z-40 text-xs animate-in fade-in zoom-in-95 duration-100">
                <div className="px-2.5 py-1.5 border-b border-[#F7F3EA] mb-1">
                  <span className="text-[10px] font-semibold text-[#6B8074] block">
                    Export directory
                  </span>
                  <span className="text-[11px] font-medium text-[#163E2B]">
                    RFC 4180 / UTF-8 CSV spreadsheet
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsExportMenuOpen(false);
                    exportCustomersToCsv(filteredList, trips, { 
                      directoryScope: activeTab,
                      filename: `olixora-${activeTab}-filtered-${new Date().toISOString().split('T')[0]}.csv` 
                    });
                    showAlert('Export Complete', `Exported ${filteredList.length} ${activeTab} records to CSV with full financial and logistics fields.`, 'success');
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#E8F0EC] text-[#163E2B] flex flex-col gap-0.5 cursor-pointer transition-colors"
                >
                  <span className="font-semibold text-xs flex items-center justify-between">
                    <span>Export active view ({activeTab})</span>
                    <span className="text-[10px] font-mono text-[#163E2B] bg-[#E8F0EC] px-1.5 py-0.2 rounded font-bold">
                      {filteredList.length} rows
                    </span>
                  </span>
                  <span className="text-[10.5px] text-[#6B8074]">
                    Currently filtered &amp; searched directory
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsExportMenuOpen(false);
                    exportCustomersToCsv(customers, trips, { 
                      directoryScope: 'all-travelers',
                      filename: `olixora-all-customers-directory-${new Date().toISOString().split('T')[0]}.csv` 
                    });
                    showAlert('Export Complete', `Exported all ${customers.length} customer records to CSV with complete 30-column directory.`, 'success');
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#E8F0EC] text-[#163E2B] flex flex-col gap-0.5 cursor-pointer transition-colors"
                >
                  <span className="font-semibold text-xs flex items-center justify-between">
                    <span>Export all directories (.csv)</span>
                    <span className="text-[10px] font-mono text-[#163E2B] bg-[#E8F0EC] px-1.5 py-0.2 rounded font-bold">
                      {customers.length} total
                    </span>
                  </span>
                  <span className="text-[10.5px] text-[#6B8074]">
                    Complete CRM database: Enquiries, Confirmed &amp; Past
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsExportMenuOpen(false);
                    const targets = selectedCustomerIds.length > 0 
                      ? customers.filter(c => selectedCustomerIds.includes(c.id))
                      : filteredList;
                    exportCampaignAudienceCsv(targets, trips);
                    showAlert('Campaign Export', `Exported ${targets.length} recipients to targeted email marketing CSV.`, 'success');
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#E8F0EC] text-[#163E2B] flex flex-col gap-0.5 cursor-pointer transition-colors"
                >
                  <span className="font-semibold text-xs flex items-center justify-between">
                    <span>Campaign Audience (.csv)</span>
                    <span className="text-[10px] font-mono text-[#163E2B] bg-[#E8F0EC] px-1.5 py-0.2 rounded font-bold">
                      Targeted
                    </span>
                  </span>
                  <span className="text-[10.5px] text-[#6B8074]">
                    Mailchimp / Hostinger format
                  </span>
                </button>

                <div className="my-1 border-t border-[#F7F3EA]" />

                <button
                  type="button"
                  onClick={() => {
                    setIsExportMenuOpen(false);
                    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(filteredList, null, 2));
                    const downloadAnchor = document.createElement('a');
                    downloadAnchor.setAttribute("href", dataStr);
                    downloadAnchor.setAttribute("download", `olixora-${activeTab}-export.json`);
                    document.body.appendChild(downloadAnchor);
                    downloadAnchor.click();
                    downloadAnchor.remove();
                    showAlert('Export Complete', `Exported raw JSON report for ${filteredList.length} records.`, 'success');
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#F7F3EA] text-[#2F4C3D] flex flex-col gap-0.5 cursor-pointer transition-colors"
                >
                  <span className="font-semibold text-xs text-[#163E2B]">
                    Raw JSON report (.json)
                  </span>
                  <span className="text-[10.5px] text-[#6B8074]">
                    Full developer payload backup
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Primary Create Button */}
          <button
            type="button"
            onClick={() => handleOpenCreateModal()}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#163E2B] hover:bg-[#163E2B] text-[#FDFBF7] flex items-center justify-center shadow-xs transition-all active:scale-90 cursor-pointer group"
            title={activeTab === 'enquiries' ? 'New enquiry' : (activeTab === 'confirmed' ? 'Add booking' : 'Add traveler')}
            aria-label={activeTab === 'enquiries' ? 'New enquiry' : (activeTab === 'confirmed' ? 'Add booking' : 'Add traveler')}
          >
            <Plus size={18} strokeWidth={2.4} className="transition-transform duration-200 ease-out group-hover:rotate-90 group-active:scale-90" />
          </button>
        </div>
      </div>

      {/* ─── 3. TOP 4 METRICS CARDS (COMPACT 2x2 ON MOBILE, 4-COL ON DESKTOP) ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        
        {activeTab === 'all' && (
          <>
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between min-h-[90px] sm:min-h-[110px]">
              <h3 className="text-2xl sm:text-3xl font-serif text-[#163E2B]">{customers.length}</h3>
              <span className="text-[10px] sm:text-xs text-[#6B8074]">Total registered travelers</span>
            </div>
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between min-h-[90px] sm:min-h-[110px]">
              <h3 className="text-2xl sm:text-3xl font-serif text-[#163E2B]">
                {customers.filter(c => c.email && c.email.includes('@')).length}
              </h3>
              <span className="text-[10px] sm:text-xs text-[#6B8074]">Campaign reach (Verified email)</span>
            </div>
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between min-h-[90px] sm:min-h-[110px]">
              <h3 className="text-2xl sm:text-3xl font-serif text-[#163E2B]">{confirmedCount + pastCount}</h3>
              <span className="text-[10px] sm:text-xs text-[#6B8074]">Confirmed &amp; past travelers</span>
            </div>
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between min-h-[90px] sm:min-h-[110px]">
              <h3 className="text-2xl sm:text-3xl font-serif text-[#163E2B]">₹{lifetimeValue.toLocaleString('en-IN')}</h3>
              <span className="text-[10px] sm:text-xs text-[#6B8074]">Cumulative booking value</span>
            </div>
          </>
        )}
        
        {activeTab === 'enquiries' && (
          <>
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between min-h-[90px] sm:min-h-[110px]">
              <h3 className="text-2xl sm:text-3xl font-serif text-[#163E2B]">{activeEnquiriesCount}</h3>
              <span className="text-[10px] sm:text-xs text-[#6B8074]">Active enquiries</span>
            </div>
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between min-h-[90px] sm:min-h-[110px]">
              <h3 className="text-2xl sm:text-3xl font-serif text-[#163E2B]">₹{pipelineValue.toLocaleString('en-IN')}</h3>
              <span className="text-[10px] sm:text-xs text-[#6B8074]">Estimated lead value</span>
            </div>
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between min-h-[90px] sm:min-h-[110px]">
              <h3 className="text-2xl sm:text-3xl font-serif text-[#163E2B]">{trips.length}</h3>
              <span className="text-[10px] sm:text-xs text-[#6B8074]">Expeditions</span>
            </div>
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between min-h-[90px] sm:min-h-[110px]">
              <h3 className="text-2xl sm:text-3xl font-serif text-[#163E2B]">100%</h3>
              <span className="text-[10px] sm:text-xs text-[#6B8074]">Response rate</span>
            </div>
          </>
        )}

        {activeTab === 'confirmed' && (
          <>
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between min-h-[90px] sm:min-h-[110px]">
              <h3 className="text-2xl sm:text-3xl font-serif text-[#163E2B]">{confirmedCount}</h3>
              <span className="text-[10px] sm:text-xs text-[#6B8074]">Confirmed travelers</span>
            </div>
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between min-h-[90px] sm:min-h-[110px]">
              <h3 className="text-2xl sm:text-3xl font-serif text-[#163E2B]">{trips.length}</h3>
              <span className="text-[10px] sm:text-xs text-[#6B8074]">Expedition routes</span>
            </div>
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between min-h-[90px] sm:min-h-[110px]">
              <h3 className="text-2xl sm:text-3xl font-serif text-[#163E2B]">₹{outstandingBalance.toLocaleString('en-IN')}</h3>
              <span className="text-[10px] sm:text-xs text-[#6B8074]">Outstanding due</span>
            </div>
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between min-h-[90px] sm:min-h-[110px]">
              <h3 className="text-2xl sm:text-3xl font-serif text-[#163E2B]">{missingDocsCount}</h3>
              <span className="text-[10px] sm:text-xs text-[#6B8074]">Missing documents</span>
            </div>
          </>
        )}

        {activeTab === 'past' && (
          <>
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between min-h-[90px] sm:min-h-[110px]">
              <h3 className="text-2xl sm:text-3xl font-serif text-[#163E2B]">{pastCount}</h3>
              <span className="text-[10px] sm:text-xs text-[#6B8074]">Past completed</span>
            </div>
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between min-h-[90px] sm:min-h-[110px]">
              <h3 className="text-2xl sm:text-3xl font-serif text-[#163E2B]">{customers.length}</h3>
              <span className="text-[10px] sm:text-xs text-[#6B8074]">Lifetime travelers</span>
            </div>
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between min-h-[90px] sm:min-h-[110px]">
              <h3 className="text-2xl sm:text-3xl font-serif text-[#163E2B]">584</h3>
              <span className="text-[10px] sm:text-xs text-[#6B8074]">Total Pax moved</span>
            </div>
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between min-h-[90px] sm:min-h-[110px]">
              <h3 className="text-2xl sm:text-3xl font-serif text-[#163E2B]">₹{lifetimeValue.toLocaleString('en-IN')}</h3>
              <span className="text-[10px] sm:text-xs text-[#6B8074]">Total revenue</span>
            </div>
          </>
        )}

      </div>

      {/* ─── 4. SEARCH & EXPEDITION FILTER CONTROLS ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs">
          <span className="font-semibold text-[#163E2B]">
            {activeTab === 'all' && `All database travelers (${filteredList.length})`}
            {activeTab === 'enquiries' && `All enquiries (${filteredList.length})`}
            {activeTab === 'confirmed' && `Confirmed bookings (${filteredList.length})`}
            {activeTab === 'past' && `Past travelers directory (${filteredList.length})`}
          </span>
          {selectedCustomerIds.length > 0 && (
            <span className="text-[11px] font-bold text-[#163E2B] bg-[#E8F0EC] px-2 py-0.5 rounded-full">
              {selectedCustomerIds.length} selected for campaign
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B8074]" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search traveler name, phone, email..."
              className="pl-8 pr-3 py-1.5 rounded-xl bg-[#FFFDF9] border border-[#E6DFD1] text-xs text-[#163E2B] placeholder:text-[#6B8074] focus:outline-none focus:border-[#163E2B] shadow-2xs w-full sm:w-64"
            />
          </div>

          <select
            value={experienceFilter}
            onChange={e => setExperienceFilter(e.target.value)}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#FFFDF9] border border-[#E6DFD1] text-xs text-[#2F4C3D] shadow-2xs focus:outline-none max-w-[140px] sm:max-w-none truncate shrink-0"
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
        
        <div className="flex-1 bg-[#FFFDF9] border border-[#E6DFD1] rounded-2xl shadow-2xs overflow-hidden">
          <div className="overflow-x-auto touch-pan-x no-scrollbar sm:no-scrollbar-none">
            <table className="w-full text-left text-xs min-w-[760px]">
              
              <thead>
                <tr className="border-b border-[#E6DFD1] text-[11px] font-medium text-[#6B8074] bg-[#FDFBF7]">
                  <th className="py-2.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={filteredList.length > 0 && filteredList.every(c => selectedCustomerIds.includes(c.id))}
                      onChange={() => {
                        const allIds = filteredList.map(c => c.id);
                        const isAll = allIds.every(id => selectedCustomerIds.includes(id));
                        if (isAll) {
                          setSelectedCustomerIds(prev => prev.filter(id => !allIds.includes(id)));
                        } else {
                          setSelectedCustomerIds(prev => Array.from(new Set([...prev, ...allIds])));
                        }
                      }}
                      className="w-4 h-4 rounded text-[#163E2B] focus:ring-[#163E2B] border-[#D4CBB8] cursor-pointer"
                      title="Select all travelers in this view for email campaign"
                      aria-label="Select all"
                    />
                  </th>
                  <th className="py-2.5 px-4 font-medium">Traveler &amp; Contact</th>
                  <th className="py-2.5 px-4 font-medium">Last Package / Experience</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                  <th className="py-2.5 px-4 font-medium">Amount (₹)</th>
                  <th className="py-2.5 px-4 font-medium">Invoice / Dates</th>
                  <th className="py-2.5 px-4 w-14 text-right"></th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E6DFD1]">
                {filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-xs text-[#6B8074]">
                      No travelers found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  filteredList.map((item) => {
                    const matchedTrip = trips.find(t => 
                      String(t.id) === String(item.interested_trip_id) ||
                      (item.trip && t.name?.toLowerCase() === item.trip.toLowerCase())
                    ) || null;
                    const packageDesc = resolvePackageDescription(item, matchedTrip);
                    const transitHub = resolvePickupLocation(item, matchedTrip);

                    const isSelected = selectedEnquiry?.id === item.id;
                    const isChecked = selectedCustomerIds.includes(item.id);
                    const amount = item.amount_paid || item.total_amount || 0;

                    return (
                      <tr 
                        key={item.id}
                        onClick={() => setSelectedEnquiry(item)}
                        className={`row-interactive cursor-pointer select-none relative ${
                          isChecked 
                            ? 'bg-[#E8F0EC]/60 font-medium' 
                            : (isSelected 
                                ? 'bg-gradient-to-r from-[#E8F0EC]/90 via-[#E8F0EC] to-[#FFFDF9] shadow-xs font-medium' 
                                : 'hover:bg-[#FDFBF7] hover:translate-x-0.5')
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-3.5 px-3 text-center" onClick={e => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              setSelectedCustomerIds(prev => 
                                prev.includes(item.id) 
                                  ? prev.filter(id => id !== item.id) 
                                  : [...prev, item.id]
                              );
                            }}
                            className="w-4 h-4 rounded text-[#163E2B] focus:ring-[#163E2B] border-[#D4CBB8] cursor-pointer"
                            aria-label={`Select ${item.name}`}
                          />
                        </td>

                        {/* Traveler Personal Info */}
                        <td className="py-3.5 px-4 relative">
                          {isSelected && (
                            <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#163E2B] transition-all" />
                          )}
                          <span className="font-semibold text-[#163E2B] block">{item.name}</span>
                          <span className="text-[#6B8074] text-[11px] flex items-center gap-1.5 truncate max-w-[220px]">
                            {item.email ? (
                              <span className="text-[#163E2B] font-medium truncate">{item.email}</span>
                            ) : (
                              <span className="text-[#FF6F59] italic">No email</span>
                            )}
                            {item.phone && <span className="text-[#6B8074]">·</span>}
                            {item.phone && <span>{item.phone}</span>}
                          </span>
                        </td>

                        {/* Last Package & Gateway Hub */}
                        <td className="py-3.5 px-4">
                          <span className="font-medium text-[#163E2B] block truncate max-w-[240px]" title={packageDesc}>
                            {packageDesc}
                          </span>
                          <span className="text-[#6B8074] text-[11px] flex items-center gap-1.5">
                            <span className="font-semibold text-[#163E2B]">{item.group_size || 1} pax</span>
                            <span className="text-[#6B8074]">·</span>
                            <span className="truncate max-w-[130px]">{transitHub}</span>
                            <span className="text-[#6B8074]">·</span>
                            <span>{item.lead_source || 'Direct'}</span>
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <select
                              value={item.status || 'Lead'}
                              onChange={e => handleQuickStatusChange(item, e.target.value)}
                              className={`text-[11px] font-semibold rounded-full px-2.5 py-1 border transition-all cursor-pointer outline-none ${
                                String(item.status || '').toLowerCase().includes('confirm') 
                                  ? 'bg-[#E8F0EC] text-[#163E2B] border-[#163E2B]/20 hover:border-[#163E2B]' 
                                  : (String(item.status || '').toLowerCase().includes('past') 
                                      ? 'bg-[#F7F3EA] text-[#2F4C3D] border-[#E6DFD1]' 
                                      : 'bg-[#FFEBE7] text-[#FF6F59] border-[#FF6F59]/35')
                              }`}
                            >
                              <option value="Lead">Lead</option>
                              <option value="In Talks">In Talks</option>
                              <option value="Confirmed">Confirmed</option>
                              <option value="Past Traveler">Past Traveler (Settle)</option>
                            </select>

                            {String(item.status || '').toLowerCase().includes('confirm') && (
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  handleSettleCustomer(item);
                                }}
                                className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#163E2B] text-[#FDFBF7] hover:bg-[#163E2B] transition-colors shadow-2xs whitespace-nowrap cursor-pointer"
                                title="Settle transaction with discount applied and move to Past Travelers"
                              >
                                Settle
                              </button>
                            )}
                          </div>
                        </td>

                        {/* Financial Amounts */}
                        <td className="py-3.5 px-4 font-semibold text-[#163E2B]">
                          <div>
                            <span>₹{parseFloat(amount).toLocaleString('en-IN')}</span>
                            {parseFloat(item.budget || 0) > 0 && (
                              <span className="text-[10px] text-[#163E2B] font-medium block">
                                Incl. ₹{parseFloat(item.budget).toLocaleString('en-IN')} disc.
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Invoice ID / Traveled or Scheduled Dates */}
                        <td className="py-3.5 px-4 text-[#6B8074]">
                          <span className="font-mono text-[11px] block text-[#163E2B]">
                            {item.invoice_number || (item.invoice_pdf_url?.match(/INV-\d+/i)?.[0]?.toUpperCase()) || `INV-${String(item.id).slice(0, 5)}`}
                          </span>
                          <span className="text-[11px]">
                            {item.travel_start_date ? (
                              `${item.travel_start_date}${item.travel_end_date ? ` to ${item.travel_end_date}` : ''}`
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#FF6F59] bg-[#FFEBE7] px-1.5 py-0.5 rounded border border-[#FF6F59]/35">
                                <Clock size={10} /> Dates to be confirmed
                              </span>
                            )}
                          </span>
                        </td>

                        {/* Individual Row Actions */}
                        <td className="py-3.5 px-4 text-right" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Quick Compose Email for this single traveler */}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCustomerIds([item.id]);
                                setIsCampaignModalOpen(true);
                              }}
                              className="w-7 h-7 rounded-lg bg-[#FFFDF9] border border-[#E6DFD1] hover:border-[#163E2B]/30 hover:bg-[#E8F0EC] text-[#2F4C3D] hover:text-[#163E2B] flex items-center justify-center transition-all shadow-2xs cursor-pointer group active:scale-90"
                              title={`Compose personalized code campaign for ${item.name}`}
                              aria-label="Compose campaign email"
                            >
                              <Send size={12} className="transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110" />
                            </button>

                            {/* Check Inbound Replies on Hostinger Webmail */}
                            {item.email && (
                              <a
                                href={`https://mail.hostinger.com/#/mail/search?q=${encodeURIComponent(item.email)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-7 h-7 rounded-lg bg-[#FFFDF9] border border-[#E6DFD1] hover:border-[#FF6F59]/35 hover:bg-[#FFEBE7] text-[#2F4C3D] hover:text-[#FF6F59] flex items-center justify-center transition-all shadow-2xs cursor-pointer group active:scale-90"
                                title={`Check inbound replies from ${item.name} in Hostinger Webmail`}
                                aria-label="Check replies in Hostinger Webmail"
                              >
                                <Inbox size={12} className="transition-transform duration-200 group-hover:scale-110" />
                              </a>
                            )}

                            {/* Open Invoice Studio */}
                            <button
                              type="button"
                              onClick={() => {
                                setInvoiceStudioCustomer(item);
                                setIsInvoiceStudioOpen(true);
                              }}
                              className="w-7 h-7 rounded-lg bg-[#E8F0EC] hover:bg-[#163E2B] text-[#163E2B] hover:text-[#FDFBF7] flex items-center justify-center transition-all shadow-2xs cursor-pointer group active:scale-90"
                              title="Open Invoice Studio for this traveler"
                              aria-label="Open Invoice Studio"
                            >
                              <FileText size={13} className="transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6" />
                            </button>

                            {/* Edit Dossier */}
                            <button 
                              type="button" 
                              onClick={() => handleOpenEditModal(item)}
                              className="w-7 h-7 rounded-lg text-[#6B8074] hover:text-[#163E2B] hover:bg-[#F7F3EA] flex items-center justify-center transition-all cursor-pointer active:scale-90 group"
                              title="Edit traveler dossier"
                              aria-label="Edit traveler"
                            >
                              <Edit3 size={13} className="transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-12" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-[#E6DFD1] flex items-center justify-between text-xs text-[#6B8074]">
            <span>Showing {filteredList.length} of {currentList.length} database records</span>
          </div>
        </div>

        {/* ─── 6. SLIDE-OVER DETAIL DRAWER ─── */}
        {selectedEnquiry && (
          <div className="w-[360px] bg-[#FFFDF9] border border-[#E6DFD1] rounded-2xl shadow-xl p-6 flex flex-col justify-between shrink-0 animate-slide-up transition-all duration-fast">
            
            <div className="flex flex-col gap-5">
              
              <div className="flex items-center justify-between pb-3 border-b border-[#E6DFD1]">
                <span className="text-[11px] font-medium text-[#6B8074]">
                  Traveler dossier
                </span>
                <button 
                  onClick={() => setSelectedEnquiry(null)}
                  className="p-1 rounded-lg text-[#6B8074] hover:text-[#163E2B]"
                >
                  <X size={15} />
                </button>
              </div>

              <div>
                <h3 className="text-2xl font-serif text-[#163E2B] tracking-tight">{selectedEnquiry.name}</h3>
                <span className="text-[11px] text-[#6B8074]">
                  Record ID: {String(selectedEnquiry.id).slice(0, 8)}
                </span>
                
                <div className="flex items-center gap-2 mt-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[#E8F0EC] text-[#163E2B]">
                    {selectedEnquiry.status || 'Active'}
                  </span>
                  <button 
                    type="button"
                    onClick={() => handleOpenEditModal(selectedEnquiry)}
                    className="text-[11px] font-medium text-[#163E2B] hover:underline flex items-center gap-0.5"
                  >
                    ↗ Edit full dossier
                  </button>
                </div>
              </div>

              {/* Contact Info */}
              <div className="flex flex-col gap-1.5 pt-2 border-t border-[#E6DFD1]">
                <span className="text-[11px] font-medium text-[#6B8074]">Contact</span>
                <span className="text-xs text-[#163E2B]">{selectedEnquiry.email || 'No email registered'}</span>
                <span className="text-xs text-[#2F4C3D]">{selectedEnquiry.phone || 'No phone registered'}</span>
              </div>

              {/* Interested Experience & Dates */}
              <div className="flex flex-col gap-1.5 pt-2 border-t border-[#E6DFD1]">
                <span className="text-[11px] font-medium text-[#6B8074]">Expedition &amp; dates</span>
                <span className="text-xs font-semibold text-[#163E2B]">
                  {getTripName(selectedEnquiry.interested_trip_id)}
                </span>
                <div className="flex items-center justify-between text-[11px] text-[#6B8074]">
                  <span>{selectedEnquiry.group_size || 1} Pax · Source: {selectedEnquiry.lead_source || 'Direct'}</span>
                  {selectedEnquiry.travel_start_date ? (
                    <span>{selectedEnquiry.travel_start_date}</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#FF6F59] bg-[#FFEBE7] px-1.5 py-0.5 rounded border border-[#FF6F59]/35">
                      <Clock size={10} /> Dates to be confirmed
                    </span>
                  )}
                </div>

                {/* Financial Summary with Discount */}
                <div className="flex flex-col gap-1 pt-2 border-t border-dashed border-[#E6DFD1]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#6B8074]">Total Fee:</span>
                    <span className="font-semibold text-[#163E2B]">
                      ₹{parseFloat(selectedEnquiry.total_amount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  {parseFloat(selectedEnquiry.budget || 0) > 0 && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#163E2B] font-medium">Discount Applied:</span>
                      <span className="font-semibold text-[#163E2B]">
                        -₹{parseFloat(selectedEnquiry.budget).toLocaleString('en-IN')}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#6B8074]">Amount Collected:</span>
                    <span className="font-semibold text-[#163E2B]">
                      ₹{parseFloat(selectedEnquiry.amount_paid || selectedEnquiry.total_amount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-semibold pt-1 border-t border-[#E6DFD1]">
                    <span className="text-[#2F4C3D]">Balance Due:</span>
                    <span className="text-[#163E2B]">
                      ₹{Math.max(0, (parseFloat(selectedEnquiry.total_amount || 0) - parseFloat(selectedEnquiry.budget || 0) - parseFloat(selectedEnquiry.amount_paid || 0))).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Notes / Remarks */}
              <div className="flex flex-col gap-1.5 pt-2 border-t border-[#E6DFD1]">
                <span className="text-[11px] font-medium text-[#6B8074]">Expedition remarks</span>
                <div className="p-3 rounded-xl bg-[#FDFBF7] border border-[#E6DFD1] text-xs text-[#2F4C3D] leading-relaxed italic">
                  "{selectedEnquiry.medical_flags || selectedEnquiry.dietary_restrictions || 'Standard expedition itinerary. All logistics clear.'}"
                </div>
              </div>

              {/* Outreach & Hostinger Reply Monitoring */}
              {selectedEnquiry.email && (
                <div className="flex flex-col gap-1.5 pt-2 border-t border-[#E6DFD1]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#6B8074]">Email Outreach &amp; Replies</span>
                    <span className="text-[10px] text-[#163E2B] bg-[#E8F0EC] px-1.5 py-0.5 rounded font-bold border border-[#FF6F59]/35">
                      Hostinger SMTP / IMAP
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCustomerIds([selectedEnquiry.id]);
                        setIsCampaignModalOpen(true);
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-[#E8F0EC] hover:bg-[#D4E2DA] text-[#163E2B] text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <Send size={11} />
                      <span>Compose Campaign</span>
                    </button>

                    <a
                      href={`https://mail.hostinger.com/#/mail/search?q=${encodeURIComponent(selectedEnquiry.email)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg border border-[#E6DFD1] hover:bg-[#FDFBF7] text-[#2F4C3D] hover:text-[#163E2B] text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      title="Open Hostinger Webmail search for this traveler's email"
                    >
                      <Inbox size={11} />
                      <span>Replies</span>
                      <ExternalLink size={10} className="text-[#6B8074]" />
                    </a>
                  </div>
                </div>
              )}

            </div>

            {/* Quick Action */}
            <div className="flex flex-col gap-2 pt-4 border-t border-[#E6DFD1]">
              {selectedEnquiry.status === 'Lead' || selectedEnquiry.status === 'In Talks' ? (
                <button
                  type="button"
                  onClick={() => handleConvertToConfirmed(selectedEnquiry)}
                  className="w-full py-2.5 rounded-xl bg-[#163E2B] hover:bg-[#163E2B] text-[#FDFBF7] text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <span>Confirm Booking</span>
                  <ArrowRight size={13} />
                </button>
              ) : selectedEnquiry.status === 'Confirmed' ? (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => handleSettleCustomer(selectedEnquiry)}
                    className="w-full py-2.5 rounded-xl bg-[#163E2B] hover:bg-[#163E2B] text-[#FDFBF7] text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                  >
                    <CheckCircle2 size={13} />
                    <span>
                      Settle as Past Traveler (Final ₹{Math.max(0, (parseFloat(selectedEnquiry.total_amount || 0) - (parseFloat(selectedEnquiry.budget || 0)))).toLocaleString('en-IN')})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setInvoiceStudioCustomer(selectedEnquiry);
                      setIsInvoiceStudioOpen(true);
                    }}
                    className="w-full py-2 rounded-xl bg-[#E8F0EC] hover:bg-[#D4E2DA] text-xs font-semibold text-[#163E2B] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <FileText size={13} />
                    <span>Generate Invoice (Test Mode)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(selectedEnquiry)}
                    className="w-full py-2 rounded-xl border border-[#E6DFD1] hover:bg-[#FDFBF7] text-xs font-semibold text-[#2F4C3D] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <FileText size={13} />
                    <span>Update Invoice & Logistics</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInvoiceStudioCustomer(selectedEnquiry);
                      setIsInvoiceStudioOpen(true);
                    }}
                    className="w-full py-2 rounded-xl bg-[#E8F0EC] hover:bg-[#D4E2DA] text-xs font-semibold text-[#163E2B] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <FileText size={13} />
                    <span>Generate Invoice</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(selectedEnquiry)}
                    className="w-full py-2 rounded-xl border border-[#E6DFD1] hover:bg-[#FDFBF7] text-xs font-semibold text-[#2F4C3D] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <FileText size={13} />
                    <span>View / Edit Traveler Dossier</span>
                  </button>
                </div>
              )}
            </div>

          </div>
        )}

      </div>

      </div> {/* ─── END DYNAMIC TAB CONTENT ─── */}

      {/* ─── 7. UNIVERSAL TRAVELER MODAL (MODERN & SPACIOUS) ─── */}
      {isModalOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-0 sm:p-6 overflow-hidden">
          {/* Backdrop with Frosted Glass Fade */}
          <div 
            className="fixed inset-0 bg-[#163E2B]/60 backdrop-blur-md animate-backdrop-fade" 
            onClick={() => setIsModalOpen(false)} 
          />
          
          {/* Modal Container: Mobile Native Bottom-Sheet Slide Up / Desktop Spring Pop */}
          <div className="relative w-full max-w-3xl bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E6DFD1] overflow-hidden flex flex-col h-[94dvh] sm:h-auto sm:max-h-[92vh] z-10 animate-modal-sheet sm:animate-modal-desktop my-auto">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 sm:px-8 py-4 sm:py-5 border-b border-[#E6DFD1] bg-[#F7F3EA] shrink-0">
              <div>
                <h3 className="text-xl sm:text-2xl font-serif text-[#163E2B] tracking-tight">
                  {editingCustomer ? 'Edit Traveler Dossier' : 'New Traveler Dossier'}
                </h3>
                <p className="text-xs text-[#6B8074] mt-0.5 font-normal">
                  Manage traveler identity, schedule confirmation, discounts, and payments in Indian Rupees (₹).
                </p>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="p-2 rounded-xl text-[#6B8074] hover:text-[#163E2B] hover:bg-[#F7F3EA] transition-colors cursor-pointer"
                title="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveCustomer} className="p-5 sm:p-8 overflow-y-auto space-y-6 sm:space-y-7 pb-10 sm:pb-8">
              
              {/* SECTION 1: Personal Contact & Identity */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-1 border-b border-[#F7F3EA]">
                  <span className="w-5 h-5 rounded-full bg-[#E8F0EC] text-[#163E2B] text-[11px] font-bold flex items-center justify-center">
                    1
                  </span>
                  <span className="text-xs font-semibold text-[#163E2B]">
                    Contact &amp; identity
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-[#2F4C3D] mb-1.5">
                      Full Name <span className="text-[#163E2B]">*</span>
                    </label>
                    <input 
                      type="text"
                      required
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E6DFD1] bg-[#F7F3EA]/60 focus:bg-[#FFFDF9] text-sm text-[#163E2B] placeholder:text-[#6B8074] hover:border-[#D4CBB8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2F4C3D] mb-1.5">
                      Email Address
                    </label>
                    <input 
                      type="email"
                      value={formData.email}
                      onChange={e => setFormData({ ...formData, email: e.target.value })}
                      placeholder="rahul.sharma@example.com"
                      className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E6DFD1] bg-[#F7F3EA]/60 focus:bg-[#FFFDF9] text-sm text-[#163E2B] placeholder:text-[#6B8074] hover:border-[#D4CBB8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#2F4C3D] mb-1.5">
                      Phone / WhatsApp
                    </label>
                    <input 
                      type="tel"
                      value={formData.phone}
                      onChange={e => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E6DFD1] bg-[#F7F3EA]/60 focus:bg-[#FFFDF9] text-sm text-[#163E2B] placeholder:text-[#6B8074] hover:border-[#D4CBB8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                    />
                  </div>

                  {/* Interactive Selectable Icon Cards for Pipeline Status */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#2F4C3D] mb-2">
                      Pipeline Status
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {[
                        { value: 'Lead', label: 'Lead', icon: User },
                        { value: 'In Talks', label: 'In Talks', icon: Mail },
                        { value: 'Confirmed', label: 'Confirmed', icon: CheckCircle2 },
                        { value: 'Past Traveler', label: 'Past Traveler', icon: RotateCcw },
                      ].map((st) => {
                        const isSelected = formData.status === st.value;
                        const Icon = st.icon;
                        return (
                          <button
                            type="button"
                            key={st.value}
                            onClick={() => {
                              const nextStatus = st.value;
                              let updated = { ...formData, status: nextStatus };
                              // If selecting Past Traveler, auto-calculate settled revenue
                              if (nextStatus === 'Past Traveler') {
                                const tot = parseFloat(formData.total_amount) || 0;
                                const disc = parseFloat(formData.discount) || 0;
                                const net = Math.max(0, tot - disc);
                                if (tot > 0 && (!formData.amount_paid || parseFloat(formData.amount_paid) < net)) {
                                  updated.amount_paid = net;
                                }
                              }
                              setFormData(updated);
                            }}
                            className={`px-3 py-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-[#163E2B] text-[#FDFBF7] border-[#163E2B] shadow-xs font-semibold'
                                : 'bg-[#F7F3EA]/70 text-[#2F4C3D] border-[#E6DFD1] hover:bg-[#F7F3EA] hover:border-[#D4CBB8] font-medium'
                            }`}
                          >
                            <Icon size={14} className={isSelected ? 'text-[#FDFBF7]' : 'text-[#6B8074]'} />
                            <span>{st.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 2: Expedition Logistics */}
              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-2 pb-1 border-b border-[#F7F3EA]">
                  <span className="w-5 h-5 rounded-full bg-[#E8F0EC] text-[#163E2B] text-[11px] font-bold flex items-center justify-center">
                    2
                  </span>
                  <span className="text-xs font-semibold text-[#163E2B]">
                    Expedition assignment &amp; logistics
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-1">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#2F4C3D] mb-1.5">
                      Expedition Route
                    </label>
                    <select
                      value={formData.interested_trip_id || ''}
                      onChange={e => {
                        const tripId = e.target.value;
                        const trip = trips.find(t => t.id === tripId);
                        setFormData(prev => ({
                          ...prev,
                          interested_trip_id: tripId,
                          package_desc: trip ? `${trip.name} Expedition` : prev.package_desc,
                          pickup_location: trip?.location ? `${trip.location.toUpperCase()} / ${trip.location.toUpperCase()}` : prev.pickup_location,
                          total_amount: trip?.price ? String(parseFloat(trip.price) * (prev.group_size || 1)) : prev.total_amount
                        }));
                      }}
                      className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E6DFD1] bg-[#F7F3EA]/60 focus:bg-[#FFFDF9] text-sm text-[#163E2B] hover:border-[#D4CBB8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none cursor-pointer"
                    >
                      <option value="">Select expedition destination...</option>
                      {trips.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2F4C3D] mb-1.5">
                      Group Size (Pax)
                    </label>
                    <input 
                      type="number"
                      min="1"
                      value={formData.group_size}
                      onChange={e => setFormData({ ...formData, group_size: parseInt(e.target.value) || 1 })}
                      className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E6DFD1] bg-[#F7F3EA]/60 focus:bg-[#FFFDF9] text-sm text-[#163E2B] placeholder:text-[#6B8074] hover:border-[#D4CBB8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                    />
                  </div>

                  {/* Dates Header with Checkbox for Unconfirmed/Tentative Dates */}
                  <div className="sm:col-span-3 flex items-center justify-between pt-1">
                    <span className="text-xs font-semibold text-[#2F4C3D]">Travel Dates</span>
                    <label className="flex items-center gap-2 text-xs text-[#2F4C3D] cursor-pointer hover:text-[#163E2B]">
                      <input 
                        type="checkbox"
                        checked={formData.dates_unconfirmed}
                        onChange={e => {
                          const isChecked = e.target.checked;
                          setFormData({
                            ...formData,
                            dates_unconfirmed: isChecked,
                            travel_start_date: isChecked ? '' : formData.travel_start_date,
                            travel_end_date: isChecked ? '' : formData.travel_end_date
                          });
                        }}
                        className="w-4 h-4 rounded text-[#163E2B] border-[#D4CBB8] focus:ring-[#163E2B] cursor-pointer accent-[#163E2B]"
                      />
                      <span className="font-medium">Dates not yet confirmed (TBD / Tentative)</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2F4C3D] mb-1.5">
                      Departure Date
                    </label>
                    {formData.dates_unconfirmed ? (
                      <div className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-dashed border-[#FF6F59]/35 bg-[#FFEBE7] text-xs font-medium text-[#163E2B] flex items-center gap-1.5">
                        <Clock size={13} className="text-[#FF6F59]" />
                        <span>Pending confirmation (TBD)</span>
                      </div>
                    ) : (
                      <input 
                        type="date"
                        value={formData.travel_start_date}
                        onChange={e => setFormData({ ...formData, travel_start_date: e.target.value })}
                        className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E6DFD1] bg-[#F7F3EA]/60 focus:bg-[#FFFDF9] text-sm text-[#163E2B] hover:border-[#D4CBB8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2F4C3D] mb-1.5">
                      Return Date
                    </label>
                    {formData.dates_unconfirmed ? (
                      <div className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-dashed border-[#FF6F59]/35 bg-[#FFEBE7] text-xs font-medium text-[#163E2B] flex items-center gap-1.5">
                        <Clock size={13} className="text-[#FF6F59]" />
                        <span>Pending confirmation (TBD)</span>
                      </div>
                    ) : (
                      <input 
                        type="date"
                        value={formData.travel_end_date}
                        onChange={e => setFormData({ ...formData, travel_end_date: e.target.value })}
                        className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E6DFD1] bg-[#F7F3EA]/60 focus:bg-[#FFFDF9] text-sm text-[#163E2B] hover:border-[#D4CBB8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2F4C3D] mb-1.5">
                      Lead Acquisition Source
                    </label>
                    <select
                      value={formData.lead_source}
                      onChange={e => setFormData({ ...formData, lead_source: e.target.value })}
                      className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E6DFD1] bg-[#F7F3EA]/60 focus:bg-[#FFFDF9] text-sm text-[#163E2B] hover:border-[#D4CBB8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none cursor-pointer"
                    >
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Website">Website</option>
                      <option value="Instagram">Instagram</option>
                      <option value="Referral">Referral</option>
                      <option value="CSV Import">CSV Import</option>
                    </select>
                  </div>

                  {/* ─── INVOICE & EXPERIENCE VARIATIONS ─── */}
                  <div className="sm:col-span-3 pt-2 border-t border-[#F7F3EA]">
                    <span className="text-xs font-semibold text-[#163E2B] block mb-3">
                      Invoice customization &amp; course tier
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {/* Booking Type */}
                      <div>
                        <label className="block text-xs font-semibold text-[#2F4C3D] mb-1.5">
                          Booking Type (Invoice Pill)
                        </label>
                        <select
                          value={formData.booking_type}
                          onChange={e => setFormData({ ...formData, booking_type: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD1] bg-[#F7F3EA]/60 focus:bg-[#FFFDF9] text-xs font-semibold text-[#163E2B] hover:border-[#D4CBB8] focus:border-[#163E2B] outline-none cursor-pointer"
                        >
                          {BOOKING_TYPES.map(bt => (
                            <option key={bt.value} value={bt.value}>{bt.label}</option>
                          ))}
                        </select>
                      </div>

                      {/* Course Tier */}
                      <div>
                        <label className="block text-xs font-semibold text-[#2F4C3D] mb-1.5">
                          Course Tier (Color Capsule)
                        </label>
                        <select
                          value={formData.course_tier}
                          onChange={e => setFormData({ ...formData, course_tier: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD1] bg-[#F7F3EA]/60 focus:bg-[#FFFDF9] text-xs font-semibold text-[#163E2B] hover:border-[#D4CBB8] focus:border-[#163E2B] outline-none cursor-pointer"
                        >
                          {TIER_OPTIONS.map(to => (
                            <option key={to.value} value={to.value}>{to.label}</option>
                          ))}
                        </select>
                      </div>

                      {/* Transit Hub */}
                      <div>
                        <label className="block text-xs font-semibold text-[#2F4C3D] mb-1.5">
                          Pickup / Transit Hub
                        </label>
                        <input
                          type="text"
                          value={formData.pickup_location}
                          onChange={e => setFormData({ ...formData, pickup_location: e.target.value })}
                          placeholder="e.g. DEHRADUN / DEHRADUN"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD1] bg-[#F7F3EA]/60 focus:bg-[#FFFDF9] text-xs text-[#163E2B] placeholder:text-[#6B8074] hover:border-[#D4CBB8] focus:border-[#163E2B] outline-none"
                        />
                      </div>

                      {/* Invoice Table Line Description */}
                      <div className="sm:col-span-3">
                        <label className="block text-xs font-semibold text-[#2F4C3D] mb-1.5">
                          Printed Line Item Description (Invoice Table)
                        </label>
                        <input
                          type="text"
                          value={formData.package_desc}
                          onChange={e => setFormData({ ...formData, package_desc: e.target.value })}
                          placeholder="e.g. Basic Ski Course – Gulmarg or Kedarkantha Winter Trek"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD1] bg-[#F7F3EA]/60 focus:bg-[#FFFDF9] text-xs text-[#163E2B] placeholder:text-[#6B8074] hover:border-[#D4CBB8] focus:border-[#163E2B] outline-none"
                        />
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              {/* SECTION 3: Payment & Invoicing with Discount & Settlement Logic */}
              {(() => {
                const totalVal = parseFloat(formData.total_amount) || 0;
                const discountVal = parseFloat(formData.discount) || 0;
                const netPayable = Math.max(0, totalVal - discountVal);
                const collectedVal = parseFloat(formData.amount_paid) || 0;
                const balanceDue = Math.max(0, netPayable - collectedVal);

                return (
                  <div className="space-y-4 pt-2">
                    <div className="flex items-center gap-2 pb-1 border-b border-[#F7F3EA]">
                      <span className="w-5 h-5 rounded-full bg-[#E8F0EC] text-[#163E2B] text-[11px] font-bold flex items-center justify-center">
                        3
                      </span>
                      <span className="text-xs font-semibold text-[#163E2B]">
                        Invoicing &amp; payment (₹ INR)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
                      {/* Total Fee */}
                      <div>
                        <label className="block text-xs font-semibold text-[#2F4C3D] mb-1.5">
                          Total Fee (₹ INR)
                        </label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#6B8074]">₹</span>
                          <input 
                            type="number"
                            value={formData.total_amount}
                            onChange={e => setFormData({ ...formData, total_amount: e.target.value })}
                            placeholder="e.g. 12,000"
                            className="w-full pl-9 pr-4 py-2.5 sm:py-3 rounded-xl border border-[#E6DFD1] bg-[#F7F3EA]/60 focus:bg-[#FFFDF9] text-sm text-[#163E2B] placeholder:text-[#6B8074] hover:border-[#D4CBB8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                          />
                        </div>
                      </div>

                      {/* Discount Added Between Total Fee and Amount Collected */}
                      <div>
                        <label className="block text-xs font-semibold text-[#2F4C3D] mb-1.5">
                          Discount Applied (₹ INR)
                        </label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#163E2B]">-₹</span>
                          <input 
                            type="number"
                            value={formData.discount}
                            onChange={e => setFormData({ ...formData, discount: e.target.value })}
                            placeholder="e.g. 2,000"
                            className="w-full pl-10 pr-4 py-2.5 sm:py-3 rounded-xl border border-[#E6DFD1] bg-[#F7F3EA]/60 focus:bg-[#FFFDF9] text-sm text-[#163E2B] placeholder:text-[#6B8074] hover:border-[#D4CBB8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                          />
                        </div>
                      </div>

                      {/* Dynamic Settlement Summary Strip */}
                      <div className="sm:col-span-2 p-3.5 rounded-xl bg-[#F7F3EA] border border-[#D4E2DA] flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[#2F4C3D]">Total:</span>
                          <span className="font-semibold text-[#163E2B]">₹{totalVal.toLocaleString('en-IN')}</span>
                          {discountVal > 0 && (
                            <>
                              <span className="text-[#6B8074]">-</span>
                              <span className="text-[#163E2B] font-semibold">Discount: ₹{discountVal.toLocaleString('en-IN')}</span>
                              <span className="text-[#6B8074]">=</span>
                            </>
                          )}
                          <span className="text-[#163E2B] font-bold">Net Final: ₹{netPayable.toLocaleString('en-IN')}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[#6B8074]">Balance Due:</span>
                          <span className={`font-semibold ${balanceDue > 0 ? 'text-[#FF6F59]' : 'text-[#163E2B]'}`}>
                            ₹{balanceDue.toLocaleString('en-IN')}
                          </span>
                          {balanceDue > 0 && (
                            <button
                              type="button"
                              onClick={() => setFormData({ ...formData, amount_paid: netPayable })}
                              className="ml-2 text-[11px] font-semibold text-[#163E2B] hover:underline cursor-pointer"
                            >
                              Set Paid Full
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Amount Collected */}
                      <div>
                        <label className="block text-xs font-semibold text-[#2F4C3D] mb-1.5">
                          Amount Collected / Paid (₹ INR)
                        </label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#6B8074]">₹</span>
                          <input 
                            type="number"
                            value={formData.amount_paid}
                            onChange={e => setFormData({ ...formData, amount_paid: e.target.value })}
                            placeholder="e.g. 1,000 (Advance) or full"
                            className="w-full pl-9 pr-4 py-2.5 sm:py-3 rounded-xl border border-[#E6DFD1] bg-[#F7F3EA]/60 focus:bg-[#FFFDF9] text-sm text-[#163E2B] placeholder:text-[#6B8074] hover:border-[#D4CBB8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                          />
                        </div>
                        <span className="text-[11px] text-[#6B8074] mt-1 block">
                          {formData.status === 'Past Traveler' 
                            ? `Settled at net revenue ₹${netPayable.toLocaleString('en-IN')}`
                            : 'Advance deposit or partial payment received.'}
                        </span>
                      </div>

                      {/* Invoice Reference & Auto Sequence */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-xs font-semibold text-[#2F4C3D]">
                            Invoice Reference / ID
                          </label>
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, invoice_number: getNextInvoiceId(customers) })}
                            className="text-[10.5px] font-mono text-[#163E2B] bg-[#FFEBE7] hover:bg-[#FFEBE7] px-2 py-0.5 rounded border border-[#FF6F59]/35 transition-colors flex items-center gap-1 cursor-pointer"
                            title="Auto-detect next sequential invoice ID from database records"
                          >
                            <span>Next: {getNextInvoiceId(customers)}</span>
                          </button>
                        </div>
                        <input 
                          type="text"
                          value={formData.invoice_number}
                          onChange={e => setFormData({ ...formData, invoice_number: e.target.value })}
                          placeholder="e.g. INV-250411"
                          className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#E6DFD1] bg-[#F7F3EA]/60 focus:bg-[#FFFDF9] text-sm font-mono text-[#163E2B] placeholder:text-[#6B8074] hover:border-[#D4CBB8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                        />
                        <span className="text-[10.5px] text-[#6B8074] mt-1 block">
                          Auto-sequences +1 from last invoice. Or enter a customized 3rd-party ID (e.g. from Canva) which CRM will track.
                        </span>
                      </div>

                      {/* Invoice Attachment */}
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-[#2F4C3D] mb-1.5">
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
                            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 sm:py-3 rounded-xl border border-[#E6DFD1] bg-[#F7F3EA]/60 hover:bg-[#F7F3EA] hover:border-[#D4CBB8] text-xs font-medium text-[#2F4C3D] transition-all cursor-pointer truncate"
                          >
                            <Upload size={14} className="text-[#6B8074] shrink-0" />
                            <span className="truncate">
                              {invoiceFile ? invoiceFile.name : (formData.invoice_file_url ? 'Replace Document' : 'Upload invoice file')}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Form Buttons */}
              <div className="pt-5 border-t border-[#E6DFD1] flex items-center justify-between">
                {editingCustomer ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteCustomer(editingCustomer.id, editingCustomer.name)}
                    className="text-xs font-medium text-[#FF6F59] hover:text-[#FF6F59] hover:bg-[#FFEBE7] px-3 py-2 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 size={14} />
                    <span>Delete Traveler</span>
                  </button>
                ) : <div />}

                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-[#E6DFD1] hover:border-[#D4CBB8] hover:bg-[#FDFBF7] text-xs font-medium text-[#2F4C3D] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl border border-[#163E2B] text-[#163E2B] hover:bg-[#E8F0EC] text-xs font-semibold transition-all cursor-pointer"
                  >
                    {editingCustomer ? 'Update Dossier' : 'Save Traveler'}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleSaveCustomer(e, true)}
                    className="px-5 py-2.5 rounded-xl bg-[#163E2B] hover:bg-[#163E2B] text-[#FDFBF7] text-xs font-semibold shadow-xs hover:shadow transition-all cursor-pointer flex items-center gap-1.5"
                    title="Save traveler dossier and immediately open Invoice Studio with pre-filled details"
                  >
                    <FileText size={14} />
                    <span>Save &amp; Generate Invoice</span>
                  </button>
                </div>
              </div>

            </form>

          </div>
        </div>,
        document.body
      )}

      {/* ─── 8. AUTOMATED INVOICE STUDIO ─── */}
      <InvoiceGenerator
        isOpen={isInvoiceStudioOpen}
        onClose={() => setIsInvoiceStudioOpen(false)}
        customer={invoiceStudioCustomer}
        customers={customers}
        trips={trips}
        onInvoiceSaved={() => loadData()}
      />

      {/* ─── 9. EMAIL CAMPAIGN COMPOSER STUDIO MODAL ─── */}
      <CampaignComposerModal
        isOpen={isCampaignModalOpen}
        onClose={() => setIsCampaignModalOpen(false)}
        selectedTravelers={
          selectedCustomerIds.length > 0 
            ? customers.filter(c => selectedCustomerIds.includes(c.id))
            : filteredList
        }
        trips={trips}
      />

      {/* ─── 10. FLOATING CAMPAIGN AUDIENCE ACTION BAR (MAILCHIMP / RESEND STYLE) ─── */}
      {selectedCustomerIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#163E2B] text-[#FDFBF7] px-4 sm:px-6 py-3 rounded-2xl shadow-2xl border border-[#FDFBF7]/10 flex items-center gap-3 sm:gap-4 animate-in slide-in-from-bottom-5 duration-200 max-w-[95vw]">
          <div className="flex items-center gap-2 text-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF6F59] animate-pulse" />
            <span className="font-bold text-[#FDFBF7] whitespace-nowrap">
              {selectedCustomerIds.length} {selectedCustomerIds.length === 1 ? 'traveler' : 'travelers'} selected
            </span>
          </div>

          <div className="h-4 w-[1px] bg-[#FFFDF9]/20 hidden sm:block" />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCampaignModalOpen(true)}
              className="px-3.5 sm:px-4 py-1.5 rounded-xl bg-[#163E2B] hover:bg-[#163E2B] text-[#FDFBF7] text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer"
            >
              <Send size={13} className="shrink-0" />
              <span className="whitespace-nowrap">Compose Campaign</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const selected = customers.filter(c => selectedCustomerIds.includes(c.id));
                exportCampaignAudienceCsv(selected, trips);
                showAlert('Audience Exported', `Exported ${selected.length} travelers to targeted campaign CSV.`, 'success');
              }}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#FFFDF9]/10 hover:bg-[#FFFDF9]/20 text-[#FDFBF7] text-xs font-medium flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              title="Export selected recipients to targeted campaign CSV"
            >
              <Download size={13} className="shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">Export Segment</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedCustomerIds([])}
              className="p-1.5 rounded-xl text-[#FDFBF7]/60 hover:text-[#FDFBF7] hover:bg-[#FFFDF9]/10 transition-colors cursor-pointer"
              title="Deselect all"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* ─── 11. FLOATING QUICK ACTION BUTTON (MOBILE-ONLY FOR SMOOTH ZERO-SCROLL CREATION) ─── */}
      <button
        type="button"
        onClick={() => handleOpenCreateModal()}
        className="lg:hidden fixed bottom-20 right-4 z-40 w-12 h-12 rounded-full bg-gradient-to-br from-[#163E2B] via-[#163E2B] to-[#0B2217] text-[#FDFBF7] flex items-center justify-center shadow-[0_6px_20px_rgba(30,83,56,0.4)] active:scale-90 transition-all cursor-pointer border border-[#FDFBF7]/20 ring-1 ring-[#163E2B]/10"
        title={activeTab === 'enquiries' ? 'New enquiry' : (activeTab === 'confirmed' ? 'Add booking' : 'Add traveler')}
        aria-label="Add new record"
      >
        <Plus size={22} strokeWidth={2.6} />
      </button>

    </div>
  );
}
