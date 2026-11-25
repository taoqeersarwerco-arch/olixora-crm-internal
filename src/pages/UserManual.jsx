import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  ShieldCheck,
  Users,
  Compass,
  FileText,
  Calendar,
  LayoutGrid,
  CheckCircle2,
  Sparkles,
  Zap,
  ArrowRight,
  ArrowUpRight,
  Search,
  X,
  Check,
  Mail,
  CreditCard,
  Smartphone,
  Command,
  PanelLeftOpen,
  Send,
  Eye,
  TrendingUp,
  RotateCcw,
  UserCheck,
  SlidersHorizontal
} from 'lucide-react';

const FOCUS_LENSES = [
  { id: 'all', label: 'Full pipeline', desc: 'All 6 operational stages' },
  { id: 'sales', label: 'Sales & bookings', desc: 'Leads, dossiers & trips' },
  { id: 'finance', label: 'Finance & invoices', desc: 'UPI, PDFs & Hostinger' },
  { id: 'growth', label: 'Marketing & command', desc: 'Campaigns, KPIs & mobile' },
];

const PIPELINE_STAGES = [
  {
    id: 'organization',
    step: '01',
    lens: ['all', 'finance', 'growth'],
    sidebarGroup: 'Trips & growth',
    moduleLabel: 'Organization',
    route: '/organization',
    routeCta: 'Open Organization',
    title: 'Organization, Brand & Dispatch Plumbing',
    subtitle: 'Configure brand letterhead, UPI/GST rails, Hostinger SMTP mail, team roles, and trek guides once—every invoice and email inherits them automatically.',
    icon: ShieldCheck,
    quickTags: ['Brand & GST', 'UPI QR & Bank', 'Hostinger SMTP', 'Guides & Team', 'Moments Sync'],
    keywords: 'settings organization brand logo gst upi hostinger smtp guides team sync moments email password configuration',
    subTabs: [
      {
        id: 'brand',
        label: 'Brand & GST',
        headline: 'Single Source of Truth for Documents',
        summary: 'Upload your brand mark, official signature, PAN/GST metadata, and company address inside Organization. Every A4 PDF invoice and branded voucher fetches these credentials live.',
        steps: [
          { label: 'Identity & Signatory', detail: 'Set company name, legal GSTIN/PAN, and authorized signature PNG stored securely in cloud storage.' },
          { label: 'Default Currency & Tax', detail: 'Configure CGST/SGST or consolidated tax treatment used automatically by the Invoice Studio.' },
          { label: 'UPI & Bank Rails', detail: 'Attach UPI ID + dynamic payment QR and NEFT/IMPS account blocks for instant settlement instructions.' },
        ],
        tip: 'Configure Organization once after onboarding—all future PDFs and customer emails inherit updates automatically without re-editing templates.'
      },
      {
        id: 'smtp',
        label: 'Hostinger SMTP',
        headline: 'Verified Domain Email Dispatch',
        summary: 'Connect your Hostinger SMTP credentials inside Organization so invoices, payment vouchers, and HTML marketing campaigns dispatch cleanly from your own custom brand domain.',
        steps: [
          { label: 'SMTP Host & Port', detail: 'Enter Hostinger SMTP host, port, and sender alias (e.g. concierge@yourdomain.com).' },
          { label: 'Zero-Backend Leak', detail: 'Credentials stay isolated in secure configuration tables while modals let you preview Desktop, Mobile, Light & Dark modes before sending.' },
          { label: 'One-Click Voucher Send', detail: 'Unlocks instant branded voucher emails directly from the Traveler Dossier or Invoice Studio.' },
        ],
        tip: 'Always run a quick visual check in the Email Preview toggle (Dark/Light + Mobile) before dispatching a live payment voucher.'
      },
      {
        id: 'team',
        label: 'Team & Guides',
        headline: 'Access Control, Field Guides & Transit Hubs',
        summary: 'Invite dispatchers to the CRM, maintain active trek/expedition guides with status badges, and manage yearly seasonal moments used by Content Command Centre.',
        steps: [
          { label: 'Authorized Dispatchers', detail: 'Control which email addresses pass workspace authentication checks on login.' },
          { label: 'Guide Roster & Status', detail: 'Track active field leaders, specializations, and availability indicators in uniform Organization cards.' },
          { label: 'Sync Yearly Moments', detail: 'Populate major seasonal holidays and travel windows into your editorial calendar with a single click.' },
        ],
        tip: 'Keep pickup transit hubs standardized here so Customer Directory exports and trip rosters stay clean with zero manual typos.'
      }
    ]
  },
  {
    id: 'pipeline',
    step: '02',
    lens: ['all', 'sales'],
    sidebarGroup: 'Traveler pipeline',
    moduleLabel: 'Traveler Pipeline',
    route: '/travelers',
    routeCta: 'Open All Travelers',
    title: 'Streamlined Traveler Pipeline & Live Dossier',
    subtitle: 'Focused list views without button clutter—click any traveler row or mobile card to open their adaptive Slide-In Dossier (Desktop) or Bottom Sheet (Mobile).',
    icon: Users,
    quickTags: ['4 Pipeline Views', 'Slide-In Dossier', 'Mobile Bottom Sheet', 'KYC Vault'],
    keywords: 'customer 360 travelers all enquiries confirmed past status dossier drawer bottom sheet popup kyc passport aadhar filter export csv',
    subTabs: [
      {
        id: 'views',
        label: '4 Pipeline Views',
        headline: 'Clear Hierarchy Across Every Journey Stage',
        summary: 'The Traveler Pipeline is split cleanly into four sidebar queues with live Coral Rocket count badges, replacing crowded table buttons with purposeful views.',
        steps: [
          { label: 'All Travelers', detail: 'Master directory with search, expedition filter dropdown, multi-select bulk bar, and clean CSV export.' },
          { label: 'Enquiries Queue', detail: 'Dedicated view for warm leads and open discussions so incoming demand never gets lost.' },
          { label: 'Confirmed Departures', detail: 'Verified travelers assigned to active routes—watch missing KYC or pending balance alerts here.' },
          { label: 'Past Travelers', detail: 'Completed expedition archive ready for loyalty outreach and repeat seasonal offers.' },
        ],
        tip: 'Email campaign buttons were intentionally removed from individual traveler rows—use Marketing & Email for campaign blasts so the directory stays fast and scannable.'
      },
      {
        id: 'dossier',
        label: 'Slide-In Dossier',
        headline: 'Click-to-Inspect Auto-Resizing Profile & Bottom Sheet',
        summary: 'Keep the directory table clean: clicking any traveler smoothly reveals their full profile in a desktop Slide-In Dossier or portaled Mobile Bottom Sheet.',
        steps: [
          { label: 'Contact & Status Switch', detail: 'Inspect phone, email, lead source, pickup transit city, and update lifecycle status on the spot.' },
          { label: 'ID & Document Vault', detail: 'Review or upload government KYC documents (Passport / Aadhar) stored safely in cloud storage.' },
          { label: 'Quick Actions & Invoice', detail: 'Launch Edit Traveler, track settlements, or open the unified Invoice Studio directly from the dossier footer.' },
        ],
        tip: 'On phones, the Traveler Details sheet locks background scroll and renders above all page animations via a portal for smooth native-feeling dismissal.'
      },
      {
        id: 'bulk',
        label: 'Filters & Bulk Export',
        headline: 'Aligned Search, Expedition Dropdown & Multi-Select Dock',
        summary: 'Filter travelers by expedition package or search query, check rows for bulk updates/export, and generate zero-empty-cell operational CSV spreadsheets.',
        steps: [
          { label: 'Uniform Filter Controls', detail: 'Search box and expedition dropdown share exact heights and Coral Rocket carets for effortless scanning.' },
          { label: 'Floating Action Dock', detail: 'Selecting checkboxes reveals an elevated floating action dock (positioned cleanly above the mobile nav bar).' },
          { label: '31-Column Roster Export', detail: 'Normalized pickup cities, package names, invoice numbers, and settlement statuses export cleanly with zero blanks.' },
        ],
        tip: 'Use the top segmented status tabs inside All Travelers or click directly into Enquiries / Confirmed in the sidebar.'
      }
    ]
  },
  {
    id: 'experiences',
    step: '03',
    lens: ['all', 'sales'],
    sidebarGroup: 'Trips & growth',
    moduleLabel: 'Experiences',
    route: '/experiences',
    routeCta: 'Open Experiences',
    title: 'Experiences Catalog & Batch Roster Allocation',
    subtitle: 'Build curated expedition packages, define dates and pickup routes, and link confirmed travelers with automatic balance and capacity math.',
    icon: Compass,
    quickTags: ['Package Catalog', 'Capacity Gauges', 'Batch Rosters', 'Mobile Cards'],
    keywords: 'trip inventory experiences catalog batch roster package price capacity seats dates pickup itinerary assign link',
    subTabs: [
      {
        id: 'catalog',
        label: 'Catalog Builder',
        headline: 'Routes, Pricing & Capacity in One Place',
        summary: 'Define every expedition (e.g., Kedarkantha Winter Trek, Gulmarg Ski, Darjeeling Queen) with departure dates, pricing tiers, seat limits, and category tags.',
        steps: [
          { label: 'Create Experience', detail: 'Set package title, product category, start/end dates, base price per traveler, and seat capacity.' },
          { label: 'Coral Capacity Progress', detail: 'Visual Coral Rocket bars immediately highlight filling batches and open slots across desktop cards and mobile views.' },
          { label: 'Bottom-Sheet Editor', detail: 'On mobile viewports, adding or editing an experience opens as a thumb-friendly full-width sheet.' },
        ],
        tip: 'Standardized experience titles automatically power the Geolocation Pickup Engine and Email {{trip_name}} merge tags.'
      },
      {
        id: 'roster',
        label: 'Roster & Settlements',
        headline: 'Live Pax Linking & Advance Tracking',
        summary: 'Switch to Trip Rosters to see every assigned traveler on a departure alongside collected advances, pending balances, and pickup locations.',
        steps: [
          { label: 'Link Confirmed Travelers', detail: 'Assign travelers directly to a departure batch to synchronize itinerary and billing records.' },
          { label: 'Auto Balance Calculation', detail: 'Package value minus advance paid instantly computes net receivable balances for the Overview settlements queue.' },
          { label: 'Responsive Roster Cards', detail: 'Mobile users get full stacked roster cards instead of horizontal table overflow.' },
        ],
        tip: 'Double-check pickup city metadata on roster cards before downloading final dispatch manifests.'
      }
    ]
  },
  {
    id: 'invoicing',
    step: '04',
    lens: ['all', 'finance', 'sales'],
    sidebarGroup: 'Traveler pipeline',
    moduleLabel: 'Invoice Studio & Share',
    route: '/confirmed',
    routeCta: 'Go to Confirmed',
    title: 'Unified Invoice Studio & Voucher Dispatch',
    subtitle: 'Safe Test Sandbox vs. Live Save workflows, responsive scaled A4 print preview on any screen, cloud PDF archiving, and Hostinger SMTP voucher emails.',
    icon: FileText,
    quickTags: ['Sandbox ↔ Live Save', 'Scaled A4 Flow', 'Atomic Seq #', 'Voucher Studio'],
    keywords: 'invoice generator studio pdf a4 zoom fit screen sandbox live save gst calculation share voucher hostinger email dark light preview',
    subTabs: [
      {
        id: 'studio',
        label: 'Invoice Studio',
        headline: 'Two-Mode Safety: Test Sandbox vs. Live Save',
        summary: 'Launch the Invoice Studio from any traveler profile or top action bar. Desktop renders side-by-side editing + live A4 canvas; phone viewports switch cleanly via Test Sandbox / Live Save pills.',
        steps: [
          { label: 'Sequential Numbering', detail: 'Atomic invoice sequence (e.g., INV-250419) guarantees zero collisions across concurrent dispatchers.' },
          { label: 'Responsive A4 Zoom Bar', detail: 'Use Fit Screen, Fit Page, 100%, or +/- zoom controls—mobile computes automatic fit zoom so A4 invoices never clip off-screen.' },
          { label: 'Zero Template Mutation', detail: 'Customer-facing GST HTML/CSS invoices remain pixel-locked and printable while surrounding CRM chrome adapts smoothly.' },
        ],
        tip: 'Use Test Sandbox mode when quoting custom discounts or testing line-item splits before committing an official numbered Live Save PDF to the cloud.'
      },
      {
        id: 'dispatch',
        label: 'SMTP Voucher Share',
        headline: 'Branded Confirmation & Payment Receipt Dispatch',
        summary: 'Once saved, dispatch the traveler’s confirmation voucher & invoice link via Hostinger SMTP using Share Invoice Modal.',
        steps: [
          { label: 'Config ↔ Preview Toggle', detail: 'Customize greeting copy, settlement note, and CC recipients in Config, then verify layout in Preview.' },
          { label: 'Desktop / Mobile + Dark / Light', detail: 'Toggle live email client simulations (7:45 AM style voucher cards) to catch wrapping issues before clicking Send.' },
          { label: 'Cloud Audit Trail', detail: 'Generated PDF URL and payment summary stay linked to the traveler’s Dossier for instant WhatsApp or re-download access.' },
        ],
        tip: 'On mobile screens, the Config / Preview switcher keeps the full SMTP preview legible without pinching or sideways scrolling.'
      }
    ]
  },
  {
    id: 'marketing',
    step: '05',
    lens: ['all', 'growth'],
    sidebarGroup: 'Trips & growth',
    moduleLabel: 'Marketing & Email',
    route: '/content',
    routeCta: 'Open Marketing Studio',
    title: 'Editorial Calendar & Email Campaign Studio',
    subtitle: 'Plan social drops alongside seasonal moments, or launch the HTML/CSS Email Campaign Composer with presets, audience chips, and live {{tag}} interpolation.',
    icon: Calendar,
    quickTags: ['Editorial Agenda', 'Email Composer', 'Preset Templates', '{{tag}} Merge'],
    keywords: 'content command centre marketing email campaign composer darjeeling kedarkantha instagram schedule editorial agenda preview html tags',
    subTabs: [
      {
        id: 'campaigns',
        label: 'Email Studio',
        headline: 'Centralized Campaigns — Zero Row Clutter',
        summary: 'All broadcast and segmented traveler emails run through the dedicated Email Campaigns tab and Campaign Composer Modal.',
        steps: [
          { label: 'One-Click Starter Presets', detail: 'Pick ready-to-send branded templates (e.g., Darjeeling Queen 3D/2N @ ₹7,000, Kedarkantha Winter Trek) with aligned emoji framing.' },
          { label: 'Dynamic Merge Tags', detail: 'Auto-inject {{first_name}}, {{trip_name}}, pickup hubs, and departure dates verified across plain-text + HTML fallbacks.' },
          { label: 'Code & Tags ↔ Live Preview', detail: 'Desktop shows live split editing; phones switch effortlessly between editor controls and full rendered HTML preview.' },
        ],
        tip: 'Select target audience segments (Enquiries, Confirmed, Past Travelers, or individual chips) right inside the Email Campaigns workspace.'
      },
      {
        id: 'calendar',
        label: 'Editorial Calendar',
        headline: 'Month Grid on Desktop, Agenda on Phone',
        summary: 'Schedule Instagram, Reels, LinkedIn, and blog stories mapped to synced festivals and peak booking windows.',
        steps: [
          { label: 'Pillar & Status Filters', detail: 'Filter rapidly by Content Pillar, Publication Status (Draft, Scheduled, Published), or keyword search.' },
          { label: 'Chronological Mobile Agenda', detail: 'Screens under 768px automatically transform the 7-column calendar grid into a crisp day-by-day Agenda list.' },
          { label: 'Festival Moments Tab', detail: 'Cross-reference cultural dates from Organization Moments Sync directly with your active campaign queue.' },
        ],
        tip: 'Click any calendar slot or Agenda row to edit copy, swap platforms, or link published Instagram permalinks.'
      }
    ]
  },
  {
    id: 'command',
    step: '06',
    lens: ['all', 'growth', 'finance'],
    sidebarGroup: 'Command',
    moduleLabel: 'Overview & Shortcuts',
    route: '/',
    routeCta: 'Open Overview',
    title: 'Command Overview, ⌘K Palette & Mobile Field Mode',
    subtitle: 'Monitor Pine Velvet KPI telemetry, scrub live Coral Rocket revenue splines by mouse or finger, jump anywhere with ⌘K, and dispatch smoothly on mobile.',
    icon: LayoutGrid,
    quickTags: ['Live Spline Chart', 'Touch Scrubbing', '⌘K Command Bar', 'Collapsible Rail'],
    keywords: 'dashboard overview command overview revenue line chart touch scrub shortcut cmd k ctrl sidebar collapse mobile gesture bottom bar',
    subTabs: [
      {
        id: 'telemetry',
        label: 'Live Analytics',
        headline: 'Live-Linked Revenue Spline & Operational KPIs',
        summary: 'The Overview aggregates real CRM bookings, lead conversion, traveler capacity, and settlement queues without static placeholder charts.',
        steps: [
          { label: 'Pine Velvet KPI Row', detail: 'Active Leads, Confirmed Bookings, Pipeline Revenue (₹), and Travelers & Capacity update live from customer & trip records.' },
          { label: 'Smooth Coral Rocket Line Chart', detail: 'Switch timeframes (This Month / 6 Months / Year) and scrub data points smoothly on desktop hover or mobile touch drag.' },
          { label: 'Settlements Queue', detail: 'Spot unpaid advances and jump straight into traveler dossiers or invoice dispatch to close pending balances.' },
        ],
        tip: 'On touchscreens, slide your finger directly across the Revenue Line Chart—custom touch handlers inspect exact monthly collections without scrolling the page.'
      },
      {
        id: 'navigation',
        label: '⌘K & Mobile UX',
        headline: 'Built for Desktop Power & Field Dispatchers',
        summary: 'Navigate in milliseconds using keyboard shortcuts, a collapsible desktop rail, or an adaptive mobile navigation shell.',
        steps: [
          { label: '⌘K / Ctrl+K Palette', detail: 'Press Cmd+K (or Ctrl+K) from anywhere to search live travelers, expeditions, or jump across CRM screens.' },
          { label: 'Collapsible Sidebar (264 ↔ 76px)', detail: 'Collapse the 3-group sidebar to a clean icon rail when working inside wide tables or split studios.' },
          { label: 'Auto-Hiding Mobile Bar', detail: 'Mobile bottom tabs keep Overview, Travelers, Experiences, and Marketing one thumb-tap away, auto-hiding while typing on soft keyboards.' },
        ],
        tip: 'Need help later? Tap "Field manual & docs" at the bottom of the desktop sidebar or inside the mobile navigation drawer anytime.'
      }
    ]
  }
];

