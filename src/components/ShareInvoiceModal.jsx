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
import OlixoraSelect from './OlixoraSelect';
import { Button } from '@astryxdesign/core/Button';
import { logActivity } from '../services/activityLogService';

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
        logActivity({
          action: 'VOUCHER_EMAILED',
          entityType: 'email',
          entityId: invoiceData.customerId || cleanId,
          entityName: invoiceData.customerName || recipientEmail,
          invoiceNumber: cleanId,
          recipientEmail,
          summary: `Emailed booking voucher & PDF (${cleanId}.pdf) to ${invoiceData.customerName || recipientEmail} (${recipientEmail})`,
          metadata: { tripName: compiledData.tripName, hasPdf: Boolean(pdfBase64) },
        });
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
        className="fixed inset-0 bg-[#1D3B2C]/70 backdrop-blur-md animate-backdrop-fade" 
        onClick={onClose} 
      />

      {/* Modal Dialog: Mobile Native Bottom-Sheet Slide Up / Desktop Spring Pop */}
      <div className="relative w-full max-w-5xl h-[96dvh] sm:h-auto sm:max-h-[94vh] bg-[#FFFFFF] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#D4CEC2] overflow-hidden flex flex-col z-10 animate-modal-sheet sm:animate-modal-desktop sm:my-auto">
        
        {/* Header */}
        <div className="px-3.5 sm:px-6 py-3 sm:py-4 border-b border-[#D4CEC2] bg-[#E9E4DA] shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#1D3B2C] text-[#F7F4EE] flex items-center justify-center shadow-xs shrink-0">
                <Mail size={16} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-[#1D3B2C] truncate">Share confirmation &amp; invoice</h3>
                  <span className="hidden sm:inline-flex text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E9E4DA] text-[#1D3B2C] shrink-0 font-mono">
                    Voucher dispatch
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-[#4E5D55] truncate">
                  Official branded voucher with &quot;Plan Less, Explore More&quot; via Hostinger SMTP.
                </p>
              </div>
            </div>
            <Button
              label="Close"
              variant="ghost"
              size="sm"
              isIconOnly
              icon={<X size={17} />}
              onClick={onClose}
            />
          </div>

          {/* Mobile Segmented Mode Switcher */}
          <div className="flex lg:hidden items-center p-1 bg-[#E9E4DA] border border-[#D4CEC2] rounded-xl mt-2.5">
            <button
              type="button"
              onClick={() => setMobileShareTab('config')}
              className={`tab-pill flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
                mobileShareTab === 'config'
                  ? 'bg-[#FFFFFF] text-[#1D3B2C] shadow-xs'
                  : 'text-[#4E5D55] hover:text-[#1D3B2C]'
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
                  ? 'bg-[#FFFFFF] text-[#1D3B2C] shadow-xs'
                  : 'text-[#4E5D55] hover:text-[#1D3B2C]'
              }`}
            >
              <Eye size={13} />
              <span>Email preview</span>
            </button>
          </div>
        </div>

        {/* Content Body (2 Columns on large screens: Form Controls on Left, Live Preview on Right) */}
        <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-[#D4CEC2]">
          
          {/* Left Column: Email Configuration & Live Overrides */}
          <div className={`flex-1 min-h-0 lg:flex-none lg:col-span-5 p-4 sm:p-6 pb-8 sm:pb-6 space-y-4 bg-[#FFFFFF] overflow-y-auto overscroll-contain ${mobileShareTab === 'preview' ? 'hidden lg:block' : 'block animate-tab-enter'}`}>
            
            {/* Pre-Flight PDF Attachment Health & Inspection Capsule */}
            <div className="p-3.5 rounded-xl bg-[#E9E4DA]/60 border border-[#1D3B2C]/15 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#1D3B2C] text-[#F7F4EE] flex items-center justify-center text-[10.5px] font-extrabold shadow-2xs">
                    PDF
                  </div>
                  <div>
                    <div className="text-[11.5px] font-bold text-[#1D3B2C] flex items-center gap-1.5">
                      <span>{invoiceData.invoiceId || 'INV-250417'}.pdf</span>
                      <span className="text-[9.5px] px-1.5 py-0.5 bg-[#FFEBE5] text-[#1D3B2C] rounded-md font-semibold">
                        A4 Single Page
                      </span>
                    </div>
                    <div className="text-[10px] text-[#1D3B2C] mt-0.5">
                      Zero top gap · Zero bottom cutoff · Verified
                    </div>
                  </div>
                </div>

                {typeof getPdfBase64 === 'function' && (
                  <button
                    type="button"
                    disabled={isInspectingPdf}
                    onClick={handleInspectPdf}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#FF4A1C]/35 text-[#1D3B2C] text-[10.5px] font-bold hover:bg-[#FFEBE5] transition-colors cursor-pointer shadow-2xs flex items-center gap-1 shrink-0"
                    title="Inspect the exact PDF attachment before dispatching email"
                  >
                    {isInspectingPdf ? <RefreshCw size={11} className="animate-spin text-[#1D3B2C]" /> : <FileText size={11} className="text-[#1D3B2C]" />}
                    <span>{isInspectingPdf ? 'Rendering...' : 'Inspect PDF'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Recipient Details */}
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">
                  Traveler confirmed email (to)
                </label>
                <input
                  type="email"
                  value={recipientEmail}
                  onChange={e => setRecipientEmail(e.target.value)}
                  placeholder="traveler@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4CEC2] text-xs font-semibold text-[#1D3B2C] focus:border-[#1D3B2C] focus:ring-1 focus:ring-[#1D3B2C] outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-semibold text-[#4E5D55]">
                    Operations copy (cc)
                  </label>
                  {ccEmail !== defaultCcValue && (
                    <button
                      type="button"
                      onClick={() => setCcEmail(defaultCcValue)}
                      className="text-[10.5px] font-semibold text-[#1D3B2C] hover:text-[#FF4A1C] transition-colors cursor-pointer"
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FFFFFF] text-xs font-medium text-[#1D3B2C] focus:border-[#1D3B2C] focus:ring-1 focus:ring-[#1D3B2C] outline-none"
                />
                <p className="text-[10px] text-[#7A857E] mt-1">
                  Comma-separated recipients included automatically. Edit anytime.
                </p>
              </div>
            </div>

            {/* Expedition / Trip Title (Accurately Bound!) */}
            <div>
              <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4CEC2] text-xs font-bold text-[#1D3B2C] focus:border-[#1D3B2C] outline-none"
                />
                <Compass size={14} className="absolute right-3.5 top-3 text-[#4E5D55]" />
              </div>
            </div>

            {/* Booking Type & Course Tier Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">
                  Package type
                </label>
                <OlixoraSelect
                  label="Package type"
                  value={bookingType}
                  onChange={handleBookingTypeChange}
                  options={[
                    { value: 'GENERAL', label: 'General (Fixed Batch)' },
                    { value: 'CUSTOMIZED', label: 'Customized (Bespoke)' },
                    { value: 'PRIVATE BATCH', label: 'Private Batch' },
                  ]}
                  controlClassName="!bg-[#FFFFFF] !font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">
                  Course tier
                </label>
                <OlixoraSelect
                  label="Course tier"
                  value={courseTier}
                  onChange={setCourseTier}
                  options={[
                    { value: 'None', label: 'None (Standard)' },
                    { value: 'Bronze', label: 'Bronze Tier' },
                    { value: 'Silver', label: 'Silver Tier' },
                    { value: 'Gold', label: 'Gold Tier' },
                    { value: 'Diamond', label: 'Diamond Tier' },
                    { value: 'Platinum', label: 'Platinum Tier' },
                  ]}
                  controlClassName="!bg-[#FFFFFF] !font-semibold"
                />
              </div>
            </div>

            {/* Subject Line */}
            <div>
              <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">
                Email subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#D4CEC2] text-xs text-[#1D3B2C] font-medium focus:border-[#1D3B2C] outline-none"
              />
            </div>

            {/* Preset Template Selector */}
            <div>
              <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">
                Experience theme preset
              </label>
              <OlixoraSelect
                label="Experience theme preset"
                value={selectedPreset}
                onChange={setSelectedPreset}
                options={Object.values(EXPERIENCE_PRESETS).map(p => ({ value: p.id, label: p.label }))}
                controlClassName="!bg-[#FFFFFF] !font-semibold"
              />
            </div>

            {/* Bespoke Inclusions & Add-On Notes (Editable for this email) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-[#4E5D55]">
                  Bespoke inclusions &amp; add-ons
                </label>
                {customInclusions && (
                  <button
                    type="button"
                    onClick={() => setCustomInclusions('')}
                    className="text-[10px] text-[#4E5D55] hover:text-[#FF4A1C] transition-colors cursor-pointer"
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4CEC2] text-xs text-[#1D3B2C] focus:border-[#1D3B2C] outline-none"
              />
              <p className="text-[10px] text-[#4E5D55] mt-1">
                Highlighted as a dedicated Bento card in the confirmation email. Renders 0px if empty.
              </p>
            </div>

            {/* Itinerary & Operational Note (Editable) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-[#4E5D55]">
                  Itinerary &amp; operational note
                </label>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  bookingType === 'CUSTOMIZED' || bookingType === 'PRIVATE BATCH'
                    ? 'bg-[#FFEBE5] text-[#1D3B2C] border border-[#FF4A1C]/35'
                    : 'bg-[#E9E4DA] text-[#1D3B2C]'
                }`}>
                  {bookingType}
                </span>
              </div>
              <textarea
                rows={3}
                value={operationalNote}
                onChange={e => setOperationalNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4CEC2] text-xs leading-relaxed text-[#4E5D55] focus:border-[#1D3B2C] outline-none resize-none font-normal"
                placeholder="Operational notes, custom route clauses, or national park regulations..."
              />
            </div>

            {/* Financial Quick Card */}
            <div className="p-3.5 rounded-xl bg-[#E9E4DA] border border-[#D4CEC2] text-xs space-y-1.5">
              <div className="flex justify-between text-[#4E5D55]">
                <span>Total Fee:</span>
                <span className="font-semibold text-[#1D3B2C]">₹{(invoiceData.totalAmount || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-[#4E5D55]">
                <span>Advance Paid:</span>
                <span className="font-semibold text-[#FF4A1C]">-₹{(invoiceData.advancePaid || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-[#D4CEC2] font-bold">
                <span className="text-[#1D3B2C]">Due on Day 1:</span>
                <span className="text-[#1D3B2C]">₹{(invoiceData.remainingDue || 0).toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Dispatch Status / Banners */}
            {sendResult && (
              <div className={`p-3.5 rounded-xl text-xs flex items-start gap-2.5 ${
                sendResult.success 
                  ? 'bg-[#FFEBE5] border border-[#FF4A1C]/35 text-[#1D3B2C]' 
                  : 'bg-[#FFEBE5] border border-[#FF4A1C]/35 text-[#1D3B2C]'
              }`}>
                {sendResult.success ? (
                  <CheckCircle2 size={16} className="text-[#1D3B2C] shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle size={16} className="text-[#FF4A1C] shrink-0 mt-0.5" />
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
          <div className={`flex-1 min-h-0 lg:flex-none lg:col-span-7 flex flex-col bg-[#1D3B2C] overflow-hidden ${mobileShareTab === 'config' ? 'hidden lg:flex' : 'flex animate-tab-enter'}`}>
            
            {/* Preview Toolbar */}
            <div className="px-3 sm:px-5 py-2.5 border-b border-[#1B4A34] bg-[#142B1F] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
              
              {/* HTML vs Text Tabs */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === 'preview' 
                      ? 'bg-[#1D3B2C] text-[#FF4A1C] border border-[#FF4A1C]/35' 
                      : 'text-[#9BB0A3] hover:text-[#E9E4DA]'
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
                      ? 'bg-[#1D3B2C] text-[#FF4A1C] border border-[#FF4A1C]/35' 
                      : 'text-[#9BB0A3] hover:text-[#E9E4DA]'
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
                          ? 'bg-[#142B1F] text-[#FF4A1C] shadow-2xs border border-[#FF4A1C]/35'
                          : 'text-[#9BB0A3] hover:text-[#F7F4EE]'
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
                          ? 'bg-[#FFFFFF] text-[#1D3B2C] shadow-2xs'
                          : 'text-[#9BB0A3] hover:text-[#F7F4EE]'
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
                          ? 'bg-[#FFFFFF] text-[#1D3B2C] shadow-2xs font-bold'
                          : 'text-[#9BB0A3] hover:text-[#F7F4EE]'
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
                          ? 'bg-[#FFFFFF] text-[#1D3B2C] shadow-2xs font-bold'
                          : 'text-[#9BB0A3] hover:text-[#F7F4EE]'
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
            <div className="flex-1 p-2 sm:p-4 overflow-y-auto flex items-start sm:items-center justify-center bg-[#0E2017]">
              {activeTab === 'preview' ? (
                <div 
                  className={`transition-all duration-200 w-full ${
                    previewDevice === 'mobile' 
                      ? 'max-w-[400px] bg-[#1D3B2C] p-1.5 sm:p-2 rounded-2xl sm:rounded-[38px] shadow-2xl border border-[#1B4A34] sm:border-2 overflow-hidden' 
                      : 'max-w-2xl bg-transparent rounded-xl overflow-x-auto'
                  }`}
                >
                  {/* Smartphone Dynamic Island / Notch */}
                  {previewDevice === 'mobile' && (
                    <div className="hidden sm:flex w-24 h-4 bg-[#1D3B2C] rounded-full mx-auto my-1.5 shrink-0 items-center justify-center">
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
                <pre className="w-full max-w-2xl bg-[#142B1F] p-4 sm:p-5 rounded-xl shadow-lg border border-[#264D3A] text-xs font-mono text-[#D4CEC2] whitespace-pre-wrap leading-relaxed min-h-[260px] max-h-[54dvh] overflow-y-auto">
                  {plainText}
                </pre>
              )}
            </div>

          </div>

        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-6 py-3 sm:py-3.5 border-t border-[#D4CEC2] bg-[#FFFFFF] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 safe-bottom">
          
          {/* Left Actions: Copy Branded Design vs Plain Text vs WhatsApp */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
            
            {/* Primary Copy Button: Copies Rich HTML directly to clipboard with full inline styles */}
            <Button
              label={copiedRich ? 'Copied' : 'Copy HTML'}
              variant="secondary"
              size="md"
              icon={copiedRich ? <Check size={16} /> : <Copy size={16} />}
              tooltip={copiedRich ? 'Design copied to clipboard' : 'Copy branded HTML email (paste into Outlook/Hostinger Webmail)'}
              onClick={handleCopyRichHtml}
            />

            {/* Secondary Copy Button: Plain Text */}
            <Button
              label={copiedPlain ? 'Copied plain text' : 'Copy plain text'}
              variant="secondary"
              size="md"
              isIconOnly
              icon={copiedPlain ? <Check size={16} /> : <FileText size={17} />}
              tooltip={copiedPlain ? 'Plain text copied to clipboard' : 'Copy plain text (for SMS or WhatsApp)'}
              onClick={handleCopyPlainDraft}
            />

            {/* WhatsApp Link */}
            {whatsAppUrl && (
              <Button
                label="Send via WhatsApp Web"
                variant="secondary"
                size="md"
                isIconOnly
                icon={<MessageSquare size={17} className="text-[#FF4A1C]" />}
                tooltip="Send confirmation via WhatsApp Web"
                href={whatsAppUrl}
                target="_blank"
                rel="noreferrer"
              />
            )}

            {/* Open Mail App */}
            <Button
              label="Open mail client"
              variant="secondary"
              size="md"
              isIconOnly
              icon={<ExternalLink size={17} />}
              tooltip="Open default email application"
              onClick={handleOpenMailClient}
            />
          </div>

          {/* Right Actions: Close / Send via Hostinger */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <Button
              label="Close"
              variant="secondary"
              size="md"
              isIconOnly
              icon={<X size={18} />}
              tooltip="Close dispatch studio"
              onClick={onClose}
            />

            <Button
              label={isSending ? 'Sending...' : 'Send via Hostinger'}
              variant="primary"
              size="md"
              isLoading={isSending}
              isDisabled={!recipientEmail}
              icon={<Send size={17} />}
              tooltip="Relay official branded voucher directly via Hostinger SMTP"
              onClick={handleSendViaHostinger}
            />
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
