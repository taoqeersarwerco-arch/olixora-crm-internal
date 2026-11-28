import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  Send, 
  Mail, 
  Copy, 
  Check, 
  ExternalLink, 
  MessageSquare, 
  AlertCircle, 
  CheckCircle2, 
  RefreshCw,
  FileText,
  Smartphone,
  Monitor,
  Compass,
  Settings2,
  Eye,
  Moon,
  Sun
} from 'lucide-react';
import { 
  EXPERIENCE_PRESETS, 
  detectExperiencePreset, 
  getPresetEmailSubject, 
  generateBookingEmailHtml, 
  generateBookingEmailPlainText 
} from '../services/emailTemplates';
import { 
  sendBookingConfirmationEmail, 
  createMailtoUrl, 
  createWhatsAppConfirmationUrl, 
  copyRichHtmlToClipboard, 
  copyTextToClipboard 
} from '../services/emailService';
import { useBodyScrollLock } from '../hooks/useMobileViewport';
import { useCompanySettings } from '../CompanyContext';
import EmailDispatchModal from './EmailDispatchModal';

const DEFAULT_OPERATIONS_CC = [
  'olixoratravels@gmail.com',
  'customercare@olixoratravels.com',
];

function buildDefaultCcList(companySettings) {
  const candidates = [...DEFAULT_OPERATIONS_CC];
  const orgEmail = (companySettings?.booking_email || companySettings?.support_email || '').trim();
  if (orgEmail && orgEmail.includes('@')) {
    const lowerSet = new Set(candidates.map(e => e.toLowerCase()));
    if (!lowerSet.has(orgEmail.toLowerCase())) {
      candidates.push(orgEmail);
    }
  }
  return candidates.join(', ');
}