const MASTERED_STORAGE_KEY = 'olixora_manual_mastered_v2';

export default function UserManual() {
  const navigate = useNavigate();

  // Active stage synced by scroll position + click jump
  const [activeStageId, setActiveStageId] = useState(PIPELINE_STAGES[0].id);
  // Active sub-tab per stage card (replaces accordions with interactive workflow tabs!)
  const [activeSubTabs, setActiveSubTabs] = useState(() =>
    PIPELINE_STAGES.reduce((acc, s) => ({ ...acc, [s.id]: s.subTabs[0].id }), {})
  );
  // Role / focus filter lens
  const [focusLens, setFocusLens] = useState('all');
  // Instant keyword filter
  const [searchQuery, setSearchQuery] = useState('');
  // Track which stages have scrolled into view (GPU reveal once)
  const [revealedIds, setRevealedIds] = useState(() =>
    typeof IntersectionObserver === 'undefined'
      ? new Set(PIPELINE_STAGES.map((s) => s.id))
      : new Set([PIPELINE_STAGES[0].id])
  );
  // Smooth scroll progress (0..1) along the pipeline container for Coral Rocket spine
  const [spineProgress, setSpineProgress] = useState(0.08);
  // Persisted onboarding completion tracker
  const [masteredIds, setMasteredIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(MASTERED_STORAGE_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const pipelineRef = useRef(null);
  const stageRefs = useRef({});
  const mobilePillRefs = useRef({});
  // Proximity scale/opacity factor (0..1 per stage id) relative to viewport vertical center
  const [stageProximity, setStageProximity] = useState({});

  // Filtered stages (never collapses into empty abyss—always shows clear fallback)
  const visibleStages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PIPELINE_STAGES.filter((stage) => {
      const matchesLens = focusLens === 'all' || stage.lens.includes(focusLens);
      if (!matchesLens) return false;
      if (!q) return true;
      const blob = [
        stage.title,
        stage.subtitle,
        stage.moduleLabel,
        stage.keywords,
        ...stage.quickTags,
        ...stage.subTabs.flatMap((t) => [t.label, t.headline, t.summary, ...t.steps.map((st) => `${st.label} ${st.detail}`)])
      ]
        .join(' ')
        .toLowerCase();
      return blob.includes(q);
    });
  }, [focusLens, searchQuery]);

  // Auto-select matching sub-tab directly inside the search handler (no cascading effect)
  const handleSearchChange = (nextQuery) => {
    setSearchQuery(nextQuery);
    const q = nextQuery.trim().toLowerCase();
    if (q.length < 2) return;
    setActiveSubTabs((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const stage of PIPELINE_STAGES) {
        const matchedTab = stage.subTabs.find((tab) =>
          [tab.label, tab.headline, tab.summary, ...tab.steps.map((s) => `${s.label} ${s.detail}`)]
            .join(' ')
            .toLowerCase()
            .includes(q)
        );
        if (matchedTab && next[stage.id] !== matchedTab.id) {
          next[stage.id] = matchedTab.id;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  };

  // Persist mastered stages checklist
  useEffect(() => {
    try {
      localStorage.setItem(MASTERED_STORAGE_KEY, JSON.stringify(masteredIds));
    } catch {}
  }, [masteredIds]);

  // IntersectionObserver #1: One-time GPU scroll reveal as stages enter viewport
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('data-stage-id');
            if (id) {
              setRevealedIds((prev) => {
                if (prev.has(id)) return prev;
                const next = new Set(prev);
                next.add(id);
                return next;
              });
            }
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -60px 0px' }
    );

    visibleStages.forEach((stage) => {
      const el = stageRefs.current[stage.id];
      if (el) revealObserver.observe(el);
    });

    return () => revealObserver.disconnect();
  }, [visibleStages]);

  // IntersectionObserver #2: Sync active stage in Sticky Rail & Mobile Scrubber while scrolling
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || visibleStages.length === 0) return;

    const spyObserver = new IntersectionObserver(
      (entries) => {
        const intersecting = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (intersecting.length > 0) {
          const id = intersecting[0].target.getAttribute('data-stage-id');
          if (id) setActiveStageId(id);
        }
      },
      { rootMargin: '-22% 0px -56% 0px', threshold: 0.01 }
    );

    visibleStages.forEach((stage) => {
      const el = stageRefs.current[stage.id];
      if (el) spyObserver.observe(el);
    });

    return () => spyObserver.disconnect();
  }, [visibleStages]);

  // Passive scroll listener via requestAnimationFrame to smoothly drive the Coral Rocket spine + viewport-center focus proximity
  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = pipelineRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const totalScrollable = Math.max(1, rect.height - vh * 0.45);
      const traveled = vh * 0.38 - rect.top;
      const ratio = Math.max(0.06, Math.min(1, traveled / totalScrollable));
      setSpineProgress((prev) => (Math.abs(prev - ratio) > 0.008 ? ratio : prev));

      // Compute proximity of each stage relative to viewport center band
      const focusY = vh * 0.48;
      const nextProx = {};
      let closestId = null;
      let closestDist = Infinity;

      for (const stage of visibleStages) {
        const sEl = stageRefs.current[stage.id];
        if (!sEl) continue;
        const sRect = sEl.getBoundingClientRect();
        const centerY = sRect.top + sRect.height * 0.5;
        const dist = Math.abs(centerY - focusY);
        const norm = Math.max(0, Math.min(1, 1 - dist / (vh * 0.72)));
        nextProx[stage.id] = Math.round(norm * 20) / 20;
        if (dist < closestDist) {
          closestDist = dist;
          closestId = stage.id;
        }
      }

      if (closestId) {
        setActiveStageId((prev) => (prev === closestId ? prev : closestId));
      }
      setStageProximity((prev) => {
        const keys = Object.keys(nextProx);
        if (keys.length === Object.keys(prev).length && keys.every((k) => prev[k] === nextProx[k])) {
          return prev;
        }
        return nextProx;
      });
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [visibleStages]);

  // Auto-center active pill in Mobile Horizontal Scrubber while scrolling
  useEffect(() => {
    const pill = mobilePillRefs.current[activeStageId];
    if (pill && typeof pill.scrollIntoView === 'function' && window.innerWidth < 1024) {
      pill.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [activeStageId]);

  const scrollToStage = (stageId, subTabId = null) => {
    setActiveStageId(stageId);
    setRevealedIds((prev) => new Set(prev).add(stageId));
    if (subTabId) {
      setActiveSubTabs((prev) => ({ ...prev, [stageId]: subTabId }));
    }
    const el = stageRefs.current[stageId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const toggleMastered = (stageId) => {
    setMasteredIds((prev) =>
      prev.includes(stageId) ? prev.filter((id) => id !== stageId) : [...prev, stageId]
    );
  };

  const activeIndex = Math.max(0, visibleStages.findIndex((s) => s.id === activeStageId));
  const currentStage = visibleStages[activeIndex] || visibleStages[0] || PIPELINE_STAGES[0];
  const masteredCount = masteredIds.filter((id) => PIPELINE_STAGES.some((s) => s.id === id)).length;
  const masteryPct = Math.round((masteredCount / PIPELINE_STAGES.length) * 100);

  return (
    <div className="flex flex-col gap-6 sm:gap-8 animate-stagger-enter pb-28 lg:pb-20 max-w-6xl mx-auto">

      {/* ─── TOP HEADER & INTERACTIVE PIPELINE COMMAND HERO ─── */}
      <section className="rounded-3xl bg-[#FFFFFF] border border-[#E2D9C8] p-5 sm:p-8 shadow-[0_4px_20px_rgba(22,62,43,0.04)]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#E2D9C8]">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#FFEBE7] border border-[#FF6F59]/30">
              <BookOpen size={13} />
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#163E2B]">
                Field Manual · Live CRM Workflow
              </span>
            </div>
            <h2 className="page-title">Olixora Operations Pipeline</h2>
            <p className="text-sm text-[#5C584F] leading-relaxed">
              Interactive scroll-through blueprint synced with Olixora CRM v2.4 — follow the six connected stages from Organization setup to traveler dossiers, A4 Invoice Studio, Email Studio, and ⌘K analytics.
            </p>
          </div>

          {/* Interactive Onboarding Mastery Counter */}
          <div className="flex items-center justify-between sm:justify-end gap-4 bg-[#F5EFE4] border border-[#E2D9C8] rounded-2xl px-4 py-3 shrink-0">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8C857B] block">
                Workflow readiness
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-2xl font-serif font-bold text-[#163E2B] tabular-nums">
                  {masteredCount}/{PIPELINE_STAGES.length}
                </span>
                <span className="text-xs font-medium text-[#5C584F]">stages mastered</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] flex flex-col items-center justify-center shrink-0">
              <span className="text-xs font-bold text-[#163E2B] tabular-nums">{masteryPct}%</span>
              <div className="w-7 h-1 rounded-full bg-[#F5EFE4] overflow-hidden mt-1">
                <div
                  className="h-full bg-[#FF6F59] rounded-full transition-[width] duration-300"
                  style={{ width: `${Math.max(8, masteryPct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Focus Lens Pills + Instant Topic Search */}
        <div className="pt-5 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {FOCUS_LENSES.map((lens) => {
              const isSelected = focusLens === lens.id;
              return (
                <button
                  key={lens.id}
                  type="button"
                  onClick={() => setFocusLens(lens.id)}
                  className={`tab-pill h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer border ${
                    isSelected
                      ? 'bg-[#163E2B] text-[#FDFBF7] border-[#163E2B] shadow-[0_2px_8px_rgba(22,62,43,0.18)]'
                      : 'bg-[#FDFBF7] text-[#5C584F] border-[#E2D9C8] hover:text-[#163E2B] hover:bg-[#F5EFE4]'
                  }`}
                >
                  <SlidersHorizontal size={13} className="shrink-0" />
                  <span>{lens.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Jump to topic (e.g. SMTP, A4, KYC)..."
              className="w-full h-9 pl-9 pr-9 rounded-xl bg-[#FDFBF7] border border-[#E2D9C8] text-xs font-medium text-[#163E2B] placeholder:text-[#8C857B] focus:outline-none focus:border-[#163E2B] input-smooth"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                aria-label="Clear manual search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg inline-flex items-center justify-center hover:bg-[#F5EFE4] cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ─── STICKY MOBILE HORIZONTAL PIPELINE SCRUBBER (< lg) ─── */}
      {visibleStages.length > 0 && (
        <div className="lg:hidden sticky top-14 sm:top-16 z-20 -mx-3 px-3 py-2.5 bg-[#FDFBF7]/95 backdrop-blur-md border-y border-[#E2D9C8]">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {visibleStages.map((stage) => {
              const isActive = currentStage?.id === stage.id;
              const isDone = masteredIds.includes(stage.id);
              return (
                <button
                  key={stage.id}
                  ref={(el) => { mobilePillRefs.current[stage.id] = el; }}
                  type="button"
                  onClick={() => scrollToStage(stage.id)}
                  className={`tab-pill h-8 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer border ${
                    isActive
                      ? 'bg-[#163E2B] text-[#FDFBF7] border-[#163E2B]'
                      : 'bg-[#FFFFFF] text-[#5C584F] border-[#E2D9C8]'
                  }`}
                >
                  <span className={`font-mono text-[10px] font-bold ${isActive ? 'text-[#FF6F59]' : 'text-[#8C857B]'}`}>
                    {stage.step}
                  </span>
                  <span className="truncate max-w-[120px]">{stage.moduleLabel}</span>
                  {isDone && <Check size={12} className="shrink-0" />}
                </button>
              );
            })}
          </div>
          {/* Live Scroll Progress Track */}
          <div className="h-[2px] w-full bg-[#E2D9C8]/70 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-[#FF6F59] origin-left will-change-transform"
              style={{ transform: `scaleX(${spineProgress})` }}
            />
          </div>
        </div>
      )}

      {/* ─── MAIN PIPELINE SPLIT: STICKY STEPPER RAIL + CONTINUOUS SCROLL FLOW ─── */}
      {visibleStages.length === 0 ? (
        <div className="rounded-3xl bg-[#FFFFFF] border border-[#E2D9C8] p-10 text-center space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-[#FFEBE7] border border-[#FF6F59]/30 mx-auto flex items-center justify-center">
            <Search size={18} />
          </div>
          <h3 className="text-lg font-serif font-bold text-[#163E2B]">No matching workflow stages</h3>
          <p className="text-xs text-[#5C584F]">Try clearing your search or switching back to the Full Pipeline view.</p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => { setSearchQuery(''); setFocusLens('all'); }}
              className="icon-btn-secondary"
            >
              <RotateCcw size={14} />
              <span>Reset filters</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* LEFT VERTICALLY-CENTERED STICKY PIPELINE RAIL (Desktop lg+) */}
          <aside className="hidden lg:flex lg:col-span-4 flex-col lg:sticky lg:top-[max(80px,calc(50vh-235px))] z-10">
            <div className="rounded-3xl bg-[#FFFFFF] border border-[#E2D9C8] p-4 shadow-[0_8px_28px_rgba(22,62,43,0.06)]">
              {/* Navigator Header + Live Radial Scroll Telemetry Ring */}
              <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[#E2D9C8]">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8C857B] block">
                    Interactive Navigator
                  </span>
                  <h3 className="text-base font-serif font-bold text-[#163E2B] mt-0.5 truncate">
                    6-Stage Dispatch Flow
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="relative w-8 h-8 flex items-center justify-center" title="Pipeline scroll progress">
                    <svg className="w-8 h-8 -rotate-90" viewBox="0 0 36 36">
                      <circle
                        cx="18"
                        cy="18"
                        r="14"
                        fill="none"
                        stroke="#E2D9C8"
                        strokeWidth="3"
                      />
                      <circle
                        cx="18"
                        cy="18"
                        r="14"
                        fill="none"
                        stroke="#FF6F59"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray={87.96}
                        strokeDashoffset={87.96 * (1 - spineProgress)}
                        className="transition-[stroke-dashoffset] duration-150"
                      />
                    </svg>
                    <span className="absolute text-[9px] font-mono font-bold text-[#163E2B] tabular-nums">
                      {Math.round(spineProgress * 100)}%
                    </span>
                  </div>
                  <span className="px-2 py-1 rounded-full bg-[#FFEBE7] border border-[#FF6F59]/30 text-[10.5px] font-mono font-bold text-[#163E2B] tabular-nums">
                    {currentStage?.step}/0{PIPELINE_STAGES.length}
                  </span>
                </div>
              </div>

              {/* Scroll-Synchronized Rail Steps + Synchronized Mini-Spine */}
              <nav className="relative flex flex-col gap-1" aria-label="Operations pipeline steps">
                <div
                  className="absolute left-[22px] top-5 bottom-5 w-[2px] bg-[#E2D9C8]/80 rounded-full pointer-events-none"
                  aria-hidden="true"
                />
                <div
                  className="absolute left-[22px] top-5 bottom-5 w-[2px] bg-[#FF6F59] rounded-full origin-top pointer-events-none will-change-transform"
                  style={{ transform: `scaleY(${spineProgress})` }}
                  aria-hidden="true"
                />

                {visibleStages.map((stage) => {
                  const Icon = stage.icon;
                  const isActive = currentStage?.id === stage.id;
                  const isDone = masteredIds.includes(stage.id);
                  const currentSubTab = activeSubTabs[stage.id] || stage.subTabs[0].id;

                  return (
                    <div
                      key={stage.id}
                      className={`relative rounded-2xl border transition-all duration-200 ${
                        isActive
                          ? 'bg-[#F5EFE4] border-[#163E2B]/25 shadow-2xs'
                          : 'bg-transparent border-transparent hover:bg-[#FDFBF7] hover:border-[#E2D9C8]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => scrollToStage(stage.id)}
                        className="group w-full text-left px-2.5 py-2 flex items-center justify-between gap-2.5 cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`relative z-10 w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 transition-all duration-200 ${
                            isActive
                              ? 'bg-[#163E2B] border-[#163E2B] scale-105'
                              : isDone
                              ? 'bg-[#FFEBE7] border-[#FF6F59]/40'
                              : 'bg-[#FFFFFF] border-[#E2D9C8]'
                          }`}>
                            <Icon size={14} strokeWidth={isActive ? 2.2 : 1.9} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-mono font-bold text-[#8C857B]">{stage.step}</span>
                              <span className={`text-xs truncate ${isActive ? 'font-bold text-[#163E2B]' : 'font-semibold text-[#5C584F] group-hover:text-[#163E2B]'}`}>
                                {stage.moduleLabel}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isDone && (
                            <span className="w-4 h-4 rounded-full bg-[#FFEBE7] border border-[#FF6F59]/35 inline-flex items-center justify-center" title="Stage mastered">
                              <Check size={10} />
                            </span>
                          )}
                          <ArrowRight
                            size={12}
                            className={`transition-transform duration-200 ${isActive ? 'translate-x-0 opacity-100' : '-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-70'}`}
                          />
                        </div>
                      </button>

                      {/* Active Stage Interactive Sub-Tab Deep Links */}
                      {isActive && (
                        <div className="navigator-subtab-enter px-2.5 pb-2 pt-0.5 pl-12 flex flex-wrap gap-1">
                          {stage.subTabs.map((sub) => {
                            const subActive = currentSubTab === sub.id;
                            return (
                              <button
                                key={sub.id}
                                type="button"
                                onClick={() => scrollToStage(stage.id, sub.id)}
                                className={`h-6 px-2 rounded-lg text-[10px] font-semibold inline-flex items-center cursor-pointer transition-colors border ${
                                  subActive
                                    ? 'bg-[#163E2B] text-[#FDFBF7] border-[#163E2B]'
                                    : 'bg-[#FFFFFF] text-[#5C584F] border-[#E2D9C8] hover:text-[#163E2B] hover:border-[#FF6F59]/40'
                                }`}
                              >
                                {sub.label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>

              {/* Context-Aware Module Launch + Next / Previous Guided Stepper Controls */}
              <div className="mt-3 pt-3 border-t border-[#E2D9C8] space-y-2">
                <button
                  type="button"
                  onClick={() => navigate(currentStage.route)}
                  className="w-full h-8 px-3 rounded-xl bg-[#FDFBF7] hover:bg-[#FFEBE7]/60 border border-[#E2D9C8] hover:border-[#FF6F59]/45 text-[11px] font-bold text-[#163E2B] inline-flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <span className="truncate">{currentStage.routeCta}</span>
                  <ArrowUpRight size={13} className="shrink-0" />
                </button>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={activeIndex <= 0}
                    onClick={() => scrollToStage(visibleStages[Math.max(0, activeIndex - 1)].id)}
                    className="icon-btn-secondary h-8 flex-1 text-xs rounded-xl"
                  >
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex >= visibleStages.length - 1}
                    onClick={() => scrollToStage(visibleStages[Math.min(visibleStages.length - 1, activeIndex + 1)].id)}
                    className="icon-btn-primary h-8 flex-1 text-xs rounded-xl"
                  >
                    <span>Next stage</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
              </div>

              {/* Integrated Compact Shortcut Strip (keeps card compact & unscrollable) */}
              <div className="mt-3 pt-2.5 border-t border-[#E2D9C8]/70 flex items-center justify-between gap-2 text-[10px] text-[#5C584F]">
                <span className="inline-flex items-center gap-1 font-semibold text-[#163E2B]">
                  <Command size={11} /> ⌘K Search
                </span>
                <span className="inline-flex items-center gap-1">
                  <PanelLeftOpen size={11} /> 264↔76px
                </span>
                <span className="inline-flex items-center gap-1">
                  <Smartphone size={11} /> Touch Scrub
                </span>
              </div>
            </div>
          </aside>

          {/* RIGHT CONTINUOUS PIPELINE FLOW (Zero Accordions — Smooth Scroll Spine + Interactive Sub-Tabs) */}
          <div ref={pipelineRef} className="lg:col-span-8 relative pl-6 sm:pl-10 flex flex-col gap-7 sm:gap-9">

            {/* Vertical Background Track Line */}
            <div
              className="absolute left-[11px] sm:left-[15px] top-6 bottom-6 w-[2px] bg-[#E2D9C8] rounded-full pointer-events-none"
              aria-hidden="true"
            />
            {/* Scroll-Driven Animated Coral Rocket Spine Fill (GPU scaleY) */}
            <div
              className="absolute left-[11px] sm:left-[15px] top-6 bottom-6 w-[2px] bg-[#FF6F59] rounded-full origin-top pointer-events-none will-change-transform"
              style={{ transform: `scaleY(${spineProgress})` }}
              aria-hidden="true"
            />

            {visibleStages.map((stage) => {
              const Icon = stage.icon;
              const isActive = currentStage?.id === stage.id;
              const isRevealed = revealedIds.has(stage.id);
              const isMastered = masteredIds.includes(stage.id);
              const prox = stageProximity[stage.id] ?? (isActive ? 1 : 0.4);
              const currentTabId = activeSubTabs[stage.id] || stage.subTabs[0].id;
              const activeTab = stage.subTabs.find((t) => t.id === currentTabId) || stage.subTabs[0];

              return (
                <article
                  key={stage.id}
                  ref={(el) => { stageRefs.current[stage.id] = el; }}
                  data-stage-id={stage.id}
                  className={`relative scroll-mt-28 pipeline-stage-reveal ${isRevealed ? 'pipeline-stage-visible' : ''}`}
                >
                  {/* Pipeline Spine Node Marker */}
                  <button
                    type="button"
                    onClick={() => scrollToStage(stage.id)}
                    aria-label={`Focus stage ${stage.step}: ${stage.moduleLabel}`}
                    className={`absolute -left-6 sm:-left-10 top-6 w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center font-mono text-[10px] sm:text-xs font-bold transition-all duration-300 cursor-pointer z-10 ${
                      isActive
                        ? 'bg-[#FF6F59] border-[#FFFFFF] text-[#FDFBF7] pipeline-node-active scale-110'
                        : isMastered
                        ? 'bg-[#FFEBE7] border-[#FF6F59] text-[#163E2B]'
                        : 'bg-[#FFFFFF] border-[#E2D9C8] text-[#163E2B] hover:border-[#FF6F59]'
                    }`}
                  >
                    {isMastered ? <Check size={13} className={isActive ? '!text-[#FDFBF7]' : ''} /> : stage.step}
                  </button>

                  {/* Stage Card Surface (Scroll-Driven Center Proximity Focus) */}
                  <div
                    style={isRevealed ? { opacity: isActive ? 1 : 0.86 + prox * 0.14 } : undefined}
                    className={`rounded-3xl bg-[#FFFFFF] border transition-[border-color,box-shadow,opacity] duration-300 overflow-hidden ${
                      isActive
                        ? 'border-[#163E2B]/35 ring-1 ring-[#163E2B]/10 shadow-[0_14px_34px_rgba(22,62,43,0.08)]'
                        : 'border-[#E2D9C8] shadow-[0_4px_16px_rgba(22,62,43,0.03)]'
                    }`}
                  >
                    {/* Card Header Band */}
                    <div className="p-5 sm:p-7 pb-5 border-b border-[#E2D9C8]/80 bg-gradient-to-br from-[#FFFFFF] to-[#FDFBF7]">
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F5EFE4] border border-[#E2D9C8] text-[10px] font-bold uppercase tracking-[0.1em] text-[#163E2B]">
                            <Icon size={12} />
                            <span>Stage {stage.step} · {stage.sidebarGroup}</span>
                          </span>
                          {stage.quickTags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded-full bg-[#FFEBE7]/70 border border-[#FF6F59]/25 text-[10px] font-semibold text-[#163E2B]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleMastered(stage.id)}
                          className={`tab-pill h-7 px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer border shrink-0 ${
                            isMastered
                              ? 'bg-[#FFEBE7] border-[#FF6F59]/40 text-[#163E2B]'
                              : 'bg-[#FDFBF7] border-[#E2D9C8] text-[#5C584F] hover:text-[#163E2B] hover:border-[#163E2B]/30'
                          }`}
                        >
                          <CheckCircle2 size={13} />
                          <span>{isMastered ? 'Mastered' : 'Mark mastered'}</span>
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="space-y-1.5 min-w-0">
                          <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#163E2B] leading-snug">
                            {stage.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-[#5C584F] leading-relaxed">
                            {stage.subtitle}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => navigate(stage.route)}
                          className="icon-btn-secondary h-10 px-3.5 shrink-0 self-start"
                        >
                          <span>{stage.routeCta}</span>
                          <ArrowUpRight size={14} />
                        </button>
                      </div>

                      {/* Interactive Stage Sub-Tabs (Always-Visible Card Switching, Zero Accordions) */}
                      <div className="flex items-center gap-1.5 mt-5 overflow-x-auto no-scrollbar pb-0.5">
                        {stage.subTabs.map((tab) => {
                          const isTabActive = activeTab.id === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() =>
                                setActiveSubTabs((prev) => ({ ...prev, [stage.id]: tab.id }))
                              }
                              className={`tab-pill h-8 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer border ${
                                isTabActive
                                  ? 'bg-[#163E2B] text-[#FDFBF7] border-[#163E2B] shadow-[0_2px_6px_rgba(22,62,43,0.16)]'
                                  : 'bg-[#FFFFFF] text-[#5C584F] border-[#E2D9C8] hover:bg-[#F5EFE4] hover:text-[#163E2B]'
                              }`}
                            >
                              <span>{tab.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Interactive Stage Body */}
                    <div key={`${stage.id}-${activeTab.id}`} className="p-5 sm:p-7 space-y-5 animate-tab-enter">
                      <div className="space-y-1.5">
                        <h4 className="text-base font-serif font-bold text-[#163E2B]">
                          {activeTab.headline}
                        </h4>
                        <p className="text-xs sm:text-sm text-[#5C584F] leading-relaxed">
                          {activeTab.summary}
                        </p>
                      </div>

                      {/* Numbered Sub-Step Cards */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {activeTab.steps.map((item, sIdx) => (
                          <div
                            key={item.label}
                            className="rounded-2xl bg-[#FDFBF7] border border-[#E2D9C8] p-3.5 flex flex-col justify-between gap-2 hover:border-[#FF6F59]/45 transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-mono font-bold text-[#FF6F59] px-2 py-0.5 rounded-full bg-[#FFEBE7] border border-[#FF6F59]/25">
                                Step {sIdx + 1}
                              </span>
                            </div>
                            <div>
                              <div className="text-xs font-bold text-[#163E2B] mb-1">
                                {item.label}
                              </div>
                              <p className="text-[11.5px] text-[#5C584F] leading-relaxed">
                                {item.detail}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Stage-Specific Live Mini-Diagram / Interactive Highlight */}
                      {stage.id === 'pipeline' && (
                        <div className="rounded-2xl bg-[#F5EFE4]/80 border border-[#E2D9C8] p-4 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#8C857B]">
                            Live Funnel Flow
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#163E2B]">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFFFF] border border-[#E2D9C8]">
                              <Mail size={12} /> Enquiry
                            </span>
                            <ArrowRight size={12} />
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFEBE7] border border-[#FF6F59]/35">
                              <UserCheck size={12} /> Confirmed
                            </span>
                            <ArrowRight size={12} />
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFFFF] border border-[#E2D9C8]">
                              <Compass size={12} /> On Expedition
                            </span>
                            <ArrowRight size={12} />
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFFFF] border border-[#E2D9C8]">
                              <RotateCcw size={12} /> Past Archive
                            </span>
                          </div>
                        </div>
                      )}

                      {stage.id === 'invoicing' && (
                        <div className="rounded-2xl bg-[#F5EFE4]/80 border border-[#E2D9C8] p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                          <div className="flex items-center gap-2 text-[#163E2B] font-semibold">
                            <CreditCard size={14} className="shrink-0" />
                            <span>Test Sandbox ↔ Live Save</span>
                          </div>
                          <div className="flex items-center gap-2 text-[#163E2B] font-semibold">
                            <Eye size={14} className="shrink-0" />
                            <span>Scaled A4 &amp; Dark/Light Preview</span>
                          </div>
                          <div className="flex items-center gap-2 text-[#163E2B] font-semibold">
                            <Send size={14} className="shrink-0" />
                            <span>Hostinger SMTP Dispatch</span>
                          </div>
                        </div>
                      )}

                      {stage.id === 'command' && (
                        <div className="rounded-2xl bg-[#F5EFE4]/80 border border-[#E2D9C8] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2 font-semibold text-[#163E2B]">
                            <TrendingUp size={14} className="shrink-0" />
                            <span>Live Coral Rocket Spline + Touch-Scrubbing Enabled on Mobile</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate('/')}
                            className="text-xs font-bold text-[#163E2B] underline decoration-[#FF6F59] underline-offset-4 hover:text-[#0F2B1D] cursor-pointer"
                          >
                            Inspect live dashboard →
                          </button>
                        </div>
                      )}

                      {/* Automation / Operational Tip Footer */}
                      <div className="rounded-2xl bg-[#F5EFE4] border border-[#E2D9C8] px-4 py-3 flex items-start gap-2.5">
                        <div className="w-6 h-6 rounded-lg bg-[#FFEBE7] border border-[#FF6F59]/30 flex items-center justify-center shrink-0 mt-0.5">
                          <Zap size={13} />
                        </div>
                        <p className="text-xs text-[#163E2B] leading-relaxed">
                          <strong className="font-bold">Operational Note: </strong>
                          <span className="text-[#5C584F]">{activeTab.tip}</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}

            {/* Pipeline Completion Footer Card */}
            <div className="relative">
              <div
                className="absolute -left-6 sm:-left-10 top-6 w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-[#163E2B] border-2 border-[#FFFFFF] flex items-center justify-center z-10"
                aria-hidden="true"
              >
                <Sparkles size={13} />
              </div>

              <div className="rounded-3xl bg-gradient-to-br from-[#FFFFFF] to-[#F5EFE4] border border-[#E2D9C8] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-[0_8px_28px_rgba(22,62,43,0.06)]">
                <div className="space-y-1.5 max-w-xl">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#FF6F59]">
                    End-to-End Dispatch Ready
                  </span>
                  <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#163E2B]">
                    Ready to run live operations?
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5C584F] leading-relaxed">
                    Jump back to your Overview Command Desk or open any module directly to manage travelers, departures, invoices, and campaigns.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate('/travelers')}
                    className="icon-btn-secondary"
                  >
                    <Users size={15} />
                    <span>All travelers</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="icon-btn-primary"
                  >
                    <LayoutGrid size={15} />
                    <span>Go to Overview</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
