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
  Maximize2,
  RefreshCw,
  Award,
  Send,
  FlaskConical
} from 'lucide-react';
import ShareInvoiceModal from './ShareInvoiceModal';
import { useDialog } from '../Store';
import { useCompanySettings } from '../CompanyContext';
import { CANVA_LOGO_B64, CANVA_SIGNATURE_B64 } from '../assets/embedded_assets.js';
import { updateCustomer } from '../services/api';
import { 
  getNextInvoiceId, 
  recordGeneratedInvoiceId, 
  saveTravelerInvoiceSettings, 
  getTravelerInvoiceSettings 
} from '../services/invoiceService';

// Predefined Tiers for Ski Courses & Expeditions with calibrated luxury colors
export const TIER_OPTIONS = [
  { value: 'None', label: 'None (Standard)', bg: '#F3F4F6', border: '#D1D5DB', text: '#374151', dot: '#9CA3AF' },
  { value: 'Bronze', label: 'Bronze Tier', bg: '#6E3F19', border: '#9A5826', text: '#FFFFFF', dot: '#F59E0B' },
  { value: 'Silver', label: 'Silver Tier', bg: '#475569', border: '#64748B', text: '#F8FAFC', dot: '#E2E8F0' },
  { value: 'Gold', label: 'Gold Tier', bg: '#B45309', border: '#D97706', text: '#FFFBEB', dot: '#FDE047' },
  { value: 'Diamond', label: 'Diamond Tier', bg: '#0284C7', border: '#38BDF8', text: '#F0F9FF', dot: '#A5F3FC' },
  { value: 'Platinum', label: 'Platinum Tier', bg: '#18181B', border: '#A1A1AA', text: '#FAFAFA', dot: '#E4E4E7' }
];

// Booking departure types
export const BOOKING_TYPES = [
  { value: 'GENERAL', label: 'General' },
  { value: 'CUSTOMIZED', label: 'Customized' },
  { value: 'FIXED DEPARTURE', label: 'Fixed Departure' },
  { value: 'PRIVATE BATCH', label: 'Private Batch' },
  { value: 'NONE', label: 'None (Hide Pill)' }
];

export const DEFAULT_TERMS_TEXT = 'Full Payment to be made on the 1st day or the pickup day. Team Olixora will not compensate or will not be responsible for any issue created/happened due to Nature & Climate changes.';

/**
 * Predefined Operational Note Presets for the studio selector
 */
export const OPERATIONAL_PRESETS = [
  { id: 'auto', label: 'Auto-detect (follows trip & booking type)' },
  {
    id: 'custom_trek',
    label: 'Customized Trek (Route Adaptations & Private Pacing)',
    text: 'Customized expedition itinerary tailored to bespoke client routing, private pacing, and flexible camp logistics. Operates under regional forest clearance permits and strict Leave-No-Trace (LNT) mountain safety protocols. Dynamic route adaptations subject to mountain terrain & weather safety.'
  },
  {
    id: 'standard_trek',
    label: 'Standard Trek – Fixed Route (Govind Pashu Vihar)',
    text: 'Standard baton registration operating under Govind Pashu Vihar National Park regulations. Includes forest clearance permits, standard designated campsite allocations, and strict Leave-No-Trace (LNT) mountain protocol. Standard itinerary with zero route alterations.'
  },
  {
    id: 'custom_ski',
    label: 'Customized Ski Program (Gulmarg Backcountry & Pacing)',
    text: 'Bespoke alpine ski program tailored to custom progression and skill milestones under J&K Tourism & Gulmarg Snow Safety guidelines. Includes tailored backcountry access, dedicated instructor pacing, flexible slope progression, and dynamic weather-contingent route adaptations.'
  },
  {
    id: 'standard_ski',
    label: 'Alpine Ski Course – Standard (Gondola Phase 1/2 Protocol)',
    text: 'Certified alpine ski instruction operating under Jammu & Kashmir Tourism & Cable Car (Gondola) regulations. Includes Phase 1/2 backcountry ski permits, standard avalanche transceiver/probe safety protocol, daily slope transfers, and designated training terrain schedule.'
  },
  {
    id: 'mountaineering',
    label: 'High-Altitude Mountaineering Expedition',
    text: 'Technical high-altitude expedition conducted under regional alpine clearance guidelines. Acclimatization schedules, summit rotations, and camp logistics are subject to lead expedition leader assessment and dynamic mountain weather safety.'
  }
];

/**
 * Generates context-aware operational guidelines based on whether it is a Ski Course,
 * a Trek, or whether it has customized vs fixed routing.
 */
export function getSmartOperationalNote(tripName = '', bookingType = 'GENERAL', selectedTier = 'None') {
  const nameLower = (tripName || '').toLowerCase();
  const isSki = nameLower.includes('ski') || nameLower.includes('gulmarg') || nameLower.includes('snowboard') || nameLower.includes('alpine');
  const isCustomized = bookingType === 'CUSTOMIZED' || bookingType === 'PRIVATE BATCH';
  const hasTier = selectedTier && selectedTier !== 'None';

  if (isSki) {
    if (isCustomized) {
      const tierNote = hasTier ? ` ${selectedTier} Tier package privileges including expedited gear fitting and dedicated coaching.` : '';
      return `Bespoke alpine ski program tailored to custom progression and skill milestones under J&K Tourism & Gulmarg Snow Safety guidelines. Includes tailored backcountry access, dedicated instructor pacing, flexible slope progression, and dynamic weather-contingent route adaptations.${tierNote}`;
    } else {
      const tierNote = hasTier ? ` Standard ${selectedTier} Tier inclusions with designated rental gear and certified coaching.` : '';
      return `Certified alpine ski instruction operating under Jammu & Kashmir Tourism & Cable Car (Gondola) regulations. Includes Phase 1/2 backcountry ski permits, standard avalanche transceiver/probe safety protocol, daily slope transfers, and designated training terrain schedule.${tierNote}`;
    }
  }

  // Trekking / High-Altitude Expeditions
  if (isCustomized) {
    return 'Customized expedition itinerary tailored to bespoke client routing, private pacing, and flexible camp logistics. Operates under regional forest clearance permits and strict Leave-No-Trace (LNT) mountain safety protocols. Dynamic route adaptations subject to mountain terrain & weather safety.';
  }

  // Specific regional park checks
  if (nameLower.includes('kedarkantha') || nameLower.includes('har ki dun') || nameLower.includes('sankri')) {
    return 'Standard baton registration operating under Govind Pashu Vihar National Park regulations. Includes forest clearance permits, standard designated campsite allocations, and strict Leave-No-Trace (LNT) mountain protocol. Standard itinerary with zero route alterations.';
  }

  return 'Standard baton registration operating under regional forest clearance and national park regulations. Includes forest permits, standard campsite allocations, and strict Leave-No-Trace (LNT) mountain protocol. Standard itinerary with designated route checkpoints.';
}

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
  bookingType: 'GENERAL',
  selectedTier: 'None',
  autoSyncDesc: true,
  autoSyncNote: true,
  operationalSchedule: getSmartOperationalNote('Kedarkantha Trek', 'GENERAL', 'None'),
  termsConditions: DEFAULT_TERMS_TEXT,
  durationBadge: '5D|4N',
  pickupLocation: 'DEHRADUN / DEHRADUN',
  pricePerPax: 6000,
  discount: 1000,
  advancePaid: 500,
  rendezvousDate: '30th Nov, 2026.',
  rendezvousTbc: false,
  invoiceId: 'INV-TEST-250410',
  invoiceDate: '15/11/2026',
  customInclusions: ''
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
 * Global CSS styles for Canva-authentic A4 Invoice.
 * Embedded both in <head> and scoped directly inside #invoice container to ensure
 * external PDF generators (html2pdf / html2canvas) never drop styles upon cloning.
 */
