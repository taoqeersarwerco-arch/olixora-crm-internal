import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { 
  Users, 
  Map, 
  Calendar, 
  Settings, 
  Menu, 
  X, 
  Mountain, 
  LayoutDashboard, 
  BookOpen, 
  Search, 
  Bell, 
  Sun, 
  Moon, 
  LogOut, 
  ChevronDown, 
  Sparkles, 
  Command, 
  Info,
  CheckCircle2,
  Plus,
  ArrowRight,
  Compass
} from 'lucide-react';
import { useCompanySettings } from '../CompanyContext';
import { signOutUser, getCustomers, getTrips } from '../services/api';
import { useDialog } from '../Store';

export default function Layout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeMode, setThemeMode] = useState('light');
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [allData, setAllData] = useState({ customers: [], trips: [] });
  const [searchResults, setSearchResults] = useState({ customers: [], trips: [] });
  const searchInputRef = useRef(null);

  const { settings } = useCompanySettings();
  const { showConfirm, showAlert } = useDialog();
  const location = useLocation();
  const navigate = useNavigate();

  const closeMenu = () => setMobileMenuOpen(false);

  const navItems = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, end: true, desc: 'Executive Telemetry & Metrics' },
    { to: '/customers', label: 'Customer 360', icon: Users, desc: 'Traveler Directory & Dossiers' },
    { to: '/inventory', label: 'Trip Inventory', icon: Map, desc: 'Expedition Catalog & Operations' },
    { to: '/content', label: 'Content Command', icon: Calendar, desc: 'Marketing Pipeline & Calendar' },
    { to: '/manual', label: 'User Manual', icon: BookOpen, desc: 'SOPs & Operational Guide' },
    { to: '/settings', label: 'Settings', icon: Settings, desc: 'Workspace & Identity Config' },
  ];

  // Active page context detection
  const activePage = navItems.find(item => {
    if (item.end) return location.pathname === item.to;
    return location.pathname.startsWith(item.to);
  }) || navItems[0];
  const ActiveIcon = activePage.icon;

  // Keyboard shortcut listener (Cmd+K / Ctrl+K & Escape)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen(prev => !prev);
      } else if (e.key === 'Escape') {
        setIsCommandOpen(false);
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

  return (
    <div className="vertix-canvas min-h-screen text-slate-800 antialiased flex flex-col md:flex-row p-0 md:p-6 gap-6 relative overflow-x-hidden">
      
      {/* ─── DESKTOP LEFT FLOATING CAPSULE DOCK ─────────────────────── */}
      <aside 
        className="hidden md:flex flex-col items-center justify-between py-6 px-3.5 vertix-dock w-20 shrink-0 sticky top-6 h-[calc(100vh-48px)] z-30"
        aria-label="Sidebar Dock"
      >
        {/* Top: Sun / Moon Theme Capsule Toggle */}
        <div className="w-10 bg-slate-100/90 border border-slate-200/70 rounded-full p-1 flex flex-col items-center gap-1 shadow-inner">
          <button 
            type="button"
            onClick={() => setThemeMode('light')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
              themeMode === 'light' 
                ? 'bg-white text-amber-500 shadow-sm' 
                : 'text-slate-400 hover:text-slate-600'
            }`}
            title="Light Mode"
          >
            <Sun size={15} strokeWidth={2.2} />
          </button>
          <button 
            type="button"
            onClick={() => setThemeMode('dark')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
              themeMode === 'dark' 
                ? 'bg-slate-900 text-slate-100 shadow-sm' 
                : 'text-slate-400 hover:text-slate-600'
            }`}
            title="Dark Mode (Preview)"
          >
            <Moon size={15} strokeWidth={2.2} />
          </button>
        </div>

        {/* Center: Main Floating Navigation Pill Icons */}
        <nav className="flex flex-col items-center gap-3.5 w-full">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `
                  group relative w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200
                  ${isActive 
                    ? 'bg-[#111318] text-white shadow-md shadow-slate-900/20 scale-105' 
                    : 'text-slate-400 hover:text-slate-900 hover:bg-slate-100/80 active:scale-95'
                  }
                `}
                title={item.label}
              >
                {({ isActive }) => (
                  <>
                    <Icon size={20} strokeWidth={isActive ? 2.3 : 1.9} />
                    
                    {/* Tooltip on Hover */}
                    <div className="pointer-events-none absolute left-full ml-3 px-3 py-1.5 bg-[#111318] text-white text-xs font-bold rounded-xl whitespace-nowrap shadow-xl opacity-0 group-hover:opacity-100 transition-opacity z-50">
                      {item.label}
                    </div>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Utility Controls */}
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={handleLogout}
            className="group relative w-11 h-11 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all"
            title="Sign Out"
          >
            <LogOut size={18} strokeWidth={2} />
            <div className="pointer-events-none absolute left-full ml-3 px-3 py-1.5 bg-[#111318] text-white text-xs font-bold rounded-xl whitespace-nowrap shadow-xl opacity-0 group-hover:opacity-100 transition-opacity z-50">
              Sign Out
            </div>
          </button>
        </div>
      </aside>

      {/* ─── MAIN CONTENT AREA & REPURPOSED TOP COMMAND HEADER ─────── */}
      <div className="flex-1 flex flex-col min-w-0 max-w-[1560px] gap-6 w-full">
        
        {/* Modern Command & Context Header (Option A) */}
        <header className="vertix-header w-full px-4 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between sticky top-0 md:top-6 z-20">
          
          {/* Left: Brand Identity + Dynamic Page Context */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="flex items-center gap-2.5">
              {settings?.logo_url ? (
                <img src={settings.logo_url} alt="Logo" className="w-8 h-8 object-contain rounded-full shadow-xs" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#FF5C28] to-[#FF451A] flex items-center justify-center text-white shadow-xs">
                  <Mountain size={15} strokeWidth={2.4} />
                </div>
              )}
              <span className="text-sm font-black text-slate-900 tracking-tight hidden sm:inline">
                {settings?.company_name || 'Olixora'}
              </span>
            </div>

            <span className="text-slate-300 text-xs hidden sm:inline font-bold">/</span>

            {/* Dynamic Active Context Pill */}
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100/90 border border-slate-200/60 text-slate-700 text-xs font-bold shadow-2xs">
              <ActiveIcon size={13} className="text-coral" />
              <span>{activePage.label}</span>
            </div>
          </div>

          {/* Center: Global Interactive Search & Command Bar (Replaces redundant tabs) */}
          <div className="flex-1 max-w-md mx-2 sm:mx-6">
            <button
              type="button"
              onClick={() => setIsCommandOpen(true)}
              className="w-full flex items-center justify-between gap-3 px-3.5 py-1.5 rounded-full bg-slate-100/80 hover:bg-slate-100 border border-slate-200/70 hover:border-slate-300 text-left transition-all group shadow-inner cursor-pointer"
            >
              <div className="flex items-center gap-2 text-slate-400 group-hover:text-slate-600 truncate">
                <Search size={14} strokeWidth={2.2} className="shrink-0 text-slate-400 group-hover:text-slate-700 transition-colors" />
                <span className="text-xs font-medium text-slate-500 truncate">
                  Search travelers, expeditions, bookings...
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <kbd className="hidden sm:inline-flex items-center text-[10px] font-mono font-bold text-slate-500 bg-white border border-slate-200 px-1.5 py-0.5 rounded shadow-2xs">
                  ⌘K
                </kbd>
              </div>
            </button>
          </div>

          {/* Right: Quick Action, Notifications, and User Capsule */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Direct Quick Action Pill */}
            <button
              type="button"
              onClick={() => navigate('/customers')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-obsidian hover:bg-black text-white text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer"
              title="Add New Traveler"
            >
              <Plus size={13} strokeWidth={2.4} />
              <span>New Traveler</span>
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button 
                type="button" 
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                title="Notifications"
              >
                <Bell size={15} strokeWidth={2.2} />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-coral ring-2 ring-white animate-pulse" />
              </button>
            </div>

            {/* User Profile Capsule */}
            <div 
              onClick={() => navigate('/settings')}
              className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-slate-100/70 hover:bg-slate-100 border border-slate-200/50 cursor-pointer transition-all shadow-2xs"
            >
              <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-slate-800 to-slate-950 flex items-center justify-center text-[10px] font-black text-white shadow-2xs ring-1 ring-white">
                OX
              </div>
              <span className="text-xs font-bold text-slate-800 hidden md:inline leading-none">Code XR</span>
              <ChevronDown size={12} className="text-slate-400 hidden sm:block" />
            </div>

            {/* Mobile Hamburger Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-1.5 rounded-full text-slate-600 hover:bg-slate-100"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </header>

        {/* Mobile Navigation Drawer / Dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden vertix-card p-4 mx-4 flex flex-col gap-2 z-30 animate-fadeIn">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-1">
              Menu Navigation
            </span>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={closeMenu}
                  className={({ isActive }) => `
                    flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-bold transition-all
                    ${isActive 
                      ? 'vertix-pill-active' 
                      : 'text-slate-700 hover:bg-slate-100'
                    }
                  `}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
            <div className="h-px bg-slate-100 my-1" />
            <button
              onClick={() => { closeMenu(); handleLogout(); }}
              className="flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-bold text-rose-600 hover:bg-rose-50 transition-all text-left"
            >
              <LogOut size={18} />
              <span>Sign Out</span>
            </button>
          </div>
        )}

        {/* Main Routed Page Container */}
        <main className="flex-1 w-full px-4 sm:px-6 md:px-0 pb-16">
          <div key={location.pathname} className="page-route-enter w-full">
            <Outlet />
          </div>
        </main>
      </div>

      {/* ─── GLOBAL COMMAND PALETTE MODAL (⌘K) ────────────────────────── */}
      {isCommandOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-20 p-4 bg-slate-950/40 backdrop-blur-sm animate-fadeIn">
          <div 
            className="fixed inset-0" 
            onClick={() => setIsCommandOpen(false)} 
          />
          
          <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[75vh] animate-scaleUp">
            {/* Command Search Input Bar */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 bg-slate-50/50">
              <Search size={18} className="text-coral shrink-0" />
              <input 
                ref={searchInputRef}
                type="text"
                value={commandQuery}
                onChange={e => setCommandQuery(e.target.value)}
                placeholder="Search travelers, expeditions, or jump to page..."
                className="w-full bg-transparent text-sm font-semibold text-slate-800 focus:outline-none placeholder:text-slate-400 placeholder:font-normal"
              />
              {commandQuery && (
                <button 
                  onClick={() => setCommandQuery('')} 
                  className="p-1 rounded-full hover:bg-slate-200/60 text-slate-400 hover:text-slate-700"
                >
                  <X size={14} />
                </button>
              )}
              <kbd className="text-[10px] font-mono font-bold text-slate-400 bg-white border border-slate-200 px-1.5 py-0.5 rounded shadow-2xs">
                ESC
              </kbd>
            </div>

            {/* Results / Navigation Body */}
            <div className="p-3 overflow-y-auto custom-scrollbar space-y-4 text-xs">
              
              {/* If no query, show Quick Navigation */}
              {!commandQuery.trim() ? (
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-1.5">
                    Jump to Module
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
                          className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-100 transition-all group"
                        >
                          <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-slate-900 group-hover:text-white flex items-center justify-center text-slate-600 transition-colors">
                            <Icon size={16} />
                          </div>
                          <div>
                            <span className="font-bold text-slate-800 block">{item.label}</span>
                            <span className="text-[10px] text-slate-400">{item.desc}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <>
                  {/* Matching Travelers */}
                  {searchResults.customers.length > 0 && (
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-1.5 flex items-center gap-1.5">
                        <Users size={12} className="text-coral" /> Travelers
                      </div>
                      <div className="space-y-1">
                        {searchResults.customers.map(c => (
                          <div
                            key={c.id}
                            onClick={() => {
                              navigate('/customers');
                              setIsCommandOpen(false);
                            }}
                            className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-100 transition-all"
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-orange-50 border border-orange-200 text-coral flex items-center justify-center font-bold text-xs">
                                {c.name?.charAt(0) || 'U'}
                              </div>
                              <div>
                                <span className="font-bold text-slate-800 block text-xs">{c.name}</span>
                                <span className="text-[11px] text-slate-400 font-medium">{c.email || c.phone || 'No contact'}</span>
                              </div>
                            </div>
                            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                              {c.status || 'Lead'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Matching Expeditions */}
                  {searchResults.trips.length > 0 && (
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-1.5 flex items-center gap-1.5">
                        <Map size={12} className="text-coral" /> Expeditions
                      </div>
                      <div className="space-y-1">
                        {searchResults.trips.map(t => (
                          <div
                            key={t.id}
                            onClick={() => {
                              navigate('/inventory');
                              setIsCommandOpen(false);
                            }}
                            className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-100 transition-all"
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs">
                                <Compass size={14} />
                              </div>
                              <span className="font-bold text-slate-800 text-xs">{t.name}</span>
                            </div>
                            <span className="text-[10px] font-bold text-coral bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200">
                              {t.product_category || 'Trek'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Empty state */}
                  {searchResults.customers.length === 0 && searchResults.trips.length === 0 && (
                    <div className="text-center py-8 text-slate-400 font-medium text-xs">
                      No travelers or expeditions matching "<span className="text-slate-700 font-bold">{commandQuery}</span>"
                    </div>
                  )}
                </>
              )}

            </div>

            {/* Command Palette Footer */}
            <div className="px-4 py-2 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between text-[11px] text-slate-400">
              <div className="flex items-center gap-2">
                <span>Olixora Command</span>
                <span>·</span>
                <span>Type to search anything</span>
              </div>
              <div className="flex items-center gap-2">
                <kbd className="font-mono bg-white border border-slate-200 px-1 py-0.5 rounded text-[10px]">↵ to open</kbd>
                <kbd className="font-mono bg-white border border-slate-200 px-1 py-0.5 rounded text-[10px]">ESC</kbd>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
