import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  FileText, 
  Download, 
  AlertCircle, 
  Printer, 
  Sliders, 
  Eye, 
  Sparkles, 
  CheckCircle2, 
  ShieldAlert, 
  RotateCcw,
  Calendar,
  DollarSign,
  User,
  Compass,
  ZoomIn,
  ZoomOut,
  Maximize2
} from 'lucide-react';
import { useDialog } from '../Store';
import { useCompanySettings } from '../CompanyContext';
import { CANVA_LOGO_B64, CANVA_SIGNATURE_B64 } from '../assets/embedded_assets.js';

// Default Sample Data from the Canva Reference Invoice (Rushi Patel)
const DEFAULT_CANVA_SAMPLE = {
  customerName: 'Rushi Patel',
  customerEmail: 'arushp011@gmail.com',
  customerPhone: '+91 99744 64306',
  partySizeText: '1 PERSON (SOLO)',
  pax: 1,
  expeditionName: 'Kedarkantha Trek',
  packageDesc: 'Kedarkantha Winter Trek',
  expeditionBadge: 'WINTER SUMMIT TREKKING',
  bookingType: 'CUSTOMIZED',
  durationBadge: '5D|4N',
  pickupLocation: 'DEHRADUN / DEHRADUN',
  pricePerPax: 6000,
  discount: 1000,
  advancePaid: 500,
  rendezvousDate: '30th Nov, 2026.',
  rendezvousTbc: false,
  invoiceId: 'INV-TEST-250410',
  invoiceDate: '15/11/2026'
};

/**
 * Formats an ISO string (YYYY-MM-DD) or arbitrary date string into Canva format:
 * e.g. "2026-11-30" -> "30th Nov, 2026."
 */
function formatToCanvaDate(dateStr) {
  if (!dateStr || dateStr.toLowerCase().includes('tbc') || dateStr.toLowerCase().includes('confirm')) {
    return 'to be confirmed.';
  }
  if (/\d+(st|nd|rd|th)\s+[A-Za-z]+,?\s+\d{4}/i.test(dateStr)) {
    return dateStr.endsWith('.') ? dateStr : `${dateStr}.`;
  }
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) {
    return dateStr;
  }
  const day = d.getDate();
  const ordinal = (day === 1 || day === 21 || day === 31) ? 'st' :
                  (day === 2 || day === 22) ? 'nd' :
                  (day === 3 || day === 23) ? 'rd' : 'th';
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = monthNames[d.getMonth()];
  const year = d.getFullYear();
  return `${day}${ordinal} ${month}, ${year}.`;
}

