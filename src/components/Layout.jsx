import React, { useState } from 'react';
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
  CheckCircle2
} from 'lucide-react';
import { useCompanySettings } from '../CompanyContext';
import { signOutUser } from '../services/api';
import { useDialog } from '../Store';

export default function Layout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeMode, setThemeMode] = useState('light');
  const { settings } = useCompanySettings();
  const { showConfirm, showAlert } = useDialog();
  const location = useLocation();
  const navigate = useNavigate();

  const closeMenu = () => setMobileMenuOpen(false);

  const navItems = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/customers', label: 'Customer 360', icon: Users },
    { to: '/inventory', label: 'Trip Inventory', icon: Map },
    { to: '/content', label: 'Content Command', icon: Calendar },
    { to: '/manual', label: 'User Manual', icon: BookOpen },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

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

      {/* ─── MAIN CONTENT AREA & FLOATING TOP HEADER ─────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 max-w-[1560px] gap-6 w-full">
        
        {/* Floating Top Header Pill */}
        <header className="vertix-header w-full px-4 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between sticky top-0 md:top-6 z-20">
          
          {/* Left: Brand Identity */}
          <div className="flex items-center gap-3">
            {settings?.logo_url ? (
              <img src={settings.logo_url} alt="Logo" className="w-9 h-9 object-contain rounded-full shadow-sm" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#FF5C28] to-[#FF451A] flex items-center justify-center text-white shadow-md shadow-orange-500/25 ring-2 ring-white">
                <Mountain size={17} strokeWidth={2.4} />
              </div>
            )}
            <div className="flex flex-col">
              <span className="text-sm font-black text-slate-900 leading-none tracking-tight">
                {settings?.company_name || 'Vertix'}
              </span>
              <span className="text-[10px] font-semibold text-slate-400 mt-0.5 tracking-wide">
                Expedition CRM
              </span>
            </div>
          </div>

          {/* Center: Signature Segmented Capsule Tabs (Desktop) */}
          <nav className="hidden lg:flex items-center gap-1 bg-slate-100/80 p-1 rounded-full border border-slate-200/60 shadow-inner">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `
                  px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-200
                  ${isActive 
                    ? 'vertix-pill-active' 
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }
                `}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right: Quick Controls, Notification, and User Capsule */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Search Trigger */}
            <button
              type="button"
              onClick={() => {
                const searchEl = document.querySelector('input[type="text"]');
                if (searchEl) searchEl.focus();
              }}
              className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              title="Search"
            >
              <Search size={16} strokeWidth={2.2} />
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button 
                type="button" 
                className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                title="Notifications"
              >
                <Bell size={16} strokeWidth={2.2} />
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#FF5722] ring-2 ring-white animate-pulse" />
              </button>
            </div>

            {/* Info Badge */}
            <div className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer" title="System Telemetry">
              <Info size={16} strokeWidth={2.2} />
            </div>

            {/* User Profile Capsule */}
            <div 
              onClick={() => navigate('/settings')}
              className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-slate-100/70 hover:bg-slate-100 border border-slate-200/50 cursor-pointer transition-all shadow-2xs"
            >
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-slate-800 to-slate-950 flex items-center justify-center text-[11px] font-black text-white shadow-2xs ring-1 ring-white">
                OX
              </div>
              <div className="hidden sm:flex flex-col text-left">
                <span className="text-xs font-bold text-slate-900 leading-none">Code XR</span>
                <span className="text-[10px] text-slate-400 font-medium leading-none mt-0.5">operations@olixora</span>
              </div>
              <ChevronDown size={13} className="text-slate-400 ml-0.5 hidden sm:block" />
            </div>

            {/* Mobile Hamburger Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-full text-slate-600 hover:bg-slate-100"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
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

    </div>
  );
}
