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

export default function ShareInvoiceModal({
  isOpen,
  onClose,
  invoiceData = {},
  getPdfBase64 = null
}) {
  if (!isOpen) return null;

  // Resolved Initial State derived from invoiceData
  const initialTripName = invoiceData.tripName || invoiceData.packageDesc || 'Kedarkantha Trek';
  const defaultPresetKey = detectExperiencePreset(initialTripName);
  
  const [tripName, setTripName] = useState(initialTripName);
  const [bookingType, setBookingType] = useState(invoiceData.bookingType || 'GENERAL');
  const [courseTier, setCourseTier] = useState(invoiceData.courseTier || 'None');
  const [selectedPreset, setSelectedPreset] = useState(defaultPresetKey);
  const [recipientEmail, setRecipientEmail] = useState(invoiceData.customerEmail || '');
  const [ccEmail, setCcEmail] = useState('info@olixoratravels.com');
  const [subject, setSubject] = useState(
    getPresetEmailSubject(initialTripName, invoiceData.invoiceId)
  );
  const [operationalNote, setOperationalNote] = useState(invoiceData.operationalNote || '');
  const [customInclusions, setCustomInclusions] = useState(invoiceData.customInclusions || '');
  const [emailTheme, setEmailTheme] = useState('dark'); // 'dark' | 'light'
  const [activeTab, setActiveTab] = useState('preview'); // 'preview' | 'text'
  const [previewDevice, setPreviewDevice] = useState('desktop'); // 'mobile' | 'desktop'
  const [mobileShareTab, setMobileShareTab] = useState('config'); // 'config' | 'preview'

  // Async States
  const [isSending, setIsSending] = useState(false);
  const [sendResult, setSendResult] = useState(null);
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

    try {
      let pdfBase64 = null;
      if (typeof getPdfBase64 === 'function') {
        pdfBase64 = await getPdfBase64();
        if (!pdfBase64 || typeof pdfBase64 !== 'string' || pdfBase64.length < 500) {
          throw new Error('Invoice PDF rendering did not produce a valid attachment. Please retry so the traveler receives the exact invoice PDF.');
        }
      }

      const cleanId = String(invoiceData.invoiceId || 'INV').trim();
      const result = await sendBookingConfirmationEmail({
        to: recipientEmail,
        cc: ccEmail,
        subject: subject,
        invoiceData: compiledData,
        customHtml: previewHtml,
        pdfBase64: pdfBase64,
        pdfFileName: `${cleanId}.pdf`
      });

      setSendResult(result);
    } catch (err) {
      setSendResult({
        success: false,
        error: err.message || 'Dispatch error occurred'
      });
    } finally {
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
      cc: ccEmail,
      subject: subject,
      body: plainText
    });
    window.location.href = mailto;
  };

  // WhatsApp Link
  const whatsAppUrl = createWhatsAppConfirmationUrl(invoiceData.customerPhone, plainText);

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-0 sm:p-5 overflow-hidden">
      {/* Backdrop with Frosted Glass Fade */}
      <div 
        className="fixed inset-0 bg-black/70 backdrop-blur-md animate-backdrop-fade" 
        onClick={onClose} 
      />

      {/* Modal Dialog: Mobile Native Bottom-Sheet Slide Up / Desktop Spring Pop */}
      <div className="relative w-full max-w-5xl h-[94dvh] sm:h-auto sm:max-h-[94vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E5E7EB] overflow-hidden flex flex-col z-10 animate-modal-sheet sm:animate-modal-desktop my-auto">
        
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#EBECEB] bg-[#FAFBFA] shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#054E2B] text-white flex items-center justify-center shadow-xs shrink-0">
                <Mail size={16} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-[#111827] truncate">Share confirmation &amp; invoice</h3>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EAF3ED] text-[#054E2B] shrink-0 font-mono">
                    Voucher dispatch
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-[#6B7280] truncate">
                  Official branded voucher with "Plan Less, Explore More" via Hostinger SMTP.
                </p>
              </div>
            </div>
            <button 
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer shrink-0"
            >
              <X size={18} />
            </button>
          </div>

          {/* Mobile Segmented Mode Switcher */}
          <div className="flex lg:hidden items-center p-1 bg-[#F3F4F6] border border-[#E5E7EB] rounded-xl mt-2.5">
            <button
              type="button"
              onClick={() => setMobileShareTab('config')}
              className={`tab-pill flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
                mobileShareTab === 'config'
                  ? 'bg-white text-[#054E2B] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111827]'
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
                  ? 'bg-white text-[#054E2B] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              <Eye size={13} />
              <span>Email preview</span>
            </button>
          </div>
        </div>

        {/* Content Body (2 Columns on large screens: Form Controls on Left, Live Preview on Right) */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#EBECEB]">
          
          {/* Left Column: Email Configuration & Live Overrides */}
          <div className={`lg:col-span-5 p-4 sm:p-6 space-y-4 bg-white overflow-y-auto ${mobileShareTab === 'preview' ? 'hidden lg:block' : 'block animate-tab-enter'}`}>
            
            {/* Pre-Flight PDF Attachment Health & Inspection Capsule */}
            <div className="p-3.5 rounded-xl bg-[#EAF3ED]/60 border border-[#1E5338]/15 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#054E2B] text-white flex items-center justify-center text-[10.5px] font-extrabold shadow-2xs">
                    PDF
                  </div>
                  <div>
                    <div className="text-[11.5px] font-bold text-[#054E2B] flex items-center gap-1.5">
                      <span>{invoiceData.invoiceId || 'INV-250417'}.pdf</span>
                      <span className="text-[9.5px] px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-md font-semibold">
                        A4 Single Page
                      </span>
                    </div>
                    <div className="text-[10px] text-emerald-700/90 mt-0.5">
                      Zero top gap · Zero bottom cutoff · Verified
                    </div>
                  </div>
                </div>

                {typeof getPdfBase64 === 'function' && (
                  <button
                    type="button"
                    disabled={isInspectingPdf}
                    onClick={handleInspectPdf}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-900 text-[10.5px] font-bold hover:bg-emerald-50 transition-colors cursor-pointer shadow-2xs flex items-center gap-1 shrink-0"
                    title="Inspect the exact PDF attachment before dispatching email"
                  >
                    {isInspectingPdf ? <RefreshCw size={11} className="animate-spin text-emerald-700" /> : <FileText size={11} className="text-[#054E2B]" />}
                    <span>{isInspectingPdf ? 'Rendering...' : 'Inspect PDF'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Recipient Details */}
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">
                  Traveler confirmed email (to)
                </label>
                <input
                  type="email"
                  value={recipientEmail}
                  onChange={e => setRecipientEmail(e.target.value)}
                  placeholder="traveler@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D1D5DB] text-xs font-semibold text-[#111827] focus:border-[#054E2B] focus:ring-1 focus:ring-[#054E2B] outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">
                  Operations copy (cc)
                </label>
                <input
                  type="email"
                  value={ccEmail}
                  onChange={e => setCcEmail(e.target.value)}
                  placeholder="info@olixoratravels.com"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] text-xs text-[#4B5563] focus:border-[#054E2B] outline-none"
                />
              </div>
            </div>

            {/* Expedition / Trip Title (Accurately Bound!) */}
            <div>
              <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D1D5DB] text-xs font-bold text-[#111827] focus:border-[#054E2B] outline-none"
                />
                <Compass size={14} className="absolute right-3.5 top-3 text-[#9CA3AF]" />
              </div>
            </div>

            {/* Booking Type & Course Tier Row */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">
                  Package type
                </label>
                <select
                  value={bookingType}
                  onChange={e => handleBookingTypeChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs font-semibold text-[#111827] bg-white focus:border-[#054E2B] outline-none cursor-pointer"
                >
                  <option value="GENERAL">General (Fixed Batch)</option>
                  <option value="CUSTOMIZED">Customized (Bespoke)</option>
                  <option value="PRIVATE BATCH">Private Batch</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">
                  Course tier
                </label>
                <select
                  value={courseTier}
                  onChange={e => setCourseTier(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs font-semibold text-[#111827] bg-white focus:border-[#054E2B] outline-none cursor-pointer"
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
              <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">
                Email subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#D1D5DB] text-xs text-[#111827] font-medium focus:border-[#054E2B] outline-none"
              />
            </div>

            {/* Preset Template Selector */}
            <div>
              <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">
                Experience theme preset
              </label>
              <select
                value={selectedPreset}
                onChange={e => setSelectedPreset(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#D1D5DB] text-xs font-semibold text-[#111827] bg-white focus:border-[#054E2B] outline-none cursor-pointer"
              >
                {Object.values(EXPERIENCE_PRESETS).map(p => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </div>

            {/* Bespoke Inclusions & Add-On Notes (Editable for this email) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-[#4B5563]">
                  Bespoke inclusions &amp; add-ons
                </label>
                {customInclusions && (
                  <button
                    type="button"
                    onClick={() => setCustomInclusions('')}
                    className="text-[10px] text-[#6B7280] hover:text-rose-600 transition-colors cursor-pointer"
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D1D5DB] text-xs text-[#111827] focus:border-[#054E2B] outline-none"
              />
              <p className="text-[10px] text-[#6B7280] mt-1">
                Highlighted as a dedicated Bento card in the confirmation email. Renders 0px if empty.
              </p>
            </div>

            {/* Itinerary & Operational Note (Editable) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-[#4B5563]">
                  Itinerary &amp; operational note
                </label>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  bookingType === 'CUSTOMIZED' || bookingType === 'PRIVATE BATCH'
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : 'bg-[#EAF3ED] text-[#054E2B]'
                }`}>
                  {bookingType}
                </span>
              </div>
              <textarea
                rows={3}
                value={operationalNote}
                onChange={e => setOperationalNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs leading-relaxed text-[#374151] focus:border-[#054E2B] outline-none resize-none font-normal"
                placeholder="Operational notes, custom route clauses, or national park regulations..."
              />
            </div>

            {/* Financial Quick Card */}
            <div className="p-3.5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] text-xs space-y-1.5">
              <div className="flex justify-between text-[#6B7280]">
                <span>Total Fee:</span>
                <span className="font-semibold text-[#111827]">₹{(invoiceData.totalAmount || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-[#6B7280]">
                <span>Advance Paid:</span>
                <span className="font-semibold text-[#059669]">-₹{(invoiceData.advancePaid || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-[#E5E7EB] font-bold">
                <span className="text-[#054E2B]">Due on Day 1:</span>
                <span className="text-[#054E2B]">₹{(invoiceData.remainingDue || 0).toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Dispatch Status / Banners */}
            {sendResult && (
              <div className={`p-3.5 rounded-xl text-xs flex items-start gap-2.5 ${
                sendResult.success 
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-900' 
                  : 'bg-amber-50 border border-amber-200 text-amber-900'
              }`}>
                {sendResult.success ? (
                  <CheckCircle2 size={16} className="text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle size={16} className="text-amber-700 shrink-0 mt-0.5" />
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
          <div className={`lg:col-span-7 flex flex-col bg-[#0F172A] overflow-hidden ${mobileShareTab === 'config' ? 'hidden lg:flex' : 'flex animate-tab-enter'}`}>
            
            {/* Preview Toolbar */}
            <div className="px-5 py-2.5 border-b border-[#1E293B] bg-[#0A0F1D] flex items-center justify-between text-xs shrink-0">
              
              {/* HTML vs Text Tabs */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === 'preview' 
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60' 
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  Bento Design
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('text')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === 'text' 
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60' 
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  Plain Text / WhatsApp
                </button>
              </div>

              {/* Theme & Device Controls */}
              {activeTab === 'preview' && (
                <div className="flex items-center gap-2">
                  
                  {/* Theme Switcher: Dark Bento vs Light Luxe */}
                  <div className="flex items-center gap-1 bg-[#1E293B] p-0.5 rounded-lg border border-[#334155]">
                    <button
                      type="button"
                      onClick={() => setEmailTheme('dark')}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                        emailTheme === 'dark'
                          ? 'bg-[#0B130F] text-emerald-400 shadow-2xs border border-emerald-800/50'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                      title="Obsidian Summit - Dark Luxe Bento"
                    >
                      <Moon size={11} />
                      <span>Dark</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEmailTheme('light')}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                        emailTheme === 'light'
                          ? 'bg-white text-[#054E2B] shadow-2xs'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                      title="Alabaster Atelier - Light Luxe"
                    >
                      <Sun size={11} />
                      <span>Light</span>
                    </button>
                  </div>

                  {/* Device Switcher */}
                  <div className="flex items-center gap-1 bg-[#1E293B] p-0.5 rounded-lg border border-[#334155]">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('desktop')}
                      className={`px-2 py-1 rounded-md flex items-center gap-1 text-[11px] font-semibold transition-all cursor-pointer ${
                        previewDevice === 'desktop'
                          ? 'bg-white text-[#0F172A] shadow-2xs font-bold'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                      title="Desktop Layout (600px)"
                    >
                      <Monitor size={12} />
                      <span className="hidden sm:inline">Desktop</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('mobile')}
                      className={`px-2 py-1 rounded-md flex items-center gap-1 text-[11px] font-semibold transition-all cursor-pointer ${
                        previewDevice === 'mobile'
                          ? 'bg-white text-[#0F172A] shadow-2xs font-bold'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                      title="Mobile Phone Simulation (390px)"
                    >
                      <Smartphone size={12} />
                      <span className="hidden sm:inline">Mobile</span>
                    </button>
                  </div>

                </div>
              )}

            </div>

            {/* Preview Viewport */}
            <div className="flex-1 p-2 sm:p-4 overflow-y-auto flex items-center justify-center bg-[#070B14]">
              {activeTab === 'preview' ? (
                <div 
                  className={`transition-all duration-200 w-full ${
                    previewDevice === 'mobile' 
                      ? 'max-w-[420px] bg-[#0F172A] p-2 rounded-[38px] shadow-2xl border-2 border-[#1E293B]' 
                      : 'max-w-2xl bg-transparent rounded-xl'
                  } overflow-hidden`}
                >
                  {/* Smartphone Dynamic Island / Notch */}
                  {previewDevice === 'mobile' && (
                    <div className="w-24 h-4 bg-[#0F172A] rounded-full mx-auto my-1.5 shrink-0 flex items-center justify-center">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#1E293B] mr-1.5"></div>
                      <div className="w-1.5 h-1.5 rounded-full bg-[#334155]"></div>
                    </div>
                  )}

                  <iframe
                    srcDoc={previewHtml}
                    title="Olixora Email Preview"
                    style={{
                      height: previewDevice === 'mobile' ? '580px' : '540px',
                      borderRadius: previewDevice === 'mobile' ? '28px' : '14px'
                    }}
                    className="w-full border-none block shadow-xl"
                  />
                </div>
              ) : (
                <pre className="w-full max-w-2xl bg-[#0E1512] p-5 rounded-xl shadow-lg border border-[#1A2922] text-xs font-mono text-[#CBD5E1] whitespace-pre-wrap leading-relaxed h-[530px] overflow-y-auto">
                  {plainText}
                </pre>
              )}
            </div>

          </div>

        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-6 py-3 sm:py-3.5 border-t border-[#EBECEB] bg-white flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 safe-bottom">
          
          {/* Left Actions: Copy Branded Design vs Plain Text vs WhatsApp */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
            
            {/* Primary Copy Button: Copies Rich HTML directly to clipboard with full inline styles */}
            <button
              type="button"
              onClick={handleCopyRichHtml}
              className="w-9.5 h-9.5 sm:w-10 sm:h-10 rounded-xl border border-[#054E2B]/30 bg-[#EAF3ED] hover:bg-[#D8EADB] text-[#054E2B] flex items-center justify-center shadow-2xs transition-all active:scale-90 cursor-pointer group"
              title={copiedRich ? 'Design copied to clipboard' : 'Copy branded HTML email (paste into Outlook/Hostinger Webmail)'}
              aria-label="Copy branded email"
            >
              {copiedRich ? (
                <Check size={16} className="text-emerald-700 animate-in zoom-in" />
              ) : (
                <Copy size={16} className="transition-transform duration-200 ease-out group-hover:scale-110 group-hover:-rotate-6" />
              )}
            </button>

            {/* Secondary Copy Button: Plain Text */}
            <button
              type="button"
              onClick={handleCopyPlainDraft}
              className="w-9.5 h-9.5 sm:w-10 sm:h-10 rounded-xl border border-[#E5E7EB] hover:border-[#D1D5DB] bg-white hover:bg-[#F8F9FA] text-[#4B5563] flex items-center justify-center shadow-2xs transition-all active:scale-90 cursor-pointer group"
              title={copiedPlain ? 'Plain text copied to clipboard' : 'Copy plain text (for SMS or WhatsApp)'}
              aria-label="Copy plain text"
            >
              {copiedPlain ? (
                <Check size={15} className="text-emerald-700 animate-in zoom-in" />
              ) : (
                <FileText size={16} className="transition-transform duration-200 ease-out group-hover:scale-110" />
              )}
            </button>

            {/* WhatsApp Link */}
            {whatsAppUrl && (
              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noreferrer"
                className="w-9.5 h-9.5 sm:w-10 sm:h-10 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 flex items-center justify-center shadow-2xs transition-all active:scale-90 group"
                title="Send confirmation via WhatsApp Web"
                aria-label="Send via WhatsApp Web"
              >
                <MessageSquare size={16} className="transition-transform duration-200 ease-out group-hover:scale-110 group-hover:rotate-6" />
              </a>
            )}

            {/* Open Mail App */}
            <button
              type="button"
              onClick={handleOpenMailClient}
              className="w-9.5 h-9.5 sm:w-10 sm:h-10 rounded-xl border border-[#E5E7EB] hover:border-[#D1D5DB] bg-white hover:bg-[#F8F9FA] text-[#6B7280] hover:text-[#111827] flex items-center justify-center shadow-2xs transition-all active:scale-90 cursor-pointer group"
              title="Open default email application"
              aria-label="Open mail client"
            >
              <ExternalLink size={16} className="transition-transform duration-200 ease-out group-hover:scale-110 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </button>
          </div>

          {/* Right Actions: Dynamic Animated Icon Buttons (Cancel / Send via Hostinger) */}
          <div className="flex items-center gap-2 sm:gap-2.5 w-full sm:w-auto justify-end">
            {/* Close Button: Sleek dynamic icon with subtle rotate on hover */}
            <button
              type="button"
              onClick={onClose}
              className="w-9.5 h-9.5 sm:w-10 sm:h-10 rounded-xl border border-[#E5E7EB] hover:border-[#D1D5DB] hover:bg-[#F8F9FA] text-[#6B7280] hover:text-[#111827] flex items-center justify-center shadow-2xs transition-all active:scale-90 cursor-pointer group"
              title="Close dispatch studio"
              aria-label="Close"
            >
              <X size={17} className="transition-transform duration-200 ease-out group-hover:scale-110 group-hover:rotate-90" />
            </button>

            {/* Send via Hostinger SMTP: Primary dynamic animated icon button */}
            <button
              type="button"
              disabled={isSending || !recipientEmail}
              onClick={handleSendViaHostinger}
              className="w-9.5 h-9.5 sm:w-10 sm:h-10 rounded-xl bg-[#054E2B] hover:bg-[#03381F] text-white flex items-center justify-center shadow-xs hover:shadow transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group active:scale-90"
              title="Relay official branded voucher directly via Hostinger SMTP (bookings@olixoratravels.com)"
              aria-label="Send via Hostinger SMTP"
            >
              {isSending ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : (
                <Send size={16} className="transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-110" />
              )}
            </button>
          </div>

        </div>

      </div>
    </div>,
    document.body
  );
}
