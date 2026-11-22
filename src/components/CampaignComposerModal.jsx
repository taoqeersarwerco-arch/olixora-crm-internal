import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  Send, 
  Mail, 
  Copy, 
  Check, 
  Download, 
  RefreshCw, 
  AlertCircle, 
  CheckCircle2, 
  Smartphone, 
  Monitor, 
  Sparkles, 
  Users, 
  ChevronDown, 
  Compass, 
  Tag, 
  Eye, 
  Layers,
  ArrowRight
} from 'lucide-react';
import { 
  CAMPAIGN_PRESETS, 
  interpolateCampaignTags, 
  generateCampaignEmailHtml, 
  generateCampaignPlainText 
} from '../services/campaignEmailGenerator.js';
import { 
  sendBookingConfirmationEmail, 
  copyRichHtmlToClipboard, 
  copyTextToClipboard 
} from '../services/emailService.js';
import { exportCampaignAudienceCsv } from '../services/exportService.js';

export default function CampaignComposerModal({
  isOpen,
  onClose,
  selectedTravelers = [],
  trips = []
}) {
  if (!isOpen) return null;

  // Active Preset & Form State
  const [selectedPresetKey, setSelectedPresetKey] = useState('EARLY_BIRD');
  const activePreset = CAMPAIGN_PRESETS[selectedPresetKey] || CAMPAIGN_PRESETS.EARLY_BIRD;

  const [subject, setSubject] = useState(activePreset.subject);
  const [headline, setHeadline] = useState(activePreset.headline);
  const [bodyText, setBodyText] = useState(activePreset.bodyText);
  const [buttonText, setButtonText] = useState(activePreset.buttonText);
  const [buttonUrl, setButtonUrl] = useState(activePreset.buttonUrl);
  const [emailTheme, setEmailTheme] = useState('dark'); // 'dark' | 'light'

  // Audience & Preview State
  const [recipients, setRecipients] = useState(selectedTravelers);
  const [previewTravelerId, setPreviewTravelerId] = useState(
    selectedTravelers[0]?.id || null
  );
  const [previewDevice, setPreviewDevice] = useState('desktop'); // 'desktop' | 'mobile'

  // Async Dispatch States
  const [isSending, setIsSending] = useState(false);
  const [dispatchProgress, setDispatchProgress] = useState({ current: 0, total: 0, recipientName: '' });
  const [dispatchResult, setDispatchResult] = useState(null); // { success: boolean, sentCount: number, errors: string[] }
  const [copiedHtml, setCopiedHtml] = useState(false);

  // Sync when selectedTravelers changes
  useEffect(() => {
    setRecipients(selectedTravelers);
    if (selectedTravelers.length > 0 && (!previewTravelerId || !selectedTravelers.some(t => t.id === previewTravelerId))) {
      setPreviewTravelerId(selectedTravelers[0].id);
    }
  }, [selectedTravelers]);

  // Handle Preset Switching
  const handleSelectPreset = (key) => {
    setSelectedPresetKey(key);
    const p = CAMPAIGN_PRESETS[key];
    if (p) {
      setSubject(p.subject);
      setHeadline(p.headline);
      setBodyText(p.bodyText);
      setButtonText(p.buttonText);
      setButtonUrl(p.buttonUrl);
    }
  };

  // Valid recipients with verified email address
  const validRecipients = useMemo(() => {
    return recipients.filter(t => t.email && t.email.includes('@'));
  }, [recipients]);

  const invalidRecipientsCount = recipients.length - validRecipients.length;

  // Filter out travelers missing emails
  const handleFilterValidOnly = () => {
    setRecipients(validRecipients);
    if (!validRecipients.some(t => t.id === previewTravelerId) && validRecipients.length > 0) {
      setPreviewTravelerId(validRecipients[0].id);
    }
  };

  // Remove individual recipient chip
  const handleRemoveRecipient = (idToRemove) => {
    const updated = recipients.filter(t => t.id !== idToRemove);
    setRecipients(updated);
    if (previewTravelerId === idToRemove && updated.length > 0) {
      setPreviewTravelerId(updated[0].id);
    }
  };

  // Find current preview traveler object
  const currentPreviewTraveler = useMemo(() => {
    return recipients.find(t => t.id === previewTravelerId) || recipients[0] || {
      name: 'Rohan Verma',
      email: 'rohan.verma@example.com',
      trip: 'Kedarkantha Winter Trek',
      travel_start_date: '2027-01-14',
      status: 'Confirmed'
    };
  }, [recipients, previewTravelerId]);

  // Find associated trip
  const currentPreviewTrip = useMemo(() => {
    if (!currentPreviewTraveler) return null;
    return trips.find(t => 
      String(t.id) === String(currentPreviewTraveler.interested_trip_id) ||
      (currentPreviewTraveler.trip && t.name?.toLowerCase() === currentPreviewTraveler.trip.toLowerCase())
    ) || null;
  }, [currentPreviewTraveler, trips]);

  // Rendered HTML for currently selected preview traveler
  const renderedPreviewHtml = useMemo(() => {
    return generateCampaignEmailHtml({
      traveler: currentPreviewTraveler,
      trip: currentPreviewTrip,
      subject,
      headline,
      bodyText,
      buttonText,
      buttonUrl,
      badgeText: activePreset.badge,
      theme: emailTheme
    });
  }, [currentPreviewTraveler, currentPreviewTrip, subject, headline, bodyText, buttonText, buttonUrl, activePreset, emailTheme]);

  // Insert Personalization Tag into Active Field
  const insertTag = (tag) => {
    setBodyText(prev => `${prev} ${tag}`);
  };

  // Copy Rendered HTML for Current Traveler
  const handleCopyCurrentHtml = async () => {
    try {
      await copyRichHtmlToClipboard(renderedPreviewHtml);
      setCopiedHtml(true);
      setTimeout(() => setCopiedHtml(false), 2500);
    } catch (err) {
      console.error('Failed to copy HTML:', err);
    }
  };

  // Export Selected Audience Segment to CSV
  const handleExportAudience = () => {
    exportCampaignAudienceCsv(recipients, trips, {
      filename: `olixora-campaign-${selectedPresetKey.toLowerCase()}-${new Date().toISOString().split('T')[0]}.csv`
    });
  };

  // Dispatch Campaign Sequentially via Hostinger SMTP Relay
  const handleDispatchCampaign = async () => {
    if (validRecipients.length === 0) return;

    setIsSending(true);
    setDispatchResult(null);
    let sentCount = 0;
    const errors = [];

    for (let i = 0; i < validRecipients.length; i++) {
      const traveler = validRecipients[i];
      setDispatchProgress({
        current: i + 1,
        total: validRecipients.length,
        recipientName: traveler.name || traveler.email
      });

      const travelerTrip = trips.find(t => 
        String(t.id) === String(traveler.interested_trip_id) ||
        (traveler.trip && t.name?.toLowerCase() === traveler.trip.toLowerCase())
      ) || null;

      const personalizedHtml = generateCampaignEmailHtml({
        traveler,
        trip: travelerTrip,
        subject,
        headline,
        bodyText,
        buttonText,
        buttonUrl,
        badgeText: activePreset.badge,
        theme: emailTheme
      });

      const personalizedPlainText = generateCampaignPlainText({
        traveler,
        trip: travelerTrip,
        subject,
        headline,
        bodyText,
        buttonText,
        buttonUrl
      });

      const personalizedSubject = interpolateCampaignTags(subject, traveler, travelerTrip);

      try {
        const result = await sendBookingConfirmationEmail({
          to: traveler.email.trim(),
          subject: personalizedSubject,
          customHtml: personalizedHtml,
          invoiceData: {
            tripName: traveler.trip || 'Expedition',
            invoiceId: traveler.invoice_number || 'CAMPAIGN'
          }
        });

        if (result.success) {
          sentCount++;
        } else if (result.error) {
          errors.push(`${traveler.name || traveler.email}: ${result.error}`);
        }
      } catch (err) {
        errors.push(`${traveler.name || traveler.email}: ${err.message}`);
      }

      // Throttle 350ms between emails to respect Hostinger SMTP rate limits
      await new Promise(r => setTimeout(r, 350));
    }

    setIsSending(false);
    setDispatchResult({
      success: sentCount > 0,
      sentCount,
      total: validRecipients.length,
      errors
    });
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      
      {/* Modal Container */}
      <div className="bg-white border border-[#EBECEB] rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col w-full max-w-6xl h-[94vh] sm:h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* ─── 1. STUDIO HEADER ─── */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[#EBECEB] bg-[#FAFAF9] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#1E5338] text-white flex items-center justify-center shadow-xs">
              <Mail size={16} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-serif font-bold text-[#111827]">
                  Email Campaign Studio
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-[#EAF3ED] text-[#1E5338] font-bold text-[10px] tracking-wide">
                  {recipients.length} {recipients.length === 1 ? 'Traveler' : 'Travelers'}
                </span>
                <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-[#4B5563] text-[10px] font-medium border border-[#E5E7EB]">
                  Hostinger SMTP Relay
                </span>
              </div>
              <p className="text-[11px] text-[#6B7280]">
                Mailchimp &amp; Resend-grade personalized broadcasts powered by Hostinger SMTP at zero extra cost.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border border-[#E5E7EB] hover:bg-white text-[#6B7280] hover:text-[#111827] flex items-center justify-center transition-all active:scale-90 cursor-pointer group"
            title="Close campaign studio"
            aria-label="Close"
          >
            <X size={16} className="transition-transform duration-200 group-hover:rotate-90" />
          </button>
        </div>

        {/* ─── 2. RECIPIENTS SCROLLABLE CHIP TRAY ─── */}
        <div className="px-4 sm:px-6 py-2.5 bg-white border-b border-[#EBECEB] flex items-center justify-between gap-3 overflow-hidden shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            <span className="text-[11px] font-semibold text-[#6B7280] shrink-0 flex items-center gap-1">
              <Users size={13} className="text-[#1E5338]" /> Audience:
            </span>
            {recipients.map(t => {
              const hasEmail = Boolean(t.email && t.email.includes('@'));
              return (
                <div 
                  key={t.id} 
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium shrink-0 border transition-all ${
                    hasEmail 
                      ? 'bg-[#F8FAF9] border-[#E2E8F0] text-[#111827]' 
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <span className="font-semibold text-[11px] truncate max-w-[120px]">
                    {t.name || 'Traveler'}
                  </span>
                  {!hasEmail && (
                    <span className="text-[9px] text-amber-700 bg-amber-100 px-1 rounded font-bold">
                      No Email
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveRecipient(t.id)}
                    className="text-[#9CA3AF] hover:text-red-600 transition-colors cursor-pointer"
                    title={`Remove ${t.name} from campaign`}
                  >
                    <X size={11} />
                  </button>
                </div>
              );
            })}
          </div>

          {invalidRecipientsCount > 0 && (
            <button
              type="button"
              onClick={handleFilterValidOnly}
              className="text-[10.5px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2.5 py-1 rounded-lg shrink-0 transition-colors flex items-center gap-1 cursor-pointer"
              title="Remove travelers without email address"
            >
              <AlertCircle size={12} />
              <span>Filter {invalidRecipientsCount} invalid</span>
            </button>
          )}
        </div>

        {/* ─── 3. MAIN SPLIT STUDIO: EDITOR (LEFT) VS LIVE PREVIEW (RIGHT) ─── */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden bg-[#F8F9FA]">
          
          {/* LEFT COLUMN: CAMPAIGN CONFIG & COPYWRITING (5 cols) */}
          <div className="lg:col-span-6 xl:col-span-5 border-r border-[#EBECEB] bg-white flex flex-col overflow-y-auto p-4 sm:p-5 gap-4">
            
            {/* Preset Selector */}
            <div>
              <label className="text-[10.5px] font-bold text-[#6B7280] uppercase tracking-wider block mb-1.5">
                Campaign Purpose Preset
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {Object.values(CAMPAIGN_PRESETS).map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPreset(p.id)}
                    className={`text-left p-2 rounded-xl border text-xs transition-all cursor-pointer ${
                      selectedPresetKey === p.id 
                        ? 'bg-[#EAF3ED] border-[#1E5338] text-[#1E5338] font-bold shadow-2xs' 
                        : 'bg-white border-[#EBECEB] text-[#4B5563] hover:bg-[#F8FAF9]'
                    }`}
                  >
                    <span className="block truncate">{p.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Subject Line */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10.5px] font-bold text-[#6B7280] uppercase tracking-wider">
                  Email Subject Line
                </label>
                <div className="flex items-center gap-1 text-[10px] text-[#1E5338]">
                  <Sparkles size={11} />
                  <span>Personalized</span>
                </div>
              </div>
              <input
                type="text"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                placeholder="Subject with {{first_name}}..."
                className="w-full px-3 py-2 rounded-xl border border-[#EBECEB] text-xs text-[#111827] focus:outline-none focus:border-[#1E5338] shadow-2xs font-medium"
              />
            </div>

            {/* Headline */}
            <div>
              <label className="text-[10.5px] font-bold text-[#6B7280] uppercase tracking-wider block mb-1">
                Hero Headline
              </label>
              <input
                type="text"
                value={headline}
                onChange={e => setHeadline(e.target.value)}
                placeholder="Main headline displayed in email hero..."
                className="w-full px-3 py-2 rounded-xl border border-[#EBECEB] text-xs text-[#111827] focus:outline-none focus:border-[#1E5338] shadow-2xs font-serif font-bold"
              />
            </div>

            {/* Email Body & Personalization Tags */}
            <div className="flex-1 flex flex-col">
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10.5px] font-bold text-[#6B7280] uppercase tracking-wider">
                  Email Copy &amp; Paragraphs
                </label>
                <div className="flex items-center gap-1 text-[10.5px] text-[#6B7280]">
                  <span>Insert tags:</span>
                  <button 
                    type="button" 
                    onClick={() => insertTag('{{first_name}}')} 
                    className="px-1.5 py-0.2 rounded bg-[#EAF3ED] text-[#1E5338] font-mono font-bold text-[10px] hover:bg-[#d8eadb] cursor-pointer"
                  >
                    +Name
                  </button>
                  <button 
                    type="button" 
                    onClick={() => insertTag('{{package}}')} 
                    className="px-1.5 py-0.2 rounded bg-[#EAF3ED] text-[#1E5338] font-mono font-bold text-[10px] hover:bg-[#d8eadb] cursor-pointer"
                  >
                    +Package
                  </button>
                  <button 
                    type="button" 
                    onClick={() => insertTag('{{transit_hub}}')} 
                    className="px-1.5 py-0.2 rounded bg-[#EAF3ED] text-[#1E5338] font-mono font-bold text-[10px] hover:bg-[#d8eadb] cursor-pointer"
                  >
                    +Hub
                  </button>
                </div>
              </div>
              <textarea
                value={bodyText}
                onChange={e => setBodyText(e.target.value)}
                rows={9}
                className="w-full px-3 py-2.5 rounded-xl border border-[#EBECEB] text-xs text-[#111827] focus:outline-none focus:border-[#1E5338] shadow-2xs leading-relaxed resize-none font-sans"
              />
            </div>

            {/* Call To Action Settings */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold text-[#6B7280] uppercase tracking-wider block mb-1">
                  Button Label
                </label>
                <input
                  type="text"
                  value={buttonText}
                  onChange={e => setButtonText(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#EBECEB] text-xs text-[#111827] focus:outline-none focus:border-[#1E5338]"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-[#6B7280] uppercase tracking-wider block mb-1">
                  Button Destination URL
                </label>
                <input
                  type="text"
                  value={buttonUrl}
                  onChange={e => setButtonUrl(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#EBECEB] text-xs text-[#111827] focus:outline-none focus:border-[#1E5338]"
                />
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: REAL-TIME PREVIEW CANVAS (7 cols) */}
          <div className="lg:col-span-6 xl:col-span-7 flex flex-col overflow-hidden bg-[#F1F3F2]">
            
            {/* Preview Toolbar */}
            <div className="px-4 py-2.5 border-b border-[#E2E8F0] bg-white flex items-center justify-between gap-3 shrink-0">
              
              {/* Recipient Preview Switcher */}
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[11px] text-[#6B7280] font-medium hidden sm:inline">
                  Previewing for:
                </span>
                <select
                  value={previewTravelerId || ''}
                  onChange={e => setPreviewTravelerId(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#111827] focus:outline-none focus:border-[#1E5338] shadow-2xs max-w-[180px] sm:max-w-[220px] truncate"
                >
                  {recipients.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name || 'Traveler'} ({t.email || 'No email'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Theme & Device Toggles */}
              <div className="flex items-center gap-1.5">
                <div className="flex items-center bg-[#F1F5F9] p-0.5 rounded-lg border border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={() => setEmailTheme('dark')}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all cursor-pointer ${
                      emailTheme === 'dark' ? 'bg-[#111827] text-white shadow-xs' : 'text-[#64748B]'
                    }`}
                  >
                    Obsidian
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmailTheme('light')}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all cursor-pointer ${
                      emailTheme === 'light' ? 'bg-white text-[#111827] shadow-xs' : 'text-[#64748B]'
                    }`}
                  >
                    Alabaster
                  </button>
                </div>

                <div className="flex items-center bg-[#F1F5F9] p-0.5 rounded-lg border border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`p-1 rounded-md transition-all cursor-pointer ${
                      previewDevice === 'desktop' ? 'bg-white text-[#1E5338] shadow-xs' : 'text-[#64748B]'
                    }`}
                    title="Desktop Preview (600px)"
                  >
                    <Monitor size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`p-1 rounded-md transition-all cursor-pointer ${
                      previewDevice === 'mobile' ? 'bg-white text-[#1E5338] shadow-xs' : 'text-[#64748B]'
                    }`}
                    title="Mobile Preview (375px)"
                  >
                    <Smartphone size={14} />
                  </button>
                </div>
              </div>

            </div>

            {/* Email Render Frame */}
            <div className="flex-1 overflow-y-auto p-4 flex items-center justify-center">
              <div 
                className={`transition-all duration-300 rounded-2xl shadow-xl overflow-hidden border border-[#CBD5E1] bg-white ${
                  previewDevice === 'mobile' ? 'w-[375px] max-w-full' : 'w-[620px] max-w-full'
                }`}
              >
                <iframe
                  title="Campaign Email Live Preview"
                  srcDoc={renderedPreviewHtml}
                  className="w-full h-[520px] border-0"
                />
              </div>
            </div>

          </div>

        </div>

        {/* ─── 4. BOTTOM ACTION & DISPATCH TOOLBAR ─── */}
        <div className="px-4 sm:px-6 py-3 border-t border-[#EBECEB] bg-white flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 safe-bottom">
          
          {/* Left Actions: Copy Rich HTML / Export CSV */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
            <button
              type="button"
              onClick={handleCopyCurrentHtml}
              className="w-9.5 h-9.5 sm:w-10 sm:h-10 rounded-xl border border-[#054E2B]/30 bg-[#EAF3ED] hover:bg-[#D8EADB] text-[#054E2B] flex items-center justify-center shadow-2xs transition-all active:scale-90 cursor-pointer group"
              title={copiedHtml ? 'HTML copied to clipboard' : 'Copy branded HTML email for current recipient (for Hostinger Webmail/Outlook)'}
              aria-label="Copy branded HTML"
            >
              {copiedHtml ? (
                <Check size={16} className="text-emerald-700 animate-in zoom-in" />
              ) : (
                <Copy size={16} className="transition-transform duration-200 ease-out group-hover:scale-110 group-hover:-rotate-6" />
              )}
            </button>

            <button
              type="button"
              onClick={handleExportAudience}
              className="w-9.5 h-9.5 sm:w-10 sm:h-10 rounded-xl border border-[#E5E7EB] hover:border-[#D1D5DB] bg-white hover:bg-[#F8F9FA] text-[#4B5563] flex items-center justify-center shadow-2xs transition-all active:scale-90 cursor-pointer group"
              title="Export campaign audience segment to CSV"
              aria-label="Export campaign CSV"
            >
              <Download size={16} className="transition-transform duration-200 ease-out group-hover:translate-y-0.5" />
            </button>
          </div>

          {/* Right Actions: Live Hostinger SMTP Dispatch */}
          <div className="flex items-center gap-2 sm:gap-2.5 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="w-9.5 h-9.5 sm:w-10 sm:h-10 rounded-xl border border-[#E5E7EB] hover:bg-[#F8F9FA] text-[#6B7280] hover:text-[#111827] flex items-center justify-center shadow-2xs transition-all active:scale-90 cursor-pointer group"
              title="Close campaign studio"
              aria-label="Close"
            >
              <X size={17} className="transition-transform duration-200 ease-out group-hover:scale-110 group-hover:rotate-90" />
            </button>

            <button
              type="button"
              disabled={isSending || validRecipients.length === 0}
              onClick={handleDispatchCampaign}
              className="h-9.5 sm:h-10 px-4 sm:px-5 rounded-xl bg-[#054E2B] hover:bg-[#03381F] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-xs hover:shadow transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group active:scale-95"
              title={`Send personalized broadcast to ${validRecipients.length} travelers via Hostinger SMTP`}
            >
              {isSending ? (
                <>
                  <RefreshCw size={15} className="animate-spin" />
                  <span>
                    Sending {dispatchProgress.current}/{dispatchProgress.total} ({dispatchProgress.recipientName})...
                  </span>
                </>
              ) : (
                <>
                  <Send size={15} className="transition-transform duration-200 ease-out group-hover:rotate-12 group-hover:scale-110" />
                  <span>
                    Send Campaign ({validRecipients.length})
                  </span>
                </>
              )}
            </button>
          </div>

        </div>

        {/* ─── 5. DISPATCH RESULT NOTIFICATION OVERLAY ─── */}
        {dispatchResult && (
          <div className="px-6 py-2.5 bg-emerald-50 border-t border-emerald-200 flex items-center justify-between text-xs text-emerald-900 animate-in slide-in-from-bottom-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-700 shrink-0" />
              <span>
                <strong>Campaign Dispatched:</strong> Successfully relayed {dispatchResult.sentCount} of {dispatchResult.total} personalized emails via Hostinger SMTP!
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDispatchResult(null)}
              className="text-emerald-700 hover:text-emerald-950 font-bold"
            >
              Dismiss
            </button>
          </div>
        )}

      </div>
    </div>,
    document.body
  );
}
