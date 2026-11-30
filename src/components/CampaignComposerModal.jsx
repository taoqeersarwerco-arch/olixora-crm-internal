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
  Code, 
  Eye, 
  Layers,
  ArrowRight,
  RotateCcw,
  ExternalLink
} from 'lucide-react';
import { 
  LUXURY_CODE_STARTERS, 
  interpolateCampaignTags, 
  generatePlainTextFromHtml 
} from '../services/campaignEmailGenerator.js';
import { 
  sendBookingConfirmationEmail, 
  copyRichHtmlToClipboard, 
  copyTextToClipboard 
} from '../services/emailService.js';
import { exportCampaignAudienceCsv } from '../services/exportService.js';
import { useBodyScrollLock } from '../hooks/useMobileViewport.js';
import EmailDispatchModal from './EmailDispatchModal.jsx';
import OlixoraSelect from './OlixoraSelect.jsx';

export default function CampaignComposerModal({
  isOpen,
  onClose,
  selectedTravelers = [],
  trips = []
}) {
  useBodyScrollLock(Boolean(isOpen));

  // Selected Starter Key & Code State
  const [selectedStarterKey, setSelectedStarterKey] = useState('DARJEELING_QUEEN_OF_HILLS');
  const starter = LUXURY_CODE_STARTERS[selectedStarterKey] || LUXURY_CODE_STARTERS.DARJEELING_QUEEN_OF_HILLS;

  // Subject line & Injected Code
  const [subject, setSubject] = useState(starter.defaultSubject);
  const [injectedCode, setInjectedCode] = useState(starter.code);

  // Audience & Preview State
  const [recipients, setRecipients] = useState(selectedTravelers);
  const [previewTravelerId, setPreviewTravelerId] = useState(
    selectedTravelers[0]?.id || null
  );
  const [previewDevice, setPreviewDevice] = useState(() => (
    typeof window !== 'undefined' && window.innerWidth < 640 ? 'mobile' : 'desktop'
  ));
  const [mobileStudioTab, setMobileStudioTab] = useState('code'); // 'code' | 'preview'

  // Async Dispatch States
  const [isSending, setIsSending] = useState(false);
  const [dispatchProgress, setDispatchProgress] = useState({ current: 0, total: 0, recipientName: '' });
  const [dispatchResult, setDispatchResult] = useState(null); // { success: boolean, sentCount: number, errors: string[] }
  const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
  const [copiedHtml, setCopiedHtml] = useState(false);

  // Textarea Ref for cursor-aware tag insertion
  const codeEditorRef = useRef(null);

  // Sync when selectedTravelers changes
  useEffect(() => {
    setRecipients(selectedTravelers);
    if (selectedTravelers.length > 0 && (!previewTravelerId || !selectedTravelers.some(t => t.id === previewTravelerId))) {
      setPreviewTravelerId(selectedTravelers[0].id);
    }
  }, [selectedTravelers]);

  // Load a Starter Template into the Canvas
  const handleLoadStarter = (key) => {
    setSelectedStarterKey(key);
    const chosen = LUXURY_CODE_STARTERS[key];
    if (chosen) {
      setSubject(chosen.defaultSubject);
      setInjectedCode(chosen.code);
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
      id: 'demo-01',
      name: 'Rohan Verma',
      email: 'rohan.verma@example.com',
      phone: '+91 98765 43210',
      trip: 'Kedarkantha Winter Trek',
      travel_start_date: '2027-01-14',
      travel_end_date: '2027-01-19',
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

  // Interpolated Preview HTML for currently selected preview traveler
  const renderedPreviewHtml = useMemo(() => {
    return interpolateCampaignTags(injectedCode, currentPreviewTraveler, currentPreviewTrip);
  }, [injectedCode, currentPreviewTraveler, currentPreviewTrip]);

  // Interpolated Subject for Preview Traveler
  const renderedPreviewSubject = useMemo(() => {
    return interpolateCampaignTags(subject, currentPreviewTraveler, currentPreviewTrip);
  }, [subject, currentPreviewTraveler, currentPreviewTrip]);

  if (!isOpen) return null;

  // Insert Personalization Tag at Cursor in Code Editor
  const insertTagAtCursor = (tag) => {
    const textarea = codeEditorRef.current;
    if (!textarea) {
      setInjectedCode(prev => prev + tag);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const prevText = textarea.value;

    const newText = prevText.substring(0, start) + tag + prevText.substring(end);
    setInjectedCode(newText);

    // Reposition cursor right after inserted tag
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + tag.length, start + tag.length);
    }, 10);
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
      filename: `olixora-campaign-audience-${new Date().toISOString().split('T')[0]}.csv`
    });
  };

  // Dispatch Campaign Sequentially via Hostinger SMTP Relay
  const handleDispatchCampaign = async () => {
    if (validRecipients.length === 0) return;

    setIsSending(true);
    setDispatchResult(null);
    setDispatchModalOpen(true);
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

      // Personalized HTML & Subject for this recipient
      const personalizedHtml = interpolateCampaignTags(injectedCode, traveler, travelerTrip);
      const personalizedSubject = interpolateCampaignTags(subject, traveler, travelerTrip);
      const plainText = generatePlainTextFromHtml(personalizedHtml);

      try {
        const result = await sendBookingConfirmationEmail({
          to: traveler.email.trim(),
          subject: personalizedSubject,
          customHtml: personalizedHtml,
          invoiceData: {
            tripName: traveler.trip || 'Expedition',
            invoiceId: traveler.invoice_number || `CMP-${traveler.id || i}`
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

      // Throttle 350ms between emails to respect Hostinger SMTP anti-burst limits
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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#163E2B]/60 backdrop-blur-xs animate-in fade-in duration-200">
      
      {/* Modal Container */}
      <div className="bg-[#FFFFFF] border border-[#E2D9C8] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col w-full max-w-7xl h-[96dvh] sm:h-[92vh] overflow-hidden animate-modal-sheet sm:animate-modal-desktop">
        
        {/* ─── 1. STUDIO HEADER ─── */}
        <div className="px-3.5 sm:px-6 py-3 border-b border-[#E2D9C8] bg-[#F5EFE4] flex items-start sm:items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#163E2B] flex items-center justify-center shadow-xs shrink-0 mt-0.5 sm:mt-0">
              <Code size={16} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
                <h2 className="text-sm sm:text-base font-serif font-bold text-[#163E2B] leading-snug">
                  Creative Email Studio
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-[#FFEBE7] text-[#FF6F59] border border-[#FF6F59]/30 font-bold text-[10px] tracking-wide">
                  {recipients.length} {recipients.length === 1 ? 'Traveler' : 'Travelers'}
                </span>
                <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFFFFF] text-[#5C584F] text-[10px] font-medium border border-[#E2D9C8]">
                  Hostinger SMTP &bull; smtp.hostinger.com:465
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-[#5C584F] mt-0.5">
                Full arbitrary HTML, CSS &amp; layout injection with universal tag interpolation.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="icon-btn-row shrink-0"
            title="Close creative studio"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* ─── 2. RECIPIENTS SCROLLABLE CHIP TRAY ─── */}
        <div className="px-4 sm:px-6 py-2 bg-[#FFFFFF] border-b border-[#E2D9C8] flex items-center justify-between gap-3 overflow-hidden shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            <span className="text-[11px] font-semibold text-[#5C584F] shrink-0 flex items-center gap-1">
              <Users size={13} className="text-[#163E2B]" /> Audience:
            </span>
            {recipients.map(t => {
              const hasEmail = Boolean(t.email && t.email.includes('@'));
              return (
                <div 
                  key={t.id} 
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium shrink-0 border transition-all ${
                    hasEmail 
                      ? 'bg-[#F5EFE4] border-[#E2D9C8] text-[#163E2B]' 
                      : 'bg-[#FFEBE7] border-[#FF6F59]/35 text-[#163E2B]'
                  }`}
                >
                  <span className="font-semibold text-[11px] truncate max-w-[120px]">
                    {t.name || 'Traveler'}
                  </span>
                  {!hasEmail && (
                    <span className="text-[9px] text-[#FF6F59] bg-[#FFEBE7] px-1 rounded font-bold">
                      No Email
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveRecipient(t.id)}
                    className="w-4 h-4 rounded-full inline-flex items-center justify-center text-[#5C584F] hover:text-[#FF6F59] hover:bg-[#FF6F59]/15 transition-colors cursor-pointer shrink-0"
                    title={`Remove ${t.name} from campaign`}
                    aria-label={`Remove ${t.name}`}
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
              className="text-[10.5px] font-semibold text-[#163E2B] bg-[#FFEBE7] hover:bg-[#FFEBE7] border border-[#FF6F59]/35 px-2.5 py-1 rounded-lg shrink-0 transition-colors flex items-center gap-1 cursor-pointer"
              title="Remove travelers without email address"
            >
              <AlertCircle size={12} />
              <span>Filter {invalidRecipientsCount} invalid</span>
            </button>
          )}
        </div>

        {/* ─── MOBILE STUDIO WORKSPACE SWITCHER (<1024px) ─── */}
        <div className="lg:hidden px-3 py-2 bg-[#FDFBF7] border-b border-[#E2D9C8] flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileStudioTab('code')}
            className={`tab-pill flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              mobileStudioTab === 'code'
                ? 'bg-[#163E2B] text-[#FDFBF7] shadow-xs'
                : 'bg-[#F5EFE4] text-[#5C584F] hover:text-[#163E2B]'
            }`}
          >
            <Code size={14} />
            <span>Code &amp; Tags</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileStudioTab('preview')}
            className={`tab-pill flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              mobileStudioTab === 'preview'
                ? 'bg-[#163E2B] text-[#FDFBF7] shadow-xs'
                : 'bg-[#F5EFE4] text-[#5C584F] hover:text-[#163E2B]'
            }`}
          >
            <Eye size={14} />
            <span>Live Preview</span>
          </button>
        </div>

        {/* ─── 3. SPLIT WORKBENCH: CODE CANVAS (LEFT) VS SANDBOX PREVIEW (RIGHT) ─── */}
        <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 overflow-hidden bg-[#FDFBF7]">
          
          {/* LEFT COLUMN: CODE INJECTION CANVAS (6 cols) */}
          <div className={`flex-1 min-h-0 lg:flex-none lg:col-span-6 lg:border-r border-[#E2D9C8] bg-[#F5EFE4] flex-col overflow-y-auto overscroll-contain p-3.5 sm:p-4 pb-8 sm:pb-4 gap-3 ${mobileStudioTab === 'code' ? 'flex' : 'hidden lg:flex'}`}>
            
            {/* Quick Starters Selector Bar */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[10.5px] font-bold text-[#5C584F] uppercase tracking-wider flex items-center gap-1">
                  <Sparkles size={11} className="text-[#163E2B]" /> High-End Editorial Starters
                </label>
                <span className="text-[10px] text-[#5C584F]">
                  Direct code templates ready to customize
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                {Object.values(LUXURY_CODE_STARTERS).map(s => {
                  const rawTitle = s.name.split('(')[0].trim();
                  const emojiMatch = rawTitle.match(/^(\p{Emoji_Presentation}|\p{Extended_Pictographic})\uFE0F?\s*(.+)$/u);
                  const starterEmoji = emojiMatch ? emojiMatch[1] : null;
                  const starterTitle = emojiMatch ? emojiMatch[2] : rawTitle;
                  const starterMeta = s.name.includes('(') ? s.name.split('(')[1].replace(')', '').trim() : '';

                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleLoadStarter(s.id)}
                      className={`text-left p-2.5 rounded-xl border text-xs transition-all cursor-pointer flex flex-col justify-between ${
                        selectedStarterKey === s.id 
                          ? 'bg-[#F5EFE4] border-[#163E2B] text-[#163E2B] font-bold shadow-2xs' 
                          : 'bg-[#FFFFFF] border-[#E2D9C8] text-[#163E2B] hover:bg-[#FDFBF7]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0 w-full">
                        {starterEmoji && (
                          <span className="shrink-0 text-sm leading-none" aria-hidden="true">{starterEmoji}</span>
                        )}
                        <span className="truncate font-semibold leading-tight">{starterTitle}</span>
                      </div>
                      {starterMeta && (
                        <span className="block text-[9.5px] text-[#5C584F] truncate mt-1 w-full">
                          {starterMeta}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Email Subject Line with tag support */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10.5px] font-bold text-[#5C584F] uppercase tracking-wider">
                  Subject Line (Supports dynamic tags)
                </label>
                <div className="flex items-center gap-1 text-[10px] text-[#163E2B]">
                  <span>Tag active</span>
                </div>
              </div>
              <input
                type="text"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                placeholder="e.g. 🏔️ Expedition Window for {{first_name}} | {{package}}"
                className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-[#FFFFFF] text-xs text-[#163E2B] focus:outline-none focus:border-[#163E2B] shadow-2xs font-medium"
              />
            </div>

            {/* Dynamic Tag Injection Bar */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold text-[#5C584F] uppercase tracking-wider">
                  1-Click Insert Variable Tags into Code:
                </span>
                <span className="text-[10px] text-[#5C584F]">
                  Inserts at cursor
                </span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { tag: '{{first_name}}', label: 'First Name' },
                  { tag: '{{name}}', label: 'Full Name' },
                  { tag: '{{package}}', label: 'Package Name' },
                  { tag: '{{transit_hub}}', label: 'Transit Hub' },
                  { tag: '{{travel_dates}}', label: 'Travel Dates' },
                  { tag: '{{status}}', label: 'Status' },
                  { tag: '{{id}}', label: 'Customer ID' },
                  { tag: '{{tagline}}', label: 'Tagline' }
                ].map(({ tag, label }) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => insertTagAtCursor(tag)}
                    className="px-2 py-0.5 rounded-lg bg-[#FFFFFF] border border-[#E2D9C8] text-[#163E2B] font-mono text-[10.5px] font-semibold hover:bg-[#F5EFE4] hover:border-[#163E2B] transition-all cursor-pointer shadow-2xs active:scale-95"
                    title={`Insert ${tag} at cursor position`}
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Injected HTML/CSS Code Canvas */}
            <div className="flex-1 flex flex-col min-h-[320px]">
              <div className="flex items-center justify-between px-1 mb-1">
                <span className="text-[10.5px] font-bold text-[#5C584F] uppercase tracking-wider flex items-center gap-1">
                  <Code size={12} className="text-[#163E2B]" /> Manual Code Canvas (HTML / Inline CSS)
                </span>
                <span className="text-[10px] font-mono text-[#5C584F]">
                  {injectedCode.length} chars &bull; {injectedCode.split('\n').length} lines
                </span>
              </div>
              <textarea
                ref={codeEditorRef}
                value={injectedCode}
                onChange={e => setInjectedCode(e.target.value)}
                placeholder="Paste or write your full branded HTML & inline CSS here..."
                className="w-full flex-1 p-3 rounded-xl bg-[#0F2B1D] text-[#E6DFD1] border border-[#23523B] font-mono text-[11px] leading-relaxed focus:outline-none focus:border-[#FF6F59] shadow-inner resize-none selection:bg-[#FF6F59]/30 selection:text-[#FDFBF7]"
                spellCheck={false}
              />
              <div className="mt-1.5 px-1 flex items-start justify-between gap-2 text-[10px] text-[#5C584F]">
                <span className="flex items-start gap-1.5 leading-relaxed">
                  <Sparkles size={13} className="shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#163E2B]">Email Best Practice:</strong> Webmail &amp; mobile clients strip <code>&lt;script&gt;</code> for security. High-end interactions (hover, responsive bento) are powered by fluid CSS.
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setInjectedCode('')}
                  className="text-[#FF6F59] hover:text-[#E65A45] font-semibold cursor-pointer shrink-0 pt-0.5"
                >
                  Clear Canvas
                </button>
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: REAL-TIME SANDBOXED PREVIEW (6 cols) */}
          <div className={`flex-1 min-h-0 lg:flex-none lg:col-span-6 flex-col overflow-hidden bg-[#F5EFE4] ${mobileStudioTab === 'preview' ? 'flex' : 'hidden lg:flex'}`}>
            
            {/* Preview Toolbar */}
            <div className="px-3 sm:px-4 py-2.5 border-b border-[#E2D9C8] bg-[#FFFFFF] flex flex-wrap items-center justify-between gap-2 shrink-0">
              
              {/* Recipient Simulation Selector */}
              <div className="flex items-center gap-2 text-xs min-w-0 flex-1 sm:flex-initial">
                <span className="text-[11px] text-[#5C584F] font-medium hidden sm:inline shrink-0">
                  Simulating for:
                </span>
                <div className="w-full sm:w-[240px]">
                  <OlixoraSelect
                    label="Simulated recipient"
                    value={previewTravelerId || ''}
                    onChange={setPreviewTravelerId}
                    size="sm"
                    hasSearch={recipients.length > 6}
                    searchPlaceholder="Find traveler..."
                    options={recipients.map(t => ({
                      value: String(t.id),
                      label: `${t.name || 'Traveler'} (${t.email || 'No email'})`
                    }))}
                    controlClassName="!bg-[#FDFBF7] !font-semibold"
                  />
                </div>
              </div>

              {/* Viewport Width Toggles */}
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="flex items-center bg-[#F5EFE4] p-0.5 rounded-lg border border-[#E2D9C8]">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[10.5px] font-semibold transition-all cursor-pointer ${
                      previewDevice === 'desktop' ? 'bg-[#FFFFFF] text-[#163E2B] shadow-xs' : 'text-[#5C584F]'
                    }`}
                    title="Desktop Preview (620px Max)"
                  >
                    <Monitor size={13} />
                    <span className="hidden sm:inline">Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[10.5px] font-semibold transition-all cursor-pointer ${
                      previewDevice === 'mobile' ? 'bg-[#FFFFFF] text-[#163E2B] shadow-xs' : 'text-[#5C584F]'
                    }`}
                    title="Mobile Screen Preview (375px)"
                  >
                    <Smartphone size={13} />
                    <span className="hidden sm:inline">Mobile</span>
                  </button>
                </div>
              </div>

            </div>

            {/* Resolved Subject Header in Preview */}
            <div className="px-3 sm:px-4 py-1.5 bg-[#F5EFE4] border-b border-[#E2D9C8] text-xs flex items-center gap-2 shrink-0">
              <span className="text-[10px] font-bold text-[#8C857B] uppercase tracking-wider shrink-0">Subject:</span>
              <span className="font-semibold text-[#163E2B] truncate">{renderedPreviewSubject}</span>
            </div>

            {/* Sandboxed Iframe Container */}
            <div className="flex-1 overflow-auto p-2.5 sm:p-4 flex items-start justify-center">
              <div 
                className={`transition-all duration-300 rounded-2xl shadow-xl border border-[#E2D9C8] bg-[#FFFFFF] my-auto ${
                  previewDevice === 'mobile' ? 'w-full max-w-[375px] overflow-hidden' : 'w-[640px] max-w-full overflow-x-auto'
                }`}
              >
                <iframe
                  title="Campaign Email Live Injection Preview"
                  srcDoc={renderedPreviewHtml}
                  sandbox="allow-same-origin allow-scripts"
                  className={`${previewDevice === 'desktop' ? 'min-w-[540px] sm:min-w-0 w-full' : 'w-full'} h-[min(540px,54dvh)] border-0 block`}
                />
              </div>
            </div>

          </div>

        </div>

        {/* ─── 4. BOTTOM ACTION & DISPATCH TOOLBAR ─── */}
        <div className="px-4 sm:px-6 py-3 border-t border-[#E2D9C8] bg-[#FFFFFF] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 safe-bottom">
          
          {/* Left Actions: Copy Rich HTML / Export CSV */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
            <button
              type="button"
              onClick={handleCopyCurrentHtml}
              className="icon-btn-secondary group"
              title={copiedHtml ? 'HTML copied to clipboard' : 'Copy compiled HTML for active recipient (for webmail/manual client)'}
              aria-label="Copy compiled HTML"
            >
              {copiedHtml ? (
                <Check size={17} className="animate-in zoom-in" />
              ) : (
                <Copy size={17} className="transition-transform duration-200 ease-spring group-hover:scale-110 group-hover:-rotate-6" />
              )}
              <span className="hidden sm:inline">{copiedHtml ? 'Copied' : 'Copy HTML'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportAudience}
              className="w-11 h-11 rounded-xl border border-[#E2D9C8] bg-[#FFFFFF] hover:bg-[#F5EFE4] flex items-center justify-center shadow-2xs transition-all active:scale-90 cursor-pointer group"
              title="Export campaign audience segment to CSV"
              aria-label="Export campaign CSV"
            >
              <Download size={18} className="transition-transform duration-200 ease-spring group-hover:translate-y-0.5" />
            </button>

            <span className="text-[11px] text-[#5C584F] ml-2 hidden md:inline">
              Ready to broadcast to <strong className="text-[#163E2B]">{validRecipients.length}</strong> validated recipients
            </span>
          </div>

          {/* Right Actions: Live Hostinger SMTP Dispatch */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="w-11 h-11 rounded-xl border border-[#E2D9C8] bg-[#FFFFFF] hover:bg-[#F5EFE4] flex items-center justify-center shadow-2xs transition-all active:scale-90 cursor-pointer group"
              title="Close campaign studio"
              aria-label="Close"
            >
              <X size={19} className="transition-transform duration-200 ease-spring group-hover:scale-110 group-hover:rotate-90" />
            </button>

            <button
              type="button"
              disabled={isSending || validRecipients.length === 0}
              onClick={handleDispatchCampaign}
              className="icon-btn-primary disabled:opacity-50 disabled:cursor-not-allowed group"
              title={`Broadcast personalized HTML to ${validRecipients.length} travelers via Hostinger SMTP`}
            >
              {isSending ? (
                <>
                  <RefreshCw size={17} className="animate-spin" />
                  <span>
                    Broadcasting {dispatchProgress.current}/{dispatchProgress.total} ({dispatchProgress.recipientName})...
                  </span>
                </>
              ) : (
                <>
                  <Send size={17} className="transition-transform duration-200 ease-spring group-hover:rotate-12 group-hover:scale-110" />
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
          <div className="px-6 py-2.5 bg-[#FFEBE7] border-t border-[#FF6F59]/35 flex items-center justify-between text-xs text-[#163E2B] animate-in slide-in-from-bottom-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-[#163E2B] shrink-0" />
              <span>
                <strong>Campaign Broadcast Complete:</strong> Successfully relayed {dispatchResult.sentCount} of {dispatchResult.total} personalized messages via Hostinger SMTP!
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDispatchResult(null)}
              className="text-[#163E2B] hover:text-[#163E2B] font-bold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

      </div>

      {/* Live Batch Campaign Progress & Completion Popup */}
      <EmailDispatchModal
        isOpen={dispatchModalOpen}
        status={
          isSending
            ? 'processing'
            : (dispatchResult?.success ? 'success' : 'error')
        }
        progress={
          isSending
            ? Math.max(8, Math.round(((Math.max(1, dispatchProgress.current) - 0.35) / Math.max(1, dispatchProgress.total)) * 100))
            : 100
        }
        title="Broadcasting Campaign"
        stageLabel={
          isSending
            ? `Sending ${dispatchProgress.current} of ${dispatchProgress.total}...`
            : 'Campaign complete'
        }
        subLabel={
          isSending && dispatchProgress.recipientName
            ? `Delivering personalized email to ${dispatchProgress.recipientName}`
            : ''
        }
        successTitle="Campaign Emails Shared!"
        successDetail={
          dispatchResult
            ? `Successfully relayed ${dispatchResult.sentCount} of ${dispatchResult.total} personalized emails via Hostinger SMTP.`
            : ''
        }
        errorDetail={
          dispatchResult?.errors?.length
            ? dispatchResult.errors[0]
            : 'Hostinger SMTP relay could not complete the campaign broadcast.'
        }
        onClose={() => setDispatchModalOpen(false)}
        onCloseParent={onClose}
      />
    </div>,
    document.body
  );
}
