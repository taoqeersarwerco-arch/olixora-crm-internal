/**
 * OlixoraCRM Enterprise Export Engine (Client-Side CSV Service)
 * 
 * Provides RFC 4180-compliant CSV generation with:
 * - Full UTF-8 BOM (\uFEFF) for zero-corruption imports in MS Excel, Google Sheets, & Apple Numbers
 * - Formula injection prevention (prepends ' to leading =, +, -, @)
 * - Safe delimiter and newline escaping
 * - 100% client-side execution with ZERO modifications required on the backend
 */

import { getTravelerInvoiceSettings } from './invoiceService';

/**
 * Escapes an individual cell value for safe RFC 4180 CSV compliance
 */
export function formatCsvCell(val) {
  if (val === null || val === undefined) return '';

  let str = String(val).trim();

  // Guard against CSV/Excel Formula Injection attacks
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  // If the string contains comma, double-quote, carriage return, or newline, wrap in quotes
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

/**
 * Encodes CSV string with UTF-8 BOM and triggers browser download
 */
export function triggerCsvDownload(filename, csvContent) {
  const bom = '\uFEFF';
  const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/**
 * Formats a date string safely into YYYY-MM-DD with customizable fallback
 */
function formatDate(dateVal, fallback = '') {
  if (!dateVal) return fallback;
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return String(dateVal);
    return d.toISOString().split('T')[0];
  } catch {
    return String(dateVal);
  }
}

/**
 * EXPORT 1: Full Customer Directory (.csv)
 * Generates an exhaustive sheet mapping all 30+ data fields entered into the CRM
 */
export function exportCustomersToCsv(customers = [], trips = [], options = {}) {
  const { 
    directoryScope = 'directory', 
    filename = null 
  } = options;

  const tripMap = new Map();
  trips.forEach(t => {
    if (t?.id) tripMap.set(String(t.id), t);
  });

  const headers = [
    'Traveler ID',
    'Full Name',
    'Email Address',
    'Phone / WhatsApp',
    'Pax / Group Size',
    'Directory Status',
    'Lead Source',
    'Registration Date',
    'Assigned Experience',
    'Trip Category',
    'Base Transit Hub',
    'Travel Start Date',
    'Travel End Date',
    'Schedule Status',
    'Pickup / Boarding Point',
    'Booking Type',
    'Course Tier',
    'Package Description',
    'Gross Invoiced Amount (₹)',
    'Discount Applied (₹)',
    'Net Payable Amount (₹)',
    'Amount Collected (₹)',
    'Balance Due (₹)',
    'Settlement Status',
    'Invoice Number',
    'Invoice Date',
    'Invoice Document URL',
    'Highest Altitude Reached',
    'Medical Flags / Conditions',
    'Dietary Restrictions',
    'Internal Operational Notes'
  ];

  const rows = customers.map(cust => {
    const trip = cust.interested_trip_id ? tripMap.get(String(cust.interested_trip_id)) : null;
    const customSettings = getTravelerInvoiceSettings(cust.id) || {};

    const gross = !isNaN(parseFloat(cust.total_amount)) ? parseFloat(cust.total_amount) : 0;
    const discount = !isNaN(parseFloat(cust.discount)) 
      ? parseFloat(cust.discount) 
      : (!isNaN(parseFloat(cust.budget)) ? parseFloat(cust.budget) : 0);
    const net = Math.max(0, gross - discount);

    let collected = 0;
    if (cust.status === 'Past Traveler') {
      collected = net;
    } else {
      collected = !isNaN(parseFloat(cust.amount_paid)) ? parseFloat(cust.amount_paid) : 0;
    }
    const balanceDue = Math.max(0, net - collected);

    let settlementStatus = 'Pending Settlement';
    if (cust.status === 'Past Traveler' || (collected >= net && net > 0)) {
      settlementStatus = 'Settled (Paid in full)';
    } else if (collected > 0) {
      settlementStatus = `Partially Paid (₹${balanceDue.toLocaleString('en-IN')} Due)`;
    } else if (net === 0) {
      settlementStatus = 'Comp / Inactive';
    }

    const invNumber = cust.invoice_number || (cust.invoice_pdf_url?.match(/INV-\d+/i)?.[0]) || 'Uninvoiced';
    const invUrl = cust.invoice_pdf_url || cust.invoice_file_url || 'Not Generated';

    const isDatesFlexible = Boolean(cust.dates_unconfirmed);
    const startDate = isDatesFlexible ? 'Dates Flexible' : formatDate(cust.travel_start_date || trip?.start_date, 'Pending Schedule');
    const endDate = isDatesFlexible ? 'Dates Flexible' : formatDate(cust.travel_end_date || trip?.end_date, 'Pending Schedule');

    const bookingType = customSettings.bookingType || cust.booking_type || 'GENERAL';
    const courseTier = customSettings.selectedTier || cust.course_tier || 'Standard';
    const pickupLoc = customSettings.pickupLocation || cust.pickup_location || trip?.location || 'Standard Hub';
    const packageDesc = customSettings.packageDesc || cust.package_desc || trip?.name || 'Standard Expedition Package';

    return [
      cust.id || 'N/A',
      cust.name || 'Anonymous Traveler',
      cust.email || 'N/A',
      cust.phone || 'N/A',
      parseInt(cust.group_size) || 1,
      cust.status || 'Enquiry',
      cust.lead_source || 'WhatsApp',
      formatDate(cust.created_at, 'N/A'),
      trip?.name || (cust.interested_trip_id ? `Expedition #${cust.interested_trip_id}` : 'General Enquiry'),
      trip?.product_category || trip?.category || 'Expedition',
      trip?.location || 'Himalayan Base',
      startDate,
      endDate,
      isDatesFlexible ? 'Dates Unconfirmed / Flexible' : 'Confirmed Schedule',
      pickupLoc,
      bookingType,
      courseTier,
      packageDesc,
      gross,
      discount,
      net,
      collected,
      balanceDue,
      settlementStatus,
      invNumber,
      formatDate(cust.invoice_date || cust.travel_start_date, 'Pending Departure'),
      invUrl,
      cust.highest_altitude_reached || 'First-time Trekker / None',
      cust.medical_flags || 'None recorded',
      cust.dietary_restrictions || 'Standard',
      cust.notes || 'None'
    ];
  });

  const csvLines = [
    headers.map(formatCsvCell).join(','),
    ...rows.map(row => row.map(formatCsvCell).join(','))
  ];

  const dateSlug = new Date().toISOString().split('T')[0];
  const finalFilename = filename || `olixora-${directoryScope}-export-${dateSlug}.csv`;
  triggerCsvDownload(finalFilename, csvLines.join('\r\n'));
}

/**
 * EXPORT 2: Dedicated Expedition Manifest / Roster (.csv)
 * Formatted specifically for Field Guides, Operations Leads, and Camp Managers
 */
export function exportExpeditionRosterCsv(trip, travelers = [], options = {}) {
  const { filename = null } = options;

  const dateSlug = new Date().toISOString().split('T')[0];
  const tripTitle = (trip?.name || 'expedition').toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
  const finalFilename = filename || `olixora-roster-${tripTitle}-${dateSlug}.csv`;

  const metaRows = [
    ['OLIXORA EXPEDITIONS - OPERATIONAL TRIP ROSTER & MANIFEST'],
    ['Expedition Route', trip?.name || 'Unknown Route'],
    ['Category & Difficulty', `${trip?.product_category || 'Expedition'} | Level: ${trip?.difficulty || 'Moderate'}`],
    ['Base Transit Hub', trip?.location || 'Himalayan Base'],
    ['Expedition Dates', `${trip?.start_date || 'TBD'} to ${trip?.end_date || 'TBD'} (${trip?.days || '6'} Days)`],
    ['Total Booked Pax', travelers.reduce((sum, c) => sum + (parseInt(c.group_size) || 1), 0)],
    ['Manifest Exported At', new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })],
    [] // Blank row separating header from table
  ];

  const tableHeaders = [
    'Roster #',
    'Traveler Name',
    'Pax Count',
    'Contact Phone',
    'Email Address',
    'Status',
    'Invoice Number',
    'Gross (₹)',
    'Collected (₹)',
    'Balance Due (₹)',
    'Payment Status',
    'Pickup / Boarding Point',
    'Booking Tier',
    'Highest Altitude Experience',
    'Medical Flags / Allergies',
    'Dietary Needs',
    'Special Route Instructions'
  ];

  const tableRows = travelers.map((cust, idx) => {
    const customSettings = getTravelerInvoiceSettings(cust.id) || {};
    const gross = !isNaN(parseFloat(cust.total_amount)) ? parseFloat(cust.total_amount) : 0;
    const discount = !isNaN(parseFloat(cust.discount)) 
      ? parseFloat(cust.discount) 
      : (!isNaN(parseFloat(cust.budget)) ? parseFloat(cust.budget) : 0);
    const net = Math.max(0, gross - discount);

    let collected = 0;
    if (cust.status === 'Past Traveler') {
      collected = net;
    } else {
      collected = !isNaN(parseFloat(cust.amount_paid)) ? parseFloat(cust.amount_paid) : 0;
    }
    const balanceDue = Math.max(0, net - collected);

    let settlement = 'Pending Settlement';
    if (cust.status === 'Past Traveler' || (collected >= net && net > 0)) {
      settlement = 'Settled (Paid in full)';
    } else if (collected > 0) {
      settlement = `Partially Paid (₹${balanceDue.toLocaleString('en-IN')} Due)`;
    }

    const invNumber = cust.invoice_number || (cust.invoice_pdf_url?.match(/INV-\d+/i)?.[0]) || 'Uninvoiced';
    const pickupLoc = customSettings.pickupLocation || cust.pickup_location || trip?.location || 'Base Transit Hub';
    const courseTier = customSettings.selectedTier || cust.course_tier || 'Standard';

    return [
      idx + 1,
      cust.name || 'Anonymous Traveler',
      parseInt(cust.group_size) || 1,
      cust.phone || 'N/A',
      cust.email || 'N/A',
      cust.status || 'Confirmed',
      invNumber,
      gross,
      collected,
      balanceDue,
      settlement,
      pickupLoc,
      courseTier,
      cust.highest_altitude_reached || 'None reported',
      cust.medical_flags || 'None reported',
      cust.dietary_restrictions || 'Standard',
      cust.notes || 'None'
    ];
  });

  const lines = [
    ...metaRows.map(row => row.map(formatCsvCell).join(',')),
    tableHeaders.map(formatCsvCell).join(','),
    ...tableRows.map(row => row.map(formatCsvCell).join(','))
  ];

  triggerCsvDownload(finalFilename, lines.join('\r\n'));
}

