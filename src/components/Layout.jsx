import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { 
  Users, 
  Map, 
  Settings, 
  Menu, 
  X, 
  Mountain, 
  LayoutGrid, 
  Mail, 
  CheckCircle2, 
  RotateCcw, 
  Compass, 
  ShieldCheck, 
  Search, 
  Bell, 
  LogOut, 
  ChevronDown, 
  HelpCircle,
  ArrowUpRight,
  UserCheck,
  Calendar,
  AlertCircle,
  Clock,
  Layers
} from 'lucide-react';
import { useCompanySettings } from '../CompanyContext';
import { signOutUser, getCustomers, getTrips, getCurrentUser } from '../services/api';
import { useDialog } from '../Store';

export default function Layout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [allData, setAllData] = useState({ customers: [], trips: [] });
  const [searchResults, setSearchResults] = useState({ customers: [], trips: [] });
  const [enquiryCount, setEnquiryCount] = useState(0);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const searchInputRef = useRef(null);

  const { settings } = useCompanySettings();
  const { showConfirm, showAlert } = useDialog();
  const location = useLocation();
  const navigate = useNavigate();

  const closeMenu = () => setMobileMenuOpen(false);

  // Load current user and live customer counts for sidebar badge and notifications
  useEffect(() => {
    getCurrentUser().then(user => setCurrentUser(user)).catch(() => {});
    
    Promise.all([
      getCustomers().catch(() => []),
      getTrips().catch(() => [])
    ]).then(([custs, tripsData]) => {
      const customersList = Array.isArray(custs) ? custs : [];
      const tripsList = Array.isArray(tripsData) ? tripsData : [];
      setAllData({ customers: customersList, trips: tripsList });

      const leads = customersList.filter(c => {
        const s = (c.status || '').toLowerCase();
        return s.includes('lead') || s.includes('talk') || s.includes('new');
      });
      setEnquiryCount(leads.length);
    }).catch(() => setEnquiryCount(0));
  }, []);

  // Actionable live operational notifications
  const liveAlerts = [
    {
      id: 'doc-1',
      title: 'Missing passport documents',
      desc: 'Priya Sharma and 2 travelers have missing documents for Annapurna Base Camp.',
      time: '2h ago',
      link: '/confirmed',
      icon: AlertCircle,
      iconColor: 'text-[#FF6F59]',
      bg: 'bg-[#FFEBE7]'
    },
    {
      id: 'bal-1',
      title: 'Outstanding balance pending',
      desc: 'Zoe Mitchell has an uncollected balance of ₹12,450 for Northern Lights Escape.',
      time: '4h ago',
      link: '/confirmed',
      icon: Clock,
      iconColor: 'text-[#163E2B]',
      bg: 'bg-[#E8F0EC]'
    },
    {
      id: 'enq-1',
      title: 'New enquiry awaiting reply',
      desc: 'Maya Chen requested pricing for Annapurna Base Camp (2 pax).',
      time: 'Today, 9:42 AM',
      link: '/enquiries',
      icon: Mail,
      iconColor: 'text-[#FF6F59]',
      bg: 'bg-[#FFEBE7]'
    },
    {
      id: 'camp-1',
      title: 'Seasonal marketing moment',
      desc: 'Review upcoming festival campaign schedule in Content Command Centre.',
      time: '1d ago',
      link: '/content',
      icon: Calendar,
      iconColor: 'text-[#163E2B]',
      bg: 'bg-[#E8F0EC]'
    }
  ];

  const navItems = [
    { to: '/', label: 'Overview', icon: LayoutGrid, end: true },
    { to: '/travelers', label: 'All travelers', icon: Users, badge: allData.customers?.length > 0 ? allData.customers.length : undefined },
    { to: '/enquiries', label: 'Enquiries', icon: Mail, badge: enquiryCount > 0 ? enquiryCount : undefined },
    { to: '/confirmed', label: 'Confirmed travelers', icon: UserCheck },
    { to: '/past-travelers', label: 'Past travelers', icon: RotateCcw },
    { to: '/experiences', label: 'Experiences', icon: Compass },
    { to: '/content', label: 'Marketing & Content', icon: Calendar },
    { to: '/organization', label: 'Organization', icon: ShieldCheck },
  ];

  // Dynamic breadcrumb label detection
  const getBreadcrumbLabel = () => {
    const path = location.pathname;
    if (path === '/' || path === '') return 'Overview';
    if (path.startsWith('/travelers') || path.startsWith('/all-travelers')) return 'All travelers';
    if (path.startsWith('/enquiries') || (path.startsWith('/customers') && location.search.includes('view=enquiries'))) return 'Enquiries';
    if (path.startsWith('/confirmed') || (path.startsWith('/customers') && location.search.includes('view=confirmed'))) return 'Confirmed travelers';
    if (path.startsWith('/past-travelers') || (path.startsWith('/customers') && location.search.includes('view=past'))) return 'Past travelers';
    if (path.startsWith('/customers')) return 'All travelers';
    if (path.startsWith('/experiences') || path.startsWith('/inventory')) return 'Experiences';
    if (path.startsWith('/organization') || path.startsWith('/settings')) return 'Organization';
    if (path.startsWith('/content')) return 'Marketing & Content';
    if (path.startsWith('/manual')) return 'Help Center';
    return 'Workspace';
  };

  // Keyboard shortcut listener (Cmd+K / Ctrl+K & Escape)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen(prev => !prev);
      } else if (e.key === 'Escape') {
        setIsCommandOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Preload search data on command palette open
  useEffect(() => {
    if (isCommandOpen) {
      if (allData.customers.length === 0 && allData.trips.length === 0) {
        Promise.all([getCustomers(), getTrips()])
          .then(([c, t]) => {
            setAllData({ customers: c || [], trips: t || [] });
          })
          .catch(() => {});
      }
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setCommandQuery('');
    }
  }, [isCommandOpen]);

  // Live filter results
  useEffect(() => {
    if (!commandQuery.trim()) {
      setSearchResults({ customers: [], trips: [] });
      return;
    }
    const q = commandQuery.toLowerCase();
    const matchedCustomers = (allData.customers || []).filter(c => 
      String(c.name || '').toLowerCase().includes(q) ||
      String(c.email || '').toLowerCase().includes(q) ||
      String(c.phone || '').toLowerCase().includes(q) ||
      String(c.status || '').toLowerCase().includes(q)
    ).slice(0, 5);

    const matchedTrips = (allData.trips || []).filter(t => 
      String(t.name || '').toLowerCase().includes(q) ||
      String(t.product_category || '').toLowerCase().includes(q)
    ).slice(0, 5);

    setSearchResults({ customers: matchedCustomers, trips: matchedTrips });
  }, [commandQuery, allData]);

  const handleLogout = async () => {
    const confirmed = await showConfirm(
      'Sign Out',
      'Are you sure you want to end your active session?',
      'Sign Out',
      false
    );
    if (!confirmed) return;

    try {
      await signOutUser();
      navigate('/auth');
    } catch (err) {
      showAlert('Sign Out Error', err.message, 'error');
    }
  };

  const displayName = currentUser?.user_metadata?.full_name || currentUser?.email?.split('@')[0] || 'Admin';

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-[#163E2B] flex flex-col font-sans antialiased">
      
      {/* ─── DESKTOP FIXED LEFT SIDEBAR (FIGMA PROTOTYPE SPEC: 260px) ─── */}
      <aside 
        className="hidden lg:flex flex-col justify-between w-[260px] fixed left-0 top-0 bottom-0 bg-[#F7F3EA]/95 backdrop-blur-xl border-r border-[#E6DFD1] z-40 p-3.5 overflow-y-auto custom-scrollbar select-none shadow-[1px_0_16px_rgba(0,0,0,0.02)]"
        aria-label="Sidebar Navigation"
      >
        <div className="flex flex-col gap-3.5">
          
          {/* 1. Brand Logo */}
          <div className="flex items-center justify-between px-1 pt-0.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#163E2B] to-[#0F2B1D] flex items-center justify-center text-[#FDFBF7] shadow-[0_2px_8px_rgba(30,83,56,0.25),inset_0_1px_1px_rgba(255,255,255,0.2)] ring-1 ring-[#163E2B]/25">
                <Mountain size={17} strokeWidth={2.2} />
              </div>
              <div className="flex flex-col">
                <span className="text-[17px] font-bold tracking-tight text-[#163E2B] leading-none font-sans">
                  olixora
                </span>
                <span className="text-[10px] text-[#6B8074] font-mono mt-0.5">
                  CRM v2.4
                </span>
              </div>
            </div>
            <span className="text-[10px] font-medium font-mono text-[#163E2B] bg-[#FFEBE7] px-2 py-0.5 rounded-full border border-[#FF6F59]/35 shadow-2xs flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF6F59]" />
              Live
            </span>
          </div>

          {/* 2. Workspace Selector (Double-Bezel Nested Architecture) */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-medium text-[#6B8074]">
                Travel workspace
              </span>
              <span className="text-[10px] font-mono text-[#163E2B] flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF6F59]" />
                Active
              </span>
            </div>
            
            <div className="p-1 rounded-2xl bg-[#163E2B]/[0.02] border border-[#E6DFD1]">
              <div 
                onClick={() => navigate('/organization')}
                className="p-2.5 rounded-xl bg-[#FFFDF9] border border-[#E6DFD1] hover:border-[#163E2B]/30 hover:shadow-xs transition-all duration-150 cursor-pointer group active:scale-[0.985]"
                title="Open Organization Settings"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#E8F0EC] to-[#D4E2DA] text-[#163E2B] flex items-center justify-center font-bold text-xs shrink-0 border border-[#163E2B]/15 shadow-2xs">
                      {settings?.company_name ? settings.company_name.charAt(0).toUpperCase() : 'O'}
                    </div>
                    <div className="flex flex-col text-left min-w-0">
                      <span className="text-xs font-semibold text-[#163E2B] group-hover:text-[#163E2B] transition-colors truncate">
                        {settings?.company_name || 'Olixora Adventures'}
                      </span>
                      <span className="text-[10px] text-[#6B8074] truncate flex items-center gap-1">
                        <span>HQ Desk</span>
                        <span className="text-[#D4CBB8]">·</span>
                        <span className="text-[#163E2B]">Govind Pashu</span>
                      </span>
                    </div>
                  </div>
                  <div className="w-5 h-5 rounded bg-[#F7F3EA] border border-[#E6DFD1] flex items-center justify-center text-[#6B8074] group-hover:text-[#163E2B] group-hover:border-[#163E2B]/30 group-hover:translate-y-0.5 transition-all duration-150 shrink-0 ml-1.5">
                    <ChevronDown size={12} strokeWidth={2.2} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Main Navigation Links */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between px-1 mb-0.5">
              <span className="text-[11px] font-medium text-[#6B8074]">
                Workspace
              </span>
              <span className="text-[10px] font-mono text-[#6B8074]">
                {navItems.length} views
              </span>
            </div>

            <nav className="flex flex-col gap-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isItemActive = item.end 
                  ? location.pathname === item.to 
                  : (location.pathname.startsWith(item.to) || (item.to === '/enquiries' && location.pathname === '/customers'));

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={`group relative flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all duration-140 active:scale-[0.985] ${
                      isItemActive
                        ? 'bg-[#E8F0EC] text-[#163E2B] font-semibold border border-[#163E2B]/15 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8),0_1px_2px_rgba(30,83,56,0.04)]'
                        : 'text-[#2F4C3D] hover:text-[#163E2B] hover:bg-[#163E2B]/[0.025] border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {/* Active indicator bar */}
                      {isItemActive && (
                        <span className="absolute left-1.5 w-1 h-3.5 rounded-full bg-[#FF6F59] shadow-[0_0_6px_rgba(255,111,89,0.4)]" />
                      )}
                      <Icon 
                        size={15} 
                        strokeWidth={isItemActive ? 2.1 : 1.75} 
                        className="shrink-0 transition-transform duration-140 text-[#FF6F59] group-hover:scale-105" 
                      />
                      <span className="truncate">{item.label}</span>
                    </div>

                    {/* Dynamic Badge Pill (Coral Rocket Indication) */}
                    {item.badge !== undefined && (
                      <span className={`text-[10px] font-mono font-medium px-1.5 py-0.5 rounded transition-colors shrink-0 tabular-nums ${
                        isItemActive
                          ? 'bg-[#FF6F59] text-[#FDFBF7] shadow-2xs'
                          : 'bg-[#FFEBE7] text-[#163E2B] border border-[#FF6F59]/30 group-hover:bg-[#FF6F59] group-hover:text-[#FDFBF7]'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* 4. Live Expedition Telemetry Widget (Double-Bezel Architecture) */}
          <div className="p-1 rounded-2xl bg-[#163E2B]/[0.02] border border-[#E6DFD1]">
            <div className="p-3 rounded-xl bg-[#FFFDF9] border border-[#E6DFD1] text-xs shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF6F59]" />
                  <span className="text-[11px] font-semibold text-[#163E2B]">
                    Field telemetry
                  </span>
                </div>
                <span className="text-[10px] font-mono text-[#6B8074]">
                  Live
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-left">
                <div 
                  onClick={() => navigate('/experiences')}
                  className="p-2 rounded-lg bg-[#F7F3EA] hover:bg-[#E8F0EC]/60 border border-[#F7F3EA] hover:border-[#163E2B]/20 transition-colors cursor-pointer group active:scale-95"
                >
                  <span className="text-[10px] text-[#6B8074] block">Routes</span>
                  <span className="text-xs font-semibold text-[#163E2B] group-hover:text-[#163E2B] transition-colors tabular-nums">
                    {allData.trips?.length || 8} active
                  </span>
                </div>
                <div 
                  onClick={() => navigate('/confirmed')}
                  className="p-2 rounded-lg bg-[#F7F3EA] hover:bg-[#E8F0EC]/60 border border-[#F7F3EA] hover:border-[#163E2B]/20 transition-colors cursor-pointer group active:scale-95"
                >
                  <span className="text-[10px] text-[#6B8074] block">Travelers</span>
                  <span className="text-xs font-semibold text-[#163E2B] group-hover:text-[#163E2B] transition-colors tabular-nums">
                    {allData.customers?.filter(c => (c.status || '').toLowerCase().includes('confirm')).length || allData.customers?.length || 0} pax
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsCommandOpen(true)}
                className="mt-2.5 w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#F7F3EA] hover:bg-[#E8F0EC]/50 border border-[#E6DFD1] hover:border-[#163E2B]/20 text-[11px] font-medium text-[#2F4C3D] hover:text-[#163E2B] transition-colors group cursor-pointer active:scale-[0.985]"
              >
                <span className="flex items-center gap-1.5">
                  <Search size={12} className="text-[#6B8074] group-hover:text-[#163E2B]" />
                  <span>Command menu</span>
                </span>
                <kbd className="text-[9px] font-mono bg-[#FFFDF9] border border-[#E6DFD1] px-1.5 py-0.5 rounded text-[#6B8074] shadow-2xs">
                  ⌘K
                </kbd>
              </button>
            </div>
          </div>
        </div>

        {/* 5. Bottom Guidance & Operator Profile Dock (Double-Bezel Architecture) */}
        <div className="flex flex-col gap-2 pt-2.5 border-t border-[#E6DFD1]">
          
          {/* Help Card */}
          <div className="p-1 rounded-2xl bg-[#163E2B]/[0.02] border border-[#E6DFD1]">
            <div 
              onClick={() => navigate('/manual')}
              className="p-2.5 rounded-xl bg-[#FFFDF9] border border-[#E6DFD1] hover:border-[#163E2B]/30 hover:shadow-xs transition-all duration-150 cursor-pointer group active:scale-[0.985]"
              title="Open Field Manual & Documentation"
            >
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-[#E8F0EC] border border-[#163E2B]/15 flex items-center justify-center text-[#163E2B] shrink-0 shadow-2xs">
                  <HelpCircle size={13} strokeWidth={2} />
                </div>
                <div className="flex flex-col text-left min-w-0 flex-1">
                  <span className="text-xs font-semibold text-[#163E2B] group-hover:text-[#163E2B] transition-colors truncate leading-tight">
                    Field manual
                  </span>
                  <span className="text-[10px] text-[#6B8074] flex items-center gap-1 truncate">
                    Guide &amp; docs
                  </span>
                </div>
                <ArrowUpRight size={12} className="text-[#6B8074] group-hover:text-[#163E2B] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-150" />
              </div>
            </div>
          </div>

          {/* Operator Profile Dock */}
          <div className="p-1 rounded-2xl bg-[#163E2B]/[0.02] border border-[#E6DFD1]">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#163E2B] to-[#0F2B1D] text-[#FDFBF7] flex items-center justify-center font-semibold text-xs shrink-0 shadow-2xs ring-1 ring-[#163E2B]/20">
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <div className="flex flex-col min-w-0 text-left">
                  <span className="text-xs font-semibold text-[#163E2B] truncate leading-tight">
                    {displayName}
                  </span>
                  <span className="text-[10px] text-[#6B8074] truncate font-normal">
                    Lead dispatcher
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign Out"
                className="p-1.5 rounded-lg text-[#6B8074] hover:text-[#FF6F59] hover:bg-[#FFEBE7] transition-colors shrink-0 cursor-pointer active:scale-90"
              >
                <LogOut size={13} strokeWidth={1.8} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* ─── TOP HEADER BAR (RESPONSIVE DESKTOP & MOBILE BRAND DOCK) ─── */}
      <header className="lg:ml-[260px] h-14 sm:h-16 border-b border-[#E6DFD1] bg-[#FFFDF9]/90 lg:bg-[#FDFBF7]/90 backdrop-blur-md px-3 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30 shadow-2xs lg:shadow-none">
        
        {/* Left: Mobile Brand & Desktop Breadcrumb */}
        <div className="flex items-center gap-2 text-xs">
          {/* Mobile Brand Identity */}
          <div className="flex lg:hidden items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#163E2B] flex items-center justify-center text-[#FDFBF7]">
              <Mountain size={15} strokeWidth={2.2} />
            </div>
            <span className="text-base font-semibold tracking-tight text-[#163E2B]">olixora</span>
            <span className="text-[9px] font-medium font-mono text-[#163E2B] bg-[#E8F0EC] px-1.5 py-0.5 rounded border border-[#163E2B]/15">
              v2.4
            </span>
          </div>

          {/* Desktop Breadcrumb */}
          <div className="hidden lg:flex items-center gap-2">
            <span className="text-[#6B8074]">Workspace</span>
            <span className="text-[#D4CBB8]">/</span>
            <span className="font-semibold text-[#163E2B]">{getBreadcrumbLabel()}</span>
          </div>
        </div>

        {/* Right: Search, Notification & User Capsule */}
        <div className="flex items-center gap-2 sm:gap-3">
          
          {/* Global Search Bar (⌘K trigger) */}
          <button
            type="button"
            onClick={() => setIsCommandOpen(true)}
            className="flex items-center gap-2 p-2 sm:px-3 sm:py-1.5 rounded-lg bg-[#FFFDF9] border border-[#E6DFD1] hover:border-[#D4CBB8] text-xs text-[#6B8074] hover:text-[#163E2B] transition-colors active:scale-[0.98] group cursor-pointer"
            title="Search CRM (⌘K)"
          >
            <Search size={13} className="text-[#6B8074] group-hover:text-[#2F4C3D]" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden sm:inline-block text-[10px] font-mono text-[#6B8074] bg-[#FDFBF7] border border-[#E6DFD1] px-1.5 py-0.5 rounded">
              ⌘K
            </kbd>
          </button>

          {/* Notification Bell with Actionable Dropdown */}
          <div className="relative">
            <button 
              type="button"
              onClick={() => {
                setNotifOpen(!notifOpen);
                setUserMenuOpen(false);
              }}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#6B8074] hover:text-[#163E2B] hover:bg-[#FFFDF9] border border-transparent hover:border-[#E6DFD1] transition-all duration-fast active:scale-[0.92] relative cursor-pointer"
              title="Notifications"
            >
              <Bell size={16} />
              {hasUnread && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF6F59] ring-2 ring-[#FDFBF7]" />
              )}
            </button>

            {/* Notification Popover */}
            {notifOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#FFFDF9] border border-[#E6DFD1] rounded-2xl shadow-xl p-4 z-50 animate-dropdown origin-top-right">
                  
                  {/* Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-[#E6DFD1]">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#163E2B]">Notifications</span>
                      {hasUnread && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FFEBE7] text-[#FF6F59] border border-[#FF6F59]/35">
                          {liveAlerts.length} new
                        </span>
                      )}
                    </div>
                    {hasUnread && (
                      <button
                        type="button"
                        onClick={() => setHasUnread(false)}
                        className="text-[11px] font-medium text-[#163E2B] hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  {/* List of Alerts */}
                  <div className="flex flex-col divide-y divide-[#E6DFD1] max-h-80 overflow-y-auto my-1">
                    {liveAlerts.map(alert => {
                      const Icon = alert.icon;
                      return (
                        <div
                          key={alert.id}
                          onClick={() => {
                            setNotifOpen(false);
                            navigate(alert.link);
                          }}
                          className="py-3 flex items-start gap-3 hover:bg-[#FDFBF7] rounded-xl px-2 -mx-2 transition-colors cursor-pointer group text-left"
                        >
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${alert.bg}`}>
                            <Icon size={14} className={alert.iconColor} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-semibold text-xs text-[#163E2B] group-hover:text-[#163E2B] transition-colors truncate">
                                {alert.title}
                              </span>
                              <span className="text-[10px] text-[#6B8074] shrink-0">{alert.time}</span>
                            </div>
                            <p className="text-[11px] text-[#6B8074] line-clamp-2 mt-0.5 leading-snug">
                              {alert.desc}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Footer */}
                  <div className="pt-2.5 border-t border-[#E6DFD1] flex items-center justify-between text-[11px]">
                    <span className="text-[#6B8074]">Operations telemetry</span>
                    <button
                      type="button"
                      onClick={() => { setNotifOpen(false); navigate('/confirmed'); }}
                      className="font-medium text-[#163E2B] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>Review checklist</span>
                      <ArrowUpRight size={11} />
                    </button>
                  </div>

                </div>
              </>
            )}
          </div>

          {/* User Profile Pill */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center gap-2 p-1 pl-1.5 rounded-full hover:bg-[#FFFDF9] border border-transparent hover:border-[#E6DFD1] cursor-pointer transition-all"
            >
              <div className="w-7 h-7 rounded-full bg-[#163E2B] text-[#FDFBF7] flex items-center justify-center text-xs font-bold">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <span className="text-xs font-semibold text-[#163E2B] hidden sm:inline">
                {displayName}
              </span>
            </button>

            {/* User Dropdown */}
            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-[#FFFDF9] border border-[#E6DFD1] rounded-xl shadow-lg p-1.5 z-50 text-xs animate-scaleUp">
                <div className="px-3 py-2 border-b border-[#E6DFD1] mb-1">
                  <p className="font-semibold text-[#163E2B] truncate">{displayName}</p>
                  <p className="text-[11px] text-[#6B8074] truncate">{currentUser?.email || 'admin@olixora.com'}</p>
                </div>
                <button
                  onClick={() => { setUserMenuOpen(false); navigate('/organization'); }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#2F4C3D] hover:text-[#163E2B] hover:bg-[#FDFBF7] text-left"
                >
                  <Settings size={14} />
                  <span>Workspace Settings</span>
                </button>
                <button
                  onClick={() => { setUserMenuOpen(false); navigate('/manual'); }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#2F4C3D] hover:text-[#163E2B] hover:bg-[#FDFBF7] text-left"
                >
                  <HelpCircle size={14} />
                  <span>Help Center</span>
                </button>
                <div className="h-px bg-[#E6DFD1] my-1" />
                <button
                  onClick={() => { setUserMenuOpen(false); handleLogout(); }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#FF6F59] hover:bg-[#FFEBE7] text-left"
                >
                  <LogOut size={14} />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ─── MOBILE DRAWER OVERLAY ─── */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-[#163E2B]/40 backdrop-blur-xs" onClick={closeMenu} />
          <div className="relative w-72 bg-[#F7F3EA] h-full p-4 flex flex-col justify-between z-10 shadow-2xl animate-fadeIn custom-scrollbar overflow-y-auto">
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#163E2B] flex items-center justify-center text-[#FDFBF7]">
                    <Mountain size={18} strokeWidth={2.2} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[17px] font-bold tracking-tight text-[#163E2B] leading-none">olixora</span>
                    <span className="text-[10px] text-[#6B8074] font-mono mt-0.5">CRM v2.4</span>
                  </div>
                </div>
                <button onClick={closeMenu} className="p-1.5 rounded-lg text-[#6B8074] hover:bg-[#FFFDF9] transition-colors">
                  <X size={18} />
                </button>
              </div>

              {/* Mobile Workspace Selector (Double-Bezel Architecture) */}
              <div className="p-1 rounded-2xl bg-[#163E2B]/[0.02] border border-[#E6DFD1]">
                <div 
                  onClick={() => { closeMenu(); navigate('/organization'); }}
                  className="p-2.5 rounded-xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-[0_1px_3px_rgba(0,0,0,0.03)] cursor-pointer active:scale-[0.985] transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 rounded-md bg-gradient-to-br from-[#E8F0EC] to-[#D4E2DA] text-[#163E2B] flex items-center justify-center font-bold text-xs shrink-0 border border-[#163E2B]/15 shadow-2xs">
                        {settings?.company_name ? settings.company_name.charAt(0).toUpperCase() : 'O'}
                      </div>
                      <span className="text-xs font-semibold text-[#163E2B] truncate">
                        {settings?.company_name || 'Olixora Adventures'}
                      </span>
                    </div>
                    <ChevronDown size={12} className="text-[#6B8074]" />
                  </div>
                </div>
              </div>

              {/* Navigation Items */}
              <nav className="flex flex-col gap-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isItemActive = item.end 
                    ? location.pathname === item.to 
                    : (location.pathname.startsWith(item.to) || (item.to === '/enquiries' && location.pathname === '/customers'));

                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={closeMenu}
                      className={`group relative flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all active:scale-[0.985] ${
                        isItemActive 
                          ? 'bg-[#E8F0EC] text-[#163E2B] font-semibold border border-[#163E2B]/15 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8),0_1px_2px_rgba(30,83,56,0.04)]' 
                          : 'text-[#2F4C3D] hover:text-[#163E2B] hover:bg-[#163E2B]/[0.025]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {isItemActive && (
                          <span className="absolute left-1.5 w-1 h-3.5 rounded-full bg-[#FF6F59] shadow-[0_0_6px_rgba(255,111,89,0.4)]" />
                        )}
                        <Icon size={16} strokeWidth={isItemActive ? 2.1 : 1.75} className="text-[#FF6F59]" />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.badge !== undefined && (
                        <span className={`text-[10px] font-mono font-medium px-1.5 py-0.5 rounded tabular-nums ${
                          isItemActive ? 'bg-[#FF6F59] text-[#FDFBF7] shadow-2xs' : 'bg-[#FFEBE7] text-[#163E2B] border border-[#FF6F59]/30'
                        }`}>
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            <div className="flex flex-col gap-2 pt-3 border-t border-[#E6DFD1]">
              <div className="p-1 rounded-2xl bg-[#163E2B]/[0.02] border border-[#E6DFD1]">
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#163E2B] to-[#0F2B1D] text-[#FDFBF7] flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs ring-1 ring-[#163E2B]/20">
                      {displayName.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex flex-col min-w-0 text-left">
                      <span className="text-xs font-semibold text-[#163E2B] truncate">
                        {displayName}
                      </span>
                      <span className="text-[10px] text-[#6B8074] truncate font-normal">
                        Lead dispatcher
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => { closeMenu(); handleLogout(); }}
                    className="p-1.5 rounded-lg text-[#6B8074] hover:text-[#FF6F59] hover:bg-[#FFEBE7] transition-colors active:scale-90"
                    title="Sign Out"
                  >
                    <LogOut size={13} strokeWidth={1.8} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── MAIN CONTENT CANVAS ─── */}
      <main className="lg:ml-[260px] flex-1 p-3.5 sm:p-6 lg:p-8 pb-28 lg:pb-8 bg-[#FDFBF7] max-w-[1600px] w-full mx-auto overflow-x-hidden">
        <div key={location.pathname} className="page-route-enter w-full">
          <Outlet />
        </div>
      </main>

      {/* ─── MOBILE FIXED BOTTOM NAVIGATION BAR (MAJOR E-COMMERCE / AIRBNB STANDARD) ─── */}
      <nav 
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFDF9]/95 backdrop-blur-md border-t border-[#E6DFD1] shadow-[0_-4px_24px_rgba(0,0,0,0.06)] safe-bottom select-none"
        aria-label="Mobile Navigation Bar"
      >
        <div className="flex items-center justify-around h-16 px-1">
          
          {/* 1. Overview */}
          <NavLink
            to="/"
            end
            className={({ isActive }) => `
              flex flex-col items-center justify-center flex-1 py-1.5 min-h-[48px] rounded-lg transition-colors active:scale-95 relative
              ${isActive ? 'text-[#163E2B] font-semibold' : 'text-[#6B8074] font-medium hover:text-[#163E2B]'}
            `}
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute top-0 w-6 h-0.5 rounded-full bg-[#FF6F59]" />
                )}
                <LayoutGrid size={18} strokeWidth={isActive ? 2.2 : 1.8} />
                <span className="text-[10px] mt-1 tracking-tight">Overview</span>
              </>
            )}
          </NavLink>

          {/* 2. Enquiries */}
          <NavLink
            to="/enquiries"
            className={({ isActive }) => {
              const active = isActive || location.pathname.startsWith('/enquiries');
              return `
                flex flex-col items-center justify-center flex-1 py-1.5 min-h-[48px] rounded-lg transition-colors active:scale-95 relative
                ${active ? 'text-[#163E2B] font-semibold' : 'text-[#6B8074] font-medium hover:text-[#163E2B]'}
              `;
            }}
          >
            {({ isActive }) => {
              const active = isActive || location.pathname.startsWith('/enquiries');
              return (
                <>
                  {active && (
                    <span className="absolute top-0 w-6 h-0.5 rounded-full bg-[#FF6F59]" />
                  )}
                  <div className="relative">
                    <Mail size={18} strokeWidth={active ? 2.2 : 1.8} />
                    {enquiryCount > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#FF6F59] text-[#FDFBF7] text-[9px] font-mono font-medium flex items-center justify-center">
                        {enquiryCount}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] mt-1 tracking-tight">Enquiries</span>
                </>
              );
            }}
          </NavLink>

          {/* 3. Travelers */}
          <NavLink
            to="/confirmed"
            className={({ isActive }) => {
              const active = isActive || location.pathname.startsWith('/confirmed') || (location.pathname.startsWith('/customers') && !location.search.includes('view=enquiries'));
              return `
                flex flex-col items-center justify-center flex-1 py-1.5 min-h-[48px] rounded-lg transition-colors active:scale-95 relative
                ${active ? 'text-[#163E2B] font-semibold' : 'text-[#6B8074] font-medium hover:text-[#163E2B]'}
              `;
            }}
          >
            {({ isActive }) => {
              const active = isActive || location.pathname.startsWith('/confirmed') || (location.pathname.startsWith('/customers') && !location.search.includes('view=enquiries'));
              return (
                <>
                  {active && (
                    <span className="absolute top-0 w-6 h-0.5 rounded-full bg-[#FF6F59]" />
                  )}
                  <UserCheck size={18} strokeWidth={active ? 2.2 : 1.8} />
                  <span className="text-[10px] mt-1 tracking-tight">Travelers</span>
                </>
              );
            }}
          </NavLink>

          {/* 4. Trips */}
          <NavLink
            to="/experiences"
            className={({ isActive }) => {
              const active = isActive || location.pathname.startsWith('/experiences') || location.pathname.startsWith('/inventory');
              return `
                flex flex-col items-center justify-center flex-1 py-1.5 min-h-[48px] rounded-lg transition-colors active:scale-95 relative
                ${active ? 'text-[#163E2B] font-semibold' : 'text-[#6B8074] font-medium hover:text-[#163E2B]'}
              `;
            }}
          >
            {({ isActive }) => {
              const active = isActive || location.pathname.startsWith('/experiences') || location.pathname.startsWith('/inventory');
              return (
                <>
                  {active && (
                    <span className="absolute top-0 w-6 h-0.5 rounded-full bg-[#FF6F59]" />
                  )}
                  <Compass size={18} strokeWidth={active ? 2.2 : 1.8} />
                  <span className="text-[10px] mt-1 tracking-tight">Trips</span>
                </>
              );
            }}
          </NavLink>

          {/* 5. More Menu Sheet Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`
              flex flex-col items-center justify-center flex-1 py-1.5 min-h-[48px] rounded-lg transition-colors active:scale-95 cursor-pointer relative
              ${mobileMenuOpen || location.pathname.startsWith('/organization') || location.pathname.startsWith('/content') || location.pathname.startsWith('/manual')
                ? 'text-[#163E2B] font-semibold'
                : 'text-[#6B8074] font-medium hover:text-[#163E2B]'
              }
            `}
          >
            {(mobileMenuOpen || location.pathname.startsWith('/organization') || location.pathname.startsWith('/content') || location.pathname.startsWith('/manual')) && (
              <span className="absolute top-0 w-6 h-0.5 rounded-full bg-[#FF6F59]" />
            )}
            <Layers size={18} strokeWidth={mobileMenuOpen ? 2.2 : 1.8} />
            <span className="text-[10px] mt-1 tracking-tight">More</span>
          </button>

        </div>
      </nav>

      {/* ─── GLOBAL COMMAND PALETTE MODAL (⌘K) ─── */}
      {isCommandOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-20 p-4 bg-[#163E2B]/40 backdrop-blur-xs animate-fade">
          <div className="fixed inset-0" onClick={() => setIsCommandOpen(false)} />
          
          <div className="relative w-full max-w-xl bg-[#FFFDF9] rounded-2xl shadow-2xl border border-[#E6DFD1] overflow-hidden flex flex-col max-h-[75vh] animate-modal">
            
            {/* Search Input */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E6DFD1] bg-[#FDFBF7]">
              <Search size={18} className="text-[#163E2B] shrink-0" />
              <input 
                ref={searchInputRef}
                type="text"
                value={commandQuery}
                onChange={e => setCommandQuery(e.target.value)}
                placeholder="Search travelers, enquiries, expeditions..."
                className="w-full bg-transparent text-sm font-medium text-[#163E2B] focus:outline-none placeholder:text-[#6B8074]"
              />
              {commandQuery && (
                <button onClick={() => setCommandQuery('')} className="p-1 rounded-full text-[#6B8074] hover:text-[#163E2B]">
                  <X size={14} />
                </button>
              )}
              <kbd className="text-[10px] font-mono text-[#6B8074] bg-[#FFFDF9] border border-[#E6DFD1] px-1.5 py-0.5 rounded">
                ESC
              </kbd>
            </div>

            {/* Search Body */}
            <div className="p-3 overflow-y-auto space-y-4 text-xs">
              {!commandQuery.trim() ? (
                <div>
                  <div className="text-[10px] font-semibold text-[#6B8074] px-3 mb-1.5">
                    Jump to module
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {navItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={item.to}
                          onClick={() => {
                            navigate(item.to);
                            setIsCommandOpen(false);
                          }}
                          className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#FDFBF7] cursor-pointer border border-transparent hover:border-[#E6DFD1] transition-all group"
                        >
                          <div className="w-8 h-8 rounded-lg bg-[#E8F0EC] text-[#163E2B] flex items-center justify-center transition-colors">
                            <Icon size={16} />
                          </div>
                          <span className="font-semibold text-[#163E2B]">{item.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <>
                  {/* Customers / Travelers */}
                  {searchResults.customers.length > 0 && (
                    <div>
                      <div className="text-[10px] font-semibold text-[#6B8074] px-3 mb-1.5">
                        Travelers &amp; enquiries
                      </div>
                      <div className="space-y-1">
                        {searchResults.customers.map(c => (
                          <div
                            key={c.id}
                            onClick={() => {
                              navigate('/enquiries');
                              setIsCommandOpen(false);
                            }}
                            className="flex items-center justify-between p-2.5 rounded-xl hover:bg-[#FDFBF7] cursor-pointer border border-transparent hover:border-[#E6DFD1] transition-all"
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-[#E8F0EC] text-[#163E2B] flex items-center justify-center font-bold text-xs">
                                {c.name?.charAt(0) || 'T'}
                              </div>
                              <div>
                                <span className="font-semibold text-[#163E2B] block text-xs">{c.name}</span>
                                <span className="text-[11px] text-[#6B8074]">{c.email || c.phone || 'No email'}</span>
                              </div>
                            </div>
                            <span className="text-[10px] font-semibold text-[#163E2B] bg-[#E8F0EC] px-2 py-0.5 rounded-full">
                              {c.status || 'Lead'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Expeditions */}
                  {searchResults.trips.length > 0 && (
                    <div>
                      <div className="text-[10px] font-semibold text-[#6B8074] px-3 mb-1.5">
                        Experiences
                      </div>
                      <div className="space-y-1">
                        {searchResults.trips.map(t => (
                          <div
                            key={t.id}
                            onClick={() => {
                              navigate('/experiences');
                              setIsCommandOpen(false);
                            }}
                            className="flex items-center justify-between p-2.5 rounded-xl hover:bg-[#FDFBF7] cursor-pointer border border-transparent hover:border-[#E6DFD1] transition-all"
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-lg bg-[#E8F0EC] text-[#163E2B] flex items-center justify-center">
                                <Compass size={14} />
                              </div>
                              <span className="font-semibold text-[#163E2B] text-xs">{t.name}</span>
                            </div>
                            <span className="text-[10px] font-semibold text-[#6B8074] bg-[#F7F3EA] px-2 py-0.5 rounded-full">
                              {t.product_category || 'Expedition'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.customers.length === 0 && searchResults.trips.length === 0 && (
                    <div className="text-center py-8 text-[#6B8074] text-xs">
                      No matching records for "<span className="text-[#163E2B] font-semibold">{commandQuery}</span>"
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2 border-t border-[#E6DFD1] bg-[#FDFBF7] flex items-center justify-between text-[11px] text-[#6B8074]">
              <span>Olixora Quick Command</span>
              <kbd className="font-mono bg-[#FFFDF9] border border-[#E6DFD1] px-1.5 py-0.5 rounded text-[10px]">ESC</kbd>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
