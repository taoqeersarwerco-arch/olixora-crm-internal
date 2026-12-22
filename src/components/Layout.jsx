import React, { Suspense, useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { 
  Users, 
  Settings, 
  Menu, 
  X, 
  Mountain, 
  LayoutGrid, 
  Mail, 
  RotateCcw, 
  Compass, 
  ShieldCheck, 
  Search, 
  Bell, 
  LogOut, 
  HelpCircle,
  ArrowUpRight,
  UserCheck,
  Calendar,
  AlertCircle,
  Clock,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText
} from 'lucide-react';
import { useCompanySettings } from '../CompanyContext';
import { useAuth } from '../AuthContext';
import { signOutUser, getCustomers, getTrips, getCurrentUser } from '../services/api';
import { useDialog } from '../Store';
import { useViewportTier, useBodyScrollLock } from '../hooks/useMobileViewport';
import { useRouteMotionSync } from '../lib/motionEngine';
import { prefetchRoute } from '../lib/routePrefetch';
import { SideNav, SideNavHeading, SideNavSection, SideNavItem } from '@astryxdesign/core/SideNav';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';

function RouteLoadingFallback() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[360px] gap-2.5 animate-tab-enter">
      <div className="w-7 h-7 rounded-full border-2 border-[#FFEBE5] border-t-[#FF4A1C] animate-spin" />
      <p className="text-xs font-medium text-[#4E5D55]">Loading workspace view...</p>
    </div>
  );
}