function formatINR(val) {
  const num = Math.round(Number(val) || 0);
  return '₹' + num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatINRShort(val) {
  const num = Math.round(Number(val) || 0);
  return '₹' + num.toLocaleString('en-IN');
}

/**
 * The Canva HTML Template String with exact visual tokens, extracted authentic assets,
 * and precise A4 proportions (210mm x 297mm) ensuring signature & footer are never cut off.
 */
function buildCanvaHtml(data, settings) {
  const companyLogo = settings?.logo_url || CANVA_LOGO_B64;
  const companySignature = settings?.signature_url || CANVA_SIGNATURE_B64;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800;900&family=Outfit:wght@400;500;600;700;800;900&display=swap');

  @page {
    size: A4 portrait;
    margin: 0;
  }

  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  body {
    font-family: 'Poppins', 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
    color: #111111;
    background: #ffffff;
    line-height: 1.35;
    font-size: 11px;
    width: 210mm;
    height: 297mm;
    margin: 0 auto;
    overflow: hidden;
  }

  .invoice-container {
    width: 210mm;
    height: 297mm;
    max-height: 297mm;
    padding: 11mm 16mm 10mm 16mm;
    margin: 0 auto;
    background: #ffffff;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    box-sizing: border-box;
    position: relative;
    overflow: hidden;
  }

  /* 1. TOP HEADER */
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding-bottom: 9px;
    border-bottom: 1.5px solid #F0F2F0;
  }

  .brand-left {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .brand-logo-img {
    height: 38px;
    width: auto;
    max-width: 180px;
    object-fit: contain;
    display: block;
  }

  .brand-address {
    font-size: 7.5px;
    font-weight: 600;
    color: #4B5563;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    margin-top: 2px;
  }

  .header-right {
    text-align: right;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
  }

  .invoice-title {
    font-size: 26px;
    font-weight: 900;
    letter-spacing: 8px;
    color: #111111;
    margin-right: -8px;
    margin-bottom: 3px;
    text-transform: uppercase;
    font-family: 'Poppins', sans-serif;
  }

  .meta-grid {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 10px;
  }

  .meta-row {
    display: flex;
    justify-content: flex-end;
    gap: 6px;
  }

  .meta-label {
    font-weight: 600;
    color: #6B7280;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  .meta-colon {
    color: #9CA3AF;
  }

  .meta-value {
    font-weight: 700;
    color: #111111;
    font-family: 'Poppins', monospace;
    min-width: 95px;
    text-align: right;
  }

  /* 2. EXPEDITION BANNER */
  .expedition-banner {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 9px;
    padding: 2px 0;
  }

  .banner-left {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .banner-pills {
    display: flex;
    align-items: center;
    gap: 7px;
  }

  .pill-dark {
    background: #111111;
    color: #ffffff;
    font-size: 8px;
    font-weight: 800;
    letter-spacing: 1.5px;
    padding: 3px 11px;
    border-radius: 9999px;
    text-transform: uppercase;
  }

  .pill-outline {
    background: #ffffff;
    color: #111111;
    border: 1.2px solid #D1D5DB;
    font-size: 8px;
    font-weight: 800;
    letter-spacing: 1.5px;
    padding: 2.5px 10px;
    border-radius: 9999px;
    text-transform: uppercase;
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .pill-dot {
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: #111111;
    display: inline-block;
  }

  .expedition-heading {
    font-size: 30px;
    font-weight: 900;
    color: #111111;
    letter-spacing: -0.8px;
    line-height: 1.1;
    font-family: 'Poppins', sans-serif;
  }

  .duration-box {
    background: #054E2B;
    color: #ffffff;
    border-radius: 12px;
    padding: 7px 20px;
    text-align: center;
    min-width: 115px;
    box-shadow: 0 4px 10px rgba(5, 78, 43, 0.18);
  }

  .duration-label {
    font-size: 7.5px;
    font-weight: 700;
    letter-spacing: 2.5px;
    opacity: 0.9;
    text-transform: uppercase;
    margin-bottom: 1px;
  }

  .duration-value {
    font-size: 26px;
    font-weight: 900;
    letter-spacing: 1px;
    line-height: 1.1;
    font-family: 'Poppins', sans-serif;
  }

  /* 3. DUAL INFO CARDS */
  .info-cards-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-top: 9px;
  }

  .info-card {
    background: #F6F6F6;
    border: 1px solid #D9D9D9;
    border-radius: 10px;
    padding: 10px 14px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  .card-header-label {
    font-size: 8.5px;
    font-weight: 700;
    letter-spacing: 1px;
    color: #6B7280;
    text-transform: uppercase;
    margin-bottom: 2px;
  }

  .card-main-title {
    font-size: 15px;
    font-weight: 800;
    color: #111111;
    line-height: 1.2;
    margin-bottom: 2px;
  }

  .card-subtext {
    font-size: 9px;
    color: #4B5563;
    line-height: 1.35;
  }

  .card-divider {
    height: 1px;
    background: #D9D9D9;
    margin: 6px 0;
  }

  .card-footer-meta {
    font-size: 8px;
    font-weight: 700;
    letter-spacing: 0.5px;
    color: #374151;
    text-transform: uppercase;
  }

  /* 4. LINE ITEMS TABLE */
  .items-table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    margin-top: 9px;
    border-radius: 10px;
    overflow: hidden;
    border: 1px solid #D9D9D9;
  }

  .items-table thead th {
    background: #F6F6F6;
    color: #374151;
    font-size: 8.5px;
    font-weight: 700;
    letter-spacing: 1px;
    padding: 7px 14px;
    text-align: left;
    text-transform: uppercase;
    border-bottom: 1px solid #D9D9D9;
  }

  .items-table th.col-pax {
    text-align: center;
    width: 60px;
  }

  .items-table th.col-price {
    text-align: right;
    width: 110px;
  }

  .items-table th.col-total {
    text-align: right;
    width: 110px;
  }

  .items-table tbody td {
    padding: 10px 14px;
    font-size: 10px;
    vertical-align: middle;
    background: #ffffff;
  }

  .package-title-cell {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .package-name {
    font-size: 12px;
    font-weight: 800;
    color: #111111;
  }

  .package-badge {
    display: inline-block;
    background: #E5E7EB;
    color: #374151;
    font-size: 7.5px;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 4px;
    width: fit-content;
    letter-spacing: 0.5px;
  }

  .cell-pax {
    text-align: center;
    font-weight: 600;
    font-size: 11px;
  }

  .cell-price {
    text-align: right;
    font-weight: 600;
    font-size: 11px;
    font-family: 'Poppins', monospace;
  }

  .cell-total {
    text-align: right;
    font-weight: 800;
    font-size: 11.5px;
    font-family: 'Poppins', monospace;
    color: #111111;
  }

  /* 5. BOTTOM TWO-COLUMN SPLIT */
  .bottom-split {
    display: grid;
    grid-template-columns: 1.15fr 0.85fr;
    gap: 12px;
    margin-top: 9px;
  }

  /* LEFT OPERATIONAL & TERMS CARD */
  .operational-card {
    background: #F6F6F6;
    border: 1px solid #D9D9D9;
    border-radius: 10px;
    padding: 10px 14px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 7px;
  }

  .section-tag {
    font-size: 8px;
    font-weight: 800;
    letter-spacing: 0.8px;
    color: #111111;
    text-transform: uppercase;
    display: flex;
    align-items: center;
    gap: 5px;
    margin-bottom: 2px;
  }

  .green-bullet {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: #7ED957;
    display: inline-block;
  }

  .section-body-text {
    font-size: 7.8px;
    color: #4B5563;
    line-height: 1.45;
  }

  /* RIGHT FINANCIAL CARD */
  .financial-card {
    background: #ffffff;
    border: 1px solid #D9D9D9;
    border-radius: 10px;
    padding: 10px 14px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .fin-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 9px;
  }

  .fin-label {
    font-weight: 700;
    color: #4B5563;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }

  .fin-value {
    font-weight: 700;
    font-family: 'Poppins', monospace;
    color: #111111;
    font-size: 10px;
  }

  .fin-value.credit {
    color: #7ED957;
  }

  .fin-divider {
    height: 1px;
    background: #E5E7EB;
    margin: 1.5px 0;
  }

  .status-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 8.5px;
  }

  .status-label {
    font-weight: 700;
    color: #6B7280;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  .status-badge {
    font-weight: 800;
    color: #7ED957;
    text-transform: uppercase;
    letter-spacing: 0.8px;
    font-size: 9px;
  }

  /* DARK GREEN NET BALANCE CARD */
  .balance-card {
    background: #054E2B;
    color: #ffffff;
    border-radius: 9px;
    padding: 8px 12px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 2px;
    box-shadow: 0 4px 10px rgba(5, 78, 43, 0.18);
  }

  .bal-left {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .bal-title-row {
    font-size: 7px;
    font-weight: 800;
    letter-spacing: 1px;
    text-transform: uppercase;
    display: flex;
    align-items: center;
    gap: 4px;
    color: #52FF00;
  }

  .neon-bullet {
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: #52FF00;
  }

  .bal-due-date {
    font-size: 7.5px;
    color: #FFFFFF;
    font-weight: 600;
  }

  .bal-right {
    text-align: right;
  }

  .bal-amount {
    font-size: 21px;
    font-weight: 900;
    line-height: 1;
    font-family: 'Poppins', sans-serif;
    letter-spacing: -0.5px;
  }

  .bal-amount-sub {
    font-size: 7px;
    font-weight: 800;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: #52FF00;
    margin-top: 2px;
  }

  /* 6. SIGNATURE & FOOTER */
  .footer-section {
    margin-top: 6px;
  }

  .signature-block {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    margin-bottom: 6px;
    padding-right: 6px;
  }

  .signature-img {
    height: 44px;
    width: auto;
    object-fit: contain;
    display: block;
    margin-bottom: 2px;
  }

  .signatory-name {
    font-size: 9.5px;
    font-weight: 800;
    letter-spacing: 1.5px;
    color: #111111;
    text-transform: uppercase;
  }

  .signatory-title {
    font-size: 7.5px;
    font-weight: 700;
    letter-spacing: 1px;
    color: #6B7280;
    text-transform: uppercase;
  }

  .bottom-strip {
    border-top: 1.5px solid #F0F2F0;
    padding-top: 6px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 7.5px;
    font-weight: 600;
    letter-spacing: 1px;
    color: #6B7280;
    text-transform: uppercase;
  }

  .strip-url {
    color: #054E2B;
    font-weight: 800;
  }
</style>
</head>
<body>
  <div class="invoice-container" id="invoice">
    
    <!-- 1. TOP HEADER -->
    <div class="header">
      <div class="brand-left">
        <img src="${companyLogo}" class="brand-logo-img" alt="Olixora Logo" />
        <div class="brand-address">GIRIDIH, JHARKHAND - 815301</div>
      </div>
      <div class="header-right">
        <div class="invoice-title">INVOICE</div>
        <div class="meta-grid">
          <div class="meta-row">
            <span class="meta-label">Invoice ID</span>
            <span class="meta-colon">:</span>
            <span class="meta-value">${data.invoiceId}</span>
          </div>
          <div class="meta-row">
            <span class="meta-label">DATED</span>
            <span class="meta-colon">:</span>
            <span class="meta-value">${data.invoiceDate}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 2. EXPEDITION BANNER -->
    <div class="expedition-banner">
      <div class="banner-left">
        <div class="banner-pills">
          <span class="pill-dark">${data.expeditionBadge}</span>
          <span class="pill-outline"><span class="pill-dot"></span> ${data.bookingType}</span>
        </div>
        <div class="expedition-heading">${data.expeditionName}</div>
      </div>
      <div class="duration-box">
        <div class="duration-label">DURATION</div>
        <div class="duration-value">${data.durationBadge}</div>
      </div>
    </div>

    <!-- 3. DUAL INFO CARDS -->
    <div class="info-cards-grid">
      <!-- Traveler Card -->
      <div class="info-card">
        <div>
          <div class="card-header-label">01. TRAVELER</div>
          <div class="card-main-title">${data.customerName}</div>
          <div class="card-subtext">${data.customerEmail}</div>
          <div class="card-subtext">${data.customerPhone}</div>
        </div>
        <div>
          <div class="card-divider"></div>
          <div class="card-footer-meta">PARTY SIZE: ${data.partySizeText}</div>
        </div>
      </div>

      <!-- Rendezvous Date Card -->
      <div class="info-card">
        <div>
          <div class="card-header-label">02. RENDEZVOUS DATE / PICKUP DATE</div>
          <div class="card-main-title">${data.rendezvousDisplay}</div>
          <div class="card-subtext">Day 01</div>
        </div>
        <div>
          <div class="card-divider"></div>
          <div class="card-footer-meta">LOCATION: ${data.pickupLocation}</div>
        </div>
      </div>
    </div>

    <!-- 4. LINE ITEMS TABLE -->
    <table class="items-table">
      <thead>
        <tr>
          <th>EXPEDITION DESCRIPTION</th>
          <th class="col-pax">PAX</th>
          <th class="col-price">PRICE (PP)</th>
          <th class="col-total">TOTAL</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <div class="package-title-cell">
              <span class="package-name">${data.packageDesc}</span>
              <span class="package-badge">${data.durationBadge} GENERAL</span>
            </div>
          </td>
          <td class="cell-pax">${data.pax}</td>
          <td class="cell-price">${formatINR(data.pricePerPax)}</td>
          <td class="cell-total">${formatINR(data.packageTotal)}</td>
        </tr>
      </tbody>
    </table>

    <!-- 5. BOTTOM SPLIT -->
    <div class="bottom-split">
      <!-- Operational Guidelines & Terms -->
      <div class="operational-card">
        <div>
          <div class="section-tag"><span class="green-bullet"></span> EXPEDITION &amp; OPERATIONAL SCHEDULE</div>
          <p class="section-body-text">
            Standard baton registration operating under Govind Pashu Vihar National Park regulations. Includes forest clearance permits, standard designated campsite allocations, and strict Leave-No-Trace (LNT) mountain protocol. Standard itinerary with zero route alterations.
          </p>
        </div>
        <div>
          <div class="section-tag" style="margin-top: 4px;">TERMS &amp; CONDITIONS:</div>
          <p class="section-body-text">
            Full Payment to be made on the 1<sup>st</sup> day or the pickup day. Team Olixora will not compensate or will not be responsible for any issue created/happened due to Nature &amp; Climate changes.
          </p>
        </div>
      </div>

      <!-- Financial Calculation -->
      <div class="financial-card">
        <div class="fin-row">
          <span class="fin-label">PACKAGE SUB-TOTAL:</span>
          <span class="fin-value">${formatINR(data.packageTotal)}</span>
        </div>
        <div class="fin-row">
          <span class="fin-label">DISCOUNT APPLIED:</span>
          <span class="fin-value credit">- ${formatINR(data.discount)}</span>
        </div>
        <div class="fin-row">
          <span class="fin-label">ADVANCE PAID (ADV):</span>
          <span class="fin-value credit">- ${formatINR(data.advancePaid)}</span>
        </div>
        <div class="fin-divider"></div>
        <div class="status-row">
          <span class="status-label">TRANSACTION STATUS:</span>
          <span class="status-badge">${data.txStatus}</span>
        </div>

        <!-- Net Balance Payable Dark Card -->
        <div class="balance-card">
          <div class="bal-left">
            <div class="bal-title-row">
              <span class="neon-bullet"></span> REMAINING DUE ON RENDEZVOUS
            </div>
            <div class="bal-due-date">Due Date: ${data.dueDateDisplay}</div>
          </div>
          <div class="bal-right">
            <div class="bal-amount">${formatINRShort(data.remainingDue)}</div>
            <div class="bal-amount-sub">NET BALANCE PAYABLE</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 6. SIGNATURE & FOOTER -->
    <div class="footer-section">
      <div class="signature-block">
        <img src="${companySignature}" class="signature-img" alt="Authorized Signature" />
        <div class="signatory-name">FAIZAN FIROZ</div>
        <div class="signatory-title">C.E.O. OLIXORA</div>
      </div>

      <div class="bottom-strip">
        <div>OLIXORA &bull; EXPEDITIONS &bull; SKI COURSES &amp; HIGH-ALTITUDE TREKS</div>
        <div class="strip-url">WWW.OLIXORATRAVELS.COM</div>
      </div>
    </div>

  </div>
</body>
</html>`;
}

// Error Boundary for the Modal
class InvoiceErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60">
          <div className="bg-white p-6 rounded-2xl max-w-sm w-full text-center shadow-xl">
            <AlertCircle size={40} className="text-rose-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-[#111827] mb-2">Invoice Studio Interrupted</h3>
            <p className="text-xs text-[#6B7280] mb-4">
              An unexpected UI error occurred. Your CRM data remains safe.
            </p>
            <button onClick={this.props.onClose} className="px-5 py-2.5 bg-[#1E5338] text-white rounded-xl text-xs font-semibold w-full">
              Close Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function InvoiceGeneratorInner({ onClose, customer = null, customers = [], trips = [] }) {
  const { showAlert } = useDialog();
  const { settings } = useCompanySettings();

  // Mode: 'test' (Sandbox - default) vs 'live' (Production)
  const [activeMode, setActiveMode] = useState('test');
  
  // Script readiness & Zoom scale
  const [isPdfReady, setIsPdfReady] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(0.72); // Default to 72% so entire A4 fits without scrolling
  const iframeRef = useRef(null);

  // Form State initialized with either passed customer or Canva Default Test Data
  const [selectedCustomerId, setSelectedCustomerId] = useState(customer?.id || 'sample_canva');

  const [formData, setFormData] = useState(() => {
    if (customer) {
      const trip = trips?.find(t => t.id === customer.interested_trip_id);
      const pax = customer.group_size || 1;
      const totalAmount = parseFloat(customer.total_amount) || 6000;
      const pricePerPax = Math.round(totalAmount / pax);
      const discount = parseFloat(customer.budget) || 0;
      const advancePaid = parseFloat(customer.amount_paid) || 0;
      const rDate = customer.travel_start_date ? formatToCanvaDate(customer.travel_start_date) : 'to be confirmed.';
      const rTbc = !customer.travel_start_date || customer.dates_unconfirmed;

      return {
        customerName: customer.name || 'Traveler Name',
        customerEmail: customer.email || 'traveler@example.com',
        customerPhone: customer.phone || '+91 00000 00000',
        partySizeText: pax === 1 ? '1 PERSON (SOLO)' : `${pax} PERSONS (GROUP)`,
        pax: pax,
        expeditionName: trip?.name || customer.trip || 'Kedarkantha Trek',
        packageDesc: trip ? `${trip.name} Expedition` : (customer.trip || 'Kedarkantha Winter Trek'),
        expeditionBadge: trip?.category ? trip.category.toUpperCase() : 'WINTER SUMMIT TREKKING',
        bookingType: 'CUSTOMIZED',
        durationBadge: trip?.duration ? (trip.duration.includes('|') ? trip.duration : `${trip.duration}D|${Math.max(1, trip.duration - 1)}N`) : '5D|4N',
        pickupLocation: trip?.location ? `${trip.location.toUpperCase()} / ${trip.location.toUpperCase()}` : 'DEHRADUN / DEHRADUN',
        pricePerPax: pricePerPax,
        discount: discount,
        advancePaid: advancePaid,
        rendezvousDate: rDate,
        rendezvousTbc: rTbc,
        invoiceId: customer.invoice_number ? `INV-TEST-${customer.invoice_number.replace(/^INV-/, '')}` : 'INV-TEST-250410',
        invoiceDate: new Date().toLocaleDateString('en-GB')
      };
    }
    return { ...DEFAULT_CANVA_SAMPLE };
  });

  // Load html2pdf dynamically
  useEffect(() => {
    if (!document.getElementById('html2pdf-script')) {
      const script = document.createElement('script');
      script.id = 'html2pdf-script';
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
      script.async = true;
      script.onload = () => setIsPdfReady(true);
      script.onerror = () => setIsPdfReady(false);
      document.body.appendChild(script);
    } else if (window.html2pdf) {
      setIsPdfReady(true);
    }
  }, []);

  // When dropdown selection changes
  const handleSelectCustomer = (id) => {
    setSelectedCustomerId(id);
    if (id === 'sample_canva') {
      setFormData({ ...DEFAULT_CANVA_SAMPLE });
      return;
    }

    const c = customers.find(item => item.id === id);
    if (!c) return;

    const trip = trips?.find(t => t.id === c.interested_trip_id);
    const pax = c.group_size || 1;
    const totalAmount = parseFloat(c.total_amount) || 6000;
    const pricePerPax = Math.round(totalAmount / pax);
    const discount = parseFloat(c.budget) || 0;
    const advancePaid = parseFloat(c.amount_paid) || 0;
    const rDate = c.travel_start_date ? formatToCanvaDate(c.travel_start_date) : 'to be confirmed.';
    const rTbc = !c.travel_start_date || c.dates_unconfirmed;

    setFormData({
      customerName: c.name || 'Traveler Name',
      customerEmail: c.email || 'traveler@example.com',
      customerPhone: c.phone || '+91 00000 00000',
      partySizeText: pax === 1 ? '1 PERSON (SOLO)' : `${pax} PERSONS (GROUP)`,
      pax: pax,
      expeditionName: trip?.name || c.trip || 'Kedarkantha Trek',
      packageDesc: trip ? `${trip.name} Expedition` : (c.trip || 'Kedarkantha Winter Trek'),
      expeditionBadge: trip?.category ? trip.category.toUpperCase() : 'WINTER SUMMIT TREKKING',
      bookingType: 'CUSTOMIZED',
      durationBadge: trip?.duration ? (trip.duration.includes('|') ? trip.duration : `${trip.duration}D|${Math.max(1, trip.duration - 1)}N`) : '5D|4N',
      pickupLocation: trip?.location ? `${trip.location.toUpperCase()} / ${trip.location.toUpperCase()}` : 'DEHRADUN / DEHRADUN',
      pricePerPax: pricePerPax,
      discount: discount,
      advancePaid: advancePaid,
      rendezvousDate: rDate,
      rendezvousTbc: rTbc,
      invoiceId: c.invoice_number ? `INV-TEST-${c.invoice_number.replace(/^INV-/, '')}` : `INV-TEST-${Math.floor(100000 + Math.random() * 900000)}`,
      invoiceDate: new Date().toLocaleDateString('en-GB')
    });
  };

  // Math Calculations
  const packageTotal = (formData.pricePerPax || 0) * (formData.pax || 1);
  const netSubtotal = Math.max(0, packageTotal - (formData.discount || 0));
  const remainingDue = Math.max(0, netSubtotal - (formData.advancePaid || 0));

  // Dynamic Transaction Status
  let txStatus = 'PAYMENT PENDING';
  if (remainingDue === 0 && packageTotal > 0) {
    txStatus = 'PAID IN FULL';
  } else if (formData.advancePaid > 0) {
    txStatus = 'ADVANCE RECEIVED';
  }

  // Strict Due Date Rule: Strictly matches Pickup / Rendezvous Date!
  const rendezvousDisplay = formData.rendezvousTbc ? 'to be confirmed.' : formData.rendezvousDate;
  const dueDateDisplay = formData.rendezvousTbc ? 'On Rendezvous Day (Date TBC)' : formData.rendezvousDate;

  // Complete Template Data Payload
  const templatePayload = {
    ...formData,
    packageTotal,
    netSubtotal,
    remainingDue,
    txStatus,
    rendezvousDisplay,
    dueDateDisplay
  };

  // Generate HTML for iframe
  const invoiceHtml = buildCanvaHtml(templatePayload, settings);

  // Trigger PDF Download via html2pdf (strictly local client-side download)
  const handleDownloadTestPdf = async () => {
    if (!iframeRef.current) return;
    const doc = iframeRef.current.contentDocument;
    const element = doc ? doc.getElementById('invoice') : null;

    if (!element) {
      showAlert('Element Missing', 'Could not locate invoice container in preview iframe.', 'error');
      return;
    }

    try {
      setIsGeneratingPdf(true);
      const filename = `Olixora_Invoice_${formData.invoiceId}_(${formData.customerName.replace(/[^a-zA-Z0-9]/g, '_')}).pdf`;

      if (window.html2pdf) {
        const opt = {
          margin: 0,
          filename: filename,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { 
            scale: 2, 
            useCORS: true,
            logging: false,
            letterRendering: true,
            scrollY: 0
          },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };
        await window.html2pdf().set(opt).from(element).save();
        showAlert('Test PDF Downloaded', `Successfully saved "${filename}" locally to your computer. Zero records written to database.`, 'success');
      } else {
        iframeRef.current.contentWindow?.print();
      }
    } catch (err) {
      console.error('PDF Generation error:', err);
      showAlert('Download Fallback', 'Opening native vector print window...', 'info');
      iframeRef.current.contentWindow?.print();
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Trigger native browser vector print (High fidelity)
  const handleNativePrint = () => {
    if (!iframeRef.current) return;
    try {
      iframeRef.current.contentWindow?.focus();
      iframeRef.current.contentWindow?.print();
    } catch (err) {
      console.error('Print trigger failed:', err);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 overflow-hidden animate-fadeIn">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Main Studio Container */}
      <div className="relative w-full max-w-7xl h-[95vh] bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-[#EBECEB] overflow-hidden flex flex-col z-10">
        
        {/* ─── 1. TOP APP BAR ─── */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-[#EBECEB] bg-[#FAFBFA] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#1E5338] text-white flex items-center justify-center shadow-xs">
              <FileText size={17} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#111827]">Olixora Invoice Studio</h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EAF3ED] text-[#1E5338] uppercase tracking-wider">
                  Canva Replica Engine
                </span>
              </div>
              <p className="text-[11px] text-[#6B7280]">
                Pixel-matched vector recreation with official brand logo, digital signature, and automated settlement.
              </p>
            </div>
          </div>

          {/* Center Mode Switcher (Test Sandbox vs Live) */}
          <div className="hidden sm:flex items-center bg-[#E5E7EB]/60 p-1 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveMode('test')}
              className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                activeMode === 'test'
                  ? 'bg-white text-[#1E5338] shadow-xs font-bold'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              <span>🧪</span>
              <span>Test Mode (Sandbox)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('live')}
              className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                activeMode === 'live'
                  ? 'bg-white text-[#111827] shadow-xs font-bold'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              <span>🔒</span>
              <span>Live Mode</span>
            </button>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#9CA3AF] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
            title="Close Invoice Studio"
          >
            <X size={18} />
          </button>
        </div>

        {/* ─── 2. SANDBOX ALERT BANNER ─── */}
        {activeMode === 'test' ? (
          <div className="px-6 py-2 bg-amber-50/80 border-b border-amber-200/80 text-[11.5px] text-amber-900 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <span className="font-semibold">Test Sandbox Active:</span>
              <span>
                All downloads and edits are local to your browser. <strong>Zero database changes</strong> will be saved to Supabase.
              </span>
            </div>
            <div className="text-[11px] font-mono text-amber-800 hidden md:block">
              ID: {formData.invoiceId}
            </div>
          </div>
        ) : (
          <div className="px-6 py-2 bg-emerald-50/80 border-b border-emerald-200/80 text-[11.5px] text-emerald-900 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              <span className="font-semibold">Live Mode Safe Lock:</span>
              <span>
                Backend writes are locked while testing is underway. All outputs download locally.
              </span>
            </div>
          </div>
        )}

        {/* ─── 3. SPLIT WORKSPACE: CONTROLS & LIVE PREVIEW ─── */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          
          {/* LEFT: CONFIGURATION SIDEBAR */}
          <div className="w-full lg:w-[390px] bg-[#FAFBFA] border-r border-[#EBECEB] overflow-y-auto p-4 sm:p-5 space-y-5 shrink-0">
            
            {/* Quick Traveler Picker */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#374151] uppercase tracking-wider flex items-center justify-between">
                <span>Select Test Subject</span>
                <span className="text-[10px] text-[#1E5338] font-semibold cursor-pointer hover:underline" onClick={() => handleSelectCustomer('sample_canva')}>
                  Reset Canva Sample
                </span>
              </label>
              <select
                value={selectedCustomerId}
                onChange={e => handleSelectCustomer(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-white text-xs font-medium text-[#111827] focus:border-[#1E5338] focus:ring-4 focus:ring-[#1E5338]/10 transition-all outline-none cursor-pointer shadow-2xs"
              >
                <option value="sample_canva">🌟 Canva Sample: Rushi Patel (Kedarkantha Trek)</option>
                {customers && customers.map(c => (
                  <option key={c.id} value={c.id}>
                    👤 {c.name} — {c.trip || 'Tour Package'} ({c.status || 'Active'})
                  </option>
                ))}
              </select>
            </div>

            {/* Section A: Traveler Identity */}
            <div className="space-y-3 pt-2 border-t border-[#EBECEB]">
              <div className="text-[11px] font-bold text-[#111827] uppercase tracking-wider flex items-center gap-1.5">
                <User size={13} className="text-[#1E5338]" />
                <span>01. Traveler Identity</span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">Full Name</label>
                <input
                  type="text"
                  value={formData.customerName}
                  onChange={e => setFormData({ ...formData, customerName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#111827] focus:border-[#1E5338] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.customerEmail}
                    onChange={e => setFormData({ ...formData, customerEmail: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#111827] focus:border-[#1E5338] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">Phone / WhatsApp</label>
                  <input
                    type="text"
                    value={formData.customerPhone}
                    onChange={e => setFormData({ ...formData, customerPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#111827] focus:border-[#1E5338] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">Party Size Display</label>
                <input
                  type="text"
                  value={formData.partySizeText}
                  onChange={e => setFormData({ ...formData, partySizeText: e.target.value })}
                  placeholder="e.g. 1 PERSON (SOLO)"
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#111827] focus:border-[#1E5338] outline-none"
                />
              </div>
            </div>

            {/* Section B: Expedition Logistics */}
            <div className="space-y-3 pt-2 border-t border-[#EBECEB]">
              <div className="text-[11px] font-bold text-[#111827] uppercase tracking-wider flex items-center gap-1.5">
                <Compass size={13} className="text-[#1E5338]" />
                <span>02. Expedition Logistics</span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">Expedition Banner Title</label>
                <input
                  type="text"
                  value={formData.expeditionName}
                  onChange={e => setFormData({ ...formData, expeditionName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs font-bold text-[#111827] focus:border-[#1E5338] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">Category Badge</label>
                  <input
                    type="text"
                    value={formData.expeditionBadge}
                    onChange={e => setFormData({ ...formData, expeditionBadge: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#111827] focus:border-[#1E5338] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">Duration Box</label>
                  <input
                    type="text"
                    value={formData.durationBadge}
                    onChange={e => setFormData({ ...formData, durationBadge: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#111827] focus:border-[#1E5338] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">Pickup / Transit Hub</label>
                <input
                  type="text"
                  value={formData.pickupLocation}
                  onChange={e => setFormData({ ...formData, pickupLocation: e.target.value })}
                  placeholder="e.g. DEHRADUN / DEHRADUN"
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#111827] focus:border-[#1E5338] outline-none"
                />
              </div>

              {/* Rendezvous Date & Due Date Synchronization */}
              <div className="p-3 rounded-xl bg-white border border-[#E5E7EB] space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-[#374151]">Rendezvous Date</label>
                  <label className="flex items-center gap-1.5 text-[11px] text-[#6B7280] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.rendezvousTbc}
                      onChange={e => setFormData({ ...formData, rendezvousTbc: e.target.checked })}
                      className="rounded border-[#D1D5DB] text-[#1E5338] focus:ring-[#1E5338]"
                    />
                    <span>Unscheduled / TBC</span>
                  </label>
                </div>
                
                <input
                  type="text"
                  disabled={formData.rendezvousTbc}
                  value={formData.rendezvousDate}
                  onChange={e => setFormData({ ...formData, rendezvousDate: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs text-[#111827] ${
                    formData.rendezvousTbc ? 'bg-[#F3F4F6] text-[#9CA3AF] cursor-not-allowed' : 'bg-white'
                  }`}
                  placeholder="e.g. 30th Nov, 2026."
                />

                <div className="text-[10.5px] text-[#1E5338] font-medium pt-1 flex items-center gap-1">
                  <CheckCircle2 size={12} />
                  <span>Due Date strictly matches: <strong>{dueDateDisplay}</strong></span>
                </div>
              </div>

            </div>

            {/* Section C: Financials & Settlement */}
            <div className="space-y-3 pt-2 border-t border-[#EBECEB]">
              <div className="text-[11px] font-bold text-[#111827] uppercase tracking-wider flex items-center gap-1.5">
                <DollarSign size={13} className="text-[#1E5338]" />
                <span>03. Pricing &amp; Settlement (₹ INR)</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">Pax Count</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.pax}
                    onChange={e => setFormData({ ...formData, pax: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#111827] focus:border-[#1E5338] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">Price PP (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.pricePerPax}
                    onChange={e => setFormData({ ...formData, pricePerPax: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#111827] focus:border-[#1E5338] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">Discount Applied (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.discount}
                    onChange={e => setFormData({ ...formData, discount: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#111827] focus:border-[#1E5338] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">Advance Collected (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.advancePaid}
                    onChange={e => setFormData({ ...formData, advancePaid: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#111827] focus:border-[#1E5338] outline-none"
                  />
                </div>
              </div>

              {/* Settlement summary readout */}
              <div className="p-3 rounded-xl bg-white border border-[#E5E7EB] space-y-1.5 text-xs">
                <div className="flex justify-between text-[#6B7280]">
                  <span>Package Total:</span>
                  <span className="font-semibold text-[#111827]">{formatINR(packageTotal)}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Discount Applied:</span>
                  <span className="font-semibold">- {formatINR(formData.discount)}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Advance Paid:</span>
                  <span className="font-semibold">- {formatINR(formData.advancePaid)}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-[#EBECEB] font-bold">
                  <span className="text-[#111827]">Balance Payable:</span>
                  <span className={remainingDue > 0 ? 'text-[#054E2B]' : 'text-emerald-700'}>
                    {formatINR(remainingDue)}
                  </span>
                </div>
              </div>

            </div>

            {/* Section D: Meta */}
            <div className="space-y-3 pt-2 border-t border-[#EBECEB]">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">Invoice ID</label>
                  <input
                    type="text"
                    value={formData.invoiceId}
                    onChange={e => setFormData({ ...formData, invoiceId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs font-mono text-[#111827] focus:border-[#1E5338] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">Invoice Date</label>
                  <input
                    type="text"
                    value={formData.invoiceDate}
                    onChange={e => setFormData({ ...formData, invoiceDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#111827] focus:border-[#1E5338] outline-none"
                  />
                </div>
              </div>
            </div>

          </div>

          {/* RIGHT: LIVE IFRAME PREVIEW CANVAS WITH ZOOM CONTROLS */}
          <div className="flex-1 bg-[#EBECEB] p-3 sm:p-5 overflow-y-auto flex flex-col items-center justify-start relative">
            
            {/* Floating Zoom & Fit Toolbar */}
            <div className="sticky top-2 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-sm border border-[#D1D5DB] shadow-md text-xs mb-4">
              <span className="text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mr-1">Preview Zoom:</span>
              <button
                type="button"
                onClick={() => setPreviewZoom(Math.max(0.5, previewZoom - 0.1))}
                className="p-1 hover:bg-[#F3F4F6] rounded-md text-[#374151]"
                title="Zoom Out"
              >
                <ZoomOut size={14} />
              </button>
              <button
                type="button"
                onClick={() => setPreviewZoom(0.72)}
                className={`px-2 py-0.5 rounded text-[11px] font-semibold ${previewZoom === 0.72 ? 'bg-[#1E5338] text-white' : 'hover:bg-[#F3F4F6] text-[#374151]'}`}
              >
                Fit Page (72%)
              </button>
              <button
                type="button"
                onClick={() => setPreviewZoom(1.0)}
                className={`px-2 py-0.5 rounded text-[11px] font-semibold ${previewZoom === 1.0 ? 'bg-[#1E5338] text-white' : 'hover:bg-[#F3F4F6] text-[#374151]'}`}
              >
                100% Print
              </button>
              <button
                type="button"
                onClick={() => setPreviewZoom(Math.min(1.4, previewZoom + 0.1))}
                className="p-1 hover:bg-[#F3F4F6] rounded-md text-[#374151]"
                title="Zoom In"
              >
                <ZoomIn size={14} />
              </button>
              <span className="text-[10.5px] font-mono text-[#6B7280] ml-1">
                {Math.round(previewZoom * 100)}%
              </span>
            </div>

            {/* A4 Sheet Container */}
            <div 
              style={{
                width: '794px',
                height: '1123px',
                transform: `scale(${previewZoom})`,
                transformOrigin: 'top center',
                marginBottom: `${(1123 * previewZoom) - 1123}px`
              }}
              className="bg-white shadow-2xl rounded-sm border border-[#D1D5DB] transition-transform duration-150 shrink-0"
            >
              <iframe
                ref={iframeRef}
                srcDoc={invoiceHtml}
                title="Olixora Vector Invoice Preview"
                style={{ width: '794px', height: '1123px' }}
                className="border-none block"
              />
            </div>
          </div>

        </div>

        {/* ─── 4. BOTTOM ACTION TOOLBAR ─── */}
        <div className="px-6 py-3.5 border-t border-[#EBECEB] bg-white flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#F8F9FA] border border-[#EBECEB]">
              <span className="text-[#6B7280]">Remaining:</span>
              <span className="font-bold text-[#054E2B]">{formatINRShort(remainingDue)}</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#F8F9FA] border border-[#EBECEB]">
              <span className="text-[#6B7280]">Status:</span>
              <span className="font-bold text-emerald-800">{txStatus}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleNativePrint}
              className="px-4 py-2 rounded-xl border border-[#E5E7EB] hover:bg-[#F8F9FA] text-xs font-semibold text-[#374151] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              title="Open browser print / Save as Vector PDF"
            >
              <Printer size={15} />
              <span>Print / Save PDF</span>
            </button>

            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={handleDownloadTestPdf}
              className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-xs hover:shadow transition-all cursor-pointer"
            >
              <Download size={15} className={isGeneratingPdf ? 'animate-bounce' : ''} />
              <span>{isGeneratingPdf ? 'Generating PDF...' : 'Download Test PDF'}</span>
            </button>
          </div>
        </div>

      </div>
    </div>,
    document.body
  );
}

export default function InvoiceGenerator({ isOpen, onClose, customer = null, customers = [], trips = [] }) {
  if (!isOpen) return null;
  return (
    <InvoiceErrorBoundary onClose={onClose}>
      <InvoiceGeneratorInner 
        onClose={onClose} 
        customer={customer} 
        customers={customers} 
        trips={trips} 
      />
    </InvoiceErrorBoundary>
  );
}
