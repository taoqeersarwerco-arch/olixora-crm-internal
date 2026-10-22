import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Search, User, Filter, MoreHorizontal, Check, Clock, X, ArrowRight, Mail, Phone, CheckCircle2, Map, Calendar, IndianRupee, Activity, Upload, Trash2, Download, FileText } from 'lucide-react';
import { getCustomers, getTrips, createBooking, createCustomer, updateCustomer, deleteCustomer, uploadInvoice, deleteInvoiceByUrl } from '../services/api';
import { useDialog } from '../Store';
import InvoiceGenerator from '../components/InvoiceGenerator';

export default function Customer360() {
  const { showAlert, showConfirm } = useDialog();
  const [customers, setCustomers] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  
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
        if (char === '\r' && text[i + 1] === '\n') i++; // Skip \n in \r\n
        currentRow.push(currentCell.trim());
        // Only push row if it contains some data
        if (currentRow.some(cell => cell !== '')) {
            result.push(currentRow);
        }
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += char;
      }
    }
    // Handle the last cell/row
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
      // Strict matching for Amount Paid
      let idxAmountPaid = headers.findIndex(h => h === 'amount paid' || h === '[amount paid]' || h.includes('amount paid') || h.includes('[amount paid]'));
      if (idxAmountPaid === -1) {
        idxAmountPaid = headers.findIndex(h => h.includes('paid') || h.includes('advance') || h.includes('collected') || h.includes('received'));
      }

      // Strict matching for Total Amount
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
            // Avoid timezone shift by adjusting for local offset before converting to ISO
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
          // Check if customer already exists by name (case-insensitive) or email
          const existingCustomer = customers.find(c => 
            (c.email && customerData.email && c.email.toLowerCase() === customerData.email.toLowerCase()) || 
            (c.name && customerData.name && c.name.toLowerCase() === customerData.name.toLowerCase())
          );

          if (existingCustomer) {
            // Update existing customer, keeping their old data but overriding with new CSV data if provided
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
        // Refetch to ensure existing updated customers reflect latest data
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
      setCustomers(customersData);
      setTrips(tripsData);
    } catch (error) {
      console.error("Error fetching data:", error);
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
      setBookingForm({ trip_id: '', payment_status: 'pending', gear_notes: '', total_amount: '', amount_paid: '' });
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
      
      // Upgrade customer status to Confirmed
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

  async function handleCreateCustomer(e) {
    e.preventDefault();
    if (editingCustomer) {
      try {
        let payload = { ...newCustomerForm };
        // Remove system fields to prevent RLS update violations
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
          // If update succeeds and we just uploaded a new invoice, delete the old one if it existed
          if (invoiceFile && editingCustomer.invoice_file_url) {
            await deleteInvoiceByUrl(editingCustomer.invoice_file_url);
          }
          setCustomers(customers.map(c => c.id === updated.id ? updated : c));
          setEditingCustomer(null);
          setIsNewCustomerModalOpen(false);
          setNewCustomerForm(defaultCustomerForm);
          setInvoiceFile(null);
        } catch (dbError) {
          // If DB update fails but we uploaded a file, delete the orphaned file
          if (invoiceFile && payload.invoice_file_url) {
            await deleteInvoiceByUrl(payload.invoice_file_url);
          }
          throw dbError; // throw to outer catch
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
        
        // Auto-create booking if trip is selected and they are booked/confirmed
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
    
    // Safely parse dates to YYYY-MM-DD avoiding timezone shifts for the inputs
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
    switch (status) {
      case 'Past Traveler':
      case 'past_customer':
        return <span className="badge-past"><Check size={12} /> Past</span>;
      case 'Confirmed':
      case 'booked':
        return <span className="badge-booked"><CheckCircle2 size={12} /> Booked</span>;
      default:
        return <span className="badge-lead"><Clock size={12} /> Lead</span>;
    }
  };

  const filteredCustomers = customers.filter(c => {
    const fullName = (c.name || '').toLowerCase();
    const email = (c.email || '').toLowerCase();
    const phone = (c.phone || '').toLowerCase();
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
    link.setAttribute('download', `olixora_customers_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col gap-10 animate-stagger-enter delay-50 pb-20">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-8 border-b border-border">
        <div>
          <span className="eyebrow">CRM Directory</span>
          <h2 className="page-title">Customer <em className="font-normal not-italic text-accent">360</em></h2>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="flex-1 md:flex-none flex items-center gap-3 bg-white px-4 py-2.5 rounded-btn border border-border focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/10 transition-all duration-normal" style={{ boxShadow: 'var(--shadow-sm)' }}>
            <Search size={16} className="text-ink-muted" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customers..." 
              className="bg-transparent border-none outline-none font-sans text-sm text-ink placeholder-ink-muted w-full md:w-48" 
            />
          </div>
          
          <div className="relative hidden sm:block">
            <button 
              onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
              className={`btn-secondary ${statusFilter !== 'All' ? '!bg-accent !text-white !border-accent' : ''}`}
            >
              <Filter size={16} /> {statusFilter !== 'All' ? statusFilter : 'Filter'}
            </button>
            
            {isFilterDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-white border border-border rounded-xl shadow-lg overflow-hidden z-50 animate-stagger-enter">
                {['All', 'Lead', 'In Talks', 'Confirmed', 'Past Traveler'].map(opt => (
                  <button 
                    key={opt}
                    onClick={() => { setStatusFilter(opt); setIsFilterDropdownOpen(false); }}
                    className="w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-surface-alt transition-colors border-b border-border last:border-none flex items-center justify-between text-ink"
                  >
                    {opt}
                    {statusFilter === opt && <Check size={14} className="text-accent" />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={exportToCSV}
              className="btn-ghost shrink-0 hidden sm:flex text-ink-soft !px-3 !py-2"
              title="Export to CSV"
            >
              <Download size={15} /> <span className="hidden lg:inline text-xs font-semibold">Export CSV</span>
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
              className="btn-secondary shrink-0 hidden sm:flex !px-3.5 !py-2 text-xs"
            >
              <Upload size={15} /> <span className="hidden lg:inline">Import CSV</span>
            </button>
            <button 
              onClick={() => setIsInvoiceModalOpen(true)}
              className="btn-secondary shrink-0 !px-3.5 !py-2 text-xs"
            >
              <FileText size={15} /> <span className="hidden sm:inline">Create Invoice</span>
            </button>
            <button 
              onClick={() => setIsNewCustomerModalOpen(true)}
              className="btn-primary shrink-0 !px-4 !py-2 text-xs uppercase tracking-wider"
            >
              <User size={15} /> <span className="hidden sm:inline">New Customer</span>
            </button>
          </div>
        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* KPI Column */}
        <div className="lg:col-span-1 flex flex-col gap-5">
          <div className="card-interactive p-6 animate-stagger-enter delay-100 flex flex-col justify-between min-h-[130px]">
            <div>
              <h3 className="kpi-label">Total Audience</h3>
              <div className="kpi-value">{customers.length}</div>
            </div>
            <div className="kpi-meta text-emerald-600 font-semibold">+12% this month</div>
          </div>
          
          <div className="card-interactive p-6 animate-stagger-enter delay-150 flex flex-col justify-between min-h-[130px]">
            <div>
              <h3 className="kpi-label">Active Leads</h3>
              <div className="kpi-value">
                {customers.filter(c => c.status === 'lead' || c.status === 'Lead').length}
              </div>
            </div>
            <div className="kpi-meta text-amber-600 font-semibold">Requires follow-up</div>
          </div>
        </div>

        {/* Data Table */}
        <div className="lg:col-span-3 overflow-hidden">
          <div className="minimal-card overflow-auto max-h-[70vh] animate-stagger-enter delay-100">
            {loading ? (
              <div className="p-12 text-center text-ink-muted text-sm">Loading database...</div>
            ) : filteredCustomers.length === 0 ? (
              <div className="p-12 text-center text-ink-muted text-sm">No customers match your search/filter criteria.</div>
            ) : (
              
              <>
              <div className="hidden md:block">
                <table className="w-full min-w-max text-left border-collapse">
                <thead className="sticky top-0 z-10 bg-[#F7F5F0] shadow-sm">
                  <tr className="table-header">
                    <th className="w-12 text-center pl-6">
                      <input 
                        type="checkbox" 
                        className="rounded border-border text-accent focus:ring-accent cursor-pointer"
                        checked={selectedCustomers.length > 0 && selectedCustomers.length === filteredCustomers.length}
                        onChange={toggleSelectAll}
                      />
                    </th>
                    <th className="whitespace-nowrap">Client</th>
                    <th>Contact</th>
                    <th>Status</th>
                    <th>Trek/Trip</th>
                    <th>Revenue</th>
                    <th className="text-right w-40 min-w-[160px] pr-6">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((customer) => (
                    <tr key={customer.id} className={`table-row group ${selectedCustomers.includes(customer.id) ? 'bg-accent/5' : ''}`}>
                      <td className="w-12 text-center pl-6">
                        <input 
                          type="checkbox" 
                          className="rounded border-border text-accent focus:ring-accent cursor-pointer"
                          checked={selectedCustomers.includes(customer.id)}
                          onChange={() => toggleSelectCustomer(customer.id)}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </td>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-accent-soft border border-accent/10 flex items-center justify-center shrink-0">
                            <User size={16} className="text-accent" />
                          </div>
                          <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-2 font-semibold text-ink whitespace-nowrap">
                              {customer.name}
                              {customer.group_size && parseInt(customer.group_size) > 1 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-accent/10 text-accent text-[10px] font-bold">
                                  +{parseInt(customer.group_size) - 1} Pax
                                </span>
                              )}
                            </div>
                            {(customer.invoice_number || customer.invoice_date) && (
                              <div className="flex items-center gap-1.5 text-xs text-ink-muted mt-0.5">
                                {customer.invoice_file_url ? (
                                  <a href={customer.invoice_file_url} target="_blank" rel="noreferrer" className="text-accent hover:underline flex items-center gap-1">
                                    <FileText size={12} /> {customer.invoice_number || 'INV'}
                                  </a>
                                ) : (
                                  <span className="flex items-center gap-1"><FileText size={12} /> {customer.invoice_number || 'INV'}</span>
                                )}
                                {customer.invoice_date && <span>| {new Date(customer.invoice_date).toLocaleDateString()}</span>}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="text-sm text-ink-soft mb-0.5">{customer.email}</div>
                        <div className="text-xs text-ink-muted">{customer.phone || 'No phone'}</div>
                      </td>
                      <td>
                        {getStatusBadge(customer.status)}
                      </td>
                      <td>
                        <span className="text-sm font-medium text-ink-soft whitespace-nowrap">
                          {trips.find(t => t.id === customer.interested_trip_id)?.name || '-'}
                        </span>
                      </td>
                      <td>
                        {customer.amount_paid || customer.total_amount ? (
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold text-ink whitespace-nowrap">
                              ₹{customer.amount_paid || customer.total_amount}
                            </span>
                            <span className="text-xs text-ink-muted whitespace-nowrap">
                              Rate: ₹{Math.round((customer.amount_paid || customer.total_amount) / (customer.group_size || 1))} pp
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm text-ink-muted">-</span>
                        )}
                      </td>
                      <td className="text-right pr-6">
                        <div className="flex items-center justify-end gap-2">
                          {(customer.status === 'Confirmed' || customer.status === 'booked' || customer.status === 'Past Traveler' || customer.status === 'past_customer') ? (
                            <button 
                              onClick={() => setViewingCustomer(customer)}
                              className="btn-ghost !py-2 !px-4 !text-xs text-ink-soft border border-border whitespace-nowrap"
                            >
                              View Profile
                            </button>
                          ) : (
                            <button 
                              onClick={() => openAssignDrawer(customer)}
                              className="btn-secondary !py-2 !px-4 !text-xs whitespace-nowrap"
                            >
                              Assign Trip
                            </button>
                          )}
                          <div className="relative">
                            <button 
                              onClick={(e) => { e.stopPropagation(); setActiveDropdown(activeDropdown === customer.id ? null : customer.id); }}
                              className="btn-ghost !p-2 !rounded-btn"
                            >
                              <MoreHorizontal size={16} />
                            </button>
                            {activeDropdown === customer.id && (
                              <div className="dropdown-menu">
                                <button className="dropdown-item" onClick={() => { setViewingCustomer(customer); setActiveDropdown(null); }}>View Profile</button>
                                <button className="dropdown-item" onClick={() => openEditModal(customer)}>Edit Customer</button>
                                <div className="w-full h-px bg-border my-1" />
                                <button className="dropdown-item-danger" onClick={() => { handleDeleteCustomer(customer.id); setActiveDropdown(null); }}>Delete Customer</button>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>

              <div className="md:hidden flex flex-col gap-4 p-4">
                {filteredCustomers.map((customer) => (
                  <div key={customer.id} onClick={() => setViewingCustomer(customer)} className="card-shell p-4 flex flex-col gap-3 relative cursor-pointer">
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-accent-soft border border-accent/10 flex items-center justify-center shrink-0">
                          <User size={18} className="text-accent" />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-bold text-ink text-base">{customer.name}</span>
                          <span className="text-xs text-ink-muted">{customer.phone || 'No phone'}</span>
                        </div>
                      </div>
                      <div onClick={e => e.stopPropagation()}>{getStatusBadge(customer.status)}</div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <div className="flex flex-col">
                        <span className="text-[10px] text-ink-muted uppercase tracking-wider font-semibold">Trip</span>
                        <span className="text-sm text-ink font-medium">{trips.find(t => t.id === customer.interested_trip_id)?.name || '-'}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] text-ink-muted uppercase tracking-wider font-semibold">Revenue</span>
                        <span className="text-sm text-ink font-medium">{customer.amount_paid || customer.total_amount ? `₹${customer.amount_paid || customer.total_amount}` : '-'}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-2 pt-3 border-t border-border/50" onClick={e => e.stopPropagation()}>
                      {(customer.status === 'Confirmed' || customer.status === 'booked' || customer.status === 'Past Traveler' || customer.status === 'past_customer') ? (
                        <button 
                          onClick={() => setViewingCustomer(customer)}
                          className="btn-ghost !py-1.5 !px-3 !text-xs text-ink-soft border border-border"
                        >
                          View Profile
                        </button>
                      ) : (
                        <button 
                          onClick={() => openAssignDrawer(customer)}
                          className="btn-secondary !py-1.5 !px-3 !text-xs"
                        >
                          Assign Trip
                        </button>
                      )}
                      
                      <div className="relative">
                        <button 
                          onClick={(e) => { e.stopPropagation(); setActiveDropdown(activeDropdown === customer.id ? null : customer.id); }}
                          className="p-2 text-ink-soft hover:bg-surface-alt rounded-full"
                        >
                          <MoreHorizontal size={18} />
                        </button>
                        {activeDropdown === customer.id && (
                          <div className="dropdown-menu right-0 bottom-full mb-2">
                            <button className="dropdown-item" onClick={() => { setViewingCustomer(customer); setActiveDropdown(null); }}>View Profile</button>
                            <button className="dropdown-item" onClick={() => { openEditModal(customer); setActiveDropdown(null); }}>Edit Customer</button>
                            <div className="w-full h-px bg-border my-1" />
                            <button className="dropdown-item-danger" onClick={() => { handleDeleteCustomer(customer.id); setActiveDropdown(null); }}>Delete Customer</button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              </>

            )}
          </div>
        </div>

      </div>

      <InvoiceGenerator 
        isOpen={isInvoiceModalOpen} 
        onClose={() => setIsInvoiceModalOpen(false)} 
        customers={customers} 
        trips={trips} 
      />

      {/* ─── Assign Trip Modal ─────────────────────────── */}
      {isDrawerOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8">
          <div className="modal-backdrop" onClick={closeDrawer} />
          
          <div className="modal-panel w-full max-w-4xl max-h-[90vh] flex flex-col md:flex-row">
            {/* Left Column */}
            <div className="w-full md:w-5/12 p-8 md:p-10 flex flex-col justify-between border-b md:border-b-0 md:border-r border-border bg-surface-alt shrink-0">
              <div>
                <h2 className="page-title mb-4">Assign Trip</h2>
                <p className="text-ink-soft leading-relaxed text-sm">
                  Book an expedition for the selected customer. Specify their payment status and any special gear requirements.
                </p>
              </div>
              
              <div className="hidden md:flex flex-col gap-6 mt-12">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-accent-soft border border-accent/10 flex items-center justify-center shrink-0">
                    <User size={18} className="text-accent" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-ink text-sm">Customer Details</h4>
                    <p className="text-xs text-ink-soft mt-0.5">{selectedCustomer?.name}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="w-full md:w-7/12 p-6 md:p-10 bg-white relative overflow-y-auto">
              <button 
                onClick={closeDrawer}
                className="absolute top-4 right-4 btn-ghost !p-2 !rounded-full z-10"
              >
                <X size={18} />
              </button>

              <div className="bg-surface-alt rounded-[20px] p-6 md:p-8 border border-border">
                <form id="assign-form" onSubmit={handleAssignTrip} className="flex flex-col gap-5">
                  
                  <div className="flex flex-col gap-2">
                    <label className="input-label">Select Expedition</label>
                    <div className="relative">
                      <select 
                        required
                        value={bookingForm.trip_id}
                        onChange={e => setBookingForm({...bookingForm, trip_id: e.target.value})}
                        className="input-field appearance-none cursor-pointer"
                      >
                        <option value="" disabled>Choose a destination...</option>
                        {trips.map(t => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-ink-muted">
                        <ArrowRight size={16} />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="input-label">Payment Status</label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className={`cursor-pointer px-4 py-3 border rounded-btn text-center text-sm font-semibold transition-all duration-normal ease-spring active:scale-[0.97] ${bookingForm.payment_status === 'pending' ? 'bg-accent text-white border-accent shadow-btn' : 'bg-white border-border text-ink-soft hover:border-border-hover'}`}>
                        <input type="radio" className="hidden" name="payment_status" value="pending" checked={bookingForm.payment_status === 'pending'} onChange={e => setBookingForm({...bookingForm, payment_status: e.target.value})} />
                        Pending
                      </label>
                      <label className={`cursor-pointer px-4 py-3 border rounded-btn text-center text-sm font-semibold transition-all duration-normal ease-spring active:scale-[0.97] ${bookingForm.payment_status === 'paid' ? 'bg-accent text-white border-accent shadow-btn' : 'bg-white border-border text-ink-soft hover:border-border-hover'}`}>
                        <input type="radio" className="hidden" name="payment_status" value="paid" checked={bookingForm.payment_status === 'paid'} onChange={e => setBookingForm({...bookingForm, payment_status: e.target.value})} />
                        Paid
                      </label>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="input-label">No. of Travelers</label>
                    <div className="relative">
                      <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
                      <input 
                        type="number"
                        min="1"
                        value={bookingForm.group_size}
                        onChange={e => setBookingForm({...bookingForm, group_size: e.target.value})}
                        className="input-field pl-10"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="input-label">Total Trip Rate</label>
                      <div className="relative">
                        <IndianRupee size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
                        <input 
                          type="number"
                          placeholder="0.00"
                          value={bookingForm.total_amount}
                          onChange={e => setBookingForm({...bookingForm, total_amount: e.target.value})}
                          className="input-field pl-10"
                        />
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="input-label">Amount Paid</label>
                      <div className="relative">
                        <IndianRupee size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
                        <input 
                          type="number"
                          placeholder="0.00"
                          value={bookingForm.amount_paid}
                          onChange={e => setBookingForm({...bookingForm, amount_paid: e.target.value})}
                          className="input-field pl-10"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="input-label">Gear Requirements (Optional)</label>
                    <textarea 
                      rows="3"
                      value={bookingForm.gear_notes}
                      onChange={e => setBookingForm({...bookingForm, gear_notes: e.target.value})}
                      className="input-field resize-none"
                      placeholder="e.g. Size L Jacket, Trekking Poles"
                    />
                  </div>

                </form>
              </div>

              <div className="mt-8 flex justify-end gap-3">
                <button type="button" onClick={closeDrawer} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" form="assign-form" className="btn-primary">
                  Confirm Booking
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ─── Add/Edit Customer Modal ──────────────────── */}
      {isNewCustomerModalOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8">
          <div className="modal-backdrop" onClick={closeCustomerModal} />
          
          <div className="modal-panel w-full max-w-5xl max-h-[90vh] flex flex-col md:flex-row">
            {/* Left Column (Editorial Image) */}
            <div className="w-full md:w-5/12 relative overflow-hidden flex flex-col justify-between p-8 md:p-10 shrink-0 border-b md:border-b-0 md:border-r border-border min-h-[300px]">
              {/* Background Image & Gradient */}
              <img src="/customer_cover.jpg" alt="Customer Profile" className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/40 to-ink/20 mix-blend-multiply" />
              <div className="absolute inset-0 bg-ink/30" />
              
              <div className="relative z-10">
                <span className="text-[10px] font-bold tracking-[0.15em] uppercase text-white/80 mb-3 block">Traveler Profile</span>
                <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-white leading-tight mb-4">{editingCustomer ? 'Edit customer' : 'Add a new customer'}</h2>
                <p className="text-white/80 leading-relaxed text-sm">
                  Fill out the details to {editingCustomer ? 'update the' : 'add a new'} traveler in the CRM.
                </p>
              </div>

              <div className="relative z-10 hidden md:flex flex-col gap-6 mt-12">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur border border-white/20 flex items-center justify-center shrink-0">
                    <User size={18} className="text-white" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-white text-sm">Personal Details</h4>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur border border-white/20 flex items-center justify-center shrink-0">
                    <CheckCircle2 size={18} className="text-white" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-white text-sm">Status Tracking</h4>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur border border-white/20 flex items-center justify-center shrink-0">
                    <Map size={18} className="text-white" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-white text-sm">Trip History</h4>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="w-full md:w-7/12 p-6 md:p-10 bg-white relative overflow-y-auto custom-scrollbar">
              <button 
                onClick={closeCustomerModal}
                className="absolute top-4 right-4 btn-ghost !p-2 !rounded-full z-10"
              >
                <X size={18} />
              </button>

              <div className="bg-surface-alt rounded-[20px] p-6 md:p-8 border border-border">
                <form id="create-customer-form" onSubmit={handleCreateCustomer} className="flex flex-col gap-8">
                  
                  {/* Basic Details Section */}
                  <div className="flex flex-col gap-5">
                    <h3 className="text-sm font-bold text-ink uppercase tracking-wider mb-2 flex items-center gap-2">
                      <User size={16} className="text-accent" /> Basic Info
                    </h3>
                    
                    <div className="grid grid-cols-1 gap-3">
                      <div className="flex flex-col gap-2">
                        <label className="input-label">Name</label>
                        <input 
                          type="text" required 
                          value={newCustomerForm.name}
                          onChange={e => setNewCustomerForm({...newCustomerForm, name: e.target.value})}
                          className="input-field"
                          placeholder="Enter Full Name"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-2">
                        <label className="input-label">Email Address</label>
                        <input 
                          type="email" required 
                          value={newCustomerForm.email}
                          onChange={e => setNewCustomerForm({...newCustomerForm, email: e.target.value})}
                          className="input-field"
                          placeholder="Enter Email Address"
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="input-label">Phone Number</label>
                        <input 
                          type="tel" 
                          value={newCustomerForm.phone}
                          onChange={e => setNewCustomerForm({...newCustomerForm, phone: e.target.value})}
                          className="input-field"
                          placeholder="+91 98765 43210"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 mt-2">
                      <label className="input-label">Status</label>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        {['Lead', 'In Talks', 'Confirmed', 'Past Traveler'].map(statusOption => (
                          <label 
                            key={statusOption}
                            className={`cursor-pointer px-2 py-3 rounded-btn flex flex-col items-center justify-center gap-1.5 text-center text-xs font-semibold transition-all duration-fast ease-spring active:scale-[0.97] ${
                              newCustomerForm.status === statusOption 
                                ? 'bg-accent text-white' 
                                : 'bg-white text-ink-soft border border-border hover:border-border-hover'
                            }`}
                            style={newCustomerForm.status === statusOption ? { boxShadow: '0 2px 8px rgba(37,99,235,0.25)' } : { boxShadow: 'var(--shadow-sm)' }}
                          >
                            <input type="radio" className="hidden" name="customer_status" value={statusOption} checked={newCustomerForm.status === statusOption} onChange={e => setNewCustomerForm({...newCustomerForm, status: e.target.value})} />
                            {statusOption === 'Lead' && <User size={16} className={newCustomerForm.status === 'Lead' ? 'text-white' : 'text-ink-muted'} />}
                            {statusOption === 'In Talks' && <Mail size={16} className={newCustomerForm.status === 'In Talks' ? 'text-white' : 'text-ink-muted'} />}
                            {statusOption === 'Confirmed' && <CheckCircle2 size={16} className={newCustomerForm.status === 'Confirmed' ? 'text-white' : 'text-ink-muted'} />}
                            {statusOption === 'Past Traveler' && <Check size={16} className={newCustomerForm.status === 'Past Traveler' ? 'text-white' : 'text-ink-muted'} />}
                            <span>{statusOption}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Divider */}
                  <hr className="border-border border-dashed" />

                  {/* Travel Requirements Section */}
                  <div className="flex flex-col gap-5">
                    <h3 className="text-sm font-bold text-ink uppercase tracking-wider flex items-center gap-2">
                      <Map size={16} className="text-accent" /> Travel Requirements
                    </h3>

                    <div className="flex flex-col gap-2">
                      <label className="input-label">Trip Interest / Booking</label>
                      <div className="relative">
                        <select 
                          value={newCustomerForm.interested_trip_id}
                          onChange={e => setNewCustomerForm({...newCustomerForm, interested_trip_id: e.target.value})}
                          className="input-field appearance-none cursor-pointer"
                        >
                          <option value="">None / Undecided</option>
                          {trips.map(t => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-ink-muted">
                          <ArrowRight size={16} />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="input-label">No. of Travelers (Group Size)</label>
                      <div className="relative">
                        <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
                        <input 
                          type="number"
                          min="1"
                          value={newCustomerForm.group_size}
                          onChange={e => setNewCustomerForm({...newCustomerForm, group_size: e.target.value})}
                          className="input-field pl-10"
                        />
                      </div>
                    </div>

                    {newCustomerForm.interested_trip_id && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-1 animate-stagger-enter">
                        <div className="flex flex-col gap-2">
                          <label className="input-label">Total Trip Rate</label>
                          <div className="relative">
                            <IndianRupee size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
                            <input 
                              type="number"
                              placeholder="0.00"
                              value={newCustomerForm.total_amount}
                              onChange={e => setNewCustomerForm({...newCustomerForm, total_amount: e.target.value})}
                              className="input-field pl-10"
                            />
                          </div>
                        </div>
                        
                        {(newCustomerForm.status === 'Past Traveler' || newCustomerForm.status === 'past_customer' || newCustomerForm.amount_paid) && (
                          <div className="flex flex-col gap-2 animate-stagger-enter delay-75">
                            <label className="input-label text-accent">Revenue Collected (Amount Paid)</label>
                            <div className="relative">
                              <IndianRupee size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-accent" />
                              <input 
                                type="number"
                                placeholder="0.00"
                                value={newCustomerForm.amount_paid}
                                onChange={e => setNewCustomerForm({...newCustomerForm, amount_paid: e.target.value})}
                                className="input-field pl-10 border-accent focus:ring-accent/10 transition-colors bg-accent/5"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-2">
                        <label className="input-label">Travel Start Date</label>
                        <input 
                          type="date" 
                          value={newCustomerForm.travel_start_date}
                          onChange={e => setNewCustomerForm({...newCustomerForm, travel_start_date: e.target.value})}
                          className="input-field"
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="input-label">Travel End Date</label>
                        <input 
                          type="date" 
                          value={newCustomerForm.travel_end_date}
                          onChange={e => setNewCustomerForm({...newCustomerForm, travel_end_date: e.target.value})}
                          className="input-field"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Invoice Details */}
                  {(newCustomerForm.status === 'Confirmed' || newCustomerForm.status === 'booked' || newCustomerForm.status === 'Past Traveler' || newCustomerForm.status === 'past_customer') && (
                    <div className="flex flex-col gap-5 pt-4 animate-stagger-enter delay-100">
                      <h3 className="text-sm font-bold text-ink uppercase tracking-wider flex items-center gap-2">
                        <FileText size={16} className="text-accent" /> Invoice Details
                      </h3>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="flex flex-col gap-2">
                          <label className="input-label">Invoice Number</label>
                          <input 
                            type="text" 
                            value={newCustomerForm.invoice_number}
                            onChange={e => setNewCustomerForm({...newCustomerForm, invoice_number: e.target.value})}
                            className="input-field"
                            placeholder="e.g. INV-2026-001"
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="input-label">Invoice Date</label>
                          <input 
                            type="date" 
                            value={newCustomerForm.invoice_date}
                            onChange={e => setNewCustomerForm({...newCustomerForm, invoice_date: e.target.value})}
                            className="input-field"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        <label className="input-label">Upload Invoice (PDF)</label>
                        <div className="flex items-center gap-3">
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
                            className="btn-secondary !py-2 shrink-0"
                          >
                            <Upload size={14} /> {invoiceFile ? 'Change File' : 'Choose File'}
                          </button>
                          <span className="text-sm text-ink-soft truncate">
                            {invoiceFile ? invoiceFile.name : (newCustomerForm.invoice_file_url ? 'Existing file uploaded' : 'No file chosen')}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <hr className="border-border border-dashed mt-4" />

                  {/* CRM & Profile Details */}
                  <div className="flex flex-col gap-5">
                    <h3 className="text-sm font-bold text-ink uppercase tracking-wider flex items-center gap-2">
                      <Activity size={16} className="text-accent" /> Adventure Profile
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-2">
                        <label className="input-label">Lead Source</label>
                        <select 
                          value={newCustomerForm.lead_source}
                          onChange={e => setNewCustomerForm({...newCustomerForm, lead_source: e.target.value})}
                          className="input-field appearance-none"
                        >
                          <option value="WhatsApp">WhatsApp</option>
                          <option value="Organic Search">Organic Search</option>
                          <option value="Instagram">Instagram</option>
                          <option value="Word of Mouth">Word of Mouth</option>
                          <option value="Paid Ad">Paid Ad</option>
                          <option value="Direct Inquiry">Direct Inquiry</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="input-label">Budget Range</label>
                        <input 
                          type="text" 
                          value={newCustomerForm.budget}
                          onChange={e => setNewCustomerForm({...newCustomerForm, budget: e.target.value})}
                          className="input-field"
                          placeholder="e.g. ₹50k - ₹1L"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="input-label">Highest Altitude Reached</label>
                      <input 
                        type="text" 
                        value={newCustomerForm.highest_altitude_reached}
                        onChange={e => setNewCustomerForm({...newCustomerForm, highest_altitude_reached: e.target.value})}
                        className="input-field"
                        placeholder="e.g. 12,500 ft (Kedarkantha)"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-2">
                        <label className="input-label">Medical Flags</label>
                        <input 
                          type="text" 
                          value={newCustomerForm.medical_flags}
                          onChange={e => setNewCustomerForm({...newCustomerForm, medical_flags: e.target.value})}
                          className="input-field"
                          placeholder="e.g. Asthma, Knee pain"
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="input-label">Dietary Restrictions</label>
                        <input 
                          type="text" 
                          value={newCustomerForm.dietary_restrictions}
                          onChange={e => setNewCustomerForm({...newCustomerForm, dietary_restrictions: e.target.value})}
                          className="input-field"
                          placeholder="e.g. Veg, Jain, No Onion/Garlic"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 mt-2 border-t border-border">
                    <button type="submit" form="create-customer-form" className="btn-primary w-full justify-center">
                      {editingCustomer ? 'Update Customer' : 'Save Customer'} <ArrowRight size={16} />
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ─── View Profile Drawer ──────────────────────── */}
      {viewingCustomer && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-end">
          <div className="modal-backdrop" onClick={() => setViewingCustomer(null)} />
          <div className="drawer-panel w-full max-w-md h-full flex flex-col">
            
            {/* Premium Header */}
            <div className="relative pt-12 pb-6 px-8 border-b border-border bg-surface-alt overflow-hidden">
              {/* Background accent glow */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-accent/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
              
              <button 
                onClick={() => setViewingCustomer(null)}
                className="absolute top-4 right-4 btn-ghost !p-2 !rounded-full z-10 bg-white/50 backdrop-blur"
              >
                <X size={18} />
              </button>
              
              <div className="relative z-10 flex flex-col items-start gap-4">
                <div className="w-20 h-20 rounded-full bg-white border border-border flex items-center justify-center shadow-sm">
                  <User size={36} className="text-accent" />
                </div>
                <div>
                  <h3 className="text-3xl font-bold text-ink tracking-tight mb-2">
                    {viewingCustomer.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    {getStatusBadge(viewingCustomer.status)}
                    {viewingCustomer.lead_source && (
                      <span className="text-xs font-semibold text-ink-soft bg-white border border-border px-2 py-1 rounded-full shadow-sm">
                        Via {viewingCustomer.lead_source}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-8 flex-1 overflow-y-auto space-y-8 bg-white custom-scrollbar">
              
              {/* Contact Info */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-ink-soft uppercase tracking-wider flex items-center gap-2">
                  <User size={14} /> Contact Details
                </h4>
                <div className="bg-surface-alt rounded-2xl p-5 border border-border/60 flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <Mail size={16} className="text-ink-muted" />
                    <span className="text-sm font-medium text-ink">{viewingCustomer.email || 'N/A'}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone size={16} className="text-ink-muted" />
                    <span className="text-sm font-medium text-ink">{viewingCustomer.phone || 'N/A'}</span>
                  </div>
                </div>
              </div>
              
              {/* Travel Requirements */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-ink-soft uppercase tracking-wider flex items-center gap-2">
                  <Map size={14} /> Travel Profile
                </h4>
                <div className="bg-surface-alt rounded-2xl p-5 border border-border/60 flex flex-col gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold text-ink-muted uppercase">Interested Expedition</span>
                    <span className="text-sm font-medium text-ink">
                      {trips.find(t => t.id === viewingCustomer.interested_trip_id)?.name || 'Undecided'}
                    </span>
                  </div>
                  
                  {(viewingCustomer.travel_start_date || viewingCustomer.travel_end_date) && (
                    <div className="flex gap-6 pt-2">
                      <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-semibold text-ink-muted uppercase">Start Date</span>
                        <span className="text-sm font-medium text-ink">{viewingCustomer.travel_start_date ? new Date(viewingCustomer.travel_start_date).toLocaleDateString() : 'N/A'}</span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-semibold text-ink-muted uppercase">End Date</span>
                        <span className="text-sm font-medium text-ink">{viewingCustomer.travel_end_date ? new Date(viewingCustomer.travel_end_date).toLocaleDateString() : 'N/A'}</span>
                      </div>
                    </div>
                  )}

                  {viewingCustomer.budget && (
                    <div className="flex flex-col gap-1 pt-2">
                      <span className="text-[11px] font-semibold text-ink-muted uppercase">Budget Range</span>
                      <span className="text-sm font-medium text-ink">{viewingCustomer.budget}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Financial Details */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-ink-soft uppercase tracking-wider flex items-center gap-2">
                  <IndianRupee size={14} /> Financial Details
                </h4>
                <div className="bg-surface-alt rounded-2xl p-5 border border-border/60 grid grid-cols-2 gap-y-4 gap-x-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold text-ink-muted uppercase">Total Trip Rate</span>
                    <span className="text-sm font-medium text-ink">{viewingCustomer.total_amount ? `₹${viewingCustomer.total_amount}` : '-'}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold text-ink-muted uppercase">Rate Per Person</span>
                    <span className="text-sm font-medium text-ink">
                      {viewingCustomer.amount_paid || viewingCustomer.total_amount 
                        ? `₹${Math.round((viewingCustomer.amount_paid || viewingCustomer.total_amount) / (viewingCustomer.group_size || 1))}` 
                        : '-'}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold text-ink-muted uppercase">Revenue Collected</span>
                    <span className="text-sm font-medium text-accent font-bold">{viewingCustomer.amount_paid ? `₹${viewingCustomer.amount_paid}` : '-'}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold text-ink-muted uppercase">Group Size</span>
                    <span className="text-sm font-medium text-ink">{viewingCustomer.group_size || 1} Pax</span>
                  </div>
                  {(viewingCustomer.invoice_number || viewingCustomer.invoice_date) && (
                    <>
                      <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-semibold text-ink-muted uppercase">Invoice</span>
                        <span className="text-sm font-medium text-ink">{viewingCustomer.invoice_number || '-'} {viewingCustomer.invoice_date ? `(${new Date(viewingCustomer.invoice_date).toLocaleDateString()})` : ''}</span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-semibold text-ink-muted uppercase">Document</span>
                        {viewingCustomer.invoice_file_url ? (
                          <a href={viewingCustomer.invoice_file_url} target="_blank" rel="noreferrer" className="text-sm font-medium text-accent hover:underline flex items-center gap-1">
                            <FileText size={14} /> Download
                          </a>
                        ) : (
                          <span className="text-sm font-medium text-ink-muted">-</span>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Adventure Details */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-ink-soft uppercase tracking-wider flex items-center gap-2">
                  <Activity size={14} /> Health & Safety
                </h4>
                <div className="bg-surface-alt rounded-2xl p-5 border border-border/60 grid grid-cols-2 gap-y-4 gap-x-4">
                  <div className="flex flex-col gap-1 col-span-2">
                    <span className="text-[11px] font-semibold text-ink-muted uppercase">Highest Altitude</span>
                    <span className="text-sm font-medium text-ink">{viewingCustomer.highest_altitude_reached || 'Not recorded'}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold text-ink-muted uppercase">Medical Flags</span>
                    <span className="text-sm font-medium text-ink">{viewingCustomer.medical_flags || 'None'}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold text-ink-muted uppercase">Dietary</span>
                    <span className="text-sm font-medium text-ink">{viewingCustomer.dietary_restrictions || 'None'}</span>
                  </div>
                </div>
              </div>

            </div>
            
            <div className="p-6 border-t border-border bg-surface-alt">
              <button 
                onClick={() => {
                  const c = viewingCustomer;
                  setViewingCustomer(null);
                  openEditModal(c);
                }}
                className="btn-primary w-full justify-center shadow-btn"
              >
                Edit Profile
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ─── Bulk Action Floating Bar ──────────────────────── */}
      {selectedCustomers.length > 0 && createPortal(
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 floating-dock">
          <div className="bg-ink/95 text-white rounded-full px-5 py-2.5 flex items-center gap-5 border border-white/15 backdrop-blur-xl shadow-floating">
            <div className="flex items-center gap-2.5 border-r border-white/15 pr-5">
              <span className="w-5 h-5 rounded-full bg-accent text-white flex items-center justify-center text-[11px] font-bold shadow-sm">
                {selectedCustomers.length}
              </span>
              <span className="text-xs font-semibold tracking-wide uppercase text-white/90">Selected</span>
            </div>
            
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-white/50 uppercase tracking-widest mr-1 font-bold">Status:</span>
              <button onClick={() => handleBulkUpdateStatus('Lead')} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition-all">Lead</button>
              <button onClick={() => handleBulkUpdateStatus('In Talks')} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition-all">In Talks</button>
              <button onClick={() => handleBulkUpdateStatus('Confirmed')} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition-all">Confirmed</button>
              <button onClick={() => handleBulkUpdateStatus('Past Traveler')} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition-all">Past</button>
            </div>

            <div className="border-l border-white/15 pl-4 flex items-center gap-2">
              <button onClick={handleBulkDelete} className="text-xs font-semibold px-3 py-1 rounded-full bg-red-500/20 text-red-300 hover:bg-red-500/30 hover:text-white active:scale-95 transition-all flex items-center gap-1.5">
                <Trash2 size={13} /> Delete
              </button>
              <button onClick={() => setSelectedCustomers([])} className="p-1 rounded-full text-white/60 hover:text-white hover:bg-white/10 active:scale-90 transition-all" title="Deselect all">
                <X size={15} />
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