export default function Layout() {
  const { isSalesperson } = useAuth();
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try { return localStorage.getItem('olixora_sidebar_collapsed') === 'true'; } catch { return false; }
  });
  const searchInputRef = useRef(null);

  const toggleSidebar = () => {
    setSidebarCollapsed(prev => {
      const next = !prev;
      try { localStorage.setItem('olixora_sidebar_collapsed', String(next)); } catch {}
      return next;
    });
  };

  const { settings } = useCompanySettings();
  const { showConfirm, showAlert } = useDialog();
  const location = useLocation();
  const navigate = useNavigate();
  const { isKeyboardOpen } = useViewportTier();

  useBodyScrollLock(mobileMenuOpen || isCommandOpen);
  useRouteMotionSync(location.pathname);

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

  // Actionable live operational notifications derived from real CRM records
  const liveAlerts = React.useMemo(() => {
    const custs = allData.customers || [];
    const tripsMap = {};
    (allData.trips || []).forEach(t => { if (t?.id) tripsMap[t.id] = t.name; });

    const alerts = [];

    const confirmed = custs.filter(c => {
      const s = (c.status || '').toLowerCase();
      return s.includes('confirm') || s.includes('book');
    });

    const missingDocs = confirmed.filter(c =>
      !c.invoice_number || (c.medical_flags && c.medical_flags.toLowerCase().includes('missing'))
    );
    if (missingDocs.length > 0) {
      const lead = missingDocs[0];
      const tripName = tripsMap[lead.interested_trip_id] || lead.customized_trip_name || 'upcoming trip';
      alerts.push({
        id: 'doc-live',
        title: 'Missing documents / invoice',
        desc: missingDocs.length === 1
          ? `${lead.name} has pending invoice or medical documents for ${tripName}.`
          : `${lead.name} and ${missingDocs.length - 1} other confirmed travelers need documents.`,
        time: 'Live',
        link: '/confirmed',
        icon: AlertCircle
      });
    }

    const withBalance = confirmed.filter(c => {
      const total = parseFloat(String(c.total_amount || 0).replace(/[^0-9.-]+/g, '')) || 0;
      const disc = parseFloat(String(c.budget || 0).replace(/[^0-9.-]+/g, '')) || 0;
      const paid = parseFloat(String(c.amount_paid || 0).replace(/[^0-9.-]+/g, '')) || 0;
      return Math.max(0, total - disc) - paid > 0;
    });
    if (withBalance.length > 0) {
      const top = withBalance[0];
      const total = parseFloat(String(top.total_amount || 0).replace(/[^0-9.-]+/g, '')) || 0;
      const disc = parseFloat(String(top.budget || 0).replace(/[^0-9.-]+/g, '')) || 0;
      const paid = parseFloat(String(top.amount_paid || 0).replace(/[^0-9.-]+/g, '')) || 0;
      const due = Math.max(0, total - disc - paid);
      alerts.push({
        id: 'bal-live',
        title: `${withBalance.length} outstanding balance${withBalance.length > 1 ? 's' : ''}`,
        desc: `${top.name} has ₹${due.toLocaleString('en-IN')} pending${withBalance.length > 1 ? ` (+${withBalance.length - 1} more)` : ''}.`,
        time: 'Live',
        link: '/confirmed',
        icon: Clock
      });
    }

    const enquiries = custs.filter(c => {
      const s = (c.status || '').toLowerCase();
      return s.includes('lead') || s.includes('talk') || s.includes('new');
    });
    if (enquiries.length > 0) {
      const latest = enquiries[0];
      const tripName = tripsMap[latest.interested_trip_id] || latest.customized_trip_name || 'an expedition';
      alerts.push({
        id: 'enq-live',
        title: `${enquiries.length} open enquir${enquiries.length === 1 ? 'y' : 'ies'}`,
        desc: `${latest.name} enquired about ${tripName}${enquiries.length > 1 ? ` (+${enquiries.length - 1} more)` : ''}.`,
        time: 'Pipeline',
        link: '/enquiries',
        icon: Mail
      });
    }

    return alerts;
  }, [allData]);

  const confirmedCount = allData.customers?.filter(c => (c.status || '').toLowerCase().includes('confirm')).length || 0;

  const navGroups = isSalesperson
    ? [
        {
          id: 'sales-focus',
          label: 'Sales Workspace',
          items: [
            { to: '/', label: 'My Dashboard', hint: '5-KPI focus funnel', icon: LayoutGrid, end: true },
            { to: '/my-leads', label: 'My Leads', hint: 'Assigned WhatsApp leads', icon: Mail },
            { to: '/logbook', label: 'My Call Log', hint: 'Your call & action log', icon: ScrollText },
            { to: '/follow-ups', label: 'Follow-ups', hint: 'Due callbacks & tasks', icon: Clock },
          ],
        },
      ]
    : [
        {
          id: 'command',
          label: 'Command',
          items: [
            { to: '/', label: 'Overview', hint: 'KPIs & settlements', icon: LayoutGrid, end: true },
          ],
        },
        {
          id: 'sales-desk',
          label: 'Sales Desk',
          items: [
            { to: '/sales-dashboard', label: 'Sales Dashboard', hint: 'Lead funnel & advisers', icon: UserCheck },
            { to: '/leads', label: 'Lead Inventory', hint: 'All WA enquiries', icon: Mail },
            { to: '/follow-ups', label: 'Follow-ups', hint: 'Due & overdue tasks', icon: Clock },
          ],
        },
        {
          id: 'pipeline',
          label: 'Traveler pipeline',
          items: [
            { to: '/travelers', label: 'All travelers', hint: 'Master customer list', icon: Users, badge: allData.customers?.length > 0 ? allData.customers.length : undefined },
            { to: '/enquiries', label: 'Enquiries', hint: 'Legacy status view', icon: Mail, badge: enquiryCount > 0 ? enquiryCount : undefined },
            { to: '/confirmed', label: 'Confirmed', hint: 'Upcoming departures', icon: UserCheck, badge: confirmedCount > 0 ? confirmedCount : undefined },
            { to: '/past-travelers', label: 'Past travelers', hint: 'Completed trips archive', icon: RotateCcw },
          ],
        },
        {
          id: 'operations',
          label: 'Trips & growth',
          items: [
            { to: '/experiences', label: 'Experiences', hint: 'Packages & capacities', icon: Compass },
            { to: '/content', label: 'Marketing & Email', hint: 'Social & SMTP studio', icon: Calendar },
            { to: '/logbook', label: 'Logbook', hint: 'Immutable CRM audit trail', icon: ScrollText },
            { to: '/organization', label: 'Organization', hint: 'Team, UPI & Hostinger', icon: ShieldCheck },
          ],
        },
      ];

  const navItems = navGroups.flatMap(group => group.items);

  // Dynamic breadcrumb label detection
  const getBreadcrumbLabel = () => {
    const path = location.pathname;
    if (path === '/' || path === '') return isSalesperson ? 'My Dashboard' : 'Overview';
    if (path.startsWith('/sales-dashboard')) return 'Sales Dashboard';
    if (path.startsWith('/leads')) return 'Lead Inventory';
    if (path.startsWith('/my-leads')) return 'My Leads';
    if (path.startsWith('/follow-ups')) return 'Follow-ups';
    if (path.startsWith('/travelers') || path.startsWith('/all-travelers')) return 'All travelers';
    if (path.startsWith('/enquiries') || (path.startsWith('/customers') && location.search.includes('view=enquiries'))) return 'Enquiries';
    if (path.startsWith('/confirmed') || (path.startsWith('/customers') && location.search.includes('view=confirmed'))) return 'Confirmed travelers';
    if (path.startsWith('/past-travelers') || (path.startsWith('/customers') && location.search.includes('view=past'))) return 'Past travelers';
    if (path.startsWith('/customers')) return 'All travelers';
    if (path.startsWith('/experiences') || path.startsWith('/inventory')) return 'Experiences';
    if (path.startsWith('/organization') || path.startsWith('/settings')) return 'Organization';
    if (path.startsWith('/content')) return 'Marketing & Content';
    if (path.startsWith('/logbook')) return 'Activity Logbook';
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

  // Reset scroll cleanly when switching top-level workspace sections
  const prevRouteGroupRef = useRef(
    /^\/(travelers|all-travelers|enquiries|confirmed|past-travelers|customers)/.test(location.pathname)
      ? 'traveler-pipeline'
      : location.pathname
  );
  useEffect(() => {
    const currentGroup = /^\/(travelers|all-travelers|enquiries|confirmed|past-travelers|customers)/.test(location.pathname)
      ? 'traveler-pipeline'
      : location.pathname;
    if (prevRouteGroupRef.current !== currentGroup) {
      prevRouteGroupRef.current = currentGroup;
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [location.pathname]);

  // Pre-warm lazy route chunks during browser idle time for instant tab switches
  useEffect(() => {
    const routesToWarm = isSalesperson
      ? ['/my-leads', '/follow-ups', '/logbook']
      : ['/sales-dashboard', '/leads', '/follow-ups', '/travelers', '/experiences', '/content', '/logbook', '/organization', '/manual'];
    const warmAll = () => routesToWarm.forEach((route) => prefetchRoute(route));
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const id = window.requestIdleCallback(warmAll, { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(warmAll, 1200);
    return () => window.clearTimeout(timer);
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
    <div className="min-h-screen bg-[#E9E4DA] text-[#1D3B2C] flex flex-col font-sans antialiased">
      
      {/* ─── DESKTOP FIXED LEFT SIDEBAR (ASTRYX SIDENAV) ─── */}
      <div className="hidden lg:flex fixed left-0 top-0 bottom-0 z-40 border-r border-[#D4CEC2] bg-[#E9E4DA] select-none">
        <SideNav
          collapsible={{
            isCollapsed: sidebarCollapsed,
            onCollapsedChange: (next) => {
              setSidebarCollapsed(next);
              try { localStorage.setItem('olixora_sidebar_collapsed', String(next)); } catch {}
            },
            hasButton: true,
            buttonLabel: sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar',
          }}
          header={
            <SideNavHeading
              heading="olixora"
              subheading="Trip Operations CRM"
              icon={
                <div className="w-8 h-8 rounded-lg bg-[#1D3B2C] text-[#F7F4EE] flex items-center justify-center shrink-0">
                  <Mountain size={17} strokeWidth={2.2} />
                </div>
              }
            />
          }
          topContent={
            !sidebarCollapsed ? (
              <button
                type="button"
                onClick={() => navigate('/organization')}
                className="w-full p-2.5 rounded-xl bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#1D3B2C]/35 hover:shadow-xs transition-all cursor-pointer group text-left"
                title="Configure Workspace & Organization Settings"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#E9E4DA] border border-[#D4CEC2] text-[#1D3B2C] flex items-center justify-center font-bold text-xs shrink-0">
                      {settings?.company_name ? settings.company_name.charAt(0).toUpperCase() : 'O'}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-bold text-[#1D3B2C] truncate">
                        {settings?.company_name || 'Olixora'}
                      </span>
                      <span className="text-[10.5px] text-[#4E5D55] truncate">
                        {settings?.address ? `HQ · ${settings.address.split(',')[0].trim()}` : 'Operations HQ'}
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight size={15} className="shrink-0 opacity-75 group-hover:opacity-100" />
                </div>
              </button>
            ) : null
          }
          footer={
            <div className="flex flex-col gap-2 w-full">
              {!sidebarCollapsed && (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => navigate('/experiences')}
                    className="px-2.5 py-2 rounded-xl bg-[#FFFFFF]/80 hover:bg-[#FFFFFF] border border-[#D4CEC2] text-left transition-colors cursor-pointer"
                    title="View active packages & routes"
                  >
                    <span className="text-[10px] text-[#7A857E] block">Active routes</span>
                    <span className="text-xs font-bold text-[#1D3B2C] tabular-nums">{allData.trips?.length || 0} trips</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/confirmed')}
                    className="px-2.5 py-2 rounded-xl bg-[#FFFFFF]/80 hover:bg-[#FFFFFF] border border-[#D4CEC2] text-left transition-colors cursor-pointer"
                    title="View confirmed departures"
                  >
                    <span className="text-[10px] text-[#7A857E] block">Confirmed</span>
                    <span className="text-xs font-bold text-[#1D3B2C] tabular-nums">{confirmedCount} pax</span>
                  </button>
                </div>
              )}

              <SideNavItem
                label="Field manual & docs"
                icon={<HelpCircle size={17} />}
                isSelected={location.pathname.startsWith('/manual')}
                onClick={() => navigate('/manual')}
              />

              <div className={`flex items-center ${sidebarCollapsed ? 'justify-center p-1' : 'justify-between p-2'} rounded-xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs`}>
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-8 h-8 rounded-lg bg-[#1D3B2C] text-[#F7F4EE] flex items-center justify-center font-bold text-xs shrink-0"
                    title={sidebarCollapsed ? `${displayName} (Lead dispatcher)` : undefined}
                  >
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  {!sidebarCollapsed && (
                    <div className="flex flex-col min-w-0 text-left">
                      <span className="text-xs font-bold text-[#1D3B2C] truncate leading-tight">
                        {displayName}
                      </span>
                      <span className="text-[10px] text-[#4E5D55] truncate font-normal">
                        Lead dispatcher
                      </span>
                    </div>
                  )}
                </div>
                {!sidebarCollapsed && (
                  <Button
                    label="Sign Out"
                    variant="ghost"
                    size="sm"
                    isIconOnly
                    icon={<LogOut size={15} />}
                    tooltip="Sign Out"
                    onClick={handleLogout}
                  />
                )}
              </div>
            </div>
          }
        >
          {navGroups.map((group) => (
            <SideNavSection key={group.id} title={group.label}>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isItemActive = item.end
                  ? location.pathname === item.to
                  : (location.pathname.startsWith(item.to) || (item.to === '/enquiries' && location.pathname === '/customers'));

                return (
                  <SideNavItem
                    key={item.to}
                    label={item.label}
                    icon={<Icon size={17} strokeWidth={isItemActive ? 2.2 : 1.85} />}
                    isSelected={isItemActive}
                    endContent={
                      item.badge !== undefined ? (
                        <Badge variant="orange" label={String(item.badge)} />
                      ) : undefined
                    }
                    onMouseEnter={() => prefetchRoute(item.to)}
                    onFocus={() => prefetchRoute(item.to)}
                    onClick={() => navigate(item.to)}
                  />
                );
              })}
            </SideNavSection>
          ))}
        </SideNav>
      </div>

      {/* ─── TOP HEADER BAR (RESPONSIVE DESKTOP & MOBILE BRAND DOCK) ─── */}
      <header className={`${sidebarCollapsed ? 'lg:ml-[76px]' : 'lg:ml-[264px]'} h-14 sm:h-16 border-b border-[#D4CEC2] bg-[#FFFFFF]/95 lg:bg-[#E9E4DA]/90 backdrop-blur-md px-3 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30 shadow-2xs lg:shadow-none transition-[margin-left] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)]`}>
        
        {/* Left: Mobile Drawer Trigger + Brand/Route & Desktop Breadcrumb */}
        <div className="flex items-center gap-2 text-xs min-w-0">
          {/* Mobile Drawer Trigger & Current Section */}
          <div className="flex lg:hidden items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="w-10 h-10 rounded-xl bg-[#E9E4DA] border border-[#D4CEC2] flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <div
              onClick={() => navigate('/')}
              className="w-8 h-8 rounded-lg bg-[#1D3B2C] text-[#F7F4EE] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Mountain size={16} strokeWidth={2.2} />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-bold tracking-tight text-[#1D3B2C] leading-tight truncate">
                {getBreadcrumbLabel()}
              </span>
              <span className="text-[10px] text-[#7A857E] leading-none truncate">
                olixora CRM
              </span>
            </div>
          </div>

          {/* Desktop Breadcrumb */}
          <div className="hidden lg:flex items-center gap-2">
            <span className="text-[#7A857E]">Workspace</span>
            <span className="text-[#D4CEC2]">/</span>
            <span className="font-bold text-[#1D3B2C]">{getBreadcrumbLabel()}</span>
          </div>
        </div>

        {/* Right: Search, Notification & User Capsule */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          
          {/* Global Search Bar (⌘K trigger) */}
          <button
            type="button"
            onClick={() => setIsCommandOpen(true)}
            className="flex items-center justify-center sm:justify-start gap-2 w-10 h-10 sm:w-auto sm:h-10 sm:px-3 rounded-xl bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#1D3B2C]/30 text-xs text-[#4E5D55] hover:text-[#1D3B2C] transition-all active:scale-[0.96] group cursor-pointer shadow-2xs"
            title="Search CRM (⌘K)"
            aria-label="Search CRM"
          >
            <Search size={17} />
            <span className="hidden sm:inline font-medium">Search</span>
            <kbd className="hidden sm:inline-block text-[10px] font-mono text-[#7A857E] bg-[#E9E4DA] border border-[#D4CEC2] px-1.5 py-0.5 rounded">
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
              className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#FFFFFF] hover:bg-[#E9E4DA] border border-[#D4CEC2] hover:border-[#1D3B2C]/30 transition-all duration-fast active:scale-[0.92] relative cursor-pointer shadow-2xs"
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell size={18} />
              {hasUnread && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#FF4A1C] ring-2 ring-[#FFFFFF]" />
              )}
            </button>

            {/* Notification Popover */}
            {notifOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                <div className="absolute right-0 mt-2 w-[min(22rem,calc(100vw-24px))] sm:w-96 bg-[#FFFFFF] border border-[#D4CEC2] rounded-2xl shadow-xl p-4 z-50 animate-dropdown origin-top-right">
                  
                  {/* Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-[#D4CEC2]">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#1D3B2C]">Notifications</span>
                      {hasUnread && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FFEBE5] text-[#FF4A1C] border border-[#FF4A1C]/30">
                          {liveAlerts.length} new
                        </span>
                      )}
                    </div>
                    {hasUnread && (
                      <button
                        type="button"
                        onClick={() => setHasUnread(false)}
                        className="text-[11px] font-semibold text-[#1D3B2C] hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  {/* List of Alerts */}
                  <div className="flex flex-col divide-y divide-[#D4CEC2] max-h-80 overflow-y-auto my-1">
                    {liveAlerts.length === 0 ? (
                      <div className="py-6 text-center text-xs text-[#7A857E]">
                        All caught up — no pending alerts.
                      </div>
                    ) : (
                      liveAlerts.map(alert => {
                        const Icon = alert.icon;
                        return (
                          <div
                            key={alert.id}
                            onClick={() => {
                              setNotifOpen(false);
                              navigate(alert.link);
                            }}
                            className="py-3 flex items-start gap-3 hover:bg-[#E9E4DA] rounded-xl px-2 -mx-2 transition-colors cursor-pointer group text-left"
                          >
                            <div className="w-8 h-8 rounded-lg bg-[#FFEBE5] flex items-center justify-center shrink-0 mt-0.5">
                              <Icon size={16} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-semibold text-xs text-[#1D3B2C] truncate">
                                  {alert.title}
                                </span>
                                <span className="text-[10px] text-[#7A857E] shrink-0">{alert.time}</span>
                              </div>
                              <p className="text-[11px] text-[#4E5D55] line-clamp-2 mt-0.5 leading-snug">
                                {alert.desc}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Footer */}
                  <div className="pt-2.5 border-t border-[#D4CEC2] flex items-center justify-between text-[11px]">
                    <span className="text-[#7A857E]">Operations telemetry</span>
                    <button
                      type="button"
                      onClick={() => { setNotifOpen(false); navigate('/confirmed'); }}
                      className="font-semibold text-[#1D3B2C] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>Review checklist</span>
                      <ArrowUpRight size={13} />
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
              className="flex items-center gap-2 p-1 pr-2.5 rounded-full bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#1D3B2C]/30 cursor-pointer transition-all shadow-2xs"
            >
              <div className="w-8 h-8 rounded-full bg-[#1D3B2C] text-[#F7F4EE] flex items-center justify-center text-xs font-bold">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <span className="text-xs font-semibold text-[#1D3B2C] hidden sm:inline">
                {displayName}
              </span>
            </button>

            {/* User Dropdown */}
            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-[#FFFFFF] border border-[#D4CEC2] rounded-xl shadow-lg p-1.5 z-50 text-xs animate-scaleUp">
                <div className="px-3 py-2 border-b border-[#D4CEC2] mb-1">
                  <p className="font-semibold text-[#1D3B2C] truncate">{displayName}</p>
                  <p className="text-[11px] text-[#4E5D55] truncate">{currentUser?.email || 'Authenticated Operator'}</p>
                </div>
                <button
                  onClick={() => { setUserMenuOpen(false); navigate('/organization'); }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#4E5D55] hover:text-[#1D3B2C] hover:bg-[#E9E4DA] text-left"
                >
                  <Settings size={14} />
                  <span>Workspace Settings</span>
                </button>
                <button
                  onClick={() => { setUserMenuOpen(false); navigate('/manual'); }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#4E5D55] hover:text-[#1D3B2C] hover:bg-[#E9E4DA] text-left"
                >
                  <HelpCircle size={14} />
                  <span>Help Center</span>
                </button>
                <div className="h-px bg-[#D4CEC2] my-1" />
                <button
                  onClick={() => { setUserMenuOpen(false); handleLogout(); }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#FF4A1C] hover:bg-[#FFEBE5] text-left"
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
          <div className="fixed inset-0 bg-[#1D3B2C]/40 backdrop-blur-xs animate-backdrop-fade" onClick={closeMenu} />
          <div className="relative w-[min(288px,85vw)] bg-[#E9E4DA] border-r border-[#D4CEC2] h-full p-4 flex flex-col justify-between z-10 shadow-2xl animate-drawer-left custom-scrollbar overflow-y-auto safe-bottom">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#1D3B2C] text-[#F7F4EE] flex items-center justify-center">
                    <Mountain size={18} strokeWidth={2.2} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[17px] font-bold tracking-tight text-[#1D3B2C] leading-none">olixora</span>
                    <span className="text-[10.5px] text-[#7A857E] font-medium mt-0.5">Trip Operations CRM</span>
                  </div>
                </div>
                <button onClick={closeMenu} className="icon-btn-row" aria-label="Close navigation">
                  <X size={16} />
                </button>
              </div>

              {/* Active Desk Card */}
              <button
                type="button"
                onClick={() => { closeMenu(); navigate('/organization'); }}
                className="w-full p-2.5 rounded-xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs cursor-pointer active:scale-[0.985] transition-all text-left flex items-center justify-between"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-[#E9E4DA] border border-[#D4CEC2] text-[#1D3B2C] flex items-center justify-center font-bold text-xs shrink-0">
                    {settings?.company_name ? settings.company_name.charAt(0).toUpperCase() : 'O'}
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-[#1D3B2C] truncate block">
                      {settings?.company_name || 'Olixora'}
                    </span>
                    <span className="text-[10px] text-[#4E5D55] truncate block">
                      {settings?.address ? `HQ · ${settings.address.split(',')[0].trim()}` : 'Operations HQ'}
                    </span>
                  </div>
                </div>
                <ArrowUpRight size={14} className="shrink-0" />
              </button>

              {/* Grouped Navigation Items */}
              <nav className="flex flex-col gap-3.5">
                {navGroups.map((group) => (
                  <div key={group.id} className="flex flex-col gap-1">
                    <span className="px-2 text-[10px] font-bold uppercase tracking-[0.09em] text-[#7A857E]">
                      {group.label}
                    </span>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isItemActive = item.end 
                        ? location.pathname === item.to 
                        : (location.pathname.startsWith(item.to) || (item.to === '/enquiries' && location.pathname === '/customers'));

                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          end={item.end}
                          onMouseEnter={() => prefetchRoute(item.to)}
                          onTouchStart={() => prefetchRoute(item.to)}
                          onClick={closeMenu}
                          className={`group relative flex items-center justify-between px-2.5 py-2 rounded-xl text-xs transition-colors active:scale-[0.985] ${
                            isItemActive 
                              ? 'bg-[#FFFFFF] text-[#1D3B2C] font-bold border border-[#D4CEC2] shadow-2xs' 
                              : 'text-[#4E5D55] font-medium hover:text-[#1D3B2C] hover:bg-[#FFFFFF]/70 border border-transparent'
                          }`}
                        >
                          {isItemActive && (
                            <span className="absolute left-1 w-[3px] h-5 rounded-full bg-[#FF4A1C]" />
                          )}
                          <div className="flex items-center gap-2.5 min-w-0 pl-1">
                            <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                              isItemActive ? 'bg-[#FFEBE5]/90' : 'bg-transparent'
                            }`}>
                              <Icon size={17} strokeWidth={isItemActive ? 2.2 : 1.8} />
                            </div>
                            <span className="truncate">{item.label}</span>
                          </div>
                          {item.badge !== undefined && (
                            <span className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-md tabular-nums ${
                              isItemActive ? 'bg-[#FF4A1C] text-[#F7F4EE]' : 'bg-[#FFEBE5] text-[#FF4A1C] border border-[#FF4A1C]/30'
                            }`}>
                              {item.badge}
                            </span>
                          )}
                        </NavLink>
                      );
                    })}
                  </div>
                ))}
              </nav>
            </div>

            <div className="flex flex-col gap-2 pt-3 border-t border-[#D4CEC2] mt-4">
              <div className="flex items-center justify-between p-2 rounded-xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#1D3B2C] text-[#F7F4EE] flex items-center justify-center font-bold text-xs shrink-0">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col min-w-0 text-left">
                    <span className="text-xs font-bold text-[#1D3B2C] truncate">
                      {displayName}
                    </span>
                    <span className="text-[10px] text-[#4E5D55] truncate font-normal">
                      Lead dispatcher
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => { closeMenu(); handleLogout(); }}
                  className="icon-btn-row shrink-0"
                  title="Sign Out"
                  aria-label="Sign Out"
                >
                  <LogOut size={15} strokeWidth={2} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── MAIN CONTENT CANVAS (overflow-x-clip preserves viewport position:sticky) ─── */}
      <main className={`${sidebarCollapsed ? 'lg:ml-[76px]' : 'lg:ml-[264px]'} flex-1 p-3.5 sm:p-6 lg:p-8 pb-28 lg:pb-8 bg-[#E9E4DA] max-w-[1600px] w-full mx-auto overflow-x-clip transition-[margin-left] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)]`}>
        <div
          key={
            /^\/(travelers|all-travelers|enquiries|confirmed|past-travelers|customers)/.test(location.pathname)
              ? 'traveler-pipeline'
              : location.pathname
          }
          className="page-route-enter w-full"
        >
          <Suspense fallback={<RouteLoadingFallback />}>
            <Outlet />
          </Suspense>
        </div>
      </main>

      {/* ─── MOBILE FIXED BOTTOM NAVIGATION BAR (YIELDS DURING SOFT KEYBOARD) ─── */}
      {!isKeyboardOpen && (
        <nav 
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-md border-t border-[#D4CEC2] shadow-[0_-4px_24px_rgba(29, 59, 44,0.08)] safe-bottom select-none"
          aria-label="Mobile Navigation Bar"
        >
          <div className="flex items-center justify-around h-16 px-1">
            {isSalesperson ? (
              <>
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) => `
                    flex flex-col items-center justify-center flex-1 py-1.5 min-h-[48px] rounded-lg transition-colors active:scale-95 relative
                    ${isActive ? 'text-[#1D3B2C] font-bold' : 'text-[#4E5D55] font-medium hover:text-[#1D3B2C]'}
                  `}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <span className="absolute top-0 w-6 h-0.5 rounded-full bg-[#FF4A1C]" />}
                      <LayoutGrid size={18} strokeWidth={isActive ? 2.2 : 1.8} />
                      <span className="text-[10px] mt-1 tracking-tight">Home</span>
                    </>
                  )}
                </NavLink>
                <NavLink
                  to="/my-leads"
                  className={({ isActive }) => `
                    flex flex-col items-center justify-center flex-1 py-1.5 min-h-[48px] rounded-lg transition-colors active:scale-95 relative
                    ${isActive ? 'text-[#1D3B2C] font-bold' : 'text-[#4E5D55] font-medium hover:text-[#1D3B2C]'}
                  `}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <span className="absolute top-0 w-6 h-0.5 rounded-full bg-[#FF4A1C]" />}
                      <Mail size={18} strokeWidth={isActive ? 2.2 : 1.8} />
                      <span className="text-[10px] mt-1 tracking-tight">My Leads</span>
                    </>
                  )}
                </NavLink>
                <NavLink
                  to="/logbook"
                  className={({ isActive }) => `
                    flex flex-col items-center justify-center flex-1 py-1.5 min-h-[48px] rounded-lg transition-colors active:scale-95 relative
                    ${isActive ? 'text-[#1D3B2C] font-bold' : 'text-[#4E5D55] font-medium hover:text-[#1D3B2C]'}
                  `}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <span className="absolute top-0 w-6 h-0.5 rounded-full bg-[#FF4A1C]" />}
                      <ScrollText size={18} strokeWidth={isActive ? 2.2 : 1.8} />
                      <span className="text-[10px] mt-1 tracking-tight">Calls</span>
                    </>
                  )}
                </NavLink>
                <NavLink
                  to="/follow-ups"
                  className={({ isActive }) => `
                    flex flex-col items-center justify-center flex-1 py-1.5 min-h-[48px] rounded-lg transition-colors active:scale-95 relative
                    ${isActive ? 'text-[#1D3B2C] font-bold' : 'text-[#4E5D55] font-medium hover:text-[#1D3B2C]'}
                  `}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <span className="absolute top-0 w-6 h-0.5 rounded-full bg-[#FF4A1C]" />}
                      <Clock size={18} strokeWidth={isActive ? 2.2 : 1.8} />
                      <span className="text-[10px] mt-1 tracking-tight">Tasks</span>
                    </>
                  )}
                </NavLink>
              </>
            ) : (
            <>
            {/* 1. Overview */}
            <NavLink
              to="/"
              end
              className={({ isActive }) => `
                flex flex-col items-center justify-center flex-1 py-1.5 min-h-[48px] rounded-lg transition-colors active:scale-95 relative
                ${isActive ? 'text-[#1D3B2C] font-bold' : 'text-[#4E5D55] font-medium hover:text-[#1D3B2C]'}
              `}
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute top-0 w-6 h-0.5 rounded-full bg-[#FF4A1C]" />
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
                  ${active ? 'text-[#1D3B2C] font-bold' : 'text-[#4E5D55] font-medium hover:text-[#1D3B2C]'}
                `;
              }}
            >
              {({ isActive }) => {
                const active = isActive || location.pathname.startsWith('/enquiries');
                return (
                  <>
                    {active && (
                      <span className="absolute top-0 w-6 h-0.5 rounded-full bg-[#FF4A1C]" />
                    )}
                    <div className="relative">
                      <Mail size={18} strokeWidth={active ? 2.2 : 1.8} />
                      {enquiryCount > 0 && (
                        <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#FF4A1C] text-[#F7F4EE] text-[9px] font-mono font-medium flex items-center justify-center">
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
              to="/travelers"
              className={({ isActive }) => {
                const active = isActive || location.pathname.startsWith('/travelers') || location.pathname.startsWith('/confirmed') || (location.pathname.startsWith('/customers') && !location.search.includes('view=enquiries'));
                return `
                  flex flex-col items-center justify-center flex-1 py-1.5 min-h-[48px] rounded-lg transition-colors active:scale-95 relative
                  ${active ? 'text-[#1D3B2C] font-bold' : 'text-[#4E5D55] font-medium hover:text-[#1D3B2C]'}
                `;
              }}
            >
              {({ isActive }) => {
                const active = isActive || location.pathname.startsWith('/travelers') || location.pathname.startsWith('/confirmed') || (location.pathname.startsWith('/customers') && !location.search.includes('view=enquiries'));
                return (
                  <>
                    {active && (
                      <span className="absolute top-0 w-6 h-0.5 rounded-full bg-[#FF4A1C]" />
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
                  ${active ? 'text-[#1D3B2C] font-bold' : 'text-[#4E5D55] font-medium hover:text-[#1D3B2C]'}
                `;
              }}
            >
              {({ isActive }) => {
                const active = isActive || location.pathname.startsWith('/experiences') || location.pathname.startsWith('/inventory');
                return (
                  <>
                    {active && (
                      <span className="absolute top-0 w-6 h-0.5 rounded-full bg-[#FF4A1C]" />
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
                ${mobileMenuOpen || location.pathname.startsWith('/organization') || location.pathname.startsWith('/content') || location.pathname.startsWith('/manual') || location.pathname.startsWith('/past-travelers')
                  ? 'text-[#1D3B2C] font-bold'
                  : 'text-[#4E5D55] font-medium hover:text-[#1D3B2C]'
                }
              `}
            >
              {(mobileMenuOpen || location.pathname.startsWith('/organization') || location.pathname.startsWith('/content') || location.pathname.startsWith('/manual') || location.pathname.startsWith('/past-travelers')) && (
                <span className="absolute top-0 w-6 h-0.5 rounded-full bg-[#FF4A1C]" />
              )}
              <Layers size={18} strokeWidth={mobileMenuOpen ? 2.2 : 1.8} className="shrink-0" />
              <span className="text-[10px] mt-1 leading-none tracking-tight">More</span>
            </button>
            </>
            )}

          </div>
        </nav>
      )}

      {/* ─── GLOBAL COMMAND PALETTE MODAL (⌘K) ─── */}
      {isCommandOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-4 sm:pt-20 p-3 sm:p-4 bg-[#1D3B2C]/40 backdrop-blur-xs animate-fade">
          <div className="fixed inset-0" onClick={() => setIsCommandOpen(false)} />
          
          <div className="relative w-full max-w-xl bg-[#FFFFFF] rounded-2xl shadow-2xl border border-[#D4CEC2] overflow-hidden flex flex-col max-h-[85dvh] sm:max-h-[75vh] animate-modal">
            
            {/* Search Input */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#D4CEC2] bg-[#E9E4DA]">
              <Search size={19} className="shrink-0" />
              <input 
                ref={searchInputRef}
                type="text"
                value={commandQuery}
                onChange={e => setCommandQuery(e.target.value)}
                placeholder="Search travelers, enquiries, expeditions..."
                className="w-full bg-transparent text-sm font-medium text-[#1D3B2C] focus:outline-none placeholder:text-[#7A857E]"
              />
              {commandQuery && (
                <button
                  type="button"
                  onClick={() => setCommandQuery('')}
                  className="w-7 h-7 inline-flex items-center justify-center rounded-lg hover:bg-[#E9E4DA] cursor-pointer shrink-0"
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
              <kbd className="text-[10px] font-mono text-[#7A857E] bg-[#FFFFFF] border border-[#D4CEC2] px-1.5 py-0.5 rounded">
                ESC
              </kbd>
            </div>

            {/* Search Body */}
            <div className="p-3 overflow-y-auto space-y-4 text-xs">
              {!commandQuery.trim() ? (
                <div>
                  <div className="text-[10px] font-semibold text-[#7A857E] px-3 mb-1.5">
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
                          className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#E9E4DA] cursor-pointer border border-transparent hover:border-[#D4CEC2] transition-all group"
                        >
                          <div className="w-9 h-9 rounded-lg bg-[#E9E4DA] border border-[#D4CEC2] flex items-center justify-center transition-colors">
                            <Icon size={17} />
                          </div>
                          <span className="font-semibold text-[#1D3B2C]">{item.label}</span>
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
                      <div className="text-[10px] font-semibold text-[#4E5D55] px-3 mb-1.5">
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
                            className="flex items-center justify-between p-2.5 rounded-xl hover:bg-[#E9E4DA] cursor-pointer border border-transparent hover:border-[#D4CEC2] transition-all"
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-[#E9E4DA] text-[#1D3B2C] flex items-center justify-center font-bold text-xs">
                                {c.name?.charAt(0) || 'T'}
                              </div>
                              <div>
                                <span className="font-semibold text-[#1D3B2C] block text-xs">{c.name}</span>
                                <span className="text-[11px] text-[#4E5D55]">{c.email || c.phone || 'No email'}</span>
                              </div>
                            </div>
                            <span className="text-[10px] font-semibold text-[#1D3B2C] bg-[#E9E4DA] px-2 py-0.5 rounded-full">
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
                      <div className="text-[10px] font-semibold text-[#4E5D55] px-3 mb-1.5">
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
                            className="flex items-center justify-between p-2.5 rounded-xl hover:bg-[#E9E4DA] cursor-pointer border border-transparent hover:border-[#D4CEC2] transition-all"
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-lg bg-[#E9E4DA] text-[#1D3B2C] flex items-center justify-center">
                                <Compass size={14} />
                              </div>
                              <span className="font-semibold text-[#1D3B2C] text-xs">{t.name}</span>
                            </div>
                            <span className="text-[10px] font-semibold text-[#4E5D55] bg-[#E9E4DA] px-2 py-0.5 rounded-full">
                              {t.product_category || 'Expedition'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.customers.length === 0 && searchResults.trips.length === 0 && (
                    <div className="text-center py-8 text-[#4E5D55] text-xs">
                      No matching records for "<span className="text-[#1D3B2C] font-semibold">{commandQuery}</span>"
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2 border-t border-[#D4CEC2] bg-[#E9E4DA] flex items-center justify-between text-[11px] text-[#4E5D55]">
              <span>Olixora Quick Command</span>
              <kbd className="font-mono bg-[#FFFFFF] border border-[#D4CEC2] px-1.5 py-0.5 rounded text-[10px]">ESC</kbd>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
