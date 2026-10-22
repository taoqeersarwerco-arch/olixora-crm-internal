import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Users, Map, Calendar, Settings, Menu, X, Mountain, LayoutDashboard, BookOpen, ShieldCheck } from 'lucide-react';
import { useCompanySettings } from '../CompanyContext';

const Layout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { settings } = useCompanySettings();
  const location = useLocation();

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-[#F8F9FA] overflow-hidden">
      
      {/* Mobile Header (Obsidian Executive) */}
      <div className="md:hidden flex items-center justify-between px-5 py-3.5 bg-[#0B0F17] border-b border-white/[0.08] shrink-0 z-20 text-white">
        <div className="flex items-center gap-2.5">
          {settings?.logo_url ? (
            <img src={settings.logo_url} alt="Logo" className="w-8 h-8 object-contain rounded-lg" />
          ) : (
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-md shadow-blue-500/20 ring-1 ring-white/20">
              <Mountain size={16} color="white" strokeWidth={2.5} />
            </div>
          )}
          <div>
            <h1 className="text-base font-bold text-white leading-none">{settings?.company_name || 'Olixora'}</h1>
            <span className="text-[10px] text-slate-400 font-medium">Expedition CRM</span>
          </div>
        </div>
        <button 
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 active:scale-95 transition-all"
          aria-label="Toggle Navigation"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Sidebar (Option A: Obsidian Executive) */}
      <aside className={`
        fixed inset-y-0 left-0 z-30 w-64 bg-[#0B0F17] border-r border-white/[0.08] p-5 flex flex-col justify-between transform transition-transform duration-slow ease-spring
        md:relative md:translate-x-0 shrink-0 text-white
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Mobile close button inside sidebar */}
        <button 
          onClick={closeMenu}
          className="md:hidden absolute top-5 right-5 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 active:scale-95 transition-all"
        >
          <X size={18} />
        </button>

        <div className="flex flex-col gap-6">
          {/* Brand & Workspace Status */}
          <div className="pt-2 px-1">
            <div className="flex items-center gap-3">
              {settings?.logo_url ? (
                <img src={settings.logo_url} alt="Logo" className="w-9 h-9 object-contain rounded-xl bg-white/10 p-1 ring-1 ring-white/15" />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/25 ring-1 ring-white/20">
                  <Mountain size={18} color="white" strokeWidth={2.5} />
                </div>
              )}
              <div className="flex flex-col">
                <h1 className="text-lg font-bold tracking-tight text-white leading-none">
                  {settings?.company_name || 'Olixora'}
                </h1>
                <span className="text-[11px] font-medium text-slate-400 mt-0.5">Expeditions CRM</span>
              </div>
            </div>

            {/* Live Operational Status Pill */}
            <div className="mt-4 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-[10px] font-semibold tracking-wider text-slate-300 uppercase">System Active</span>
              </div>
              <span className="text-[9px] font-bold text-blue-400 bg-blue-500/15 border border-blue-500/30 px-1.5 py-0.5 rounded-md">PRO</span>
            </div>
          </div>
          
          {/* Navigation Items */}
          <nav className="flex flex-col gap-1 mt-2">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.16em] px-3 mb-1.5">Workspace</span>
            
            <NavLink 
              to="/" 
              end
              onClick={closeMenu}
              className={({isActive}) => `
                group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-fast select-none
                ${isActive 
                  ? 'bg-blue-600/15 text-white font-semibold border border-blue-500/30 shadow-[0_0_12px_rgba(37,99,235,0.15)]' 
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                }
              `}
            >
              {({isActive}) => (
                <>
                  <LayoutDashboard size={17} className={`transition-transform duration-fast group-hover:scale-105 ${isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-white'}`} />
                  <span className="flex-1">Overview</span>
                  {isActive && <div className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_6px_rgba(59,130,246,0.8)]" />}
                </>
              )}
            </NavLink>

            <NavLink 
              to="/customers" 
              onClick={closeMenu}
              className={({isActive}) => `
                group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-fast select-none
                ${isActive 
                  ? 'bg-blue-600/15 text-white font-semibold border border-blue-500/30 shadow-[0_0_12px_rgba(37,99,235,0.15)]' 
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                }
              `}
            >
              {({isActive}) => (
                <>
                  <Users size={17} className={`transition-transform duration-fast group-hover:scale-105 ${isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-white'}`} />
                  <span className="flex-1">Customer 360</span>
                  {isActive && <div className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_6px_rgba(59,130,246,0.8)]" />}
                </>
              )}
            </NavLink>

            <NavLink 
              to="/inventory" 
              onClick={closeMenu}
              className={({isActive}) => `
                group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-fast select-none
                ${isActive 
                  ? 'bg-blue-600/15 text-white font-semibold border border-blue-500/30 shadow-[0_0_12px_rgba(37,99,235,0.15)]' 
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                }
              `}
            >
              {({isActive}) => (
                <>
                  <Map size={17} className={`transition-transform duration-fast group-hover:scale-105 ${isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-white'}`} />
                  <span className="flex-1">Trip Inventory</span>
                  {isActive && <div className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_6px_rgba(59,130,246,0.8)]" />}
                </>
              )}
            </NavLink>

            <NavLink 
              to="/content" 
              onClick={closeMenu}
              className={({isActive}) => `
                group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-fast select-none
                ${isActive 
                  ? 'bg-blue-600/15 text-white font-semibold border border-blue-500/30 shadow-[0_0_12px_rgba(37,99,235,0.15)]' 
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                }
              `}
            >
              {({isActive}) => (
                <>
                  <Calendar size={17} className={`transition-transform duration-fast group-hover:scale-105 ${isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-white'}`} />
                  <span className="flex-1">Content Command</span>
                  {isActive && <div className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_6px_rgba(59,130,246,0.8)]" />}
                </>
              )}
            </NavLink>

            <NavLink 
              to="/manual" 
              onClick={closeMenu}
              className={({isActive}) => `
                group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-fast select-none
                ${isActive 
                  ? 'bg-blue-600/15 text-white font-semibold border border-blue-500/30 shadow-[0_0_12px_rgba(37,99,235,0.15)]' 
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                }
              `}
            >
              {({isActive}) => (
                <>
                  <BookOpen size={17} className={`transition-transform duration-fast group-hover:scale-105 ${isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-white'}`} />
                  <span className="flex-1">User Manual</span>
                  {isActive && <div className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_6px_rgba(59,130,246,0.8)]" />}
                </>
              )}
            </NavLink>
          </nav>
        </div>

        {/* Footer & User Profile Dock */}
        <div className="pt-4 border-t border-white/[0.08] flex flex-col gap-2">
          <NavLink 
            to="/settings" 
            onClick={closeMenu}
            className={({isActive}) => `
              group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-fast select-none
              ${isActive 
                ? 'bg-blue-600/15 text-white font-semibold border border-blue-500/30' 
                : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
              }
            `}
          >
            <Settings size={17} className="transition-transform duration-fast group-hover:rotate-45 text-slate-400 group-hover:text-white" />
            <span>Settings</span>
          </NavLink>

          {/* User Dock */}
          <div className="mt-1 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-slate-700 to-slate-900 border border-white/15 flex items-center justify-center text-xs font-bold text-white shrink-0">
              OX
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-semibold text-white truncate leading-none">Olixora Admin</span>
              <span className="text-[10px] text-slate-400 truncate mt-0.5">operations@olixora</span>
            </div>
            <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
          </div>
        </div>
      </aside>

      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 z-20 md:hidden bg-ink/50 backdrop-blur-sm transition-opacity duration-fast"
          onClick={closeMenu}
        />
      )}
      
      {/* Main Content Area */}
      <main className="flex-1 h-[calc(100vh-57px)] md:h-screen overflow-y-auto p-5 md:p-8 lg:p-10 relative w-full bg-[#F8F9FA]">
        <div className="max-w-[1600px] mx-auto">
          <div key={location.pathname} className="page-fade-in w-full">
            <Outlet />
          </div>
        </div>
      </main>
      
    </div>
  );
};

export default Layout;