function normalizeCcString(rawCc) {
  if (!rawCc || typeof rawCc !== 'string') return '';
  const seen = new Set();
  return rawCc
    .split(/[,;|]+/)
    .map(part => part.trim())
    .filter(part => {
      if (!part || !part.includes('@')) return false;
      const key = part.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join(', ');
}

export default function ShareInvoiceModal({
  isOpen,
  onClose,
  invoiceData = {},
  getPdfBase64 = null
}) {
  useBodyScrollLock(Boolean(isOpen));

  const { settings } = useCompanySettings();

  // Resolved Initial State derived from invoiceData
  const initialTripName = invoiceData.tripName || invoiceData.packageDesc || 'Kedarkantha Trek';
  const defaultPresetKey = detectExperiencePreset(initialTripName);
  const defaultCcValue = buildDefaultCcList(settings);
  
  const [tripName, setTripName] = useState(initialTripName);
  const [bookingType, setBookingType] = useState(invoiceData.bookingType || 'GENERAL');
  const [courseTier, setCourseTier] = useState(invoiceData.courseTier || 'None');
  const [selectedPreset, setSelectedPreset] = useState(defaultPresetKey);
  const [recipientEmail, setRecipientEmail] = useState(invoiceData.customerEmail || '');
  const [ccEmail, setCcEmail] = useState(defaultCcValue);
  const [subject, setSubject] = useState(
    getPresetEmailSubject(initialTripName, invoiceData.invoiceId)
  );
  const [operationalNote, setOperationalNote] = useState(invoiceData.operationalNote || '');
  const [customInclusions, setCustomInclusions] = useState(invoiceData.customInclusions || '');
  const [emailTheme, setEmailTheme] = useState('dark'); // 'dark' | 'light'
  const [activeTab, setActiveTab] = useState('preview'); // 'preview' | 'text'
  const [previewDevice, setPreviewDevice] = useState(() => (
    typeof window !== 'undefined' && window.innerWidth < 640 ? 'mobile' : 'desktop'
  ));
  const [mobileShareTab, setMobileShareTab] = useState('config'); // 'config' | 'preview'

  // Async States
  const [isSending, setIsSending] = useState(false);
  const [sendResult, setSendResult] = useState(null);
  const [dispatchModal, setDispatchModal] = useState({
    open: false,
    status: 'processing',
    progress: 0,
    stageLabel: '',
    subLabel: '',
  });
  const [copiedRich, setCopiedRich] = useState(false);
  const [copiedPlain, setCopiedPlain] = useState(false);
  const [isInspectingPdf, setIsInspectingPdf] = useState(false);

  // Sync state if invoiceData changes
  useEffect(() => {
    if (invoiceData.customerEmail) setRecipientEmail(invoiceData.customerEmail);
    const resolved = invoiceData.tripName || invoiceData.packageDesc || 'Kedarkantha Trek';
    setTripName(resolved);
    setSubject(getPresetEmailSubject(resolved, invoiceData.invoiceId));
    setSelectedPreset(detectExperiencePreset(resolved));
    if (invoiceData.bookingType) setBookingType(invoiceData.bookingType);
    if (invoiceData.courseTier) setCourseTier(invoiceData.courseTier);
    if (invoiceData.operationalNote) setOperationalNote(invoiceData.operationalNote);
    if (invoiceData.customInclusions !== undefined) setCustomInclusions(invoiceData.customInclusions || '');
    setSendResult(null);
  }, [invoiceData]);

  if (!isOpen) return null;

  // Handle Booking Type Change (with intelligent auto-adaptation of operational note)
  const handleBookingTypeChange = (newType) => {
    setBookingType(newType);
    if (newType === 'CUSTOMIZED' || newType === 'PRIVATE BATCH') {
      if (!operationalNote || operationalNote.includes('Standard baton registration') || operationalNote.includes('zero route alterations')) {
        setOperationalNote('Customized expedition itinerary tailored to bespoke client routing, private pacing, and flexible camp logistics. Operates under regional forest clearance permits and strict Leave-No-Trace (LNT) mountain safety protocols. Dynamic route adaptations subject to mountain terrain & weather safety.');
      }
    } else if (newType === 'GENERAL') {
      if (operationalNote.includes('Customized expedition itinerary')) {
        setOperationalNote('Standard baton registration operating under Govind Pashu Vihar National Park regulations. Includes forest clearance permits, standard designated campsite allocations, and strict Leave-No-Trace (LNT) mountain protocol. Standard itinerary with zero route alterations.');
      }
    }
  };

  // Compiled payload with live overrides
  const compiledData = {
    ...invoiceData,
    tripName: tripName.trim(),
    bookingType,
    courseTier,
    operationalNote,
    customInclusions,
    presetKey: selectedPreset,
    theme: emailTheme
  };

  const previewHtml = generateBookingEmailHtml(compiledData);
  const plainText = generateBookingEmailPlainText(compiledData);

  // Send via Hostinger SMTP Edge Relay
  const handleSendViaHostinger = async () => {
    setIsSending(true);
    setSendResult(null);
    const normalizedCc = normalizeCcString(ccEmail);
    setDispatchModal({
      open: true,
      status: 'processing',
      progress: 14,
      stageLabel: typeof getPdfBase64 === 'function' ? 'Rendering single-page A4 PDF...' : 'Preparing branded email...',
      subLabel: `To: ${recipientEmail}`,
    });

    let progressTimer = null;

    try {
      let pdfBase64 = null;
      if (typeof getPdfBase64 === 'function') {
        pdfBase64 = await getPdfBase64();
        if (!pdfBase64 || typeof pdfBase64 !== 'string' || pdfBase64.length < 500) {
          throw new Error('Invoice PDF rendering did not produce a valid attachment. Please retry so the traveler receives the exact invoice PDF.');
        }
      }

      setDispatchModal(prev => ({
        ...prev,
        progress: 42,
        stageLabel: 'Connecting to Hostinger SMTP...',
        subLabel: normalizedCc ? `CC: ${normalizedCc}` : `To: ${recipientEmail}`,
      }));

      // Smooth asymptotic creep so progress never hits a hard wall while awaiting SMTP
      progressTimer = window.setInterval(() => {
        setDispatchModal(prev => {
          if (!prev.open || prev.status !== 'processing' || prev.progress >= 95) return prev;
          const step = Math.max(0.8, (95 - prev.progress) * 0.14);
          const next = Math.min(95, prev.progress + step);
          return {
            ...prev,
            progress: next,
            stageLabel: next >= 75 ? 'Delivering voucher & CC copies...' : 'Authenticating & relaying email...',
          };
        });
      }, 220);

      const cleanId = String(invoiceData.invoiceId || 'INV').trim();
      const result = await sendBookingConfirmationEmail({
        to: recipientEmail,
        cc: normalizedCc,
        subject: subject,
        invoiceData: compiledData,
        customHtml: previewHtml,
        pdfBase64: pdfBase64,
        pdfFileName: `${cleanId}.pdf`
      });

      if (progressTimer) {
        window.clearInterval(progressTimer);
        progressTimer = null;
      }

      setSendResult(result);
      if (result.success) {
        setDispatchModal(prev => ({
          ...prev,
          progress: 100,
          stageLabel: 'Delivered! Finalizing...',
        }));
        await new Promise(resolve => setTimeout(resolve, 360));
        setDispatchModal({
          open: true,
          status: 'success',
          progress: 100,
          stageLabel: 'Email shared!',
          subLabel: '',
        });
      } else {
        setDispatchModal({
          open: true,
          status: 'error',
          progress: 100,
          stageLabel: 'SMTP Notice',
          subLabel: '',
        });
      }
    } catch (err) {
      const errMsg = err.message || 'Dispatch error occurred';
      setSendResult({
        success: false,
        error: errMsg
      });
      setDispatchModal({
        open: true,
        status: 'error',
        progress: 100,
        stageLabel: 'Dispatch failed',
        subLabel: '',
      });
    } finally {
      if (progressTimer) window.clearInterval(progressTimer);
      setIsSending(false);
    }
  };

  // Inspect PDF Attachment (opens the exact single-page PDF that gets attached)
  const handleInspectPdf = async () => {
    if (typeof getPdfBase64 !== 'function') return;
    try {
      setIsInspectingPdf(true);
      const b64 = await getPdfBase64();
      if (!b64) throw new Error('Could not render PDF preview');
      
      const byteCharacters = atob(b64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank');
    } catch (err) {
      console.error('PDF inspection failed:', err);
      alert('PDF attachment inspection could not be opened: ' + err.message);
    } finally {
      setIsInspectingPdf(false);
    }
  };

  // Copy Rich Branded Design (Pastes with official logo, green headers, cards, tables, colors into Outlook/Hostinger Webmail)
  const handleCopyRichHtml = async () => {
    const success = await copyRichHtmlToClipboard(previewHtml, plainText);
    if (success) {
      setCopiedRich(true);
      setTimeout(() => setCopiedRich(false), 3000);
    }
  };

  // Copy Plain Text (For WhatsApp / SMS)
  const handleCopyPlainDraft = async () => {
    const success = await copyTextToClipboard(plainText);
    if (success) {
      setCopiedPlain(true);
      setTimeout(() => setCopiedPlain(false), 2500);
    }
  };

  // Open in Mail Client
  const handleOpenMailClient = () => {
    const mailto = createMailtoUrl({
      to: recipientEmail,
      cc: normalizeCcString(ccEmail),
      subject: subject,
      body: plainText
    });
    window.open(mailto, '_self');
  };

  // WhatsApp Link
  const whatsAppUrl = createWhatsAppConfirmationUrl(invoiceData.customerPhone, plainText);

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-5 overflow-hidden">
      {/* Backdrop with Frosted Glass Fade */}
      <div 
        className="fixed inset-0 bg-[#163E2B]/70 backdrop-blur-md animate-backdrop-fade" 
        onClick={onClose} 
      />

      {/* Modal Dialog: Mobile Native Bottom-Sheet Slide Up / Desktop Spring Pop */}
      <div className="relative w-full max-w-5xl h-[96dvh] sm:h-auto sm:max-h-[94vh] bg-[#FFFFFF] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E2D9C8] overflow-hidden flex flex-col z-10 animate-modal-sheet sm:animate-modal-desktop sm:my-auto">
        
        {/* Header */}
        <div className="px-3.5 sm:px-6 py-3 sm:py-4 border-b border-[#E2D9C8] bg-[#F5EFE4] shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#163E2B] text-[#FDFBF7] flex items-center justify-center shadow-xs shrink-0">
                <Mail size={16} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-[#163E2B] truncate">Share confirmation &amp; invoice</h3>
                  <span className="hidden sm:inline-flex text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F5EFE4] text-[#163E2B] shrink-0 font-mono">
                    Voucher dispatch
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-[#5C584F] truncate">
                  Official branded voucher with &quot;Plan Less, Explore More&quot; via Hostinger SMTP.
                </p>
              </div>
            </div>
            <button 
              type="button"
              onClick={onClose}
              className="icon-btn-row shrink-0"
              aria-label="Close"
            >
              <X size={17} />
            </button>
          </div>

          {/* Mobile Segmented Mode Switcher */}
          <div className="flex lg:hidden items-center p-1 bg-[#F5EFE4] border border-[#E2D9C8] rounded-xl mt-2.5">
            <button
              type="button"
              onClick={() => setMobileShareTab('config')}
              className={`tab-pill flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
                mobileShareTab === 'config'
                  ? 'bg-[#FFFFFF] text-[#163E2B] shadow-xs'
                  : 'text-[#5C584F] hover:text-[#163E2B]'
              }`}
            >
              <Settings2 size={13} />
              <span>Configure &amp; dispatch</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileShareTab('preview')}
              className={`tab-pill flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
                mobileShareTab === 'preview'
                  ? 'bg-[#FFFFFF] text-[#163E2B] shadow-xs'
                  : 'text-[#5C584F] hover:text-[#163E2B]'
              }`}
            >
              <Eye size={13} />
              <span>Email preview</span>
            </button>
          </div>
        </div>

        {/* Content Body (2 Columns on large screens: Form Controls on Left, Live Preview on Right) */}
        <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-[#E2D9C8]">
          
          {/* Left Column: Email Configuration & Live Overrides */}
          <div className={`flex-1 min-h-0 lg:flex-none lg:col-span-5 p-4 sm:p-6 pb-8 sm:pb-6 space-y-4 bg-[#FFFFFF] overflow-y-auto overscroll-contain ${mobileShareTab === 'preview' ? 'hidden lg:block' : 'block animate-tab-enter'}`}>
            
            {/* Pre-Flight PDF Attachment Health & Inspection Capsule */}
            <div className="p-3.5 rounded-xl bg-[#F5EFE4]/60 border border-[#163E2B]/15 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#163E2B] text-[#FDFBF7] flex items-center justify-center text-[10.5px] font-extrabold shadow-2xs">
                    PDF
                  </div>
                  <div>
                    <div className="text-[11.5px] font-bold text-[#163E2B] flex items-center gap-1.5">
                      <span>{invoiceData.invoiceId || 'INV-250417'}.pdf</span>
                      <span className="text-[9.5px] px-1.5 py-0.5 bg-[#FFEBE7] text-[#163E2B] rounded-md font-semibold">
                        A4 Single Page
                      </span>
                    </div>
                    <div className="text-[10px] text-[#163E2B] mt-0.5">
                      Zero top gap · Zero bottom cutoff · Verified
                    </div>
                  </div>
                </div>

                {typeof getPdfBase64 === 'function' && (
                  <button
                    type="button"
                    disabled={isInspectingPdf}
                    onClick={handleInspectPdf}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#FF6F59]/35 text-[#163E2B] text-[10.5px] font-bold hover:bg-[#FFEBE7] transition-colors cursor-pointer shadow-2xs flex items-center gap-1 shrink-0"
                    title="Inspect the exact PDF attachment before dispatching email"
                  >
                    {isInspectingPdf ? <RefreshCw size={11} className="animate-spin text-[#163E2B]" /> : <FileText size={11} className="text-[#163E2B]" />}
                    <span>{isInspectingPdf ? 'Rendering...' : 'Inspect PDF'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Recipient Details */}
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#5C584F] mb-1">
                  Traveler confirmed email (to)
                </label>
                <input
                  type="email"
                  value={recipientEmail}
                  onChange={e => setRecipientEmail(e.target.value)}
                  placeholder="traveler@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2D9C8] text-xs font-semibold text-[#163E2B] focus:border-[#163E2B] focus:ring-1 focus:ring-[#163E2B] outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-semibold text-[#5C584F]">
                    Operations copy (cc)
                  </label>
                  {ccEmail !== defaultCcValue && (
                    <button
                      type="button"
                      onClick={() => setCcEmail(defaultCcValue)}
                      className="text-[10.5px] font-semibold text-[#163E2B] hover:text-[#FF6F59] transition-colors cursor-pointer"
                    >
                      Reset defaults
                    </button>
                  )}
                </div>
                <input
                  type="email"
                  multiple
                  value={ccEmail}
                  onChange={e => setCcEmail(e.target.value)}
                  placeholder="olixoratravels@gmail.com, customercare@olixoratravels.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2D9C8] bg-[#FFFFFF] text-xs font-medium text-[#163E2B] focus:border-[#163E2B] focus:ring-1 focus:ring-[#163E2B] outline-none"
                />
                <p className="text-[10px] text-[#8C857B] mt-1">
                  Comma-separated recipients included automatically. Edit anytime.
                </p>
              </div>
            </div>

            {/* Expedition / Trip Title (Accurately Bound!) */}
            <div>
              <label className="block text-[11px] font-semibold text-[#5C584F] mb-1">
                Expedition / package name
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={tripName}
                  onChange={e => {
                    const val = e.target.value;
                    setTripName(val);
                    setSubject(getPresetEmailSubject(val, invoiceData.invoiceId));
                    setSelectedPreset(detectExperiencePreset(val));
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2D9C8] text-xs font-bold text-[#163E2B] focus:border-[#163E2B] outline-none"
                />
                <Compass size={14} className="absolute right-3.5 top-3 text-[#5C584F]" />
              </div>
            </div>

            {/* Booking Type & Course Tier Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#5C584F] mb-1">
                  Package type
                </label>
                <select
                  value={bookingType}
                  onChange={e => handleBookingTypeChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] text-xs font-semibold text-[#163E2B] bg-[#FFFFFF] focus:border-[#163E2B] outline-none cursor-pointer"
                >
                  <option value="GENERAL">General (Fixed Batch)</option>
                  <option value="CUSTOMIZED">Customized (Bespoke)</option>
                  <option value="PRIVATE BATCH">Private Batch</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#5C584F] mb-1">
                  Course tier
                </label>
                <select
                  value={courseTier}
                  onChange={e => setCourseTier(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] text-xs font-semibold text-[#163E2B] bg-[#FFFFFF] focus:border-[#163E2B] outline-none cursor-pointer"
                >
                  <option value="None">None (Standard)</option>
                  <option value="Bronze">Bronze Tier</option>
                  <option value="Silver">Silver Tier</option>
                  <option value="Gold">Gold Tier</option>
                  <option value="Diamond">Diamond Tier</option>
                  <option value="Platinum">Platinum Tier</option>
                </select>
              </div>
            </div>

            {/* Subject Line */}
            <div>
              <label className="block text-[11px] font-semibold text-[#5C584F] mb-1">
                Email subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2D9C8] text-xs text-[#163E2B] font-medium focus:border-[#163E2B] outline-none"
              />
            </div>

            {/* Preset Template Selector */}
            <div>
              <label className="block text-[11px] font-semibold text-[#5C584F] mb-1">
                Experience theme preset
              </label>
              <select
                value={selectedPreset}
                onChange={e => setSelectedPreset(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2D9C8] text-xs font-semibold text-[#163E2B] bg-[#FFFFFF] focus:border-[#163E2B] outline-none cursor-pointer"
              >
                {Object.values(EXPERIENCE_PRESETS).map(p => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </div>

            {/* Bespoke Inclusions & Add-On Notes (Editable for this email) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-[#5C584F]">
                  Bespoke inclusions &amp; add-ons
                </label>
                {customInclusions && (
                  <button
                    type="button"
                    onClick={() => setCustomInclusions('')}
                    className="text-[10px] text-[#5C584F] hover:text-[#FF6F59] transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <input
                type="text"
                value={customInclusions}
                onChange={e => setCustomInclusions(e.target.value)}
                placeholder="e.g. Complimentary Microspikes, Private Tent Allocation, Luggage Hold"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2D9C8] text-xs text-[#163E2B] focus:border-[#163E2B] outline-none"
              />
              <p className="text-[10px] text-[#5C584F] mt-1">
                Highlighted as a dedicated Bento card in the confirmation email. Renders 0px if empty.
              </p>
            </div>

            {/* Itinerary & Operational Note (Editable) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-[#5C584F]">
                  Itinerary &amp; operational note
                </label>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  bookingType === 'CUSTOMIZED' || bookingType === 'PRIVATE BATCH'
                    ? 'bg-[#FFEBE7] text-[#163E2B] border border-[#FF6F59]/35'
                    : 'bg-[#F5EFE4] text-[#163E2B]'
                }`}>
                  {bookingType}
                </span>
              </div>
              <textarea
                rows={3}
                value={operationalNote}
                onChange={e => setOperationalNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] text-xs leading-relaxed text-[#5C584F] focus:border-[#163E2B] outline-none resize-none font-normal"
                placeholder="Operational notes, custom route clauses, or national park regulations..."
              />
            </div>

            {/* Financial Quick Card */}
            <div className="p-3.5 rounded-xl bg-[#FDFBF7] border border-[#E2D9C8] text-xs space-y-1.5">
              <div className="flex justify-between text-[#5C584F]">
                <span>Total Fee:</span>
                <span className="font-semibold text-[#163E2B]">₹{(invoiceData.totalAmount || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-[#5C584F]">
                <span>Advance Paid:</span>
                <span className="font-semibold text-[#FF6F59]">-₹{(invoiceData.advancePaid || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-[#E2D9C8] font-bold">
                <span className="text-[#163E2B]">Due on Day 1:</span>
                <span className="text-[#163E2B]">₹{(invoiceData.remainingDue || 0).toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Dispatch Status / Banners */}
            {sendResult && (
              <div className={`p-3.5 rounded-xl text-xs flex items-start gap-2.5 ${
                sendResult.success 
                  ? 'bg-[#FFEBE7] border border-[#FF6F59]/35 text-[#163E2B]' 
                  : 'bg-[#FFEBE7] border border-[#FF6F59]/35 text-[#163E2B]'
              }`}>
                {sendResult.success ? (
                  <CheckCircle2 size={16} className="text-[#163E2B] shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle size={16} className="text-[#FF6F59] shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-bold">
                    {sendResult.success ? 'Email Dispatched!' : 'Direct SMTP Notice'}
                  </div>
                  <div className="text-[11px] mt-0.5 leading-relaxed">
                    {sendResult.success ? (
                      `Sent via Hostinger SMTP to ${recipientEmail}. A copy was archived to ${ccEmail}.`
                    ) : (
                      sendResult.isPendingEdgeDeployment ? (
                        <span>
                          Direct SMTP Edge Function requires Hostinger credentials in Supabase. You can immediately click <strong>Copy Branded Email</strong> below and press <code>Ctrl+V</code> directly in Hostinger Webmail or Outlook!
                        </span>
                      ) : sendResult.error
                    )}
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* Right Column: Live Email Preview with Device & Theme Switcher */}
          <div className={`flex-1 min-h-0 lg:flex-none lg:col-span-7 flex flex-col bg-[#163E2B] overflow-hidden ${mobileShareTab === 'config' ? 'hidden lg:flex' : 'flex animate-tab-enter'}`}>
            
            {/* Preview Toolbar */}
            <div className="px-3 sm:px-5 py-2.5 border-b border-[#1B4A34] bg-[#0F2B1D] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
              
              {/* HTML vs Text Tabs */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === 'preview' 
                      ? 'bg-[#163E2B] text-[#FF6F59] border border-[#FF6F59]/35' 
                      : 'text-[#9BB0A3] hover:text-[#F5EFE4]'
                  }`}
                >
                  <span className="sm:hidden">Bento</span>
                  <span className="hidden sm:inline">Bento Design</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('text')}
                  className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === 'text' 
                      ? 'bg-[#163E2B] text-[#FF6F59] border border-[#FF6F59]/35' 
                      : 'text-[#9BB0A3] hover:text-[#F5EFE4]'
                  }`}
                >
                  <span className="sm:hidden">Text</span>
                  <span className="hidden sm:inline">Plain Text / WhatsApp</span>
                </button>
              </div>

              {/* Theme & Device Controls */}
              {activeTab === 'preview' && (
                <div className="flex items-center gap-2">
                  
                  {/* Theme Switcher: Dark Bento vs Light Luxe */}
                  <div className="flex items-center gap-1 bg-[#1B4A34] p-0.5 rounded-lg border border-[#2E664B]">
                    <button
                      type="button"
                      onClick={() => setEmailTheme('dark')}
                      className={`h-7 px-2.5 rounded-md text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 leading-none transition-all cursor-pointer ${
                        emailTheme === 'dark'
                          ? 'bg-[#0F2B1D] text-[#FF6F59] shadow-2xs border border-[#FF6F59]/35'
                          : 'text-[#9BB0A3] hover:text-[#FDFBF7]'
                      }`}
                      title="Obsidian Summit - Dark Luxe Bento"
                    >
                      <Moon size={13} className="shrink-0" />
                      <span>Dark</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEmailTheme('light')}
                      className={`h-7 px-2.5 rounded-md text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 leading-none transition-all cursor-pointer ${
                        emailTheme === 'light'
                          ? 'bg-[#FFFFFF] text-[#163E2B] shadow-2xs'
                          : 'text-[#9BB0A3] hover:text-[#FDFBF7]'
                      }`}
                      title="Alabaster Atelier - Light Luxe"
                    >
                      <Sun size={13} className="shrink-0" />
                      <span>Light</span>
                    </button>
                  </div>

                  {/* Device Switcher */}
                  <div className="flex items-center gap-1 bg-[#1B4A34] p-0.5 rounded-lg border border-[#2E664B]">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('desktop')}
                      className={`h-7 px-2.5 rounded-md inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold leading-none transition-all cursor-pointer ${
                        previewDevice === 'desktop'
                          ? 'bg-[#FFFFFF] text-[#163E2B] shadow-2xs font-bold'
                          : 'text-[#9BB0A3] hover:text-[#FDFBF7]'
                      }`}
                      title="Desktop Layout (600px)"
                    >
                      <Monitor size={13} className="shrink-0" />
                      <span className="hidden sm:inline">Desktop</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('mobile')}
                      className={`h-7 px-2.5 rounded-md inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold leading-none transition-all cursor-pointer ${
                        previewDevice === 'mobile'
                          ? 'bg-[#FFFFFF] text-[#163E2B] shadow-2xs font-bold'
                          : 'text-[#9BB0A3] hover:text-[#FDFBF7]'
                      }`}
                      title="Mobile Phone Simulation (390px)"
                    >
                      <Smartphone size={13} className="shrink-0" />
                      <span className="hidden sm:inline">Mobile</span>
                    </button>
                  </div>

                </div>
              )}

            </div>

            {/* Preview Viewport */}
            <div className="flex-1 p-2 sm:p-4 overflow-y-auto flex items-start sm:items-center justify-center bg-[#0B2217]">
              {activeTab === 'preview' ? (
                <div 
                  className={`transition-all duration-200 w-full ${
                    previewDevice === 'mobile' 
                      ? 'max-w-[400px] bg-[#163E2B] p-1.5 sm:p-2 rounded-2xl sm:rounded-[38px] shadow-2xl border border-[#1B4A34] sm:border-2 overflow-hidden' 
                      : 'max-w-2xl bg-transparent rounded-xl overflow-x-auto'
                  }`}
                >
                  {/* Smartphone Dynamic Island / Notch */}
                  {previewDevice === 'mobile' && (
                    <div className="hidden sm:flex w-24 h-4 bg-[#163E2B] rounded-full mx-auto my-1.5 shrink-0 items-center justify-center">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#1B4A34] mr-1.5"></div>
                      <div className="w-1.5 h-1.5 rounded-full bg-[#2E664B]"></div>
                    </div>
                  )}

                  <iframe
                    srcDoc={previewHtml}
                    title="Olixora Email Preview"
                    style={{
                      height: 'min(540px, 54dvh)',
                      borderRadius: previewDevice === 'mobile' ? '20px' : '14px'
                    }}
                    className={`${previewDevice === 'desktop' ? 'min-w-[540px] sm:min-w-0 sm:w-full' : 'w-full'} border-none block shadow-xl`}
                  />
                </div>
              ) : (
                <pre className="w-full max-w-2xl bg-[#0F2B1D] p-4 sm:p-5 rounded-xl shadow-lg border border-[#23523B] text-xs font-mono text-[#E2D9C8] whitespace-pre-wrap leading-relaxed min-h-[260px] max-h-[54dvh] overflow-y-auto">
                  {plainText}
                </pre>
              )}
            </div>

          </div>

        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-6 py-3 sm:py-3.5 border-t border-[#E2D9C8] bg-[#FFFFFF] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 safe-bottom">
          
          {/* Left Actions: Copy Branded Design vs Plain Text vs WhatsApp */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
            
            {/* Primary Copy Button: Copies Rich HTML directly to clipboard with full inline styles */}
            <button
              type="button"
              onClick={handleCopyRichHtml}
              className="icon-btn-secondary group"
              title={copiedRich ? 'Design copied to clipboard' : 'Copy branded HTML email (paste into Outlook/Hostinger Webmail)'}
              aria-label="Copy branded email"
            >
              {copiedRich ? (
                <Check size={17} className="animate-in zoom-in" />
              ) : (
                <Copy size={17} className="transition-transform duration-200 ease-spring group-hover:scale-110 group-hover:-rotate-6" />
              )}
              <span className="hidden md:inline">{copiedRich ? 'Copied' : 'Copy HTML'}</span>
            </button>

            {/* Secondary Copy Button: Plain Text */}
            <button
              type="button"
              onClick={handleCopyPlainDraft}
              className="w-11 h-11 rounded-xl border border-[#E2D9C8] bg-[#FFFFFF] hover:bg-[#F5EFE4] flex items-center justify-center shadow-2xs transition-all active:scale-90 cursor-pointer group"
              title={copiedPlain ? 'Plain text copied to clipboard' : 'Copy plain text (for SMS or WhatsApp)'}
              aria-label="Copy plain text"
            >
              {copiedPlain ? (
                <Check size={17} className="animate-in zoom-in" />
              ) : (
                <FileText size={18} className="transition-transform duration-200 ease-spring group-hover:scale-110" />
              )}
            </button>

            {/* WhatsApp Link */}
            {whatsAppUrl && (
              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noreferrer"
                className="w-11 h-11 rounded-xl border border-[#FF6F59]/30 bg-[#FFEBE7] hover:bg-[#FFEBE7]/80 flex items-center justify-center shadow-2xs transition-all active:scale-90 group"
                title="Send confirmation via WhatsApp Web"
                aria-label="Send via WhatsApp Web"
              >
                <MessageSquare size={18} className="transition-transform duration-200 ease-spring group-hover:scale-110 group-hover:rotate-6" />
              </a>
            )}

            {/* Open Mail App */}
            <button
              type="button"
              onClick={handleOpenMailClient}
              className="w-11 h-11 rounded-xl border border-[#E2D9C8] bg-[#FFFFFF] hover:bg-[#F5EFE4] flex items-center justify-center shadow-2xs transition-all active:scale-90 cursor-pointer group"
              title="Open default email application"
              aria-label="Open mail client"
            >
              <ExternalLink size={18} className="transition-transform duration-200 ease-spring group-hover:scale-110 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </button>
          </div>

          {/* Right Actions: Close / Send via Hostinger */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="w-11 h-11 rounded-xl border border-[#E2D9C8] bg-[#FFFFFF] hover:bg-[#F5EFE4] flex items-center justify-center shadow-2xs transition-all active:scale-90 cursor-pointer group"
              title="Close dispatch studio"
              aria-label="Close"
            >
              <X size={19} className="transition-transform duration-200 ease-spring group-hover:scale-110 group-hover:rotate-90" />
            </button>

            <button
              type="button"
              disabled={isSending || !recipientEmail}
              onClick={handleSendViaHostinger}
              className="icon-btn-primary disabled:opacity-50 disabled:cursor-not-allowed group"
              title="Relay official branded voucher directly via Hostinger SMTP (bookings@olixoratravels.com)"
              aria-label="Send via Hostinger SMTP"
            >
              {isSending ? (
                <RefreshCw size={18} className="animate-spin" />
              ) : (
                <Send size={18} className="transition-transform duration-200 ease-spring group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-110" />
              )}
              <span>{isSending ? 'Sending...' : 'Send via Hostinger'}</span>
            </button>
          </div>

        </div>

      </div>

      {/* Live Dispatch Progress & Completion Popup */}
      <EmailDispatchModal
        isOpen={dispatchModal.open}
        status={dispatchModal.status}
        progress={dispatchModal.progress}
        title="Sharing Confirmation Email"
        stageLabel={dispatchModal.stageLabel}
        subLabel={dispatchModal.subLabel}
        successTitle="Email Shared Successfully!"
        successDetail={`Dispatched to ${recipientEmail}${normalizeCcString(ccEmail) ? ` with CC to ${normalizeCcString(ccEmail)}` : ''}.`}
        errorDetail={
          sendResult?.isPendingEdgeDeployment
            ? 'Direct SMTP Edge Function requires Hostinger credentials in Supabase. You can open your Mail App or copy the branded HTML email.'
            : sendResult?.error
        }
        fallbackMailtoUrl={sendResult?.fallbackMailtoUrl || null}
        onClose={() => setDispatchModal(prev => ({ ...prev, open: false }))}
        onCloseParent={onClose}
      />
    </div>,
    document.body
  );
}