export function getInvoiceCss() {
  return `
  #invoice,
  #invoice * {
    margin: 0;
    padding: 0;
    box-sizing: border-box !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  #invoice.invoice-container {
    width: 210mm;
    height: 296mm;
    min-height: 296mm;
    max-height: 296mm;
    padding: 18mm 20mm 16mm 20mm;
    margin: 0 auto;
    background: #ffffff !important;
    font-family: 'Poppins', sans-serif;
    color: #111111;
    line-height: 1.4;
    font-size: 11px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
    overflow: hidden;
    -webkit-font-smoothing: antialiased;
  }

  #invoice p {
    margin: 0;
  }

  #invoice .brand-logo-img {
    height: 50px !important;
    width: auto !important;
    max-width: 220px !important;
    object-fit: contain !important;
    display: block !important;
  }

  #invoice .signature-img {
    height: 58px !important;
    width: auto !important;
    max-width: 195px !important;
    object-fit: contain !important;
    display: block !important;
  }

  /* 1. TOP HEADER */
  #invoice .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding-bottom: 18px;
    border-bottom: 1.5px solid #E5E7EB;
  }

  #invoice .brand-left {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  #invoice .brand-address {
    font-family: 'Roboto Mono', monospace;
    font-size: 8.5px;
    font-weight: 500;
    color: #4B5563;
    letter-spacing: 0.9px;
    text-transform: uppercase;
    margin-top: 2px;
  }

  #invoice .header-right {
    text-align: right;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
  }

  #invoice .invoice-title {
    font-family: 'Poppins', sans-serif;
    font-size: 28px;
    font-weight: 600;
    letter-spacing: 7px;
    color: #111111;
    margin-right: -7px;
    margin-bottom: 6px;
    line-height: 1.1;
    text-transform: uppercase;
  }

  #invoice .meta-grid {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 10px;
  }

  #invoice .meta-row {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 8px;
  }

  #invoice .meta-label {
    font-family: 'Roboto Mono', monospace;
    font-weight: 500;
    color: #6B7280;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    font-size: 9.5px;
  }

  #invoice .meta-colon {
    font-family: 'Roboto Mono', monospace;
    color: #9CA3AF;
  }

  #invoice .meta-value {
    font-family: 'Roboto Mono', monospace;
    font-weight: 600;
    color: #111111;
    font-size: 10px;
    min-width: 108px;
    text-align: right;
  }

  /* 2. EXPEDITION BANNER */
  #invoice .expedition-banner {
    display: flex;
    justify-content: space-between;
    align-items: stretch;
    margin-top: 26px;
    gap: 16px;
  }

  #invoice .banner-left {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 10px;
    flex: 1;
    min-width: 0;
    overflow-wrap: break-word;
    word-break: break-word;
  }

  #invoice .pill-dark {
    font-family: 'Roboto Mono', monospace;
    background: #111111;
    color: #ffffff;
    font-size: 8.5px;
    font-weight: 600;
    letter-spacing: 1.2px;
    padding: 4.5px 14px;
    border-radius: 9999px;
    text-transform: uppercase;
    display: inline-block;
    width: fit-content;
  }

  #invoice .expedition-heading {
    font-family: 'Poppins', sans-serif;
    font-size: 28px;
    font-weight: 600;
    color: #111111;
    letter-spacing: -0.4px;
    line-height: 1.15;
  }

  #invoice .expedition-heading.heading-md {
    font-size: 22px;
    letter-spacing: -0.3px;
    line-height: 1.2;
  }

  #invoice .expedition-heading.heading-sm {
    font-size: 17.5px;
    letter-spacing: -0.25px;
    line-height: 1.25;
  }

  #invoice .expedition-heading.heading-xs {
    font-size: 15.5px;
    letter-spacing: -0.2px;
    line-height: 1.28;
  }

  #invoice .banner-right {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: flex-end;
    gap: 10px;
    flex-shrink: 0;
  }

  #invoice .banner-pills-row {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  #invoice .pill-outline {
    font-family: 'Roboto Mono', monospace;
    background: #ffffff;
    color: #111111;
    border: 1.2px solid #D1D5DB;
    font-size: 8.5px;
    font-weight: 600;
    letter-spacing: 1.1px;
    padding: 3.5px 12px;
    border-radius: 9999px;
    text-transform: uppercase;
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  #invoice .pill-dot {
    width: 4.5px;
    height: 4.5px;
    border-radius: 50%;
    background: #054E2B;
    display: inline-block;
  }

  #invoice .duration-box {
    background: #054E2B;
    color: #ffffff;
    border-radius: 12px;
    padding: 10px 24px;
    text-align: center;
    min-width: 136px;
    box-shadow: 0 4px 10px rgba(5, 78, 43, 0.14);
  }

  #invoice .duration-label {
    font-family: 'Roboto Mono', monospace;
    font-size: 8px;
    font-weight: 500;
    letter-spacing: 2px;
    color: #A7F3D0;
    text-transform: uppercase;
    margin-bottom: 2px;
  }

  #invoice .duration-value {
    font-family: 'Poppins', sans-serif;
    font-size: 25px;
    font-weight: 600;
    letter-spacing: 0.5px;
    line-height: 1.1;
  }

  /* 3. DUAL INFO CARDS */
  #invoice .info-cards-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
    margin-top: 26px;
  }

  #invoice .info-card {
    background: #F8F9FA;
    border: 1px solid #E5E7EB;
    border-radius: 12px;
    padding: 16px 20px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-height: 126px;
  }

  #invoice .card-header-label {
    font-family: 'Roboto Mono', monospace;
    font-size: 8.5px;
    font-weight: 600;
    letter-spacing: 0.9px;
    color: #6B7280;
    text-transform: uppercase;
    margin-bottom: 6px;
  }

  #invoice .card-main-title {
    font-family: 'Poppins', sans-serif;
    font-size: 16px;
    font-weight: 600;
    color: #111111;
    line-height: 1.25;
    margin-bottom: 4px;
  }

  #invoice .card-subtext {
    font-family: 'Poppins', sans-serif;
    font-size: 10px;
    font-weight: 400;
    color: #374151;
    line-height: 1.5;
  }

  #invoice .card-divider {
    height: 1px;
    background: #E5E7EB;
    margin: 12px 0 9px 0;
  }

  #invoice .card-footer-meta {
    font-family: 'Roboto Mono', monospace;
    font-size: 8.5px;
    font-weight: 600;
    letter-spacing: 0.7px;
    color: #1F2937;
    text-transform: uppercase;
  }

  /* 4. LINE ITEMS TABLE */
  #invoice .items-table {
    width: 100%;
    border-collapse: separate !important;
    border-spacing: 0 !important;
    margin-top: 26px;
    border-radius: 10px;
    overflow: hidden;
    border: 1px solid #E5E7EB;
  }

  #invoice .items-table thead th {
    font-family: 'Roboto Mono', monospace;
    background: #F8F9FA;
    color: #374151;
    font-size: 8.5px;
    font-weight: 600;
    letter-spacing: 0.9px;
    padding: 12px 16px;
    text-align: left;
    text-transform: uppercase;
    border-bottom: 1px solid #E5E7EB;
  }

  #invoice .items-table th.col-pax {
    text-align: center;
    width: 56px;
  }

  #invoice .items-table th.col-price {
    text-align: right;
    width: 106px;
  }

  #invoice .items-table th.col-total {
    text-align: right;
    width: 108px;
  }

  #invoice .items-table tbody td {
    padding: 18px 16px;
    font-size: 10.5px;
    vertical-align: middle;
    background: #ffffff;
  }

  #invoice .package-title-cell {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  #invoice .package-name {
    font-family: 'Poppins', sans-serif;
    font-size: 14px;
    font-weight: 600;
    color: #111111;
    line-height: 1.25;
  }

  #invoice .package-name.pkg-sm {
    font-size: 12.5px;
    line-height: 1.3;
  }

  #invoice .package-badge {
    font-family: 'Roboto Mono', monospace;
    display: inline-block;
    background: #F3F4F6;
    border: 1px solid #E5E7EB;
    color: #4B5563;
    font-size: 8px;
    font-weight: 600;
    padding: 2.5px 9px;
    border-radius: 5px;
    width: fit-content;
    letter-spacing: 0.6px;
  }

  #invoice .custom-inclusions-line {
    font-family: 'Poppins', sans-serif;
    font-size: 8px;
    line-height: 1.3;
    color: #054E2B;
    background: #F0FDF4;
    border: 1px solid #BBF7D0;
    border-radius: 4px;
    padding: 2.5px 7px;
    margin-top: 2px;
    display: inline-block;
    max-width: fit-content;
  }

  #invoice .custom-inclusions-line .inclusions-bullet {
    color: #054E2B;
    font-weight: 700;
    margin-right: 2px;
  }

  #invoice .cell-pax {
    font-family: 'Roboto Mono', monospace;
    text-align: center;
    font-weight: 600;
    font-size: 11.5px;
    color: #111111;
  }

  #invoice .cell-price {
    font-family: 'Roboto Mono', monospace;
    text-align: right;
    font-weight: 500;
    font-size: 11.5px;
    color: #374151;
    white-space: nowrap;
  }

  #invoice .cell-total {
    font-family: 'Roboto Mono', monospace;
    text-align: right;
    font-weight: 600;
    font-size: 11.5px;
    color: #111111;
    white-space: nowrap;
  }

  /* 5. BOTTOM TWO-COLUMN SPLIT */
  #invoice .bottom-split {
    display: grid;
    grid-template-columns: 1.04fr 0.96fr;
    gap: 22px;
    margin-top: 26px;
    align-items: stretch;
  }

  /* LEFT OPERATIONAL & TERMS CARD */
  #invoice .operational-card {
    background: #F8F9FA;
    border: 1px solid #E5E7EB;
    border-radius: 12px;
    padding: 18px 20px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 16px;
  }

  #invoice .section-tag {
    font-family: 'Roboto Mono', monospace;
    font-size: 8.5px;
    font-weight: 600;
    letter-spacing: 0.7px;
    color: #111111;
    text-transform: uppercase;
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 6px;
  }

  #invoice .green-bullet {
    width: 5.5px;
    height: 5.5px;
    border-radius: 50%;
    background: #054E2B;
    display: inline-block;
    flex-shrink: 0;
  }

  #invoice .section-body-text {
    font-family: 'Poppins', sans-serif;
    font-size: 9.5px;
    font-weight: 400;
    color: #374151;
    line-height: 1.6;
  }

  /* RIGHT FINANCIAL SECTION */
  #invoice .financial-section {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 16px;
  }

  #invoice .fin-rows {
    display: flex;
    flex-direction: column;
    gap: 9px;
    padding: 4px 4px 0 4px;
  }

  #invoice .fin-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
  }

  #invoice .fin-label {
    font-family: 'Roboto Mono', monospace;
    font-size: 9px;
    font-weight: 500;
    color: #4B5563;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }

  #invoice .fin-value {
    font-family: 'Roboto Mono', monospace;
    font-weight: 600;
    color: #111111;
    font-size: 11px;
    white-space: nowrap;
  }

  #invoice .fin-value.credit {
    color: #15803D;
  }

  #invoice .fin-divider {
    height: 1px;
    background: #E5E7EB;
    margin: 5px 0;
  }

  #invoice .status-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }

  #invoice .status-label {
    font-family: 'Roboto Mono', monospace;
    font-size: 9px;
    font-weight: 500;
    color: #4B5563;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  #invoice .status-badge {
    font-family: 'Roboto Mono', monospace;
    font-weight: 700;
    color: #054E2B;
    background: #ECFDF5;
    border: 1px solid #A7F3D0;
    padding: 3px 9px;
    border-radius: 5px;
    text-transform: uppercase;
    letter-spacing: 0.7px;
    font-size: 8.5px;
    white-space: nowrap;
  }

  /* DARK GREEN NET BALANCE CARD */
  #invoice .balance-card {
    background: #054E2B;
    color: #ffffff;
    border-radius: 12px;
    padding: 16px 18px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    box-shadow: 0 4px 12px rgba(5, 78, 43, 0.16);
  }

  #invoice .bal-left {
    display: flex;
    flex-direction: column;
    gap: 5px;
    flex: 1;
    min-width: 0;
  }

  #invoice .bal-title-row {
    font-family: 'Roboto Mono', monospace;
    font-size: 7.8px;
    font-weight: 600;
    letter-spacing: 0.7px;
    text-transform: uppercase;
    display: flex;
    align-items: center;
    gap: 5px;
    color: #86EFAC;
  }

  #invoice .neon-bullet {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: #86EFAC;
    flex-shrink: 0;
  }

  #invoice .bal-due-date {
    font-family: 'Roboto Mono', monospace;
    font-size: 8.5px;
    color: #F3F4F6;
    font-weight: 400;
    line-height: 1.4;
  }

  #invoice .bal-right {
    text-align: right;
    flex-shrink: 0;
  }

  #invoice .bal-amount {
    font-family: 'Poppins', sans-serif;
    font-size: 22px;
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.3px;
    color: #FFFFFF;
    white-space: nowrap;
  }

  #invoice .bal-amount-sub {
    font-family: 'Roboto Mono', monospace;
    font-size: 7.5px;
    font-weight: 600;
    letter-spacing: 0.7px;
    text-transform: uppercase;
    color: #86EFAC;
    margin-top: 4px;
    white-space: nowrap;
  }

  /* 6. STACKED EXECUTIVE SIGNATURE BLOCK */
  #invoice .signature-wrapper {
    display: flex;
    justify-content: flex-end;
    margin-top: 24px;
    margin-bottom: 14px;
  }

  #invoice .signature-box {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    width: 220px;
  }

  #invoice .signature-img-wrap {
    display: flex;
    justify-content: flex-end;
    align-items: flex-end;
    width: 100%;
    padding-bottom: 6px;
  }

  #invoice .signature-line {
    height: 1.2px;
    background: #94A3B8;
    width: 100%;
    margin-bottom: 7px;
  }

  #invoice .signature-text-col {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
  }

  #invoice .signatory-name {
    font-family: 'Poppins', sans-serif;
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 1.6px;
    color: #111111;
    text-transform: uppercase;
  }

  #invoice .signatory-title {
    font-family: 'Roboto Mono', monospace;
    font-size: 7.5px;
    font-weight: 500;
    letter-spacing: 0.9px;
    color: #6B7280;
    text-transform: uppercase;
  }

  /* 7. BOTTOM FOOTER */
  #invoice .footer-section {
    border-top: 1.5px solid #E5E7EB;
    padding-top: 12px;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 16px;
  }

  #invoice .footer-left {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  #invoice .footer-tagline {
    font-family: 'Poppins', sans-serif;
    font-size: 8px;
    font-weight: 500;
    letter-spacing: 0.8px;
    color: #6B7280;
    text-transform: uppercase;
  }

  #invoice .footer-url {
    font-family: 'Roboto Mono', monospace;
    font-size: 8.5px;
    font-weight: 600;
    letter-spacing: 1px;
    color: #054E2B;
    text-transform: uppercase;
  }

  #invoice .footer-right {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 3px;
    text-align: right;
  }

  #invoice .footer-doc-label {
    font-family: 'Roboto Mono', monospace;
    font-size: 7.5px;
    font-weight: 500;
    letter-spacing: 0.9px;
    color: #9CA3AF;
    text-transform: uppercase;
  }

  #invoice .footer-doc-ref {
    font-family: 'Roboto Mono', monospace;
    font-size: 8px;
    font-weight: 600;
    letter-spacing: 0.8px;
    color: #4B5563;
    text-transform: uppercase;
  }
`;
}