/**
 * EXPORT 3: Full Trip Inventory & Capacity Overview (.csv)
 * Generates an executive inventory report with capacities, occupancy, and financial metrics
 */
export function exportInventorySummaryCsv(trips = [], customers = [], options = {}) {
  const { filename = null } = options;

  const dateSlug = new Date().toISOString().split('T')[0];
  const finalFilename = filename || `olixora-inventory-overview-${dateSlug}.csv`;

  const headers = [
    'Trip ID',
    'Expedition Route Name',
    'Product Category',
    'Base Transit Hub',
    'Difficulty Rating',
    'Duration (Days)',
    'Start Date',
    'End Date',
    'Max Capacity (Pax)',
    'Booked Pax Count',
    'Available Seats',
    'Occupancy Rate (%)',
    'Base Price per Pax (₹)',
    'Total Gross Revenue (₹)',
    'Total Collected (₹)',
    'Total Balance Due (₹)',
    'Operational Status'
  ];

  const rows = trips.map(t => {
    const matched = customers.filter(c => String(c.interested_trip_id) === String(t.id));
    const confirmedAndPast = matched.filter(c => {
      const s = (c.status || '').toLowerCase();
      return s.includes('confirm') || s.includes('book') || s.includes('past') || s.includes('complete');
    });

    const bookedPax = confirmedAndPast.reduce((sum, c) => sum + (parseInt(c.group_size) || 1), 0);
    const capacity = parseInt(t.capacity) || 15;
    const availableSeats = Math.max(0, capacity - bookedPax);
    const occupancyRate = capacity > 0 ? Math.min(100, Math.round((bookedPax / capacity) * 100)) : 0;

    let totalRevenue = 0;
    let totalCollected = 0;

    confirmedAndPast.forEach(c => {
      const gross = !isNaN(parseFloat(c.total_amount)) ? parseFloat(c.total_amount) : 0;
      const discount = !isNaN(parseFloat(c.discount)) 
        ? parseFloat(c.discount) 
        : (!isNaN(parseFloat(c.budget)) ? parseFloat(c.budget) : 0);
      const net = Math.max(0, gross - discount);

      let collected = 0;
      if (c.status === 'Past Traveler') {
        collected = net;
      } else {
        collected = !isNaN(parseFloat(c.amount_paid)) ? parseFloat(c.amount_paid) : 0;
      }

      totalRevenue += net;
      totalCollected += collected;
    });

    const totalBalanceDue = Math.max(0, totalRevenue - totalCollected);
    const basePrice = !isNaN(parseFloat(t.price)) ? parseFloat(t.price) : 0;

    let operationalStatus = 'Scheduled';
    if (bookedPax >= capacity) {
      operationalStatus = 'Full / Waitlist';
    } else if (bookedPax > 0) {
      operationalStatus = 'Booking Open';
    }

    return [
      t.id || 'N/A',
      t.name || 'Untitled Expedition',
      t.product_category || t.category || 'Expedition',
      t.location || 'Himalayan Base',
      t.difficulty || 'Moderate',
      t.days || 6,
      formatDate(t.start_date, 'Pending Schedule'),
      formatDate(t.end_date, 'Pending Schedule'),
      capacity,
      bookedPax,
      availableSeats,
      `${occupancyRate}%`,
      basePrice,
      totalRevenue,
      totalCollected,
      totalBalanceDue,
      operationalStatus
    ];
  });

  const csvLines = [
    headers.map(formatCsvCell).join(','),
    ...rows.map(row => row.map(formatCsvCell).join(','))
  ];

  triggerCsvDownload(finalFilename, csvLines.join('\r\n'));
}
