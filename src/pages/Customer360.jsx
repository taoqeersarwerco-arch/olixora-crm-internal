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
import { useViewportTier, useBodyScrollLock } from '../hooks/useMobileViewport';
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

  const { isDesktop } = useViewportTier();
  useBodyScrollLock(isModalOpen || (!isDesktop && Boolean(selectedEnquiry)));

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
  const pastPaxMoved = pastList.reduce((sum, c) => sum + (parseInt(c.group_size, 10) || 1), 0);
  const conversionRate = customers.length > 0
    ? Math.round(((confirmedCount + pastCount) / customers.length) * 100)
    : 0;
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
      <div className="flex items-center gap-1 p-1 bg-[#FFFFFF] border border-[#E2D9C8] rounded-xl w-full sm:w-fit overflow-x-auto no-scrollbar shadow-2xs">
        {/* Collective Master Directory Tab: Culmination of all database travelers */}
        <button
          type="button"
          onClick={() => { setActiveTab('all'); navigate('/travelers'); }}
          className={`tab-pill shrink-0 flex items-center gap-2 px-3 py-1.5 sm:px-3.5 rounded-lg text-xs font-medium cursor-pointer transition-all ${
            activeTab === 'all'
              ? 'bg-[#163E2B] text-[#FDFBF7] shadow-xs font-semibold'
              : 'text-[#5C584F] hover:text-[#163E2B] hover:bg-[#F5EFE4]'
          }`}
        >
          <Users size={15} className="shrink-0" />
          <span className="hidden sm:inline">All travelers</span>
          <span className="sm:hidden">All</span>
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full transition-all ${
            activeTab === 'all' ? 'bg-[#FFFFFF]/20 text-[#FDFBF7]' : 'bg-[#F5EFE4] text-[#5C584F]'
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
              : 'text-[#5C584F] hover:text-[#163E2B] hover:bg-[#F5EFE4]'
          }`}
        >
          <Mail size={15} className="shrink-0" />
          <span className="hidden sm:inline">Enquiries</span>
          <span className="sm:hidden">Leads</span>
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full transition-all ${
            activeTab === 'enquiries' ? 'bg-[#FFFFFF]/20 text-[#FDFBF7]' : 'bg-[#F5EFE4] text-[#5C584F]'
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
              : 'text-[#5C584F] hover:text-[#163E2B] hover:bg-[#F5EFE4]'
          }`}
        >
          <UserCheck size={15} className="shrink-0" />
          <span className="hidden sm:inline">Confirmed travelers</span>
          <span className="sm:hidden">Confirmed</span>
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full transition-all ${
            activeTab === 'confirmed' ? 'bg-[#FFFFFF]/20 text-[#FDFBF7]' : 'bg-[#F5EFE4] text-[#5C584F]'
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
              : 'text-[#5C584F] hover:text-[#163E2B] hover:bg-[#F5EFE4]'
          }`}
        >
          <RotateCcw size={15} className="shrink-0" />
          <span className="hidden sm:inline">Past travelers</span>
          <span className="sm:hidden">Past</span>
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full transition-all ${
            activeTab === 'past' ? 'bg-[#FFFFFF]/20 text-[#FDFBF7]' : 'bg-[#F5EFE4] text-[#5C584F]'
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
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#163E2B] tracking-tight">
            {activeTab === 'all' && 'Every traveler who walked the trail with us.'}
            {activeTab === 'enquiries' && 'Every great journey begins here.'}
            {activeTab === 'confirmed' && 'Great trips. Well-prepared travelers.'}
            {activeTab === 'past' && "The journey doesn't end here."}
          </h1>
          <p className="text-xs text-[#5C584F] mt-1 font-normal">
            {activeTab === 'all' && `Culmination of all ${customers.length} travelers and prospective leads in the CRM database.`}
            {activeTab === 'enquiries' && `Manage ${activeEnquiriesCount} prospective leads in queue.`}
            {activeTab === 'confirmed' && `Active logistics for ${confirmedCount} confirmed travelers across ${trips.length} expeditions.`}
            {activeTab === 'past' && `Historical record of ${pastCount} completed expedition journeys.`}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {/* Tier 2 Secondary Utility: Invoice Studio */}
          <button
            type="button"
            onClick={() => {
              setInvoiceStudioCustomer(null);
              setIsInvoiceStudioOpen(true);
            }}
            className="icon-btn-secondary relative group"
            title="Open Invoice Studio (Test Sandbox & Live PDF)"
            aria-label="Invoice Studio"
          >
            <FileText size={19} className="transition-transform duration-200 ease-spring group-hover:scale-110 group-hover:-rotate-6" />
            <span className="hidden md:inline">Invoice Studio</span>
            <span className="w-2 h-2 rounded-full bg-[#FF6F59] shrink-0" title="Test Sandbox Ready" />
          </button>

          {/* Tier 2 Secondary Utility: Robust Export Dropdown */}
          <div className="relative" ref={exportMenuRef}>
            <button
              type="button"
              onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
              className="icon-btn-secondary group"
              title="Export customer directory to CSV or JSON"
              aria-label="Export customer directory"
            >
              <Download size={19} className="transition-transform duration-200 ease-spring group-hover:translate-y-0.5" />
              <span className="hidden sm:inline">Export</span>
              <ChevronDown size={14} className={`transition-transform duration-200 ${isExportMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {isExportMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-64 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-xl p-1.5 z-40 text-xs animate-dropdown">
                <div className="px-2.5 py-1.5 border-b border-[#E2D9C8] mb-1">
                  <span className="text-[10px] font-semibold text-[#8C857B] block">
                    Export directory
                  </span>
                  <span className="text-[11px] font-semibold text-[#163E2B]">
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
                  className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#F5EFE4] text-[#163E2B] flex flex-col gap-0.5 cursor-pointer transition-colors"
                >
                  <span className="font-semibold text-xs flex items-center justify-between">
                    <span>Export active view ({activeTab})</span>
                    <span className="text-[10px] font-mono text-[#163E2B] bg-[#FFEBE7] border border-[#FF6F59]/30 px-1.5 py-0.5 rounded font-bold">
                      {filteredList.length} rows
                    </span>
                  </span>
                  <span className="text-[10.5px] text-[#5C584F]">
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
                  className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#F5EFE4] text-[#163E2B] flex flex-col gap-0.5 cursor-pointer transition-colors"
                >
                  <span className="font-semibold text-xs flex items-center justify-between">
                    <span>Export all directories (.csv)</span>
                    <span className="text-[10px] font-mono text-[#163E2B] bg-[#FFEBE7] border border-[#FF6F59]/30 px-1.5 py-0.5 rounded font-bold">
                      {customers.length} total
                    </span>
                  </span>
                  <span className="text-[10.5px] text-[#5C584F]">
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
                  className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#F5EFE4] text-[#163E2B] flex flex-col gap-0.5 cursor-pointer transition-colors"
                >
                  <span className="font-semibold text-xs flex items-center justify-between">
                    <span>Campaign Audience (.csv)</span>
                    <span className="text-[10px] font-mono text-[#163E2B] bg-[#FFEBE7] border border-[#FF6F59]/30 px-1.5 py-0.5 rounded font-bold">
                      Targeted
                    </span>
                  </span>
                  <span className="text-[10.5px] text-[#5C584F]">
                    Mailchimp / Hostinger format
                  </span>
                </button>

                <div className="my-1 border-t border-[#E2D9C8]" />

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
                  className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#F5EFE4] text-[#5C584F] flex flex-col gap-0.5 cursor-pointer transition-colors"
                >
                  <span className="font-semibold text-xs text-[#163E2B]">
                    Raw JSON report (.json)
                  </span>
                  <span className="text-[10.5px] text-[#8C857B]">
                    Full developer payload backup
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Tier 1 Primary Action: Clear Labeled CTA */}
          <button
            type="button"
            onClick={() => handleOpenCreateModal()}
            className="icon-btn-primary group"
            title={activeTab === 'enquiries' ? 'New enquiry' : (activeTab === 'confirmed' ? 'Add booking' : 'Add traveler')}
            aria-label={activeTab === 'enquiries' ? 'New enquiry' : (activeTab === 'confirmed' ? 'Add booking' : 'Add traveler')}
          >
            <Plus size={20} strokeWidth={2.3} className="transition-transform duration-200 ease-spring group-hover:rotate-90" />
            <span>
              {activeTab === 'enquiries' ? 'New enquiry' : (activeTab === 'confirmed' ? 'Add booking' : 'Add traveler')}
            </span>
          </button>
        </div>
      </div>

      {/* ─── 3. TOP 4 METRICS CARDS (PINE VELVET KPI NUMBERS ON CREMA IVORY) ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        
        {activeTab === 'all' && (
          <>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-sm flex flex-col justify-between min-h-[100px] sm:min-h-[114px]">
              <span className="text-[11px] sm:text-xs font-medium text-[#5C584F]">Total registered travelers</span>
              <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#163E2B] tracking-tight tabular-nums leading-none mt-2">{customers.length}</h3>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-sm flex flex-col justify-between min-h-[100px] sm:min-h-[114px]">
              <span className="text-[11px] sm:text-xs font-medium text-[#5C584F]">Campaign reach (Verified email)</span>
              <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#163E2B] tracking-tight tabular-nums leading-none mt-2">
                {customers.filter(c => c.email && c.email.includes('@')).length}
              </h3>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-sm flex flex-col justify-between min-h-[100px] sm:min-h-[114px]">
              <span className="text-[11px] sm:text-xs font-medium text-[#5C584F]">Confirmed &amp; past travelers</span>
              <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#163E2B] tracking-tight tabular-nums leading-none mt-2">{confirmedCount + pastCount}</h3>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-sm flex flex-col justify-between min-h-[100px] sm:min-h-[114px]">
              <span className="text-[11px] sm:text-xs font-medium text-[#5C584F]">Cumulative booking value</span>
              <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#163E2B] tracking-tight tabular-nums leading-none mt-2">₹{lifetimeValue.toLocaleString('en-IN')}</h3>
            </div>
          </>
        )}
        
        {activeTab === 'enquiries' && (
          <>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-sm flex flex-col justify-between min-h-[100px] sm:min-h-[114px]">
              <span className="text-[11px] sm:text-xs font-medium text-[#5C584F]">Active enquiries</span>
              <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#163E2B] tracking-tight tabular-nums leading-none mt-2">{activeEnquiriesCount}</h3>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-sm flex flex-col justify-between min-h-[100px] sm:min-h-[114px]">
              <span className="text-[11px] sm:text-xs font-medium text-[#5C584F]">Estimated lead value</span>
              <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#163E2B] tracking-tight tabular-nums leading-none mt-2">₹{pipelineValue.toLocaleString('en-IN')}</h3>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-sm flex flex-col justify-between min-h-[100px] sm:min-h-[114px]">
              <span className="text-[11px] sm:text-xs font-medium text-[#5C584F]">Expeditions</span>
              <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#163E2B] tracking-tight tabular-nums leading-none mt-2">{trips.length}</h3>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-sm flex flex-col justify-between min-h-[100px] sm:min-h-[114px]">
              <span className="text-[11px] sm:text-xs font-medium text-[#5C584F]">Conversion rate</span>
              <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#163E2B] tracking-tight tabular-nums leading-none mt-2">{conversionRate}%</h3>
            </div>
          </>
        )}

        {activeTab === 'confirmed' && (
          <>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-sm flex flex-col justify-between min-h-[100px] sm:min-h-[114px]">
              <span className="text-[11px] sm:text-xs font-medium text-[#5C584F]">Confirmed travelers</span>
              <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#163E2B] tracking-tight tabular-nums leading-none mt-2">{confirmedCount}</h3>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-sm flex flex-col justify-between min-h-[100px] sm:min-h-[114px]">
              <span className="text-[11px] sm:text-xs font-medium text-[#5C584F]">Expedition routes</span>
              <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#163E2B] tracking-tight tabular-nums leading-none mt-2">{trips.length}</h3>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-sm flex flex-col justify-between min-h-[100px] sm:min-h-[114px]">
              <span className="text-[11px] sm:text-xs font-medium text-[#5C584F]">Outstanding due</span>
              <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#163E2B] tracking-tight tabular-nums leading-none mt-2">₹{outstandingBalance.toLocaleString('en-IN')}</h3>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-sm flex flex-col justify-between min-h-[100px] sm:min-h-[114px]">
              <span className="text-[11px] sm:text-xs font-medium text-[#5C584F]">Missing documents</span>
              <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#163E2B] tracking-tight tabular-nums leading-none mt-2">{missingDocsCount}</h3>
            </div>
          </>
        )}

        {activeTab === 'past' && (
          <>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-sm flex flex-col justify-between min-h-[100px] sm:min-h-[114px]">
              <span className="text-[11px] sm:text-xs font-medium text-[#5C584F]">Past completed</span>
              <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#163E2B] tracking-tight tabular-nums leading-none mt-2">{pastCount}</h3>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-sm flex flex-col justify-between min-h-[100px] sm:min-h-[114px]">
              <span className="text-[11px] sm:text-xs font-medium text-[#5C584F]">Lifetime travelers</span>
              <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#163E2B] tracking-tight tabular-nums leading-none mt-2">{customers.length}</h3>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-sm flex flex-col justify-between min-h-[100px] sm:min-h-[114px]">
              <span className="text-[11px] sm:text-xs font-medium text-[#5C584F]">Total Pax moved</span>
              <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#163E2B] tracking-tight tabular-nums leading-none mt-2">{pastPaxMoved}</h3>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-sm flex flex-col justify-between min-h-[100px] sm:min-h-[114px]">
              <span className="text-[11px] sm:text-xs font-medium text-[#5C584F]">Total revenue</span>
              <h3 className="text-3xl sm:text-[34px] font-serif font-bold text-[#163E2B] tracking-tight tabular-nums leading-none mt-2">₹{lifetimeValue.toLocaleString('en-IN')}</h3>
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
            <span className="text-[11px] font-bold text-[#163E2B] bg-[#F5EFE4] px-2 py-0.5 rounded-full">
              {selectedCustomerIds.length} selected for campaign
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search traveler name, phone, email..."
              className="h-9 pl-8 pr-3 rounded-xl bg-[#FFFFFF] border border-[#E2D9C8] text-xs text-[#163E2B] placeholder:text-[#8C857B] focus:outline-none focus:border-[#163E2B] shadow-2xs w-full sm:w-64"
            />
          </div>

          <select
            value={experienceFilter}
            onChange={e => setExperienceFilter(e.target.value)}
            className="h-9 px-3 rounded-xl bg-[#FFFFFF] border border-[#E2D9C8] text-xs font-medium text-[#163E2B] shadow-2xs focus:outline-none focus:border-[#163E2B] max-w-[160px] sm:max-w-[220px] truncate shrink-0 cursor-pointer"
          >
            <option value="All">All expeditions</option>
            {trips.map(t => (
              <option key={t.id} value={t.name}>{t.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ─── 5. AUTO-RESIZING SPLIT DIRECTORY & SLIDE-IN DOSSIER ─── */}
      <div className="flex items-start gap-5 relative">
        
        <div className="flex-1 min-w-0 bg-[#FFFFFF] border border-[#E2D9C8] rounded-2xl shadow-sm overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]">
          {/* Mobile Tactile Card Directory (<640px) */}
          <div className="sm:hidden divide-y divide-[#E2D9C8]/70">
            {filteredList.length === 0 ? (
              <div className="py-12 px-4 text-center text-xs text-[#8C857B]">
                No travelers found matching your criteria.
              </div>
            ) : (
              filteredList.map((item) => {
                const matchedTrip = trips.find(t => 
                  String(t.id) === String(item.interested_trip_id) ||
                  (item.trip && t.name?.toLowerCase() === item.trip.toLowerCase())
                ) || null;
                const packageDesc = resolvePackageDescription(item, matchedTrip);
                const isSelected = selectedEnquiry?.id === item.id;
                const isChecked = selectedCustomerIds.includes(item.id);
                const amount = item.amount_paid || item.total_amount || 0;

                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedEnquiry(item)}
                    className={`p-3.5 flex items-start gap-3 cursor-pointer active:bg-[#F5EFE4]/60 transition-colors ${
                      isChecked ? 'bg-[#FFEBE7]/40' : (isSelected ? 'bg-[#F5EFE4]/70' : '')
                    }`}
                  >
                    <div className="pt-0.5 shrink-0" onClick={e => e.stopPropagation()}>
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
                        className="w-5 h-5 rounded accent-[#163E2B] border-[#CFC4AE] cursor-pointer"
                        aria-label={`Select ${item.name}`}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-bold text-sm text-[#163E2B] block truncate">{item.name}</span>
                          <span className="text-[11px] text-[#5C584F] block truncate">
                            {item.phone || item.email || 'Tap to view dossier'}
                          </span>
                        </div>
                        <span className="font-mono text-xs font-bold text-[#163E2B] shrink-0">
                          ₹{parseFloat(amount).toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-2 flex-wrap">
                        <span className="text-[11px] font-medium text-[#5C584F] truncate max-w-[190px]">
                          {packageDesc}
                        </span>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          String(item.status || '').toLowerCase().includes('confirm')
                            ? 'bg-[#FFEBE7] text-[#163E2B] border-[#FF6F59]/40'
                            : (String(item.status || '').toLowerCase().includes('past')
                                ? 'bg-[#F5EFE4] text-[#5C584F] border-[#E2D9C8]'
                                : 'bg-[#FFEBE7]/60 text-[#163E2B] border-[#FF6F59]/25')
                        }`}>
                          <span className="w-1.5 h-1.5 rounded-full bg-[#FF6F59]" />
                          {item.status || 'Lead'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between mt-1.5 text-[10px] text-[#8C857B]">
                        <span>
                          {item.travel_start_date
                            ? `${item.travel_start_date}${item.travel_end_date ? ` → ${item.travel_end_date}` : ''}`
                            : 'Dates TBC'}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[#FF6F59] font-semibold">
                          Inspect <ChevronRight size={12} />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="hidden sm:block overflow-x-auto no-scrollbar">
            <table className="w-full text-left text-xs">
              
              <thead>
                <tr className="border-b border-[#E2D9C8] text-[11px] font-semibold text-[#5C584F] bg-[#F5EFE4]">
                  <th className="py-3 px-3 w-10 text-center">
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
                      className="w-4 h-4 rounded accent-[#163E2B] border-[#CFC4AE] cursor-pointer"
                      title="Select all travelers in this view for email campaign"
                      aria-label="Select all"
                    />
                  </th>
                  <th className="py-3 px-4 font-semibold">Traveler</th>
                  <th className={`py-3 px-4 font-semibold ${selectedEnquiry ? 'hidden sm:table-cell' : ''}`}>Expedition &amp; Dates</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className={`py-3 px-4 font-semibold text-right ${selectedEnquiry ? 'hidden xl:table-cell' : 'hidden md:table-cell'}`}>Amount (₹)</th>
                  <th className="py-3 px-3 w-9 text-right" aria-label="Open dossier"></th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E2D9C8]/70">
                {filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-xs text-[#8C857B]">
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

                    const isSelected = selectedEnquiry?.id === item.id;
                    const isChecked = selectedCustomerIds.includes(item.id);
                    const amount = item.amount_paid || item.total_amount || 0;

                    return (
                      <tr 
                        key={item.id}
                        onClick={() => setSelectedEnquiry(item)}
                        className={`row-interactive cursor-pointer select-none relative group ${
                          isChecked 
                            ? 'bg-[#FFEBE7]/40 font-medium' 
                            : (isSelected 
                                ? 'bg-[#F5EFE4]/75 font-medium' 
                                : 'hover:bg-[#FDFBF7]')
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
                            className="w-4 h-4 rounded accent-[#163E2B] border-[#CFC4AE] cursor-pointer"
                            aria-label={`Select ${item.name}`}
                          />
                        </td>

                        {/* 1. Traveler (Clean scan: Name + primary contact) */}
                        <td className="py-3.5 px-4 relative max-w-[220px]">
                          {isSelected && (
                            <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#FF6F59] transition-all" />
                          )}
                          <span className="font-semibold text-[#163E2B] block truncate">{item.name}</span>
                          <span className="text-[#5C584F] text-[11px] block truncate mt-0.5">
                            {item.email || item.phone || <span className="italic text-[#8C857B]">Tap to view dossier</span>}
                          </span>
                        </td>

                        {/* 2. Expedition & Dates */}
                        <td className={`py-3.5 px-4 max-w-[230px] ${selectedEnquiry ? 'hidden sm:table-cell' : ''}`}>
                          <span className="font-medium text-[#163E2B] block truncate" title={packageDesc}>
                            {packageDesc}
                          </span>
                          <span className="text-[#8C857B] text-[11px] flex items-center gap-1.5 mt-0.5 truncate">
                            {item.travel_start_date ? (
                              <span>{item.travel_start_date}{item.travel_end_date ? ` → ${item.travel_end_date}` : ''}</span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#163E2B] bg-[#FFEBE7] px-1.5 py-0.5 rounded border border-[#FF6F59]/35">
                                <Clock size={10} /> Dates TBC
                              </span>
                            )}
                          </span>
                        </td>

                        {/* 3. Status (Clean indicator badge) */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                            String(item.status || '').toLowerCase().includes('confirm')
                              ? 'bg-[#FFEBE7] text-[#163E2B] border-[#FF6F59]/40'
                              : (String(item.status || '').toLowerCase().includes('past')
                                  ? 'bg-[#F5EFE4] text-[#5C584F] border-[#E2D9C8]'
                                  : 'bg-[#FFEBE7]/60 text-[#163E2B] border-[#FF6F59]/25')
                          }`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-[#FF6F59]" />
                            {item.status || 'Lead'}
                          </span>
                        </td>

                        {/* 4. Value (₹) — auto-hides gracefully when drawer opens on narrow desktop */}
                        <td className={`py-3.5 px-4 text-right font-semibold text-[#163E2B] tabular-nums whitespace-nowrap ${selectedEnquiry ? 'hidden xl:table-cell' : 'hidden md:table-cell'}`}>
                          ₹{parseFloat(amount).toLocaleString('en-IN')}
                        </td>

                        {/* Subtle Slide-In Affordance */}
                        <td className="py-3.5 px-3 text-right">
                          <ChevronRight
                            size={16}
                            className={`inline-block transition-transform duration-200 ease-spring ${
                              isSelected ? 'translate-x-0.5 scale-110' : 'opacity-65 group-hover:opacity-100 group-hover:translate-x-0.5'
                            }`}
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div className="px-4 py-3 border-t border-[#E2D9C8] bg-[#FDFBF7] flex items-center justify-between text-xs text-[#8C857B]">
            <span>Showing {filteredList.length} of {currentList.length} records · Click any traveler to inspect full dossier</span>
          </div>
        </div>

        {/* ─── 6. AUTO-RESIZING SLIDE-IN DOSSIER DRAWER (DESKTOP SPLIT + MOBILE SHEET) ─── */}
        {selectedEnquiry && (() => {
          const matchedDrawerTrip = trips.find(t => 
            String(t.id) === String(selectedEnquiry.interested_trip_id) ||
            (selectedEnquiry.trip && t.name?.toLowerCase() === selectedEnquiry.trip.toLowerCase())
          ) || null;
          const resolvedPkg = resolvePackageDescription(selectedEnquiry, matchedDrawerTrip);
          const resolvedHub = resolvePickupLocation(selectedEnquiry, matchedDrawerTrip);

          const dossierContent = (
            <div className="flex flex-col justify-between h-full">
              <div className="flex flex-col gap-4">
                {/* Drawer Header */}
                <div className="flex items-center justify-between pb-3 border-b border-[#E2D9C8]">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8C857B]">
                    Traveler dossier
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedEnquiry(null)}
                    className="icon-btn-row"
                    title="Close dossier"
                    aria-label="Close dossier"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Identity & Quick Status */}
                <div>
                  <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#163E2B] tracking-tight leading-snug break-words">
                    {selectedEnquiry.name}
                  </h3>
                  <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
                    <span className="text-[11px] font-mono text-[#8C857B]">
                      ID: {String(selectedEnquiry.id).slice(0, 8)}
                    </span>
                    <select
                      value={selectedEnquiry.status || 'Lead'}
                      onChange={e => handleQuickStatusChange(selectedEnquiry, e.target.value)}
                      className="text-[11px] font-semibold rounded-full px-3 py-1 bg-[#FFEBE7] text-[#163E2B] border border-[#FF6F59]/40 cursor-pointer outline-none"
                    >
                      <option value="Lead">Lead</option>
                      <option value="In Talks">In Talks</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="Past Traveler">Past Traveler (Settle)</option>
                    </select>
                  </div>
                </div>

                {/* Contact Info */}
                <div className="p-3.5 rounded-xl bg-[#FDFBF7] border border-[#E2D9C8] flex flex-col gap-1.5">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#8C857B]">Contact</span>
                  <span className="text-xs font-medium text-[#163E2B] flex items-center gap-2">
                    <Mail size={13} className="shrink-0" />
                    <span className="truncate">{selectedEnquiry.email || 'No email registered'}</span>
                  </span>
                  <span className="text-xs text-[#5C584F] flex items-center gap-2">
                    <Phone size={13} className="shrink-0" />
                    <span>{selectedEnquiry.phone || 'No phone registered'}</span>
                  </span>
                </div>

                {/* Full Expedition & Logistics */}
                <div className="p-3.5 rounded-xl bg-[#FDFBF7] border border-[#E2D9C8] flex flex-col gap-2">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#8C857B]">Expedition &amp; logistics</span>
                  <span className="text-xs font-bold text-[#163E2B]">{resolvedPkg}</span>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-[#5C584F]">
                    <div>
                      <span className="text-[#8C857B] block text-[10px]">Transit Hub</span>
                      <span className="font-medium text-[#163E2B]">{resolvedHub}</span>
                    </div>
                    <div>
                      <span className="text-[#8C857B] block text-[10px]">Party &amp; Source</span>
                      <span className="font-medium text-[#163E2B]">{selectedEnquiry.group_size || 1} Pax · {selectedEnquiry.lead_source || 'Direct'}</span>
                    </div>
                  </div>
                  <div className="text-[11px] pt-1.5 border-t border-[#E2D9C8]/70 flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[#8C857B]">Travel window:</span>
                    {selectedEnquiry.travel_start_date ? (
                      <span className="font-mono font-medium text-[#163E2B]">
                        {selectedEnquiry.travel_start_date}{selectedEnquiry.travel_end_date ? ` → ${selectedEnquiry.travel_end_date}` : ''}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#163E2B] bg-[#FFEBE7] px-1.5 py-0.5 rounded border border-[#FF6F59]/35">
                        <Clock size={10} /> Dates to be confirmed
                      </span>
                    )}
                  </div>
                </div>

                {/* Financial Summary */}
                <div className="p-3.5 rounded-xl bg-[#FDFBF7] border border-[#E2D9C8] flex flex-col gap-1.5 text-xs">
                  <div className="flex items-center justify-between pb-1 border-b border-[#E2D9C8]">
                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#8C857B]">Ledger</span>
                    <span className="font-mono text-[11px] font-semibold text-[#163E2B]">
                      {selectedEnquiry.invoice_number || (selectedEnquiry.invoice_pdf_url?.match(/INV-\d+/i)?.[0]?.toUpperCase()) || `INV-${String(selectedEnquiry.id).slice(0, 5)}`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#5C584F]">Total Fee:</span>
                    <span className="font-semibold text-[#163E2B] tabular-nums">
                      ₹{parseFloat(selectedEnquiry.total_amount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  {parseFloat(selectedEnquiry.budget || 0) > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-[#5C584F]">Discount Applied:</span>
                      <span className="font-semibold text-[#163E2B] tabular-nums">
                        -₹{parseFloat(selectedEnquiry.budget).toLocaleString('en-IN')}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-[#5C584F]">Amount Collected:</span>
                    <span className="font-semibold text-[#163E2B] tabular-nums">
                      ₹{parseFloat(selectedEnquiry.amount_paid || selectedEnquiry.total_amount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-bold pt-1.5 border-t border-[#E2D9C8]">
                    <span className="text-[#163E2B]">Balance Due:</span>
                    <span className="text-[#163E2B] tabular-nums">
                      ₹{Math.max(0, (parseFloat(selectedEnquiry.total_amount || 0) - parseFloat(selectedEnquiry.budget || 0) - parseFloat(selectedEnquiry.amount_paid || 0))).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Remarks */}
                <div className="flex flex-col gap-1">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#8C857B]">Expedition remarks</span>
                  <div className="p-3 rounded-xl bg-[#F5EFE4]/60 border border-[#E2D9C8] text-xs text-[#5C584F] leading-relaxed italic">
                    "{selectedEnquiry.medical_flags || selectedEnquiry.dietary_restrictions || 'Standard expedition itinerary. All logistics clear.'}"
                  </div>
                </div>
              </div>

              {/* Hierarchical Dossier Actions */}
              <div className="flex flex-col gap-2 pt-4 mt-4 border-t border-[#E2D9C8]">
                {/* Tier 1 Primary Dossier CTA */}
                {(selectedEnquiry.status === 'Lead' || selectedEnquiry.status === 'In Talks') && (
                  <button
                    type="button"
                    onClick={() => handleConvertToConfirmed(selectedEnquiry)}
                    className="icon-btn-primary w-full"
                  >
                    <span>Confirm Booking</span>
                    <ArrowRight size={16} />
                  </button>
                )}
                {selectedEnquiry.status === 'Confirmed' && (
                  <button
                    type="button"
                    onClick={() => handleSettleCustomer(selectedEnquiry)}
                    className="icon-btn-primary w-full"
                  >
                    <CheckCircle2 size={16} />
                    <span>
                      Settle Balance (₹{Math.max(0, (parseFloat(selectedEnquiry.total_amount || 0) - parseFloat(selectedEnquiry.budget || 0))).toLocaleString('en-IN')})
                    </span>
                  </button>
                )}

                {/* Tier 2 Secondary Dossier CTAs */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInvoiceStudioCustomer(selectedEnquiry);
                      setIsInvoiceStudioOpen(true);
                    }}
                    className="icon-btn-secondary w-full !h-10 !px-3"
                  >
                    <FileText size={15} />
                    <span>Invoice</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(selectedEnquiry)}
                    className="icon-btn-secondary w-full !h-10 !px-3"
                  >
                    <Edit3 size={15} />
                    <span>Edit dossier</span>
                  </button>
                </div>

                {/* Tier 3 Contextual External Link */}
                {selectedEnquiry.email && (
                  <a
                    href={`https://mail.hostinger.com/#/mail/search?q=${encodeURIComponent(selectedEnquiry.email)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 rounded-xl text-[11px] font-semibold text-[#5C584F] hover:text-[#163E2B] hover:bg-[#F5EFE4] flex items-center justify-center gap-1.5 transition-colors"
                    title="Open Hostinger Webmail search for this traveler's replies"
                  >
                    <Inbox size={14} />
                    <span>Check Replies in Hostinger Webmail</span>
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>
          );

          return (
            <>
              {/* Desktop Auto-Resized Docked Dossier */}
              <aside className="hidden lg:flex w-[380px] xl:w-[400px] bg-[#FFFFFF] border border-[#E2D9C8] rounded-2xl shadow-lg p-5 flex-col shrink-0 animate-slide-up sticky top-20 max-h-[calc(100vh-6.5rem)] overflow-y-auto custom-scrollbar">
                {dossierContent}
              </aside>

              {/* Mobile Responsive Slide-Up Sheet (Portaled to body to escape animate-tab-enter transform block) */}
              {createPortal(
                <div className="lg:hidden fixed inset-0 z-[80] flex items-end justify-center">
                  <div className="fixed inset-0 bg-[#163E2B]/55 backdrop-blur-sm animate-backdrop-fade" onClick={() => setSelectedEnquiry(null)} />
                  <div className="relative w-full max-h-[90dvh] bg-[#FFFFFF] rounded-t-3xl border-t border-[#E2D9C8] px-4 pt-3 pb-7 overflow-y-auto z-10 animate-modal-sheet safe-bottom shadow-2xl">
                    <div className="w-10 h-1 rounded-full bg-[#E2D9C8] mx-auto mb-3 shrink-0" />
                    {dossierContent}
                  </div>
                </div>,
                document.body
              )}
            </>
          );
        })()}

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
          <div className="relative w-full max-w-3xl bg-[#FFFFFF] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E2D9C8] overflow-hidden flex flex-col h-[94dvh] sm:h-auto sm:max-h-[92vh] z-10 animate-modal-sheet sm:animate-modal-desktop my-auto">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 sm:px-8 py-4 sm:py-5 border-b border-[#E2D9C8] bg-[#F5EFE4] shrink-0">
              <div>
                <h3 className="text-xl sm:text-2xl font-serif text-[#163E2B] tracking-tight">
                  {editingCustomer ? 'Edit Traveler Dossier' : 'New Traveler Dossier'}
                </h3>
                <p className="text-xs text-[#5C584F] mt-0.5 font-normal">
                  Manage traveler identity, schedule confirmation, discounts, and payments in Indian Rupees (₹).
                </p>
              </div>
              <button 
                type="button"
                onClick={() => setIsModalOpen(false)} 
                className="icon-btn-row shrink-0"
                title="Close modal"
                aria-label="Close modal"
              >
                <X size={17} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveCustomer} className="p-5 sm:p-8 overflow-y-auto space-y-6 sm:space-y-7 pb-10 sm:pb-8">
              
              {/* SECTION 1: Personal Contact & Identity */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-1 border-b border-[#F5EFE4]">
                  <span className="w-5 h-5 rounded-full bg-[#F5EFE4] text-[#163E2B] text-[11px] font-bold flex items-center justify-center">
                    1
                  </span>
                  <span className="text-xs font-semibold text-[#163E2B]">
                    Contact &amp; identity
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-[#5C584F] mb-1.5">
                      Full Name <span className="text-[#163E2B]">*</span>
                    </label>
                    <input 
                      type="text"
                      required
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full h-11 sm:h-10 px-4 rounded-xl border border-[#E2D9C8] bg-[#F5EFE4]/60 focus:bg-[#FFFFFF] text-sm text-[#163E2B] placeholder:text-[#5C584F] hover:border-[#E2D9C8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5C584F] mb-1.5">
                      Email Address
                    </label>
                    <input 
                      type="email"
                      value={formData.email}
                      onChange={e => setFormData({ ...formData, email: e.target.value })}
                      placeholder="rahul.sharma@example.com"
                      className="w-full h-11 sm:h-10 px-4 rounded-xl border border-[#E2D9C8] bg-[#F5EFE4]/60 focus:bg-[#FFFFFF] text-sm text-[#163E2B] placeholder:text-[#5C584F] hover:border-[#E2D9C8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#5C584F] mb-1.5">
                      Phone / WhatsApp
                    </label>
                    <input 
                      type="tel"
                      value={formData.phone}
                      onChange={e => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full h-11 sm:h-10 px-4 rounded-xl border border-[#E2D9C8] bg-[#F5EFE4]/60 focus:bg-[#FFFFFF] text-sm text-[#163E2B] placeholder:text-[#5C584F] hover:border-[#E2D9C8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                    />
                  </div>

                  {/* Interactive Selectable Icon Cards for Pipeline Status */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#5C584F] mb-2">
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
                                : 'bg-[#F5EFE4]/70 text-[#5C584F] border-[#E2D9C8] hover:bg-[#F5EFE4] hover:border-[#E2D9C8] font-medium'
                            }`}
                          >
                            <Icon size={14} className={isSelected ? 'text-[#FDFBF7]' : 'text-[#5C584F]'} />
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
                <div className="flex items-center gap-2 pb-1 border-b border-[#F5EFE4]">
                  <span className="w-5 h-5 rounded-full bg-[#F5EFE4] text-[#163E2B] text-[11px] font-bold flex items-center justify-center">
                    2
                  </span>
                  <span className="text-xs font-semibold text-[#163E2B]">
                    Expedition assignment &amp; logistics
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-1">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#5C584F] mb-1.5">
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
                      className="w-full h-11 sm:h-10 px-4 rounded-xl border border-[#E2D9C8] bg-[#F5EFE4]/60 focus:bg-[#FFFFFF] text-sm text-[#163E2B] hover:border-[#E2D9C8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none cursor-pointer"
                    >
                      <option value="">Select expedition destination...</option>
                      {trips.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5C584F] mb-1.5">
                      Group Size (Pax)
                    </label>
                    <input 
                      type="number"
                      min="1"
                      value={formData.group_size}
                      onChange={e => setFormData({ ...formData, group_size: parseInt(e.target.value) || 1 })}
                      className="w-full h-11 sm:h-10 px-4 rounded-xl border border-[#E2D9C8] bg-[#F5EFE4]/60 focus:bg-[#FFFFFF] text-sm text-[#163E2B] placeholder:text-[#5C584F] hover:border-[#E2D9C8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                    />
                  </div>

                  {/* Dates Header with Checkbox for Unconfirmed/Tentative Dates */}
                  <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-xs font-semibold text-[#5C584F]">Travel Dates</span>
                    <label className="flex items-center gap-2 text-xs text-[#5C584F] cursor-pointer hover:text-[#163E2B]">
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
                        className="w-4 h-4 rounded text-[#163E2B] border-[#E2D9C8] focus:ring-[#163E2B] cursor-pointer accent-[#163E2B]"
                      />
                      <span className="font-medium">Dates not yet confirmed (TBD / Tentative)</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5C584F] mb-1.5">
                      Departure Date
                    </label>
                    {formData.dates_unconfirmed ? (
                      <div className="w-full h-11 sm:h-10 px-4 rounded-xl border border-dashed border-[#FF6F59]/35 bg-[#FFEBE7] text-xs font-medium text-[#163E2B] flex items-center gap-1.5">
                        <Clock size={13} className="text-[#FF6F59]" />
                        <span>Pending confirmation (TBD)</span>
                      </div>
                    ) : (
                      <input 
                        type="date"
                        value={formData.travel_start_date}
                        onChange={e => setFormData({ ...formData, travel_start_date: e.target.value })}
                        className="w-full h-11 sm:h-10 px-4 rounded-xl border border-[#E2D9C8] bg-[#F5EFE4]/60 focus:bg-[#FFFFFF] text-sm text-[#163E2B] hover:border-[#E2D9C8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5C584F] mb-1.5">
                      Return Date
                    </label>
                    {formData.dates_unconfirmed ? (
                      <div className="w-full h-11 sm:h-10 px-4 rounded-xl border border-dashed border-[#FF6F59]/35 bg-[#FFEBE7] text-xs font-medium text-[#163E2B] flex items-center gap-1.5">
                        <Clock size={13} className="text-[#FF6F59]" />
                        <span>Pending confirmation (TBD)</span>
                      </div>
                    ) : (
                      <input 
                        type="date"
                        value={formData.travel_end_date}
                        onChange={e => setFormData({ ...formData, travel_end_date: e.target.value })}
                        className="w-full h-11 sm:h-10 px-4 rounded-xl border border-[#E2D9C8] bg-[#F5EFE4]/60 focus:bg-[#FFFFFF] text-sm text-[#163E2B] hover:border-[#E2D9C8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5C584F] mb-1.5">
                      Lead Acquisition Source
                    </label>
                    <select
                      value={formData.lead_source}
                      onChange={e => setFormData({ ...formData, lead_source: e.target.value })}
                      className="w-full h-11 sm:h-10 px-4 rounded-xl border border-[#E2D9C8] bg-[#F5EFE4]/60 focus:bg-[#FFFFFF] text-sm text-[#163E2B] hover:border-[#E2D9C8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none cursor-pointer"
                    >
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Website">Website</option>
                      <option value="Instagram">Instagram</option>
                      <option value="Referral">Referral</option>
                      <option value="CSV Import">CSV Import</option>
                    </select>
                  </div>

                  {/* ─── INVOICE & EXPERIENCE VARIATIONS ─── */}
                  <div className="sm:col-span-3 pt-2 border-t border-[#F5EFE4]">
                    <span className="text-xs font-semibold text-[#163E2B] block mb-3">
                      Invoice customization &amp; course tier
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {/* Booking Type */}
                      <div>
                        <label className="block text-xs font-semibold text-[#5C584F] mb-1.5">
                          Booking Type (Invoice Pill)
                        </label>
                        <select
                          value={formData.booking_type}
                          onChange={e => setFormData({ ...formData, booking_type: e.target.value })}
                          className="w-full h-11 sm:h-10 px-3.5 rounded-xl border border-[#E2D9C8] bg-[#F5EFE4]/60 focus:bg-[#FFFFFF] text-xs font-semibold text-[#163E2B] hover:border-[#E2D9C8] focus:border-[#163E2B] outline-none cursor-pointer"
                        >
                          {BOOKING_TYPES.map(bt => (
                            <option key={bt.value} value={bt.value}>{bt.label}</option>
                          ))}
                        </select>
                      </div>

                      {/* Course Tier */}
                      <div>
                        <label className="block text-xs font-semibold text-[#5C584F] mb-1.5">
                          Course Tier (Color Capsule)
                        </label>
                        <select
                          value={formData.course_tier}
                          onChange={e => setFormData({ ...formData, course_tier: e.target.value })}
                          className="w-full h-11 sm:h-10 px-3.5 rounded-xl border border-[#E2D9C8] bg-[#F5EFE4]/60 focus:bg-[#FFFFFF] text-xs font-semibold text-[#163E2B] hover:border-[#E2D9C8] focus:border-[#163E2B] outline-none cursor-pointer"
                        >
                          {TIER_OPTIONS.map(to => (
                            <option key={to.value} value={to.value}>{to.label}</option>
                          ))}
                        </select>
                      </div>

                      {/* Transit Hub */}
                      <div>
                        <label className="block text-xs font-semibold text-[#5C584F] mb-1.5">
                          Pickup / Transit Hub
                        </label>
                        <input
                          type="text"
                          value={formData.pickup_location}
                          onChange={e => setFormData({ ...formData, pickup_location: e.target.value })}
                          placeholder="e.g. DEHRADUN / DEHRADUN"
                          className="w-full h-11 sm:h-10 px-3.5 rounded-xl border border-[#E2D9C8] bg-[#F5EFE4]/60 focus:bg-[#FFFFFF] text-xs text-[#163E2B] placeholder:text-[#5C584F] hover:border-[#E2D9C8] focus:border-[#163E2B] outline-none"
                        />
                      </div>

                      {/* Invoice Table Line Description */}
                      <div className="sm:col-span-3">
                        <label className="block text-xs font-semibold text-[#5C584F] mb-1.5">
                          Printed Line Item Description (Invoice Table)
                        </label>
                        <input
                          type="text"
                          value={formData.package_desc}
                          onChange={e => setFormData({ ...formData, package_desc: e.target.value })}
                          placeholder="e.g. Basic Ski Course – Gulmarg or Kedarkantha Winter Trek"
                          className="w-full h-11 sm:h-10 px-3.5 rounded-xl border border-[#E2D9C8] bg-[#F5EFE4]/60 focus:bg-[#FFFFFF] text-xs text-[#163E2B] placeholder:text-[#5C584F] hover:border-[#E2D9C8] focus:border-[#163E2B] outline-none"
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
                    <div className="flex items-center gap-2 pb-1 border-b border-[#F5EFE4]">
                      <span className="w-5 h-5 rounded-full bg-[#F5EFE4] text-[#163E2B] text-[11px] font-bold flex items-center justify-center">
                        3
                      </span>
                      <span className="text-xs font-semibold text-[#163E2B]">
                        Invoicing &amp; payment (₹ INR)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
                      {/* Total Fee */}
                      <div>
                        <label className="block text-xs font-semibold text-[#5C584F] mb-1.5">
                          Total Fee (₹ INR)
                        </label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#5C584F]">₹</span>
                          <input 
                            type="number"
                            value={formData.total_amount}
                            onChange={e => setFormData({ ...formData, total_amount: e.target.value })}
                            placeholder="e.g. 12,000"
                            className="w-full h-11 sm:h-10 pl-9 pr-4 rounded-xl border border-[#E2D9C8] bg-[#F5EFE4]/60 focus:bg-[#FFFFFF] text-sm text-[#163E2B] placeholder:text-[#5C584F] hover:border-[#E2D9C8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                          />
                        </div>
                      </div>

                      {/* Discount Added Between Total Fee and Amount Collected */}
                      <div>
                        <label className="block text-xs font-semibold text-[#5C584F] mb-1.5">
                          Discount Applied (₹ INR)
                        </label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#163E2B]">-₹</span>
                          <input 
                            type="number"
                            value={formData.discount}
                            onChange={e => setFormData({ ...formData, discount: e.target.value })}
                            placeholder="e.g. 2,000"
                            className="w-full h-11 sm:h-10 pl-10 pr-4 rounded-xl border border-[#E2D9C8] bg-[#F5EFE4]/60 focus:bg-[#FFFFFF] text-sm text-[#163E2B] placeholder:text-[#5C584F] hover:border-[#E2D9C8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                          />
                        </div>
                      </div>

                      {/* Dynamic Settlement Summary Strip */}
                      <div className="sm:col-span-2 p-3.5 rounded-xl bg-[#F5EFE4] border border-[#E2D9C8] flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[#5C584F]">Total:</span>
                          <span className="font-semibold text-[#163E2B]">₹{totalVal.toLocaleString('en-IN')}</span>
                          {discountVal > 0 && (
                            <>
                              <span className="text-[#5C584F]">-</span>
                              <span className="text-[#163E2B] font-semibold">Discount: ₹{discountVal.toLocaleString('en-IN')}</span>
                              <span className="text-[#5C584F]">=</span>
                            </>
                          )}
                          <span className="text-[#163E2B] font-bold">Net Final: ₹{netPayable.toLocaleString('en-IN')}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[#5C584F]">Balance Due:</span>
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
                        <label className="block text-xs font-semibold text-[#5C584F] mb-1.5">
                          Amount Collected / Paid (₹ INR)
                        </label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#5C584F]">₹</span>
                          <input 
                            type="number"
                            value={formData.amount_paid}
                            onChange={e => setFormData({ ...formData, amount_paid: e.target.value })}
                            placeholder="e.g. 1,000 (Advance) or full"
                            className="w-full h-11 sm:h-10 pl-9 pr-4 rounded-xl border border-[#E2D9C8] bg-[#F5EFE4]/60 focus:bg-[#FFFFFF] text-sm text-[#163E2B] placeholder:text-[#5C584F] hover:border-[#E2D9C8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                          />
                        </div>
                        <span className="text-[11px] text-[#5C584F] mt-1 block">
                          {formData.status === 'Past Traveler' 
                            ? `Settled at net revenue ₹${netPayable.toLocaleString('en-IN')}`
                            : 'Advance deposit or partial payment received.'}
                        </span>
                      </div>

                      {/* Invoice Reference & Auto Sequence */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-xs font-semibold text-[#5C584F]">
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
                          className="w-full h-11 sm:h-10 px-4 rounded-xl border border-[#E2D9C8] bg-[#F5EFE4]/60 focus:bg-[#FFFFFF] text-sm font-mono text-[#163E2B] placeholder:text-[#5C584F] hover:border-[#E2D9C8] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none"
                        />
                        <span className="text-[10.5px] text-[#5C584F] mt-1 block">
                          Auto-sequences +1 from last invoice. Or enter a customized 3rd-party ID (e.g. from Canva) which CRM will track.
                        </span>
                      </div>

                      {/* Invoice Attachment */}
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-[#5C584F] mb-1.5">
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
                            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 sm:py-3 rounded-xl border border-[#E2D9C8] bg-[#F5EFE4]/60 hover:bg-[#F5EFE4] hover:border-[#E2D9C8] text-xs font-medium text-[#5C584F] transition-all cursor-pointer truncate"
                          >
                            <Upload size={14} className="text-[#5C584F] shrink-0" />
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
              <div className="pt-5 border-t border-[#E2D9C8] flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 safe-bottom">
                {editingCustomer ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteCustomer(editingCustomer.id, editingCustomer.name)}
                    className="text-xs font-semibold text-[#FF6F59] bg-[#FFEBE7]/70 hover:bg-[#FFEBE7] px-3.5 py-2.5 rounded-xl transition-colors flex items-center justify-center sm:justify-start gap-1.5 cursor-pointer"
                  >
                    <Trash2 size={15} />
                    <span>Delete Traveler</span>
                  </button>
                ) : <div className="hidden sm:block" />}

                <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="icon-btn-secondary w-full sm:w-auto justify-center"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="icon-btn-secondary w-full sm:w-auto justify-center"
                  >
                    {editingCustomer ? 'Update Dossier' : 'Save Traveler'}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleSaveCustomer(e, true)}
                    className="icon-btn-primary w-full sm:w-auto justify-center"
                    title="Save traveler dossier and immediately open Invoice Studio with pre-filled details"
                  >
                    <FileText size={16} />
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

      {/* ─── 10. FLOATING CAMPAIGN AUDIENCE ACTION BAR (CLEARS MOBILE BOTTOM NAV) ─── */}
      {selectedCustomerIds.length > 0 && (
        <div className="fixed bottom-[84px] lg:bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#163E2B] text-[#FDFBF7] px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-2xl shadow-2xl border border-[#FDFBF7]/10 flex items-center justify-between sm:justify-start gap-2.5 sm:gap-4 animate-in slide-in-from-bottom-5 duration-200 w-[calc(100vw-24px)] sm:w-auto max-w-[95vw]">
          <div className="flex items-center gap-2 text-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF6F59] animate-pulse" />
            <span className="font-bold text-[#FDFBF7] whitespace-nowrap">
              {selectedCustomerIds.length} {selectedCustomerIds.length === 1 ? 'traveler' : 'travelers'} selected
            </span>
          </div>

          <div className="h-4 w-[1px] bg-[#FFFFFF]/20 hidden sm:block" />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCampaignModalOpen(true)}
              className="px-3.5 sm:px-4 py-1.5 rounded-xl bg-[#FDFBF7] hover:bg-[#F5EFE4] text-[#163E2B] text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer"
            >
              <Send size={14} className="shrink-0" />
              <span className="whitespace-nowrap">Open Campaign Studio</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const selected = customers.filter(c => selectedCustomerIds.includes(c.id));
                exportCampaignAudienceCsv(selected, trips);
                showAlert('Audience Exported', `Exported ${selected.length} travelers to targeted campaign CSV.`, 'success');
              }}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#FFFFFF]/10 hover:bg-[#FFFFFF]/20 text-[#FDFBF7] text-xs font-medium flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              title="Export selected recipients to targeted campaign CSV"
            >
              <Download size={13} className="shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">Export Segment</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedCustomerIds([])}
              className="w-8 h-8 inline-flex items-center justify-center rounded-xl text-[#FDFBF7]/70 hover:text-[#FDFBF7] hover:bg-[#FFFFFF]/10 transition-colors cursor-pointer shrink-0"
              title="Deselect all"
              aria-label="Deselect all"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* ─── 11. FLOATING QUICK ACTION BUTTON (YIELDS TO BULK BAR & SHEETS) ─── */}
      {selectedCustomerIds.length === 0 && !selectedEnquiry && !isModalOpen && (
        <button
          type="button"
          onClick={() => handleOpenCreateModal()}
          className="lg:hidden fixed bottom-20 right-4 z-30 w-12 h-12 rounded-2xl bg-[#163E2B] hover:bg-[#0F2B1D] text-[#FDFBF7] flex items-center justify-center shadow-[0_8px_24px_rgba(22,62,43,0.35)] active:scale-90 transition-all cursor-pointer border border-[#FDFBF7]/15"
          title={activeTab === 'enquiries' ? 'New enquiry' : (activeTab === 'confirmed' ? 'Add booking' : 'Add traveler')}
          aria-label="Add new record"
        >
          <Plus size={22} strokeWidth={2.5} />
        </button>
      )}

    </div>
  );
}