/**
 * The Canva HTML Template String with exact visual tokens, extracted authentic assets,
 * and precise A4 proportions (210mm x 297mm) ensuring signature & footer are never cut off.
 */
export function buildCanvaHtml(data, settings) {
  const companyLogo = settings?.logo_url || CANVA_LOGO_B64;
  const companySignature = settings?.signature_url || CANVA_SIGNATURE_B64;

  const tierStyle = TIER_OPTIONS.find(t => t.value === data.selectedTier && t.value !== 'None');
  const tierBadgeHtml = tierStyle ? `
    <span style="
      background: ${tierStyle.bg};
      border: 1.2px solid ${tierStyle.border};
      color: ${tierStyle.text};
      font-family: 'Roboto Mono', monospace;
      font-size: 8px;
      font-weight: 600;
      letter-spacing: 1px;
      padding: 3px 11px;
      border-radius: 9999px;
      text-transform: uppercase;
      display: inline-flex;
      align-items: center;
      gap: 4.5px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.12);
    ">
      <span style="width: 4.5px; height: 4.5px; border-radius: 50%; background: ${tierStyle.dot}; display: inline-block;"></span>
      ${tierStyle.value.toUpperCase()} TIER
    </span>` : '';

  const bookingBadgeHtml = (data.bookingType && data.bookingType !== 'NONE') ? `
    <span class="pill-outline"><span class="pill-dot"></span> ${data.bookingType}</span>` : '';

  const tableTierBadge = tierStyle 
    ? `· ${tierStyle.value.toUpperCase()} TIER` 
    : (data.bookingType && data.bookingType !== 'NONE' ? `· ${data.bookingType}` : 'GENERAL');

  const nameLen = (data.expeditionName || '').trim().length;
  const headingSizeClass = nameLen > 45
    ? 'heading-xs'
    : (nameLen > 32 ? 'heading-sm' : (nameLen > 22 ? 'heading-md' : ''));

  const pkgSizeClass = (data.packageDesc || '').trim().length > 35 ? 'pkg-sm' : '';

  const invoiceCss = getInvoiceCss();

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,300;0,400;0,500;0,600;0,700&family=Roboto+Mono:ital,wght@0,400;0,500;0,600;0,700&display=swap" rel="stylesheet">
<style id="olixora-invoice-head-styles">
  @page { size: A4 portrait; margin: 0; }
  html, body {
    margin: 0;
    padding: 0;
    width: 210mm;
    height: 296mm;
    background: #ffffff;
    overflow: hidden;
  }
${invoiceCss}
</style>
</head>
<body>
  <div class="invoice-container" id="invoice" style="width: 210mm; height: 296mm; min-height: 296mm; max-height: 296mm; padding: 18mm 20mm 16mm 20mm; margin: 0 auto; background: #ffffff; font-family: 'Poppins', sans-serif; color: #111111; display: flex; flex-direction: column; justify-content: space-between; box-sizing: border-box; position: relative; overflow: hidden;">
    <style id="olixora-invoice-scoped-styles">
${invoiceCss}
    </style>
    
    <div>
      <!-- 1. TOP HEADER -->
      <div class="header">
        <div class="brand-left">
          <img src="${companyLogo}" class="brand-logo-img" style="height: 50px; width: auto; max-width: 220px; object-fit: contain; display: block;" crossorigin="anonymous" alt="Olixora Logo" />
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
          <div class="pill-dark">${data.expeditionBadge}</div>
          <div class="expedition-heading ${headingSizeClass}">${data.expeditionName}</div>
        </div>
        <div class="banner-right">
          <div class="banner-pills-row">
            ${bookingBadgeHtml}
            ${tierBadgeHtml}
          </div>
          <div class="duration-box">
            <div class="duration-label">DURATION</div>
            <div class="duration-value">${data.durationBadge}</div>
          </div>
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
                <span class="package-name ${pkgSizeClass}">${data.packageDesc}</span>
                <span class="package-badge">${data.durationBadge} ${tableTierBadge}</span>
                ${data.customInclusions ? `
                <div class="custom-inclusions-line">
                  <span class="inclusions-bullet">✦</span> <strong>INCLUDED ADD-ONS:</strong> ${data.customInclusions}
                </div>` : ''}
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
              ${data.operationalSchedule || getSmartOperationalNote(data.expeditionName, data.bookingType, data.selectedTier)}
            </p>
          </div>
          <div>
            <div class="section-tag"><span class="green-bullet"></span> TERMS &amp; CONDITIONS</div>
            <p class="section-body-text">
              ${data.termsConditions || DEFAULT_TERMS_TEXT}
            </p>
          </div>
        </div>

        <!-- Financial Calculation -->
        <div class="financial-section">
          <div class="fin-rows">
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
    </div>

    <!-- 6. STACKED EXECUTIVE SIGNATURE & 7. BALANCED FOOTER AT BOTTOM -->
    <div>
      <div class="signature-wrapper">
        <div class="signature-box">
          <div class="signature-img-wrap">
            <img src="${companySignature}" class="signature-img" style="height: 58px; width: auto; max-width: 195px; object-fit: contain; display: block;" crossorigin="anonymous" alt="Authorized Signature" />
          </div>
          <div class="signature-line"></div>
          <div class="signature-text-col">
            <div class="signatory-name">FAIZAN FIROZ</div>
            <div class="signatory-title">C.E.O. OLIXORA</div>
          </div>
        </div>
      </div>

      <div class="footer-section">
        <div class="footer-left">
          <div class="footer-tagline">OLIXORA &bull; EXPEDITIONS &bull; SKI COURSES &amp; HIGH-ALTITUDE TREKS</div>
          <div class="footer-url">WWW.OLIXORATRAVELS.COM</div>
        </div>
        <div class="footer-right">
          <div class="footer-doc-label">AUTHORIZED ELECTRONIC INVOICE</div>
          <div class="footer-doc-ref">REF: ${data.invoiceId}</div>
        </div>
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

function InvoiceGeneratorInner({ onClose, customer = null, customers = [], trips = [], onInvoiceSaved = null }) {
  const { showAlert } = useDialog();
  const { settings } = useCompanySettings();

  // Mode: 'test' (Sandbox) vs 'live' (Production CRM Save).
  // If opened directly for a registered traveler, default to 'live' mode; otherwise 'test'
  const [activeMode, setActiveMode] = useState(customer ? 'live' : 'test');
  
  // Script readiness & Zoom scale
  const [isPdfReady, setIsPdfReady] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(0.72); // Default to 72% so entire A4 fits without scrolling
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [mobileStudioTab, setMobileStudioTab] = useState('edit'); // 'edit' | 'preview' on smaller devices
  const iframeRef = useRef(null);

  // Auto-calibrate zoom on smaller screens so document fits without clipping
  const getMobileFitZoom = () => {
    if (typeof window === 'undefined') return 0.44;
    if (window.innerWidth < 640) {
      return Math.max(0.36, Math.min(0.48, Number(((window.innerWidth - 28) / 794).toFixed(2))));
    }
    return window.innerWidth < 1024 ? 0.58 : 0.72;
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setPreviewZoom(getMobileFitZoom());
    }
  }, []);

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
      const savedSettings = getTravelerInvoiceSettings(customer.id) || {};

      const bookingType = savedSettings.bookingType || 'GENERAL';
      const selectedTier = savedSettings.selectedTier || 'None';
      const opNote = savedSettings.operationalSchedule || getSmartOperationalNote(trip?.name || customer.trip || 'Kedarkantha Trek', bookingType, selectedTier);

      const realId = (customer.invoice_number && customer.invoice_number.trim()) || 
        (customer.invoice_pdf_url?.match(/INV-\d+/i)?.[0]?.toUpperCase()) || 
        getNextInvoiceId(customers);
      const initialInvId = customer ? realId : (realId ? `INV-TEST-${realId.replace(/^INV-/, '')}` : 'INV-TEST-250410');

      return {
        customerName: customer.name || 'Traveler Name',
        customerEmail: customer.email || 'traveler@example.com',
        customerPhone: customer.phone || '+91 00000 00000',
        partySizeText: pax === 1 ? '1 PERSON (SOLO)' : `${pax} PERSONS (GROUP)`,
        pax: pax,
        expeditionName: trip?.name || customer.trip || 'Kedarkantha Trek',
        packageDesc: savedSettings.packageDesc || (trip ? `${trip.name} Expedition` : (customer.trip || 'Kedarkantha Winter Trek')),
        expeditionBadge: trip?.category ? trip.category.toUpperCase() : (trip?.name?.toLowerCase().includes('ski') ? 'ALPINE SKI PROGRAM' : 'WINTER SUMMIT TREKKING'),
        bookingType: bookingType,
        selectedTier: selectedTier,
        autoSyncDesc: !savedSettings.packageDesc,
        autoSyncNote: !savedSettings.operationalSchedule,
        operationalSchedule: opNote,
        termsConditions: savedSettings.termsConditions || DEFAULT_TERMS_TEXT,
        durationBadge: trip?.duration ? (trip.duration.includes('|') ? trip.duration : `${trip.duration}D|${Math.max(1, trip.duration - 1)}N`) : '5D|4N',
        pickupLocation: savedSettings.pickupLocation || (trip?.location ? `${trip.location.toUpperCase()} / ${trip.location.toUpperCase()}` : 'DEHRADUN / DEHRADUN'),
        pricePerPax: pricePerPax,
        discount: discount,
        advancePaid: advancePaid,
        rendezvousDate: rDate,
        rendezvousTbc: rTbc,
        invoiceId: initialInvId,
        invoiceDate: new Date().toLocaleDateString('en-GB'),
        customInclusions: customer.custom_inclusions || savedSettings.customInclusions || ''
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
    const savedSettings = getTravelerInvoiceSettings(c.id) || {};

    const bookingType = savedSettings.bookingType || 'GENERAL';
    const selectedTier = savedSettings.selectedTier || 'None';
    const opNote = savedSettings.operationalSchedule || getSmartOperationalNote(trip?.name || c.trip || 'Kedarkantha Trek', bookingType, selectedTier);

    const realId = (c.invoice_number && c.invoice_number.trim()) || 
      (c.invoice_pdf_url?.match(/INV-\d+/i)?.[0]?.toUpperCase()) || 
      getNextInvoiceId(customers);

    const invId = activeMode === 'live'
      ? realId
      : (realId ? `INV-TEST-${realId.replace(/^INV-/, '')}` : 'INV-TEST-250410');

    setFormData({
      customerName: c.name || 'Traveler Name',
      customerEmail: c.email || 'traveler@example.com',
      customerPhone: c.phone || '+91 00000 00000',
      partySizeText: pax === 1 ? '1 PERSON (SOLO)' : `${pax} PERSONS (GROUP)`,
      pax: pax,
      expeditionName: trip?.name || c.trip || 'Kedarkantha Trek',
      packageDesc: savedSettings.packageDesc || (trip ? `${trip.name} Expedition` : (c.trip || 'Kedarkantha Winter Trek')),
      expeditionBadge: trip?.category ? trip.category.toUpperCase() : (trip?.name?.toLowerCase().includes('ski') ? 'ALPINE SKI PROGRAM' : 'WINTER SUMMIT TREKKING'),
      bookingType: bookingType,
      selectedTier: selectedTier,
      autoSyncDesc: !savedSettings.packageDesc,
      autoSyncNote: !savedSettings.operationalSchedule,
      operationalSchedule: opNote,
      termsConditions: savedSettings.termsConditions || DEFAULT_TERMS_TEXT,
      durationBadge: trip?.duration ? (trip.duration.includes('|') ? trip.duration : `${trip.duration}D|${Math.max(1, trip.duration - 1)}N`) : '5D|4N',
      pickupLocation: savedSettings.pickupLocation || (trip?.location ? `${trip.location.toUpperCase()} / ${trip.location.toUpperCase()}` : 'DEHRADUN / DEHRADUN'),
      pricePerPax: pricePerPax,
      discount: discount,
      advancePaid: advancePaid,
      rendezvousDate: rDate,
      rendezvousTbc: rTbc,
      invoiceId: invId,
      invoiceDate: new Date().toLocaleDateString('en-GB'),
      customInclusions: c.custom_inclusions || savedSettings.customInclusions || ''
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

  // Payload for ShareInvoiceModal (Official confirmation & voucher)
  const shareInvoicePayload = {
    customerName: formData.customerName,
    customerEmail: formData.customerEmail,
    customerPhone: formData.customerPhone,
    invoiceId: formData.invoiceId,
    invoiceDate: formData.invoiceDate,
    tripName: formData.expeditionName || formData.packageDesc || customer?.trip || 'Kedarkantha Trek',
    packageDesc: formData.packageDesc,
    duration: formData.durationBadge || '5D|4N',
    bookingType: formData.bookingType || 'GENERAL',
    courseTier: formData.selectedTier || 'None',
    pickupLocation: formData.pickupLocation,
    rendezvousDate: rendezvousDisplay,
    pax: formData.pax,
    totalAmount: packageTotal,
    discount: formData.discount,
    advancePaid: formData.advancePaid,
    remainingDue: remainingDue,
    operationalNote: formData.operationalSchedule,
    customInclusions: formData.customInclusions || '',
    invoicePdfUrl: customer?.invoice_file_url || customer?.invoice_pdf_url || '',
    customLogoUrl: settings?.logo_url || null
  };

  // Dedicated helper to render pixel-perfect A4 invoice to PDF with 100% Preview === PDF parity
  const renderInvoiceToPdf = async (htmlContent, filename = 'Invoice.pdf', returnBase64 = false) => {
    if (!window.html2pdf) {
      console.error('html2pdf library is not loaded');
      return null;
    }

    // 1. Clean up any legacy or lingering position-fix style overrides that force position:fixed on .html2pdf__container
    const legacyOverride = document.getElementById('olixora-html2pdf-position-fix');
    if (legacyOverride) {
      legacyOverride.remove();
    }

    let targetElement = null;
    let tempIframe = null;

    // 2. Prefer rendering from the live preview iframe where fonts, SVG vectors, and styles are already 100% computed
    if (iframeRef.current && iframeRef.current.contentDocument) {
      targetElement = iframeRef.current.contentDocument.getElementById('invoice');
    }

    // 3. Fallback: If live preview iframe is not mounted or not ready, render into a clean isolated offscreen iframe
    if (!targetElement) {
      tempIframe = document.createElement('iframe');
      tempIframe.style.position = 'fixed';
      tempIframe.style.left = '-9999px';
      tempIframe.style.top = '0';
      tempIframe.style.width = '794px';
      tempIframe.style.height = '1123px';
      tempIframe.style.opacity = '0';
      tempIframe.style.pointerEvents = 'none';
      tempIframe.style.border = 'none';
      document.body.appendChild(tempIframe);
      tempIframe.srcdoc = htmlContent;

      await new Promise(resolve => {
        tempIframe.onload = resolve;
      });
      await new Promise(resolve => setTimeout(resolve, 350));
      targetElement = tempIframe.contentDocument?.getElementById('invoice');
    }

    if (!targetElement) {
      throw new Error('Could not find #invoice element for PDF generation');
    }

    try {
      // 4. Calibrated A4 PDF Options:
      // - width: 794, height: 1122 prevents the 1-pixel rounding overflow (1853 > 1852) that triggers 2nd page splits
      // - scrollX: 0, scrollY: 0, x: 0, y: 0 eliminates all parent scroll drift (fixes top empty gap & bottom cutoff)
      // - scale: 1.65 gives razor-sharp lines and text matching live preview while staying under ~180 KB
      // - quality: 0.86 keeps the file safely within the <= 300 KB budget
      const opt = {
        margin: 0,
        filename: filename,
        image: { type: 'jpeg', quality: 0.86 },
        html2canvas: {
          scale: 1.65,
          useCORS: true,
          logging: false,
          letterRendering: true,
          backgroundColor: '#ffffff',
          scrollX: 0,
          scrollY: 0,
          x: 0,
          y: 0,
          width: 794,
          height: 1122,
          windowWidth: 794,
          windowHeight: 1122
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
        pagebreak: { mode: 'css' }
      };

      const worker = window.html2pdf().set(opt).from(targetElement);

      if (returnBase64) {
        const pdfUri = await worker.outputPdf('datauristring');
        if (pdfUri && pdfUri.includes(',')) {
          const base64Data = pdfUri.split(',')[1];
          const estimatedKb = Math.round((base64Data.length * 3) / 4 / 1024);
          console.log(`[Olixora Invoice PDF] Generated ${filename} - Size: ${estimatedKb} KB`);
          return base64Data;
        }
        return null;
      } else {
        await worker.save();
        return true;
      }
    } catch (err) {
      console.error('renderInvoiceToPdf failed:', err);
      throw err;
    } finally {
      if (tempIframe && tempIframe.parentNode) {
        tempIframe.parentNode.removeChild(tempIframe);
      }
    }
  };

  // Helper to extract PDF Base64 for direct Hostinger SMTP attachment
  const getPdfBase64 = async () => {
    try {
      const cleanInvoiceId = formData.invoiceId.trim();
      const filename = `${cleanInvoiceId}.pdf`;
      return await renderInvoiceToPdf(invoiceHtml, filename, true);
    } catch (e) {
      console.warn('PDF base64 extraction failed:', e);
      return null;
    }
  };

  // Generate & Download Invoice (In Live Mode: saves to traveler in Supabase & advances ID sequence)
  const handleGenerateInvoice = async () => {
    try {
      setIsGeneratingPdf(true);
      const isLive = activeMode === 'live' && selectedCustomerId !== 'sample_canva';
      const cleanInvoiceId = formData.invoiceId.trim();

      // 1. If in Live Mode and an actual traveler is selected, save to Supabase
      if (isLive) {
        const targetCustomer = customers.find(c => c.id === selectedCustomerId) || customer;
        if (targetCustomer) {
          const updatePayload = {
            invoice_number: cleanInvoiceId,
            invoice_date: new Date().toISOString().split('T')[0],
            budget: formData.discount ? String(formData.discount).trim() : '',
            amount_paid: parseFloat(formData.advancePaid) || 0,
            total_amount: (parseFloat(formData.pricePerPax) || 0) * (parseInt(formData.pax) || 1)
          };

          await updateCustomer(targetCustomer.id, updatePayload);

          // Persist traveler-specific invoice settings
          saveTravelerInvoiceSettings(targetCustomer.id, {
            bookingType: formData.bookingType,
            selectedTier: formData.selectedTier,
            pickupLocation: formData.pickupLocation,
            packageDesc: formData.packageDesc,
            operationalSchedule: formData.operationalSchedule,
            termsConditions: formData.termsConditions,
            customInclusions: formData.customInclusions || ''
          });

          // Notify parent Customer360 to refresh table
          if (onInvoiceSaved) {
            onInvoiceSaved({ ...targetCustomer, ...updatePayload });
          }
        }
      }

      // 2. Always record the invoice ID in sequence tracker so future ones progress (+1)
      recordGeneratedInvoiceId(cleanInvoiceId);

      // 3. Generate & Download PDF via dedicated high-fidelity sandbox
      const filename = `${cleanInvoiceId}.pdf`;

      if (window.html2pdf) {
        await renderInvoiceToPdf(invoiceHtml, filename, false);
      } else {
        iframeRef.current?.contentWindow?.print();
      }

      if (isLive) {
        showAlert(
          'Invoice Generated & Associated',
          `Invoice ${cleanInvoiceId} successfully associated with ${formData.customerName} in the database and downloaded.`,
          'success'
        );
      } else {
        showAlert(
          'Test PDF Downloaded',
          `Test invoice ${cleanInvoiceId} downloaded locally to your computer. (Test sandbox mode — zero records written to database).`,
          'success'
        );
      }
    } catch (err) {
      console.error('PDF Generation error:', err);
      showAlert('Download Fallback', 'Opening native vector print window...', 'info');
      iframeRef.current?.contentWindow?.print();
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadTestPdf = handleGenerateInvoice;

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
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden">
      {/* Backdrop with Frosted Glass Fade */}
      <div className="fixed inset-0 bg-[#163E2B]/60 backdrop-blur-md animate-backdrop-fade" onClick={onClose} />

      {/* Main Studio Container: Mobile Native Bottom-Sheet Slide Up / Desktop Spring Pop */}
      <div className="relative w-full max-w-7xl h-[96dvh] sm:h-[95vh] bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl shadow-2xl border-0 sm:border border-[#E6DFD1] overflow-hidden flex flex-col z-10 animate-modal-sheet sm:animate-modal-desktop sm:my-auto">
        
        {/* ─── 1. TOP APP BAR ─── */}
        <div className="flex items-center justify-between px-3 sm:px-6 py-2.5 sm:py-3.5 border-b border-[#E6DFD1] bg-[#F7F3EA] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#163E2B] text-[#FDFBF7] flex items-center justify-center shadow-xs shrink-0">
              <FileText size={16} />
            </div>
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h2 className="text-sm sm:text-base font-bold text-[#163E2B]">Invoice Studio</h2>
                <span className="text-[9px] sm:text-[10px] font-semibold px-1.5 sm:px-2 py-0.5 rounded-full bg-[#E8F0EC] text-[#163E2B] font-mono">
                  Canva Engine
                </span>
              </div>
              <p className="text-[11px] text-[#6B8074] hidden md:block">
                Pixel-matched vector recreation with official brand logo, digital signature, and automated settlement.
              </p>
            </div>
          </div>

          {/* Center Mode Switcher (Test Sandbox vs Live Production) */}
          <div className="hidden sm:flex items-center bg-[#E6DFD1]/60 p-1 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setActiveMode('test');
                setFormData(prev => ({
                  ...prev,
                  invoiceId: prev.invoiceId.startsWith('INV-TEST-') 
                    ? prev.invoiceId 
                    : `INV-TEST-${prev.invoiceId.replace(/^INV-/, '')}`
                }));
              }}
              className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                activeMode === 'test'
                  ? 'bg-[#FFFDF9] text-[#163E2B] shadow-xs font-bold'
                  : 'text-[#6B8074] hover:text-[#163E2B]'
              }`}
            >
              <FlaskConical size={13} />
              <span>Test Sandbox</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveMode('live');
                setFormData(prev => ({
                  ...prev,
                  invoiceId: prev.invoiceId.startsWith('INV-TEST-')
                    ? (customer?.invoice_number || getNextInvoiceId(customers))
                    : prev.invoiceId
                }));
              }}
              className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                activeMode === 'live'
                  ? 'bg-[#FFFDF9] text-[#163E2B] shadow-xs font-bold'
                  : 'text-[#6B8074] hover:text-[#163E2B]'
              }`}
            >
              <CheckCircle2 size={13} />
              <span>Live Mode (Save to DB)</span>
            </button>
          </div>

          <button
            onClick={onClose}
            className="icon-btn-row shrink-0"
            title="Close Invoice Studio"
            aria-label="Close Invoice Studio"
          >
            <X size={17} />
          </button>
        </div>

        {/* ─── 2. SANDBOX / LIVE ALERT BANNER ─── */}
        {activeMode === 'test' ? (
          <div className="px-3 sm:px-6 py-1.5 sm:py-2 bg-[#FFEBE7] border-b border-[#FF6F59]/35 text-[11px] sm:text-[11.5px] text-[#163E2B] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#FF6F59] shrink-0" />
              <span className="font-semibold">Test Sandbox:</span>
              <span className="truncate">
                Downloads are local. Zero DB records modified.
              </span>
            </div>
            <div className="text-[10px] sm:text-[11px] font-mono text-[#163E2B] hidden sm:block shrink-0">
              ID: {formData.invoiceId}
            </div>
          </div>
        ) : (
          <div className="px-3 sm:px-6 py-1.5 sm:py-2 bg-[#FFEBE7] border-b border-[#FF6F59]/35 text-[11px] sm:text-[11.5px] text-[#163E2B] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#FF6F59] shrink-0" />
              <span className="font-semibold">Live Mode:</span>
              <span className="truncate">
                Saves <strong>{formData.invoiceId}</strong> to <strong>{formData.customerName}</strong>.
              </span>
            </div>
            <div className="text-[10px] sm:text-[11px] font-mono text-[#163E2B] font-semibold hidden sm:block shrink-0">
              ID: {formData.invoiceId}
            </div>
          </div>
        )}

        {/* Mobile Sandbox / Live Mode Switcher + Studio Mode Switcher */}
        <div className="sm:hidden px-3 pt-2 bg-[#FFFDF9] flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveMode('test');
              setFormData(prev => ({
                ...prev,
                invoiceId: prev.invoiceId.startsWith('INV-TEST-')
                  ? prev.invoiceId
                  : `INV-TEST-${prev.invoiceId.replace(/^INV-/, '')}`
              }));
            }}
            className={`flex-1 h-9 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 leading-none cursor-pointer border ${
              activeMode === 'test'
                ? 'bg-[#FFEBE7] text-[#163E2B] border-[#FF6F59]/40 font-bold'
                : 'bg-[#F5EFE4] text-[#5C584F] border-[#E2D9C8]'
            }`}
          >
            <FlaskConical size={14} className="shrink-0" />
            <span>Test Sandbox</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveMode('live');
              setFormData(prev => ({
                ...prev,
                invoiceId: prev.invoiceId.startsWith('INV-TEST-')
                  ? (customer?.invoice_number || getNextInvoiceId(customers))
                  : prev.invoiceId
              }));
            }}
            className={`flex-1 h-9 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 leading-none cursor-pointer border ${
              activeMode === 'live'
                ? 'bg-[#163E2B] text-[#FDFBF7] border-[#163E2B] font-bold'
                : 'bg-[#F5EFE4] text-[#5C584F] border-[#E2D9C8]'
            }`}
          >
            <CheckCircle2 size={14} className="shrink-0" />
            <span>Live Save</span>
          </button>
        </div>

        {/* Mobile Studio Mode Switcher (Major E-commerce & Mobile App Pattern) */}
        <div className="lg:hidden px-3 py-2 bg-[#FFFDF9] border-b border-[#E6DFD1] flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileStudioTab('edit')}
            className={`tab-pill flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              mobileStudioTab === 'edit'
                ? 'bg-[#163E2B] text-[#FDFBF7] shadow-xs'
                : 'bg-[#F7F3EA] text-[#2F4C3D] hover:text-[#163E2B]'
            }`}
          >
            <Sliders size={13} />
            <span>Edit Details</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileStudioTab('preview')}
            className={`tab-pill flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              mobileStudioTab === 'preview'
                ? 'bg-[#163E2B] text-[#FDFBF7] shadow-xs'
                : 'bg-[#F7F3EA] text-[#2F4C3D] hover:text-[#163E2B]'
            }`}
          >
            <Eye size={13} />
            <span>A4 Preview</span>
            <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono transition-colors ${mobileStudioTab === 'preview' ? 'bg-[#FFFDF9]/20 text-[#FDFBF7]' : 'bg-[#FFEBE7] text-[#163E2B]'}`}>
              Vector
            </span>
          </button>
        </div>

        {/* ─── 3. SPLIT WORKSPACE: CONTROLS & LIVE PREVIEW ─── */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          
          {/* LEFT: CONFIGURATION SIDEBAR */}
          <div className={`w-full lg:w-[390px] flex-1 min-h-0 lg:flex-none lg:shrink-0 bg-[#F7F3EA] border-r border-[#E6DFD1] overflow-y-auto overscroll-contain p-4 sm:p-5 pb-10 sm:pb-6 space-y-5 ${mobileStudioTab === 'edit' ? 'block animate-tab-enter' : 'hidden lg:block'}`}>
            
            {/* Quick Traveler Picker */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-[#2F4C3D] flex items-center justify-between">
                <span>Select test subject</span>
                <span className="text-[10px] text-[#163E2B] font-semibold cursor-pointer hover:underline" onClick={() => handleSelectCustomer('sample_canva')}>
                  Reset Canva Sample
                </span>
              </label>
              <select
                value={selectedCustomerId}
                onChange={e => handleSelectCustomer(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs font-medium text-[#163E2B] focus:border-[#163E2B] focus:ring-4 focus:ring-[#163E2B]/10 transition-all outline-none cursor-pointer shadow-2xs"
              >
                <option value="sample_canva">Canva Sample: Rushi Patel (Kedarkantha Trek)</option>
                {customers && customers.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {c.trip || 'Tour Package'} ({c.status || 'Active'})
                  </option>
                ))}
              </select>
            </div>

            {/* Section A: Traveler Identity */}
            <div className="space-y-3 pt-2 border-t border-[#E6DFD1]">
              <div className="text-xs font-semibold text-[#163E2B] flex items-center gap-1.5">
                <User size={13} className="text-[#163E2B]" />
                <span>01. Traveler identity</span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">Full Name</label>
                <input
                  type="text"
                  value={formData.customerName}
                  onChange={e => setFormData({ ...formData, customerName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.customerEmail}
                    onChange={e => setFormData({ ...formData, customerEmail: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">Phone / WhatsApp</label>
                  <input
                    type="text"
                    value={formData.customerPhone}
                    onChange={e => setFormData({ ...formData, customerPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">Party Size Display</label>
                <input
                  type="text"
                  value={formData.partySizeText}
                  onChange={e => setFormData({ ...formData, partySizeText: e.target.value })}
                  placeholder="e.g. 1 PERSON (SOLO)"
                  className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none"
                />
              </div>
            </div>

            {/* Section B: Expedition Logistics */}
            <div className="space-y-3 pt-2 border-t border-[#E6DFD1]">
              <div className="text-xs font-semibold text-[#163E2B] flex items-center gap-1.5">
                <Compass size={13} className="text-[#163E2B]" />
                <span>02. Expedition logistics</span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">Expedition Banner Title</label>
                <input
                  type="text"
                  value={formData.expeditionName}
                  onChange={e => {
                    const val = e.target.value;
                    setFormData(prev => ({
                      ...prev,
                      expeditionName: val,
                      packageDesc: prev.autoSyncDesc ? val : prev.packageDesc,
                      operationalSchedule: prev.autoSyncNote ? getSmartOperationalNote(val, prev.bookingType, prev.selectedTier) : prev.operationalSchedule
                    }));
                  }}
                  placeholder="e.g. Basic Ski Course – Gulmarg"
                  className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs font-bold text-[#163E2B] focus:border-[#163E2B] outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-semibold text-[#2F4C3D]">Line Item Description</label>
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, packageDesc: prev.expeditionName, autoSyncDesc: true }))}
                    className="text-[10px] text-[#163E2B] hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                    title="Sync with Banner Title"
                  >
                    <RefreshCw size={10} />
                    <span>Sync with Title</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={formData.packageDesc}
                  onChange={e => setFormData({ ...formData, packageDesc: e.target.value, autoSyncDesc: false })}
                  placeholder="e.g. Basic Ski Course – Gulmarg (9D/8N Training Plan)"
                  className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none"
                />
                <p className="text-[10px] text-[#6B8074] mt-0.5">
                  Reflected in the financial line items table under Expedition Description.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">Category Badge</label>
                  <input
                    type="text"
                    value={formData.expeditionBadge}
                    onChange={e => setFormData({ ...formData, expeditionBadge: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">Duration Box</label>
                  <input
                    type="text"
                    value={formData.durationBadge}
                    onChange={e => setFormData({ ...formData, durationBadge: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none"
                  />
                </div>
              </div>

              {/* Booking Type & Tier Options */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">Booking Type</label>
                  <select
                    value={formData.bookingType}
                    onChange={e => {
                      const bt = e.target.value;
                      setFormData(prev => ({
                        ...prev,
                        bookingType: bt,
                        operationalSchedule: prev.autoSyncNote ? getSmartOperationalNote(prev.expeditionName, bt, prev.selectedTier) : prev.operationalSchedule
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none cursor-pointer"
                  >
                    {BOOKING_TYPES.map(bt => (
                      <option key={bt.value} value={bt.value}>{bt.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">Course Tier</label>
                  <select
                    value={formData.selectedTier}
                    onChange={e => {
                      const tier = e.target.value;
                      setFormData(prev => ({
                        ...prev,
                        selectedTier: tier,
                        operationalSchedule: prev.autoSyncNote ? getSmartOperationalNote(prev.expeditionName, prev.bookingType, tier) : prev.operationalSchedule
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none cursor-pointer font-medium"
                  >
                    {TIER_OPTIONS.map(to => (
                      <option key={to.value} value={to.value}>{to.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Live Tier Pill Preview */}
              {formData.selectedTier && formData.selectedTier !== 'None' && (
                <div className="p-2.5 rounded-xl bg-[#FFFDF9] border border-[#E6DFD1] flex items-center justify-between shadow-2xs">
                  <span className="text-[10.5px] font-medium text-[#6B8074]">Active Tier Pill:</span>
                  <span 
                    style={{
                      backgroundColor: TIER_OPTIONS.find(t => t.value === formData.selectedTier)?.bg,
                      borderColor: TIER_OPTIONS.find(t => t.value === formData.selectedTier)?.border,
                      color: TIER_OPTIONS.find(t => t.value === formData.selectedTier)?.text,
                    }}
                    className="text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded-full border flex items-center gap-1.5 shadow-xs"
                  >
                    <span 
                      style={{ backgroundColor: TIER_OPTIONS.find(t => t.value === formData.selectedTier)?.dot }}
                      className="w-1.5 h-1.5 rounded-full"
                    />
                    {formData.selectedTier} Tier
                  </span>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">Pickup / Transit Hub</label>
                <input
                  type="text"
                  list="transit-hubs-options"
                  value={formData.pickupLocation}
                  onChange={e => setFormData({ ...formData, pickupLocation: e.target.value })}
                  placeholder="e.g. DEHRADUN / DEHRADUN"
                  className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none"
                />
                <datalist id="transit-hubs-options">
                  {(settings?.transit_hubs || [
                    'DEHRADUN / DEHRADUN',
                    'RISHIKESH / HARIDWAR',
                    'SRINAGAR / GULMARG',
                    'MANALI / KULLU',
                    'CHANDIGARH'
                  ]).map((hub, idx) => (
                    <option key={idx} value={hub} />
                  ))}
                </datalist>
              </div>

              {/* Rendezvous Date & Due Date Synchronization */}
              <div className="p-3 rounded-xl bg-[#FFFDF9] border border-[#E6DFD1] space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-[#2F4C3D]">Rendezvous Date</label>
                  <label className="flex items-center gap-1.5 text-[11px] text-[#6B8074] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.rendezvousTbc}
                      onChange={e => setFormData({ ...formData, rendezvousTbc: e.target.checked })}
                      className="rounded border-[#D4CBB8] text-[#163E2B] focus:ring-[#163E2B]"
                    />
                    <span>Unscheduled / TBC</span>
                  </label>
                </div>
                
                <input
                  type="text"
                  disabled={formData.rendezvousTbc}
                  value={formData.rendezvousDate}
                  onChange={e => setFormData({ ...formData, rendezvousDate: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border border-[#E6DFD1] text-xs text-[#163E2B] ${
                    formData.rendezvousTbc ? 'bg-[#F7F3EA] text-[#6B8074] cursor-not-allowed' : 'bg-[#FFFDF9]'
                  }`}
                  placeholder="e.g. 30th Nov, 2026."
                />

                <div className="text-[10.5px] text-[#163E2B] font-medium pt-1 flex items-center gap-1">
                  <CheckCircle2 size={12} />
                  <span>Due Date strictly matches: <strong>{dueDateDisplay}</strong></span>
                </div>
              </div>

            </div>

            {/* Section C: Financials & Settlement */}
            <div className="space-y-3 pt-2 border-t border-[#E6DFD1]">
              <div className="text-xs font-semibold text-[#163E2B] flex items-center gap-1.5">
                <DollarSign size={13} className="text-[#163E2B]" />
                <span>03. Pricing &amp; settlement (₹ INR)</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">Pax Count</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.pax}
                    onChange={e => setFormData({ ...formData, pax: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">Price PP (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.pricePerPax}
                    onChange={e => setFormData({ ...formData, pricePerPax: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">Discount Applied (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.discount}
                    onChange={e => setFormData({ ...formData, discount: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">Advance Collected (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.advancePaid}
                    onChange={e => setFormData({ ...formData, advancePaid: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none"
                  />
                </div>
              </div>

              {/* Settlement summary readout */}
              <div className="p-3 rounded-xl bg-[#FFFDF9] border border-[#E6DFD1] space-y-1.5 text-xs">
                <div className="flex justify-between text-[#6B8074]">
                  <span>Package Total:</span>
                  <span className="font-semibold text-[#163E2B]">{formatINR(packageTotal)}</span>
                </div>
                <div className="flex justify-between text-[#163E2B]">
                  <span>Discount Applied:</span>
                  <span className="font-semibold">- {formatINR(formData.discount)}</span>
                </div>
                <div className="flex justify-between text-[#163E2B]">
                  <span>Advance Paid:</span>
                  <span className="font-semibold">- {formatINR(formData.advancePaid)}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-[#E6DFD1] font-bold">
                  <span className="text-[#163E2B]">Balance Payable:</span>
                  <span className={remainingDue > 0 ? 'text-[#163E2B]' : 'text-[#163E2B]'}>
                    {formatINR(remainingDue)}
                  </span>
                </div>
              </div>

            </div>

            {/* Section D: Operational Schedule & Legal Terms */}
            <div className="space-y-3 pt-2 border-t border-[#E6DFD1]">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold text-[#163E2B] flex items-center gap-1.5">
                  <FileText size={13} className="text-[#163E2B]" />
                  <span>04. Operational notes &amp; terms</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const smartNote = getSmartOperationalNote(formData.expeditionName, formData.bookingType, formData.selectedTier);
                    setFormData(prev => ({
                      ...prev,
                      operationalSchedule: smartNote
                    }));
                  }}
                  title="Re-generate smart note based on trip title and booking type"
                  className="text-[10.5px] font-medium text-[#163E2B] hover:text-[#0F2B1D] flex items-center gap-1 px-2 py-0.5 rounded-md hover:bg-[#FFEBE7] transition-colors cursor-pointer"
                >
                  <Sparkles size={11} />
                  <span>Reformulate</span>
                </button>
              </div>

              {/* Preset Selector */}
              <div>
                <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">Operational Note Preset</label>
                <select
                  onChange={e => {
                    const presetId = e.target.value;
                    if (presetId === 'auto') {
                      const note = getSmartOperationalNote(formData.expeditionName, formData.bookingType, formData.selectedTier);
                      setFormData(prev => ({ ...prev, autoSyncNote: true, operationalSchedule: note }));
                    } else {
                      const matched = OPERATIONAL_PRESETS.find(p => p.id === presetId);
                      if (matched && matched.text) {
                        setFormData(prev => ({ ...prev, autoSyncNote: false, operationalSchedule: matched.text }));
                      }
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none cursor-pointer"
                >
                  {OPERATIONAL_PRESETS.map(preset => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Auto Sync Toggle */}
              <div className="flex items-center justify-between px-1">
                <label className="flex items-center gap-1.5 text-[11px] text-[#2F4C3D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.autoSyncNote}
                    onChange={e => {
                      const checked = e.target.checked;
                      setFormData(prev => ({
                        ...prev,
                        autoSyncNote: checked,
                        operationalSchedule: checked
                          ? getSmartOperationalNote(prev.expeditionName, prev.bookingType, prev.selectedTier)
                          : prev.operationalSchedule
                      }));
                    }}
                    className="rounded border-[#D4CBB8] text-[#163E2B] focus:ring-[#163E2B]"
                  />
                  <span>Auto-reformulate when Trip or Booking Type changes</span>
                </label>
              </div>

              {/* Operational Schedule Textarea */}
              <div>
                <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">
                  Expedition &amp; Operational Schedule (Note)
                </label>
                <textarea
                  rows={3}
                  value={formData.operationalSchedule}
                  onChange={e => setFormData({ ...formData, operationalSchedule: e.target.value, autoSyncNote: false })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none leading-relaxed resize-y"
                  placeholder="Operational schedule note..."
                />
              </div>

              {/* Bespoke Inclusions / Add-Ons (Optional) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-semibold text-[#2F4C3D]">
                    Bespoke Inclusions &amp; Add-On Notes (Optional)
                  </label>
                  {formData.customInclusions && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, customInclusions: '' })}
                      className="text-[10px] text-[#6B8074] hover:text-[#FF6F59] transition-colors cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={formData.customInclusions || ''}
                  onChange={e => setFormData({ ...formData, customInclusions: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none"
                  placeholder="e.g. Complimentary Microspikes, Private Tent Allocation, Luggage Hold in Dehradun"
                />
                <p className="text-[10.5px] text-[#6B8074] mt-1 leading-normal">
                  Itemized add-ons highlighted on booking confirmation email and noted on tax invoice. Leave empty if standard.
                </p>
              </div>

              {/* Terms & Conditions Textarea */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-semibold text-[#2F4C3D]">Terms &amp; Conditions</label>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, termsConditions: DEFAULT_TERMS_TEXT })}
                    className="text-[10px] text-[#6B8074] hover:text-[#163E2B] cursor-pointer"
                  >
                    Reset default
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={formData.termsConditions}
                  onChange={e => setFormData({ ...formData, termsConditions: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none leading-relaxed resize-y"
                  placeholder="Terms and conditions..."
                />
              </div>
            </div>

            {/* Section E: Meta */}
            <div className="space-y-3 pt-2 border-t border-[#E6DFD1]">
              <div className="text-xs font-semibold text-[#163E2B] flex items-center gap-1.5">
                <Calendar size={13} className="text-[#163E2B]" />
                <span>05. Invoice meta &amp; identifiers</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">Invoice ID</label>
                  <input
                    type="text"
                    value={formData.invoiceId}
                    onChange={e => setFormData({ ...formData, invoiceId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs font-mono text-[#163E2B] focus:border-[#163E2B] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">Invoice Date</label>
                  <input
                    type="text"
                    value={formData.invoiceDate}
                    onChange={e => setFormData({ ...formData, invoiceDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DFD1] bg-[#FFFDF9] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none"
                  />
                </div>
              </div>
            </div>

          </div>

          {/* RIGHT: LIVE IFRAME PREVIEW CANVAS WITH DOCKED SUB-HEADER */}
          <div className={`flex-1 min-h-0 bg-[#E6DFD1] flex flex-col overflow-hidden border-l border-[#E6DFD1] ${mobileStudioTab === 'preview' ? 'flex animate-tab-enter' : 'hidden lg:flex'}`}>
            
            {/* 1. Dedicated Top Control Bar (Never overlaps the invoice document) */}
            <div className="px-3 sm:px-5 py-2 sm:py-2.5 bg-[#FFFDF9] border-b border-[#E6DFD1] flex flex-wrap sm:flex-nowrap items-center justify-between shrink-0 shadow-sm z-10 gap-2">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Eye size={15} className="text-[#163E2B]" />
                <span className="text-xs font-bold text-[#163E2B] tracking-tight">Invoice Preview</span>
                <span className="text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 rounded-md bg-[#F7F3EA] text-[#2F4C3D] font-mono border border-[#E6DFD1]">
                  A4 Vector
                </span>
              </div>

              {/* Zoom & View Controls */}
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewZoom(prev => Math.max(0.3, Number((prev - 0.06).toFixed(2))))}
                  className="w-7 h-7 inline-flex items-center justify-center hover:bg-[#F5EFE4] rounded-lg border border-[#E2D9C8] transition-colors cursor-pointer shrink-0"
                  title="Zoom Out"
                  aria-label="Zoom out"
                >
                  <ZoomOut size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewZoom(getMobileFitZoom())}
                  className={`h-7 px-2.5 inline-flex items-center justify-center rounded-lg text-[10px] sm:text-[11px] font-semibold border leading-none transition-all cursor-pointer ${
                    previewZoom <= 0.5 
                      ? 'bg-[#163E2B] text-[#FDFBF7] border-[#163E2B] shadow-sm' 
                      : 'bg-[#FFFFFF] hover:bg-[#F5EFE4] text-[#163E2B] border-[#E2D9C8]'
                  }`}
                  title="Fit to mobile/tablet screen"
                >
                  Fit Screen
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewZoom(0.72)}
                  className={`hidden sm:inline-flex h-7 px-2.5 items-center justify-center rounded-lg text-[11px] font-semibold border leading-none transition-all cursor-pointer ${
                    previewZoom === 0.72 
                      ? 'bg-[#163E2B] text-[#FDFBF7] border-[#163E2B] shadow-sm' 
                      : 'bg-[#FFFFFF] hover:bg-[#F5EFE4] text-[#163E2B] border-[#E2D9C8]'
                  }`}
                >
                  Fit Page (72%)
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewZoom(1.0)}
                  className={`h-7 px-2.5 inline-flex items-center justify-center rounded-lg text-[10px] sm:text-[11px] font-semibold border leading-none transition-all cursor-pointer ${
                    previewZoom === 1.0 
                      ? 'bg-[#163E2B] text-[#FDFBF7] border-[#163E2B] shadow-sm' 
                      : 'bg-[#FFFFFF] hover:bg-[#F5EFE4] text-[#163E2B] border-[#E2D9C8]'
                  }`}
                >
                  100%
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewZoom(prev => Math.min(1.4, Number((prev + 0.06).toFixed(2))))}
                  className="w-7 h-7 inline-flex items-center justify-center hover:bg-[#F5EFE4] rounded-lg border border-[#E2D9C8] transition-colors cursor-pointer shrink-0"
                  title="Zoom In"
                  aria-label="Zoom in"
                >
                  <ZoomIn size={14} />
                </button>
                <span className="text-[10px] sm:text-[11px] font-mono text-[#5C584F] min-w-[34px] text-right font-semibold tabular-nums">
                  {Math.round(previewZoom * 100)}%
                </span>
              </div>
            </div>

            {/* 2. Scrollable Canvas Viewport (True Scaled Flow Box — Zero Clipping on 360px Phones) */}
            <div className="flex-1 overflow-auto p-2.5 sm:p-6 flex flex-col items-center justify-start">
              <div
                style={{
                  width: `${Math.round(794 * previewZoom)}px`,
                  height: `${Math.round(1123 * previewZoom)}px`
                }}
                className="mx-auto shrink-0 overflow-hidden bg-[#FFFDF9] shadow-2xl rounded-sm border border-[#D4CBB8] transition-[width,height] duration-150"
              >
                <div
                  style={{
                    width: '794px',
                    height: '1123px',
                    transform: `scale(${previewZoom})`,
                    transformOrigin: 'top left'
                  }}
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
          </div>

        </div>

        {/* ─── 4. BOTTOM ACTION TOOLBAR (MOBILE THUMB-OPTIMIZED WITH SAFE AREA) ─── */}
        <div className="px-3 sm:px-6 py-2.5 sm:py-3.5 border-t border-[#E6DFD1] bg-[#FFFDF9] flex flex-col sm:flex-row items-center justify-between gap-2.5 shrink-0 safe-bottom">
          <div className="flex items-center justify-between w-full sm:w-auto gap-2 text-xs">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FDFBF7] border border-[#E2D9C8]">
              <span className="text-[#5C584F]">Due:</span>
              <span className="font-bold text-[#163E2B]">{formatINRShort(remainingDue)}</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FDFBF7] border border-[#E2D9C8]">
              <span className="text-[#5C584F]">Status:</span>
              <span className="font-bold text-[#163E2B] truncate max-w-[140px]">{txStatus}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            {/* 1. Print / Save PDF Button */}
            <button
              type="button"
              onClick={handleNativePrint}
              className="icon-btn-secondary group"
              title="Print Vector Invoice / Save as PDF"
              aria-label="Print or save as PDF"
            >
              <Printer size={18} className="transition-transform duration-200 ease-spring group-hover:-translate-y-0.5 group-hover:scale-110" />
              <span className="hidden md:inline">Print</span>
            </button>

            {/* 2. Share Voucher & Invoice Email Button */}
            <button
              type="button"
              onClick={() => setIsShareModalOpen(true)}
              className="icon-btn-secondary group"
              title="Share Booking Confirmation & Invoice via Hostinger Domain Email"
              aria-label="Share voucher via email"
            >
              <Send size={18} className="transition-transform duration-200 ease-spring group-hover:rotate-12 group-hover:scale-110" />
              <span className="hidden sm:inline">Email Voucher</span>
            </button>

            {/* 3. Primary Generate & Associate / Download PDF Button */}
            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={handleGenerateInvoice}
              className="icon-btn-primary disabled:opacity-50 group"
              title={activeMode === 'live' && selectedCustomerId !== 'sample_canva' ? 'Generate & Associate Invoice (PDF)' : 'Download Test PDF'}
              aria-label={activeMode === 'live' && selectedCustomerId !== 'sample_canva' ? 'Generate & Associate Invoice' : 'Download Test PDF'}
            >
              {isGeneratingPdf ? (
                <RefreshCw size={18} className="animate-spin" />
              ) : (
                <Download size={18} className="transition-transform duration-200 ease-spring group-hover:translate-y-0.5" />
              )}
              <span>{activeMode === 'live' && selectedCustomerId !== 'sample_canva' ? 'Generate PDF' : 'Download Test PDF'}</span>
            </button>
          </div>
        </div>

        {/* ─── 5. SHARE & EMAIL DISPATCH STUDIO ─── */}
        <ShareInvoiceModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          invoiceData={shareInvoicePayload}
          getPdfBase64={getPdfBase64}
        />

      </div>
    </div>,
    document.body
  );
}

export default function InvoiceGenerator({ isOpen, onClose, customer = null, customers = [], trips = [], onInvoiceSaved = null }) {
  if (!isOpen) return null;
  return (
    <InvoiceErrorBoundary onClose={onClose}>
      <InvoiceGeneratorInner 
        onClose={onClose} 
        customer={customer} 
        customers={customers} 
        trips={trips} 
        onInvoiceSaved={onInvoiceSaved}
      />
    </InvoiceErrorBoundary>
  );
}
