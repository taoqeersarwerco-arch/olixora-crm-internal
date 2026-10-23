import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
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
  Sparkles,
  Compass,
  ShieldCheck,
  TrendingUp,
  LayoutGrid,
  List,
  ChevronRight,
  Plus,
  Send,
  Star
} from 'lucide-react';
import { getCustomers, getTrips, createBooking, createCustomer, updateCustomer, deleteCustomer, uploadInvoice, deleteInvoiceByUrl } from '../services/api';
import { useDialog } from '../Store';
import InvoiceGenerator from '../components/InvoiceGenerator';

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

// Safe Initials Extraction Helper
function getCustomerInitials(name) {
  if (!name) return null;
  const str = String(name).trim();
  if (!str) return null;
  const parts = str.split(' ').filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return str.slice(0, 2).toUpperCase();
}

export default function Customer360() {
  const { showAlert, showConfirm } = useDialog();

  const [customers, setCustomers] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' or 'table'
  
  // Assign Trip Drawer state
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    trip_id: '',
    payment_status: 'pending',
    gear_notes: '',
    total_amount: '',
    amount_paid: '',
    group_size: 1
  });
  const [activeDropdown, setActiveDropdown] = useState(null);

  // Quick Assign Strip State
  const [quickSelectedId, setQuickSelectedId] = useState(null);
  const [quickTripId, setQuickTripId] = useState('');
  const [quickAmount, setQuickAmount] = useState('25000');

  // New Customer Modal state
  const [isNewCustomerModalOpen, setIsNewCustomerModalOpen] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [viewingCustomer, setViewingCustomer] = useState(null);
  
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

  const [newCustomerForm, setNewCustomerForm] = useState(defaultCustomerForm);
  const fileInputRef = useRef(null);
  const invoiceFileInputRef = useRef(null);
  const [invoiceFile, setInvoiceFile] = useState(null);

  // Bulk Selection State
  const [selectedCustomers, setSelectedCustomers] = useState([]);

  const parseCSV = (text) => {
    let result = [];
    let currentRow = [];
    let currentCell = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '"' && text[i + 1] === '"') {
        currentCell += '"';
        i++;
      } else if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if ((char === '\n' || char === '\r') && !inQuotes) {
        if (char === '\r' && text[i + 1] === '\n') i++;
        currentRow.push(currentCell.trim());
        if (currentRow.some(cell => cell !== '')) {
          result.push(currentRow);
        }
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += char;
      }
    }
    if (currentCell !== '' || currentRow.length > 0) {
      currentRow.push(currentCell.trim());
      if (currentRow.some(cell => cell !== '')) {
        result.push(currentRow);
      }
    }
    return result;
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const csvData = event.target.result;
      const rows = parseCSV(csvData);
      
      if (rows.length <= 1) {
        showAlert('Import Error', 'CSV seems empty or missing data rows.', 'error');
        return;
      }
      
      const headers = rows[0].map(h => h.replace(/^\uFEFF/, '').trim().toLowerCase());
      
      const idxName = headers.findIndex(h => h.includes('name') || h.includes('full') || h.includes('client') || h.includes('customer'));
      const idxEmail = headers.findIndex(h => h.includes('email') || h.includes('e-mail'));
      const idxPhone = headers.findIndex(h => h.includes('phone') || h.includes('contact') || h.includes('mobile') || h.includes('number'));
      const idxStatus = headers.findIndex(h => h.includes('status') || h.includes('stage') || h.includes('state'));
      
      let idxAmountPaid = headers.findIndex(h => h === 'amount paid' || h === '[amount paid]' || h.includes('amount paid') || h.includes('[amount paid]'));
      if (idxAmountPaid === -1) {
        idxAmountPaid = headers.findIndex(h => h.includes('paid') || h.includes('advance') || h.includes('collected') || h.includes('received'));
      }

      let idxTotalAmount = headers.findIndex(h => h === 'total rate' || h === 'total amount' || h === '[total rate]');
      if (idxTotalAmount === -1) {
        idxTotalAmount = headers.findIndex(h => h.includes('total') || h.includes('cost') || (h.includes('amount') && !h.includes('paid')) || h.includes('fee') || h.includes('rate') || h.includes('price'));
      }
      const idxGroupSize = headers.findIndex(h => h.includes('pax') || h.includes('traveler') || h.includes('traveller') || h.includes('group') || h.includes('size') || h.includes('no of') || h.includes('count') || h.includes('people') || h.includes('person'));
      const idxTrip = headers.findIndex(h => h.includes('trek') || h.includes('trip') || h.includes('expedition') || h.includes('tour') || h.includes('destination'));
      const idxInvoiceId = headers.findIndex(h => h === 'invoice id' || h.includes('invoice id') || h.includes('invoice no') || h.includes('invoice number'));
      const idxInvoiceDate = headers.findIndex(h => h === 'invoice date' || h.includes('invoice date'));
      
      const newCustomers = [];
      let successCount = 0;
      
      for (let i = 1; i < rows.length; i++) {
        const cleanRow = rows[i];
        
        let status = 'Lead';
        if (idxStatus >= 0 && cleanRow[idxStatus]) {
          const s = cleanRow[idxStatus].toLowerCase();
          if (s.includes('confirm') || s.includes('booked')) status = 'Confirmed';
          if (s.includes('past')) status = 'Past Traveler';
          if (s.includes('talk')) status = 'In Talks';
        }

        let matchedTripId = null;
        if (idxTrip >= 0 && cleanRow[idxTrip]) {
          const tripString = cleanRow[idxTrip].toLowerCase().trim();
          const matchedTrip = trips.find(t => t.name.toLowerCase().includes(tripString) || tripString.includes(t.name.toLowerCase()));
          if (matchedTrip) {
            matchedTripId = matchedTrip.id;
          }
        }

        let parsedInvoiceDate = '';
        if (idxInvoiceDate >= 0 && cleanRow[idxInvoiceDate]) {
          const d = new Date(cleanRow[idxInvoiceDate]);
          if (!isNaN(d)) {
            const adjusted = new Date(d.getTime() - (d.getTimezoneOffset() * 60000));
            parsedInvoiceDate = adjusted.toISOString().split('T')[0];
          }
        }

        const customerData = {
          name: idxName >= 0 && cleanRow[idxName] ? cleanRow[idxName] : `Customer ${i}`,
          email: idxEmail >= 0 && cleanRow[idxEmail] ? cleanRow[idxEmail] : '',
          phone: idxPhone >= 0 && cleanRow[idxPhone] ? cleanRow[idxPhone] : '',
          status: status,
          lead_source: 'CSV Import',
          interested_trip_id: matchedTripId || null,
          total_amount: idxTotalAmount >= 0 ? cleanRow[idxTotalAmount] : '',
          amount_paid: idxAmountPaid >= 0 ? cleanRow[idxAmountPaid] : '',
          group_size: idxGroupSize >= 0 && cleanRow[idxGroupSize] ? (parseInt(cleanRow[idxGroupSize]) || 1) : 1,
          invoice_number: idxInvoiceId >= 0 && cleanRow[idxInvoiceId] ? cleanRow[idxInvoiceId] : '',
          invoice_date: parsedInvoiceDate
        };
        
        try {
          const existingCustomer = (customers || []).find(c => 
            (c.email && customerData.email && String(c.email).toLowerCase() === String(customerData.email).toLowerCase()) || 
            (c.name && customerData.name && String(c.name).toLowerCase() === String(customerData.name).toLowerCase())
          );

          if (existingCustomer) {
            const payloadToUpdate = {};
            if (customerData.total_amount) payloadToUpdate.total_amount = customerData.total_amount;
            if (customerData.amount_paid) payloadToUpdate.amount_paid = customerData.amount_paid;
            if (customerData.invoice_number) payloadToUpdate.invoice_number = customerData.invoice_number;
            if (customerData.invoice_date) payloadToUpdate.invoice_date = customerData.invoice_date;
            if (customerData.status && customerData.status !== 'Lead') payloadToUpdate.status = customerData.status;
            if (customerData.interested_trip_id) payloadToUpdate.interested_trip_id = customerData.interested_trip_id;

            if (Object.keys(payloadToUpdate).length > 0) {
              await updateCustomer(existingCustomer.id, payloadToUpdate);
            }
            successCount++;
          } else {
            const created = await createCustomer(customerData);
            newCustomers.push(created);
            
            if (customerData.interested_trip_id && (customerData.status === 'Confirmed' || customerData.status === 'Past Traveler')) {
              try {
                await createBooking({
                  customer_id: created.id,
                  trip_id: customerData.interested_trip_id,
                  payment_status: 'paid',
                  gear_requirements: { notes: 'Imported via CSV' }
                });
              } catch (bErr) {
                console.error("Failed to auto-book imported customer", bErr);
              }
            }
            
            successCount++;
          }
        } catch (error) {
          console.error("Error processing customer from CSV row", i, error);
          if (successCount === 0 && i === 1) {
            showAlert('Import Error', `Row ${i} failed: ${error.message}`, 'error');
          }
        }
      }
      
      if (successCount > 0) {
        if (newCustomers.length > 0) {
          setCustomers(prev => [...newCustomers, ...prev]);
        }
        fetchData();
        showAlert('Import Successful', `Successfully processed ${successCount} customers!`, 'success');
      } else {
        showAlert('Import Failed', 'No valid customers were imported or updated.', 'warning');
      }
      
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);
      const [customersData, tripsData] = await Promise.all([
        getCustomers(),
        getTrips()
      ]);
      setCustomers(Array.isArray(customersData) ? customersData : []);
      setTrips(Array.isArray(tripsData) ? tripsData : []);
    } catch (error) {
      console.error("Error fetching data:", error);
      setCustomers([]);
      setTrips([]);
    } finally {
      setLoading(false);
    }
  }

  const openAssignDrawer = (customer) => {
    setSelectedCustomer(customer);
    setIsDrawerOpen(true);
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
    setTimeout(() => {
      setSelectedCustomer(null);
      setBookingForm({ trip_id: '', payment_status: 'pending', gear_notes: '', total_amount: '', amount_paid: '', group_size: 1 });
    }, 400);
  };

  async function handleAssignTrip(e) {
    e.preventDefault();
    if (!bookingForm.trip_id) return;
    
    try {
      await createBooking({
        customer_id: selectedCustomer.id,
        trip_id: bookingForm.trip_id,
        payment_status: bookingForm.payment_status,
        gear_requirements: { notes: bookingForm.gear_notes }
      });
      
      const updatedCustomer = await updateCustomer(selectedCustomer.id, { 
        status: 'Confirmed', 
        interested_trip_id: bookingForm.trip_id,
        total_amount: bookingForm.total_amount,
        amount_paid: bookingForm.amount_paid,
        group_size: bookingForm.group_size
      });
      
      setCustomers(customers.map(c => c.id === selectedCustomer.id ? updatedCustomer : c));
      showAlert('Booking Successful', `Successfully booked ${selectedCustomer.name}!`, 'success');
      closeDrawer();
    } catch (error) {
      showAlert('Booking Error', 'Error booking trip: ' + error.message, 'error');
    }
  }

  // Quick Action Assign Handler from top strip
  async function handleQuickAssignSubmit() {
    if (!quickSelectedId) {
      showAlert('Select Traveler', 'Please tap on a traveler avatar first to assign them.', 'warning');
      return;
    }
    if (!quickTripId) {
      showAlert('Select Expedition', 'Please pick an expedition for this assignment.', 'warning');
      return;
    }
    const targetCustomer = customers.find(c => c.id === quickSelectedId);
    if (!targetCustomer) return;

    try {
      await createBooking({
        customer_id: quickSelectedId,
        trip_id: quickTripId,
        payment_status: 'paid',
        gear_requirements: { notes: 'Assigned via Vertix Quick Command' }
      });
      const updatedCustomer = await updateCustomer(quickSelectedId, {
        status: 'Confirmed',
        interested_trip_id: quickTripId,
        total_amount: quickAmount,
        amount_paid: quickAmount
      });
      setCustomers(customers.map(c => c.id === quickSelectedId ? updatedCustomer : c));
      showAlert('Quick Booking Confirmed', `Assigned ${targetCustomer.name} to expedition!`, 'success');
      setQuickSelectedId(null);
    } catch (err) {
      showAlert('Assign Error', err.message, 'error');
    }
  }

  async function handleCreateCustomer(e) {
    e.preventDefault();
    if (editingCustomer) {
      try {
        let payload = { ...newCustomerForm };
        delete payload.id;
        delete payload.created_at;
        delete payload.updated_at;
        
        if (!payload.interested_trip_id) payload.interested_trip_id = null;
        if (!payload.travel_start_date) payload.travel_start_date = null;
        if (!payload.travel_end_date) payload.travel_end_date = null;
        if (!payload.invoice_date) payload.invoice_date = null;
        if (payload.budget === '') payload.budget = null;
        if (payload.total_amount === '') payload.total_amount = null;
        if (payload.amount_paid === '') payload.amount_paid = null;
        if (payload.group_size === '') payload.group_size = null;

        if (invoiceFile) {
          const fileUrl = await uploadInvoice(invoiceFile, editingCustomer.id);
          payload.invoice_file_url = fileUrl;
        }
        
        try {
          const updated = await updateCustomer(editingCustomer.id, payload);
          if (invoiceFile && editingCustomer.invoice_file_url) {
            await deleteInvoiceByUrl(editingCustomer.invoice_file_url);
          }
          setCustomers(customers.map(c => c.id === updated.id ? updated : c));
          setEditingCustomer(null);
          setIsNewCustomerModalOpen(false);
          setNewCustomerForm(defaultCustomerForm);
          setInvoiceFile(null);
        } catch (dbError) {
          if (invoiceFile && payload.invoice_file_url) {
            await deleteInvoiceByUrl(payload.invoice_file_url);
          }
          throw dbError;
        }
      } catch (error) {
        showAlert('Update Error', 'Error updating customer: ' + error.message, 'error');
      }
    } else {
      try {
        const payload = { ...newCustomerForm };
        if (!payload.interested_trip_id) payload.interested_trip_id = null;
        if (!payload.travel_start_date) payload.travel_start_date = null;
        if (!payload.travel_end_date) payload.travel_end_date = null;
        if (!payload.invoice_date) payload.invoice_date = null;
        if (payload.budget === '') payload.budget = null;
        if (payload.total_amount === '') payload.total_amount = null;
        if (payload.amount_paid === '') payload.amount_paid = null;
        if (payload.group_size === '') payload.group_size = null;
        
        const created = await createCustomer(payload);
        
        if (invoiceFile) {
          try {
            const fileUrl = await uploadInvoice(invoiceFile, created.id);
            try {
              await updateCustomer(created.id, { invoice_file_url: fileUrl });
              created.invoice_file_url = fileUrl;
            } catch (dbErr) {
              await deleteInvoiceByUrl(fileUrl);
              showAlert('Upload Error', 'Customer created, but failed to link invoice: ' + dbErr.message, 'error');
            }
          } catch (uploadErr) {
            showAlert('Upload Error', 'Customer created, but failed to upload invoice: ' + uploadErr.message, 'error');
          }
        }
        
        if (newCustomerForm.interested_trip_id && (newCustomerForm.status === 'Confirmed' || newCustomerForm.status === 'Past Traveler')) {
          await createBooking({
            customer_id: created.id,
            trip_id: newCustomerForm.interested_trip_id,
            payment_status: 'pending',
            gear_requirements: { notes: 'Auto-generated from customer profile' }
          });
        }
        
        setCustomers([created, ...customers]);
        setIsNewCustomerModalOpen(false);
        setNewCustomerForm(defaultCustomerForm);
        setInvoiceFile(null);
      } catch (error) {
        showAlert('Creation Error', 'Error creating customer: ' + error.message, 'error');
      }
    }
  }

  async function handleDeleteCustomer(id) {
    if (await showConfirm('Delete Customer', 'Are you sure you want to delete this customer?', 'Delete', true)) {
      try {
        await deleteCustomer(id);
        setCustomers(customers.filter(c => c.id !== id));
        setSelectedCustomers(prev => prev.filter(cId => cId !== id));
      } catch (error) {
        showAlert('Delete Error', 'Error deleting customer: ' + error.message, 'error');
      }
    }
  }

  // --- Bulk Actions ---
  const toggleSelectAll = () => {
    if (selectedCustomers.length === filteredCustomers.length && filteredCustomers.length > 0) {
      setSelectedCustomers([]);
    } else {
      setSelectedCustomers(filteredCustomers.map(c => c.id));
    }
  };

  const toggleSelectCustomer = (id) => {
    setSelectedCustomers(prev => 
      prev.includes(id) ? prev.filter(cId => cId !== id) : [...prev, id]
    );
  };

  const handleBulkUpdateStatus = async (newStatus) => {
    const confirmed = await showConfirm('Update Customers', `Mark ${selectedCustomers.length} selected customers as ${newStatus}?`, 'Update');
    if (!confirmed) return;
    try {
      setLoading(true);
      await Promise.all(
        selectedCustomers.map(id => updateCustomer(id, { status: newStatus }))
      );
      setCustomers(customers.map(c => 
        selectedCustomers.includes(c.id) ? { ...c, status: newStatus } : c
      ));
      setSelectedCustomers([]);
    } catch (error) {
      showAlert('Update Error', 'Error updating some customers: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    const confirmed = await showConfirm('Delete Customers', `Are you sure you want to permanently delete ${selectedCustomers.length} customers?`, 'Delete', true);
    if (!confirmed) return;
    try {
      setLoading(true);
      await Promise.all(
        selectedCustomers.map(id => deleteCustomer(id))
      );
      setCustomers(customers.filter(c => !selectedCustomers.includes(c.id)));
      setSelectedCustomers([]);
    } catch (error) {
      showAlert('Delete Error', 'Error deleting some customers: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (customer) => {
    setEditingCustomer(customer);
    
    const extractDate = (dateStr) => {
      if (!dateStr) return '';
      return dateStr.split('T')[0]; 
    };

    setNewCustomerForm({
      name: customer.name || '',
      email: customer.email || '',
      phone: customer.phone || '',
      status: customer.status || 'Lead',
      interested_trip_id: customer.interested_trip_id || '',
      travel_start_date: extractDate(customer.travel_start_date),
      travel_end_date: extractDate(customer.travel_end_date),
      lead_source: customer.lead_source || 'WhatsApp',
      budget: customer.budget || '',
      highest_altitude_reached: customer.highest_altitude_reached || '',
      medical_flags: customer.medical_flags || '',
      dietary_restrictions: customer.dietary_restrictions || '',
      total_amount: customer.total_amount || '',
      amount_paid: customer.amount_paid || '',
      group_size: customer.group_size || 1,
      invoice_number: customer.invoice_number || '',
      invoice_date: extractDate(customer.invoice_date),
      invoice_file_url: customer.invoice_file_url || ''
    });
    setInvoiceFile(null);
    setIsNewCustomerModalOpen(true);
    setActiveDropdown(null);
  };

  const closeCustomerModal = () => {
    setIsNewCustomerModalOpen(false);
    setEditingCustomer(null);
    setNewCustomerForm(defaultCustomerForm);
    setInvoiceFile(null);
  };

  const getStatusBadge = (status) => {
    const s = String(status || '').toLowerCase();
    if (s.includes('past')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
          Past Traveler
        </span>
      );
    }
    if (s.includes('confirm') || s.includes('book')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
          Confirmed
        </span>
      );
    }
    if (s.includes('talk')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
          In Talks
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        Lead
      </span>
    );
  };

  // Calculations for KPI stack
  const totalAudience = (customers || []).length;
  const activeLeads = (customers || []).filter(c => {
    const s = String(c?.status || '').toLowerCase();
    return s.includes('lead') || s.includes('talk');
  }).length;
  const confirmedBookings = (customers || []).filter(c => {
    const s = String(c?.status || '').toLowerCase();
    return s.includes('book') || s.includes('confirm');
  }).length;
  const totalPaxInPipeline = (customers || []).reduce((sum, c) => sum + (parseInt(c?.group_size) || 1), 0);

  const filteredCustomers = (customers || []).filter(c => {
    if (!c) return false;
    const fullName = String(c.name || '').toLowerCase();
    const email = String(c.email || '').toLowerCase();
    const phone = String(c.phone || '').toLowerCase();
    const query = searchQuery.toLowerCase();
    
    const matchesSearch = fullName.includes(query) || email.includes(query) || phone.includes(query);
    
    if (statusFilter === 'All') return matchesSearch;
    
    let normalizedStatus = c.status;
    if (normalizedStatus === 'lead') normalizedStatus = 'Lead';
    if (normalizedStatus === 'booked') normalizedStatus = 'Confirmed';
    if (normalizedStatus === 'past_customer') normalizedStatus = 'Past Traveler';
    
    return matchesSearch && normalizedStatus === statusFilter;
  });

  const exportToCSV = () => {
    if (filteredCustomers.length === 0) {
      showAlert('Export Error', 'No data to export', 'warning');
      return;
    }
    
    const exportHeaders = ['Name', 'Email', 'Phone', 'Status', 'Trek/Trip', 'Total Trip Rate', 'Amount Paid', 'Group Size', 'Highest Altitude Reached', 'Medical Flags'];
    
    const rowsExport = filteredCustomers.map(c => [
      c.name || '',
      c.email || '',
      c.phone || '',
      c.status || '',
      trips.find(t => t.id === c.interested_trip_id)?.name || '',
      c.total_amount || '',
      c.amount_paid || '',
      c.group_size || 1,
      c.highest_altitude_reached || '',
      c.medical_flags || ''
    ]);
    
    const csvContent = [
      exportHeaders.join(','),
      ...rowsExport.map(r => r.map(cell => {
        const cellString = String(cell);
        return cellString.includes(',') ? `"${cellString.replace(/"/g, '""')}"` : cellString;
      }).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `olixora_travelers_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Recent 6 travelers for quick transfer strip
  const quickTravelerList = (customers || []).slice(0, 6);
  const activeQuickCustomer = customers.find(c => c.id === quickSelectedId);

  return (
    <div className="flex flex-col gap-8 pb-20 animate-fadeIn">
      
      {/* ── Top Header Section (Vertix Aesthetic) ───────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-coral animate-pulse" />
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Traveler Directory</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-obsidian tracking-tight">Traveler 360</h1>
          <p className="text-xs md:text-sm text-slate-500 mt-1 font-medium">
            The adventurers and expedition clients in your pipeline, one tap away.
          </p>
        </div>

        {/* Top Action Pills */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* View Toggle */}
          <div className="flex items-center bg-white p-1 rounded-full border border-slate-200/80 shadow-xs">
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-full transition-all ${viewMode === 'cards' ? 'bg-obsidian text-white' : 'text-slate-400 hover:text-slate-700'}`}
              title="Cards Grid View"
            >
              <LayoutGrid size={15} />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-full transition-all ${viewMode === 'table' ? 'bg-obsidian text-white' : 'text-slate-400 hover:text-slate-700'}`}
              title="Table View"
            >
              <List size={15} />
            </button>
          </div>

          <button
            onClick={exportToCSV}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-slate-700 border border-slate-200/80 text-xs font-semibold hover:bg-slate-50 transition-all shadow-xs"
          >
            <Download size={13} />
            <span className="hidden sm:inline">Export</span>
          </button>

          <input 
            type="file" 
            accept=".csv" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-slate-700 border border-slate-200/80 text-xs font-semibold hover:bg-slate-50 transition-all shadow-xs"
          >
            <Upload size={13} />
            <span className="hidden sm:inline">Import</span>
          </button>

          <button
            onClick={() => setIsInvoiceModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-slate-700 border border-slate-200/80 text-xs font-semibold hover:bg-slate-50 transition-all shadow-xs"
          >
            <FileText size={13} className="text-coral" />
            <span>Invoice</span>
          </button>

          <button
            onClick={() => setIsNewCustomerModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-obsidian hover:bg-black text-white text-xs font-bold transition-all shadow-sm active:scale-95"
          >
            <Plus size={14} />
            <span>New Traveler</span>
          </button>
        </div>
      </div>

      {/* ── Vertix Reference 2 Quick Transfer Strip (Quick Expedition Assign) ──── */}
      <div className="vertix-card rounded-squircle p-6">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6">
          
          {/* Left Side: Avatar Carousel */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Quick Traveler Select</span>
              <span className="text-[11px] font-semibold text-slate-400">Tap to select & fast-invoice</span>
            </div>
            
            <div className="flex items-center gap-4 overflow-x-auto pb-1 custom-scrollbar">
              {quickTravelerList.map((cust) => {
                const isSelected = quickSelectedId === cust.id;
                return (
                  <button
                    key={cust.id}
                    onClick={() => setQuickSelectedId(isSelected ? null : cust.id)}
                    className="flex flex-col items-center gap-1.5 shrink-0 group focus:outline-none"
                  >
                    <div className={`w-13 h-13 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                      isSelected 
                        ? 'bg-coral text-white ring-4 ring-coral/20 scale-105 shadow-md' 
                        : 'bg-slate-100 text-slate-700 border border-slate-200 hover:border-coral/50 group-hover:scale-102'
                    }`}>
                      {getCustomerInitials(cust.name) || <User size={16} />}
                    </div>
                    <span className="text-[11px] font-bold text-slate-700 truncate max-w-[68px]">
                      {cust.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}

              {/* Add New Quick Button */}
              <button
                onClick={() => setIsNewCustomerModalOpen(true)}
                className="flex flex-col items-center gap-1.5 shrink-0 group"
              >
                <div className="w-13 h-13 rounded-full bg-white border border-dashed border-slate-300 text-slate-400 flex items-center justify-center hover:border-coral hover:text-coral transition-all">
                  <Plus size={18} />
                </div>
                <span className="text-[11px] font-bold text-slate-400">Add New</span>
              </button>
            </div>
          </div>

          {/* Vertical Divider */}
          <div className="hidden lg:block w-px self-stretch bg-slate-200/80 my-1" />

          {/* Right Side: Quick Assign Command Tile */}
          <div className="lg:w-96 flex flex-col gap-3 bg-slate-50/70 p-4 rounded-2xl border border-slate-200/60">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                {activeQuickCustomer ? `Assign: ${activeQuickCustomer.name}` : 'Select a traveler'}
              </span>
              {activeQuickCustomer && (
                <span className="text-[10px] font-bold text-coral bg-coral/10 px-2 py-0.5 rounded-full">
                  {activeQuickCustomer.status}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={quickTripId}
                onChange={e => setQuickTripId(e.target.value)}
                className="col-span-2 bg-white text-xs font-semibold text-slate-800 rounded-xl px-3 py-2 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-coral/20"
              >
                <option value="">Select expedition destination...</option>
                {trips.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {['25000', '50000', '100000'].map(amt => (
                  <button
                    key={amt}
                    onClick={() => setQuickAmount(amt)}
                    className={`text-[10px] font-extrabold px-2.5 py-1 rounded-lg transition-all ${
                      quickAmount === amt 
                        ? 'bg-obsidian text-white' 
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    ₹{parseInt(amt) >= 100000 ? '1L' : `${parseInt(amt)/1000}k`}
                  </button>
                ))}
              </div>

              <button
                onClick={handleQuickAssignSubmit}
                disabled={!quickSelectedId || !quickTripId}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-coral hover:bg-coral-dark text-white text-xs font-bold transition-all shadow-sm disabled:opacity-40 disabled:cursor-not-allowed active:scale-95"
              >
                <Send size={12} />
                <span>Confirm Booking</span>
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* ── KPI 3-Cluster Metric Strip ───────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Total Audience */}
        <div className="vertix-card rounded-squircle p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Total Audience</span>
            <div className="text-3xl font-black text-obsidian tracking-tight">
              <AnimatedNumber value={totalAudience} duration={800} />
            </div>
            <div className="flex items-center gap-1 text-xs font-semibold text-emerald-600 mt-1">
              <TrendingUp size={13} />
              <span>+{Math.max(5, Math.round(totalAudience * 0.1))} new this month</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-obsidian font-bold">
            <Users size={22} />
          </div>
        </div>

        {/* Active Leads */}
        <div className="vertix-card rounded-squircle p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Active Leads</span>
            <div className="text-3xl font-black text-amber-600 tracking-tight">
              <AnimatedNumber value={activeLeads} duration={850} />
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mt-1">
              <Clock size={13} className="text-amber-500" />
              <span>Awaiting follow-up dispatch</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600 font-bold">
            <Clock size={22} />
          </div>
        </div>

        {/* Confirmed Pax Hero Card */}
        <div className="vertix-accent-card rounded-squircle p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-white/80 uppercase tracking-wider block mb-1">Confirmed Pax</span>
            <div className="text-3xl font-black text-white tracking-tight">
              <AnimatedNumber value={confirmedBookings} duration={900} />
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-white/90 mt-1">
              <ShieldCheck size={14} />
              <span>{totalPaxInPipeline} seats locked in inventory</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-white font-bold">
            <CheckCircle2 size={22} />
          </div>
        </div>

      </div>

      {/* ── Filter & Search Continuous Capsule Bar ───────────────── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Continuous Segmented Pill Bar */}
        <div className="inline-flex items-center p-1 bg-white rounded-full border border-slate-200/80 shadow-xs overflow-x-auto">
          {['All', 'Lead', 'In Talks', 'Confirmed', 'Past Traveler'].map((tab) => {
            const count = tab === 'All' 
              ? customers.length 
              : customers.filter(c => {
                  const s = String(c?.status || '').toLowerCase();
                  if (tab === 'Lead') return s.includes('lead');
                  if (tab === 'In Talks') return s.includes('talk');
                  if (tab === 'Confirmed') return s.includes('book') || s.includes('confirm');
                  if (tab === 'Past Traveler') return s.includes('past');
                  return false;
                }).length;

            const isActive = statusFilter === tab;

            return (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                  isActive 
                    ? 'bg-obsidian text-white shadow-xs' 
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <span>{tab}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Capsule Input */}
        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-slate-200/80 shadow-xs focus-within:border-coral focus-within:ring-2 focus-within:ring-coral/10 sm:w-64 transition-all">
          <Search size={14} className="text-slate-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search traveler name, phone, email..."
            className="bg-transparent border-none outline-none font-sans text-xs font-semibold text-slate-800 placeholder-slate-400 w-full p-0"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-700">
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* ── Main Showcase Area: Cards View or Table View ─────────── */}
      {loading ? (
        <div className="vertix-card rounded-squircle p-16 text-center text-slate-400 text-xs font-bold flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-coral border-t-transparent animate-spin" />
          <span>Synchronizing traveler directory...</span>
        </div>
      ) : filteredCustomers.length === 0 ? (
        <div className="vertix-card rounded-squircle p-16 text-center text-slate-500 text-sm">
          No adventurers found matching your search or active filter.
        </div>
      ) : viewMode === 'cards' ? (
        /* ── Vertix Modern Squircle Cards Grid ────────────────── */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCustomers.map((cust) => {
            const assignedTrip = trips.find(t => t.id === cust.interested_trip_id);
            const isSelected = selectedCustomers.includes(cust.id);
            const initials = getCustomerInitials(cust.name);

            return (
              <div
                key={cust.id}
                onClick={() => setViewingCustomer(cust)}
                className={`vertix-card vertix-card-hover rounded-squircle p-6 flex flex-col justify-between cursor-pointer relative group ${
                  isSelected ? 'ring-2 ring-coral' : ''
                }`}
              >
                {/* Top Row: Avatar + Name + Checkbox + Status */}
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200/80 text-coral flex items-center justify-center font-black text-sm shrink-0 shadow-2xs">
                        {initials || <User size={18} />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-extrabold text-obsidian text-sm tracking-tight truncate group-hover:text-coral transition-colors">
                            {cust.name}
                          </h3>
                          {cust.group_size && parseInt(cust.group_size) > 1 && (
                            <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded-md">
                              +{parseInt(cust.group_size) - 1} Pax
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 font-medium truncate">{cust.email || 'No email provided'}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectCustomer(cust.id)}
                        className="rounded border-slate-300 text-coral focus:ring-coral w-4 h-4 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Status & Trip Pills */}
                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    {getStatusBadge(cust.status)}
                    {assignedTrip ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200 truncate max-w-[170px]">
                        <Compass size={11} className="text-coral shrink-0" />
                        <span className="truncate">{assignedTrip.name}</span>
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full">
                        No trip assigned
                      </span>
                    )}
                  </div>

                  {/* Quick Metadata: Phone & Health */}
                  <div className="space-y-1.5 text-xs text-slate-500 font-medium pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <Phone size={12} className="text-slate-400" />
                      <span>{cust.phone || 'No phone'}</span>
                    </div>
                    {cust.highest_altitude_reached && (
                      <div className="flex items-center gap-2">
                        <Activity size={12} className="text-emerald-500" />
                        <span>Max Alt: {cust.highest_altitude_reached}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Row: Amount / Revenue + Action Buttons */}
                <div className="pt-4 flex items-center justify-between" onClick={e => e.stopPropagation()}>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Revenue</span>
                    <span className="text-base font-black text-obsidian tracking-tight">
                      {cust.amount_paid || cust.total_amount 
                        ? (String(cust.amount_paid || cust.total_amount).startsWith('₹') 
                            ? (cust.amount_paid || cust.total_amount) 
                            : `₹${cust.amount_paid || cust.total_amount}`)
                        : '—'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {cust.status === 'Confirmed' || cust.status === 'booked' || cust.status === 'Past Traveler' ? (
                      <button
                        onClick={() => setViewingCustomer(cust)}
                        className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors"
                      >
                        Profile
                      </button>
                    ) : (
                      <button
                        onClick={() => openAssignDrawer(cust)}
                        className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-coral hover:bg-coral-dark text-white transition-all shadow-xs"
                      >
                        Assign
                      </button>
                    )}

                    <div className="relative">
                      <button
                        onClick={() => setActiveDropdown(activeDropdown === cust.id ? null : cust.id)}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors"
                      >
                        <MoreHorizontal size={16} />
                      </button>
                      {activeDropdown === cust.id && (
                        <div className="dropdown-menu right-0 bottom-full mb-2 z-50">
                          <button className="dropdown-item" onClick={() => { setViewingCustomer(cust); setActiveDropdown(null); }}>View Details</button>
                          <button className="dropdown-item" onClick={() => openEditModal(cust)}>Edit Traveler</button>
                          <div className="w-full h-px bg-slate-100 my-1" />
                          <button className="dropdown-item-danger" onClick={() => { handleDeleteCustomer(cust.id); setActiveDropdown(null); }}>Delete</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      ) : (
        /* ── Vertix Table View ────────────────────────────────── */
        <div className="vertix-card rounded-squircle overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-max text-left border-collapse">
              <thead className="bg-slate-50/80 border-b border-slate-200/80">
                <tr className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="w-12 text-center pl-5 py-3.5">
                    <input 
                      type="checkbox" 
                      className="rounded border-slate-300 text-coral focus:ring-coral cursor-pointer"
                      checked={selectedCustomers.length > 0 && selectedCustomers.length === filteredCustomers.length}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th className="py-3.5 px-4">Adventurer</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Expedition</th>
                  <th className="py-3.5 px-4">Revenue</th>
                  <th className="py-3.5 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCustomers.map((cust) => (
                  <tr 
                    key={cust.id} 
                    onClick={() => setViewingCustomer(cust)}
                    className="hover:bg-slate-50/60 transition-colors cursor-pointer"
                  >
                    <td className="w-12 text-center pl-5 py-4" onClick={e => e.stopPropagation()}>
                      <input 
                        type="checkbox" 
                        className="rounded border-slate-300 text-coral focus:ring-coral cursor-pointer"
                        checked={selectedCustomers.includes(cust.id)}
                        onChange={() => toggleSelectCustomer(cust.id)}
                      />
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-200/80 text-coral flex items-center justify-center font-bold text-xs shrink-0">
                          {getCustomerInitials(cust.name) || <User size={15} />}
                        </div>
                        <div>
                          <div className="font-bold text-obsidian text-sm">{cust.name}</div>
                          {cust.invoice_number && (
                            <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1 mt-0.5">
                              <FileText size={10} /> {cust.invoice_number}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="text-xs font-semibold text-slate-700">{cust.email}</div>
                      <div className="text-[11px] text-slate-400">{cust.phone || 'No phone'}</div>
                    </td>
                    <td className="py-4 px-4">
                      {getStatusBadge(cust.status)}
                    </td>
                    <td className="py-4 px-4">
                      <span className="text-xs font-bold text-slate-800">
                        {trips.find(t => t.id === cust.interested_trip_id)?.name || '—'}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="text-xs font-extrabold text-obsidian">
                        {cust.amount_paid || cust.total_amount 
                          ? (String(cust.amount_paid || cust.total_amount).startsWith('₹') 
                              ? (cust.amount_paid || cust.total_amount) 
                              : `₹${cust.amount_paid || cust.total_amount}`) 
                          : '—'}
                      </span>
                    </td>
                    <td className="py-4 pr-6 text-right" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-2">
                        {cust.status === 'Confirmed' || cust.status === 'booked' || cust.status === 'Past Traveler' ? (
                          <button
                            onClick={() => setViewingCustomer(cust)}
                            className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors"
                          >
                            Profile
                          </button>
                        ) : (
                          <button
                            onClick={() => openAssignDrawer(cust)}
                            className="px-3 py-1 rounded-full text-xs font-bold bg-coral hover:bg-coral-dark text-white transition-all"
                          >
                            Assign
                          </button>
                        )}
                        <button
                          onClick={() => openEditModal(cust)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full"
                        >
                          <MoreHorizontal size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Invoice Generator Modal ─────────────────────────────── */}
      <InvoiceGenerator 
        isOpen={isInvoiceModalOpen} 
        onClose={() => setIsInvoiceModalOpen(false)} 
        customers={customers} 
        trips={trips} 
      />

      {/* ── Assign Trip Modal ───────────────────────────────────── */}
      {isDrawerOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 animate-fadeIn">
          <div className="modal-backdrop" onClick={closeDrawer} />
          
          <div className="modal-panel w-full max-w-4xl max-h-[90vh] flex flex-col md:flex-row overflow-hidden rounded-squircle bg-white shadow-2xl">
            {/* Left Column */}
            <div className="w-full md:w-5/12 p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r border-slate-100 bg-slate-50/70 shrink-0">
              <div>
                <span className="text-[10px] font-bold text-coral uppercase tracking-widest block mb-1">Expedition Booking</span>
                <h2 className="text-2xl font-black text-obsidian tracking-tight mb-2">Assign Trip</h2>
                <p className="text-slate-500 leading-relaxed text-xs">
                  Lock this traveler into an expedition slot, set their payment record, and append specialized gear requirements.
                </p>
              </div>
              
              <div className="mt-8 p-4 rounded-2xl bg-white border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Target Client</span>
                <h4 className="font-extrabold text-obsidian text-sm">{selectedCustomer?.name}</h4>
                <p className="text-xs text-slate-400">{selectedCustomer?.email || selectedCustomer?.phone}</p>
              </div>
            </div>

            {/* Right Column */}
            <div className="w-full md:w-7/12 p-6 md:p-8 bg-white relative overflow-y-auto custom-scrollbar">
              <button 
                onClick={closeDrawer}
                className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 z-10"
              >
                <X size={18} />
              </button>

              <form id="assign-form" onSubmit={handleAssignTrip} className="flex flex-col gap-4">
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-700">Select Expedition</label>
                  <select 
                    required
                    value={bookingForm.trip_id}
                    onChange={e => setBookingForm({...bookingForm, trip_id: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-coral/20"
                  >
                    <option value="" disabled>Choose a destination...</option>
                    {trips.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-700">Payment Status</label>
                  <div className="grid grid-cols-2 gap-3">
                    {['pending', 'paid'].map(st => (
                      <button
                        type="button"
                        key={st}
                        onClick={() => setBookingForm({...bookingForm, payment_status: st})}
                        className={`py-2 rounded-xl text-xs font-bold capitalize transition-all border ${
                          bookingForm.payment_status === st 
                            ? 'bg-obsidian text-white border-obsidian' 
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-700">No. of Travelers</label>
                  <input 
                    type="number"
                    min="1"
                    value={bookingForm.group_size}
                    onChange={e => setBookingForm({...bookingForm, group_size: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-coral/20"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-700">Total Rate (₹)</label>
                    <input 
                      type="number"
                      placeholder="0.00"
                      value={bookingForm.total_amount}
                      onChange={e => setBookingForm({...bookingForm, total_amount: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-700">Amount Paid (₹)</label>
                    <input 
                      type="number"
                      placeholder="0.00"
                      value={bookingForm.amount_paid}
                      onChange={e => setBookingForm({...bookingForm, amount_paid: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-700">Gear Notes (Optional)</label>
                  <textarea 
                    rows="2"
                    value={bookingForm.gear_notes}
                    onChange={e => setBookingForm({...bookingForm, gear_notes: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 resize-none focus:outline-none"
                    placeholder="e.g. Size L Jacket, Trekking Poles"
                  />
                </div>

                <div className="mt-4 flex justify-end gap-2.5">
                  <button type="button" onClick={closeDrawer} className="px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50">
                    Cancel
                  </button>
                  <button type="submit" className="px-5 py-2 rounded-full bg-coral hover:bg-coral-dark text-white text-xs font-bold shadow-sm">
                    Confirm Booking
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Add/Edit Customer Modal ─────────────────────────────── */}
      {isNewCustomerModalOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 animate-fadeIn">
          <div className="modal-backdrop" onClick={closeCustomerModal} />
          
          <div className="modal-panel w-full max-w-4xl max-h-[90vh] flex flex-col md:flex-row overflow-hidden rounded-squircle bg-white shadow-2xl">
            {/* Left Column (Brand Image) */}
            <div className="w-full md:w-5/12 relative overflow-hidden flex flex-col justify-between p-8 shrink-0 border-b md:border-b-0 md:border-r border-slate-100 min-h-[260px]">
              <img src="/customer_cover.jpg" alt="Profile" className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/20" />
              
              <div className="relative z-10">
                <span className="text-[10px] font-bold tracking-widest uppercase text-coral mb-2 block">Traveler Dossier</span>
                <h2 className="text-2xl md:text-3xl font-extrabold text-white leading-tight mb-2">
                  {editingCustomer ? 'Update Traveler' : 'New Traveler Entry'}
                </h2>
                <p className="text-white/80 text-xs leading-relaxed">
                  Enter traveler credentials, destination interest, and emergency metrics into Olixora CRM.
                </p>
              </div>

              <div className="relative z-10 hidden md:flex flex-col gap-3 mt-6">
                <div className="flex items-center gap-2.5 text-white/90 text-xs font-semibold">
                  <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
                    <User size={13} className="text-white" />
                  </div>
                  <span>Personal Contacts</span>
                </div>
                <div className="flex items-center gap-2.5 text-white/90 text-xs font-semibold">
                  <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
                    <Compass size={13} className="text-white" />
                  </div>
                  <span>Trip Categorization</span>
                </div>
                <div className="flex items-center gap-2.5 text-white/90 text-xs font-semibold">
                  <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
                    <Activity size={13} className="text-white" />
                  </div>
                  <span>Altitude Health Tracking</span>
                </div>
              </div>
            </div>

            {/* Right Column Form */}
            <div className="w-full md:w-7/12 p-6 md:p-8 bg-white relative overflow-y-auto custom-scrollbar">
              <button 
                onClick={closeCustomerModal}
                className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 z-10"
              >
                <X size={18} />
              </button>

              <form onSubmit={handleCreateCustomer} className="flex flex-col gap-5">
                
                {/* ── Section 1: Basic Info ── */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    <User size={14} className="text-coral" />
                    <span>Basic Info</span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-slate-700">Full Name *</label>
                    <input 
                      type="text" 
                      required 
                      value={newCustomerForm.name} 
                      onChange={e => setNewCustomerForm({...newCustomerForm, name: e.target.value})} 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral" 
                      placeholder="Enter Full Name" 
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-slate-700">Email Address *</label>
                      <input 
                        type="email" 
                        required 
                        value={newCustomerForm.email} 
                        onChange={e => setNewCustomerForm({...newCustomerForm, email: e.target.value})} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral" 
                        placeholder="Enter Email Address" 
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-slate-700">Phone Number / WhatsApp</label>
                      <input 
                        type="tel" 
                        value={newCustomerForm.phone} 
                        onChange={e => setNewCustomerForm({...newCustomerForm, phone: e.target.value})} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral" 
                        placeholder="+91 98765 43210" 
                      />
                    </div>
                  </div>

                  {/* 4-Pill Interactive Status Selector */}
                  <div className="flex flex-col gap-1.5 mt-1">
                    <label className="text-xs font-bold text-slate-700">Pipeline Status</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {['Lead', 'In Talks', 'Confirmed', 'Past Traveler'].map(statusOption => (
                        <button 
                          type="button"
                          key={statusOption}
                          onClick={() => setNewCustomerForm({...newCustomerForm, status: statusOption})}
                          className={`px-2.5 py-2.5 rounded-xl flex flex-col items-center justify-center gap-1.5 text-xs font-bold transition-all border ${
                            newCustomerForm.status === statusOption 
                              ? 'bg-obsidian text-white border-obsidian shadow-sm' 
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                          }`}
                        >
                          {statusOption === 'Lead' && <User size={14} className={newCustomerForm.status === 'Lead' ? 'text-coral' : 'text-slate-400'} />}
                          {statusOption === 'In Talks' && <Mail size={14} className={newCustomerForm.status === 'In Talks' ? 'text-coral' : 'text-slate-400'} />}
                          {statusOption === 'Confirmed' && <CheckCircle2 size={14} className={newCustomerForm.status === 'Confirmed' ? 'text-coral' : 'text-slate-400'} />}
                          {statusOption === 'Past Traveler' && <Check size={14} className={newCustomerForm.status === 'Past Traveler' ? 'text-coral' : 'text-slate-400'} />}
                          <span>{statusOption}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <hr className="border-slate-100" />

                {/* ── Section 2: Travel Requirements ── */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    <Map size={14} className="text-coral" />
                    <span>Travel Requirements</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2 flex flex-col gap-1">
                      <label className="text-xs font-bold text-slate-700">Trip Interest / Booking</label>
                      <select 
                        value={newCustomerForm.interested_trip_id || ''} 
                        onChange={e => setNewCustomerForm({...newCustomerForm, interested_trip_id: e.target.value})} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral cursor-pointer"
                      >
                        <option value="">None / Undecided</option>
                        {trips.map(t => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-slate-700">Group Size (Pax)</label>
                      <div className="relative">
                        <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        <input 
                          type="number"
                          min="1"
                          value={newCustomerForm.group_size || 1}
                          onChange={e => setNewCustomerForm({...newCustomerForm, group_size: parseInt(e.target.value) || 1})}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral"
                          placeholder="1"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Financial Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-slate-700">Total Trip Rate (₹)</label>
                      <div className="relative">
                        <IndianRupee size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        <input 
                          type="number" 
                          placeholder="0.00" 
                          value={newCustomerForm.total_amount ?? ''} 
                          onChange={e => setNewCustomerForm({...newCustomerForm, total_amount: e.target.value})} 
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral" 
                        />
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-slate-700">Revenue Collected (Amount Paid ₹)</label>
                      <div className="relative">
                        <IndianRupee size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-coral pointer-events-none" />
                        <input 
                          type="number" 
                          placeholder="0.00" 
                          value={newCustomerForm.amount_paid ?? ''} 
                          onChange={e => setNewCustomerForm({...newCustomerForm, amount_paid: e.target.value})} 
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral" 
                        />
                      </div>
                    </div>
                  </div>

                  {/* Travel Dates */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-slate-700">Travel Start Date</label>
                      <input 
                        type="date" 
                        value={newCustomerForm.travel_start_date || ''} 
                        onChange={e => setNewCustomerForm({...newCustomerForm, travel_start_date: e.target.value})} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral" 
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-slate-700">Travel End Date</label>
                      <input 
                        type="date" 
                        value={newCustomerForm.travel_end_date || ''} 
                        onChange={e => setNewCustomerForm({...newCustomerForm, travel_end_date: e.target.value})} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral" 
                      />
                    </div>
                  </div>
                </div>

                {/* ── Section 3: Invoice Details (Triggered on Confirmed / Past Traveler) ── */}
                {(newCustomerForm.status === 'Confirmed' || newCustomerForm.status === 'booked' || newCustomerForm.status === 'Past Traveler' || newCustomerForm.status === 'past_customer') && (
                  <>
                    <hr className="border-slate-100" />
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                        <FileText size={14} className="text-coral" />
                        <span>Invoice Details</span>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1">
                          <label className="text-xs font-bold text-slate-700">Invoice Number</label>
                          <input 
                            type="text" 
                            value={newCustomerForm.invoice_number || ''}
                            onChange={e => setNewCustomerForm({...newCustomerForm, invoice_number: e.target.value})}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral"
                            placeholder="e.g. INV-2026-001"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-xs font-bold text-slate-700">Invoice Date</label>
                          <input 
                            type="date" 
                            value={newCustomerForm.invoice_date || ''}
                            onChange={e => setNewCustomerForm({...newCustomerForm, invoice_date: e.target.value})}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-slate-700">Attach Invoice Document (PDF / Image)</label>
                        <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                          <input 
                            type="file" 
                            accept=".pdf,.png,.jpg,.jpeg"
                            ref={invoiceFileInputRef}
                            onChange={(e) => setInvoiceFile(e.target.files[0])}
                            className="hidden"
                          />
                          <button 
                            type="button"
                            onClick={() => invoiceFileInputRef.current?.click()}
                            className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1.5 shadow-xs shrink-0 transition-colors cursor-pointer"
                          >
                            <Upload size={13} className="text-coral" /> {invoiceFile ? 'Change File' : 'Choose File'}
                          </button>
                          <span className="text-xs text-slate-500 font-medium truncate">
                            {invoiceFile ? invoiceFile.name : (newCustomerForm.invoice_file_url ? 'Existing invoice linked' : 'No file chosen')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                <hr className="border-slate-100" />

                {/* ── Section 4: Adventure Profile ── */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    <Activity size={14} className="text-coral" />
                    <span>Adventure Profile</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-slate-700">Lead Source</label>
                      <select 
                        value={newCustomerForm.lead_source || 'WhatsApp'}
                        onChange={e => setNewCustomerForm({...newCustomerForm, lead_source: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral cursor-pointer"
                      >
                        <option value="WhatsApp">WhatsApp</option>
                        <option value="Organic Search">Organic Search</option>
                        <option value="Instagram">Instagram</option>
                        <option value="Word of Mouth">Word of Mouth</option>
                        <option value="Paid Ad">Paid Ad</option>
                        <option value="Direct Inquiry">Direct Inquiry</option>
                      </select>
                    </div>
                    
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-slate-700">Budget Range</label>
                      <input 
                        type="text" 
                        value={newCustomerForm.budget || ''}
                        onChange={e => setNewCustomerForm({...newCustomerForm, budget: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral"
                        placeholder="e.g. ₹50k - ₹1L"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-slate-700">Highest Altitude Reached</label>
                    <input 
                      type="text" 
                      value={newCustomerForm.highest_altitude_reached || ''}
                      onChange={e => setNewCustomerForm({...newCustomerForm, highest_altitude_reached: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral" 
                      placeholder="e.g. 14,000 ft (Kedarkantha)" 
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-slate-700">Medical Flags</label>
                      <input 
                        type="text" 
                        value={newCustomerForm.medical_flags || ''}
                        onChange={e => setNewCustomerForm({...newCustomerForm, medical_flags: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral" 
                        placeholder="e.g. Asthma, Knee pain" 
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-slate-700">Dietary Restrictions</label>
                      <input 
                        type="text" 
                        value={newCustomerForm.dietary_restrictions || ''}
                        onChange={e => setNewCustomerForm({...newCustomerForm, dietary_restrictions: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-coral/40 focus:border-coral" 
                        placeholder="e.g. Veg, Jain, No Onion/Garlic" 
                      />
                    </div>
                  </div>
                </div>

                {/* ── Form Actions ── */}
                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
                  <button 
                    type="button" 
                    onClick={closeCustomerModal} 
                    className="px-5 py-2.5 rounded-full border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="px-7 py-2.5 rounded-full bg-obsidian hover:bg-black text-white text-xs font-bold shadow-md active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>{editingCustomer ? 'Update Traveler' : 'Save Traveler'}</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── View Profile Drawer ─────────────────────────────────── */}
      {viewingCustomer && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-end animate-fadeIn">
          <div className="modal-backdrop" onClick={() => setViewingCustomer(null)} />
          <div className="drawer-panel w-full max-w-md h-full flex flex-col bg-white shadow-2xl overflow-hidden">
            
            {/* Header */}
            <div className="relative pt-10 pb-6 px-8 border-b border-slate-100 bg-slate-50/70 overflow-hidden">
              <button 
                onClick={() => setViewingCustomer(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-white text-slate-400 hover:text-slate-700 shadow-xs"
              >
                <X size={18} />
              </button>
              
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-orange-50 border border-orange-200 text-coral flex items-center justify-center font-black text-xl shadow-xs">
                  {getCustomerInitials(viewingCustomer.name) || <User size={24} />}
                </div>
                <div>
                  <h3 className="text-xl font-black text-obsidian tracking-tight">
                    {viewingCustomer.name}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    {getStatusBadge(viewingCustomer.status)}
                    {viewingCustomer.lead_source && (
                      <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                        {viewingCustomer.lead_source}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Scrollable details */}
            <div className="p-6 flex-1 overflow-y-auto space-y-6 custom-scrollbar">
              
              {/* Contact */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Contact Info</span>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs font-semibold text-slate-700">
                  <div className="flex items-center gap-2">
                    <Mail size={14} className="text-slate-400" />
                    <span>{viewingCustomer.email || 'No email registered'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone size={14} className="text-slate-400" />
                    <span>{viewingCustomer.phone || 'No phone registered'}</span>
                  </div>
                </div>
              </div>

              {/* Trip & Finances */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Expedition & Financials</span>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold">Assigned Trip</span>
                    <span className="font-bold text-obsidian">{trips.find(t => t.id === viewingCustomer.interested_trip_id)?.name || 'Undecided'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold">Group Size</span>
                    <span className="font-bold text-obsidian">{viewingCustomer.group_size || 1} Pax</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold">Total Rate</span>
                    <span className="font-extrabold text-obsidian">₹{viewingCustomer.total_amount || 0}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold">Rate Per Person</span>
                    <span className="font-extrabold text-obsidian">
                      {viewingCustomer.amount_paid || viewingCustomer.total_amount
                        ? `₹${Math.round((viewingCustomer.amount_paid || viewingCustomer.total_amount) / (viewingCustomer.group_size || 1))}`
                        : '-'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold">Revenue Collected</span>
                    <span className="font-extrabold text-coral">₹{viewingCustomer.amount_paid || 0}</span>
                  </div>
                  {viewingCustomer.budget && (
                    <div>
                      <span className="text-[10px] text-slate-400 block font-bold">Budget Range</span>
                      <span className="font-semibold text-slate-800">{viewingCustomer.budget}</span>
                    </div>
                  )}

                  {(viewingCustomer.travel_start_date || viewingCustomer.travel_end_date) && (
                    <div className="col-span-2 pt-2 border-t border-slate-200/60 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-slate-400 block font-bold">Start Date</span>
                        <span className="font-semibold text-slate-800">{viewingCustomer.travel_start_date ? new Date(viewingCustomer.travel_start_date).toLocaleDateString() : 'N/A'}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-bold">End Date</span>
                        <span className="font-semibold text-slate-800">{viewingCustomer.travel_end_date ? new Date(viewingCustomer.travel_end_date).toLocaleDateString() : 'N/A'}</span>
                      </div>
                    </div>
                  )}

                  {(viewingCustomer.invoice_number || viewingCustomer.invoice_date || viewingCustomer.invoice_file_url) && (
                    <div className="col-span-2 pt-2 border-t border-slate-200/60 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-slate-400 block font-bold">Invoice</span>
                        <span className="font-semibold text-slate-800">
                          {viewingCustomer.invoice_number || '-'} {viewingCustomer.invoice_date ? `(${new Date(viewingCustomer.invoice_date).toLocaleDateString()})` : ''}
                        </span>
                      </div>
                      {viewingCustomer.invoice_file_url && (
                        <a 
                          href={viewingCustomer.invoice_file_url} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="text-xs font-bold text-coral hover:underline flex items-center gap-1"
                        >
                          <FileText size={13} /> Download
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Health & Safety */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Health & Mountain Readiness</span>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 grid grid-cols-2 gap-3 text-xs">
                  <div className="col-span-2">
                    <span className="text-[10px] text-slate-400 block font-bold">Highest Altitude</span>
                    <span className="font-semibold text-slate-800">{viewingCustomer.highest_altitude_reached || 'Not recorded'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold">Medical Flags</span>
                    <span className="font-semibold text-slate-800">{viewingCustomer.medical_flags || 'None reported'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold">Dietary Restrictions</span>
                    <span className="font-semibold text-slate-800">{viewingCustomer.dietary_restrictions || 'None'}</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Bottom edit trigger */}
            <div className="p-4 border-t border-slate-100 bg-slate-50/80">
              <button 
                onClick={() => {
                  const c = viewingCustomer;
                  setViewingCustomer(null);
                  openEditModal(c);
                }}
                className="w-full py-2.5 rounded-full bg-obsidian hover:bg-black text-white text-xs font-bold transition-all shadow-sm"
              >
                Edit Traveler Profile
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Bulk Action Floating Pill Bar ────────────────────────── */}
      {selectedCustomers.length > 0 && createPortal(
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 animate-fadeIn">
          <div className="bg-obsidian/95 text-white rounded-full px-5 py-2.5 flex items-center gap-5 border border-white/15 backdrop-blur-xl shadow-2xl">
            <div className="flex items-center gap-2 border-r border-white/15 pr-4">
              <span className="w-5 h-5 rounded-full bg-coral text-white flex items-center justify-center text-[10px] font-bold">
                {selectedCustomers.length}
              </span>
              <span className="text-xs font-bold">Selected</span>
            </div>
            
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-white/50 uppercase tracking-wider mr-1">Status:</span>
              <button onClick={() => handleBulkUpdateStatus('Lead')} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 transition-all">Lead</button>
              <button onClick={() => handleBulkUpdateStatus('In Talks')} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 transition-all">In Talks</button>
              <button onClick={() => handleBulkUpdateStatus('Confirmed')} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 transition-all">Confirmed</button>
              <button onClick={() => handleBulkUpdateStatus('Past Traveler')} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 transition-all">Past</button>
            </div>

            <div className="border-l border-white/15 pl-4 flex items-center gap-2">
              <button onClick={handleBulkDelete} className="text-xs font-semibold px-3 py-1 rounded-full bg-red-500/20 text-red-300 hover:bg-red-500/30 transition-all flex items-center gap-1">
                <Trash2 size={12} /> Delete
              </button>
              <button onClick={() => setSelectedCustomers([])} className="p-1 rounded-full hover:bg-white/10 text-white/70" title="Deselect all">
                <X size={14} />
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
