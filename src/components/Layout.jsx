import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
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
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Command,
  Activity
} from 'lucide-react';
import { useCompanySettings } from '../CompanyContext';

const Layout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('olixora_sidebar_collapsed') === 'true';
  });
  const { settings } = useCompanySettings();
  const location = useLocation();

  const closeMenu = () => setMobileMenuOpen(false);

  const toggleCollapsed = () => {
    setCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('olixora_sidebar_collapsed', String(next));
      return next;
    });
  };

  const navItems = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/customers', label: 'Customer 360', icon: Users, badge: 'Live' },
    { to: '/inventory', label: 'Trip Inventory', icon: Map },
    { to: '/content', label: 'Content Command', icon: Calendar },
    { to: '/manual', label: 'User Manual', icon: BookOpen },
  ];

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-atmospheric overflow-hidden">
      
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

      {/* Desktop / Responsive Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-30 bg-[#0B0F17] border-r border-white/[0.08] flex flex-col justify-between 
        transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]
        md:relative md:translate-x-0 shrink-0 text-white
        ${mobileMenuOpen ? 'translate-x-0 w-64 p-5' : '-translate-x-full md:translate-x-0'}
        ${collapsed ? 'md:w-20 md:p-3.5' : 'md:w-64 md:p-5'}
      `}>
        
        {/* Mobile close button */}
        <button 
          onClick={closeMenu}
          className="md:hidden absolute top-5 right-5 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 active:scale-95 transition-all"
        >
          <X size={18} />
        </button>

        <div className="flex flex-col gap-6">
          
          {/* Brand & Collapse Header */}
          <div className="pt-2 px-1 flex items-center justify-between">
            <div className={`flex items-center gap-3 overflow-hidden transition-all ${collapsed ? 'justify-center w-full' : ''}`}>
              {settings?.logo_url ? (
                <img src={settings.logo_url} alt="Logo" className="w-9 h-9 object-contain rounded-xl bg-white/10 p-1 ring-1 ring-white/15 shrink-0" />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/25 ring-1 ring-white/20 shrink-0">
                  <Mountain size={18} color="white" strokeWidth={2.5} />
                </div>
              )}
              {!collapsed && (
                <div className="flex flex-col min-w-0 animate-fadeIn">
                  <h1 className="text-lg font-bold tracking-tight text-white leading-none truncate">
                    {settings?.company_name || 'Olixora'}
                  </h1>
                  <span className="text-[11px] font-medium text-slate-400 mt-0.5 truncate">Expeditions CRM</span>
                </div>
              )}
            </div>

            {/* Desktop Collapse / Expand Toggle */}
            <button
              onClick={toggleCollapsed}
              className={`hidden md:flex items-center justify-center w-6 h-6 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-all ${
                collapsed ? 'mx-auto mt-2' : ''
              }`}
              title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
            </button>
          </div>

          {/* Operational Pulse Pill (Expanded only) */}
          {!collapsed ? (
            <div className="px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-between shadow-inner">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-[10px] font-semibold tracking-wider text-slate-300 uppercase">System Active</span>
              </div>
              <span className="text-[9px] font-bold text-blue-400 bg-blue-500/15 border border-blue-500/30 px-1.5 py-0.5 rounded-md">PRO</span>
            </div>
          ) : (
            <div className="flex justify-center" title="System Active (PRO)">
              <span className="relative flex h-2.5 w-2.5 my-1">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
            </div>
          )}
          
          {/* Navigation Items */}
          <nav className="flex flex-col gap-1.5 mt-1">
            {!collapsed && (
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.16em] px-3 mb-1">
                Workspace
              </span>
            )}
            
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink 
                  key={item.to}
                  to={item.to} 
                  end={item.end}
                  onClick={closeMenu}
                  title={collapsed ? item.label : undefined}
                  className={({isActive}) => `
                    group relative flex items-center rounded-xl text-sm font-medium transition-all duration-200 select-none
                    ${collapsed ? 'justify-center p-2.5' : 'gap-3 px-3.5 py-2.5'}
                    ${isActive 
                      ? 'bg-gradient-to-r from-blue-600/25 via-blue-500/15 to-transparent text-white font-semibold border border-blue-500/40 shadow-[0_0_20px_rgba(37,99,235,0.22)]' 
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
                    }
                  `}
                >
                  {({isActive}) => (
                    <>
                      <Icon 
                        size={18} 
                        className={`shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                          isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-white'
                        }`} 
                      />
                      {!collapsed && (
                        <>
                          <span className="flex-1 truncate">{item.label}</span>
                          {isActive && (
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.9)]" />
                          )}
                          {!isActive && item.badge && (
                            <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 rounded-md">
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Footer & Telemetry HUD */}
        <div className="pt-4 border-t border-white/[0.08] flex flex-col gap-2">
          
          {/* Interactive Live Telemetry Card (Expanded only) */}
          {!collapsed && (
            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.05] flex items-center justify-between text-xs text-slate-400 hover:border-white/10 transition-colors">
              <div className="flex items-center gap-2">
                <Activity size={13} className="text-emerald-400 animate-pulse" />
                <span className="text-[11px] font-medium text-slate-300">Supabase 94ms</span>
              </div>
              <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 bg-white/[0.04] px-1.5 py-0.5 rounded border border-white/5">
                <Command size={10} />
                <span>K</span>
              </div>
            </div>
          )}

          {/* Settings Link */}
          <NavLink 
            to="/settings" 
            onClick={closeMenu}
            title={collapsed ? 'Settings' : undefined}
            className={({isActive}) => `
              group flex items-center rounded-xl text-sm font-medium transition-all duration-200 select-none
              ${collapsed ? 'justify-center p-2.5' : 'gap-3 px-3.5 py-2.5'}
              ${isActive 
                ? 'bg-blue-600/15 text-white font-semibold border border-blue-500/30' 
                : 'text-slate-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
              }
            `}
          >
            <Settings size={18} className="shrink-0 transition-transform duration-300 group-hover:rotate-45 text-slate-400 group-hover:text-white" />
            {!collapsed && <span>Settings</span>}
          </NavLink>

          {/* User Dock */}
          <div className={`
            mt-1 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center gap-3
            ${collapsed ? 'justify-center p-2' : ''}
          `}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-slate-700 to-slate-900 border border-white/15 flex items-center justify-center text-xs font-bold text-white shrink-0 shadow-sm">
              OX
            </div>
            {!collapsed && (
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-xs font-semibold text-white truncate leading-none">Olixora Admin</span>
                <span className="text-[10px] text-slate-400 truncate mt-0.5">operations@olixora</span>
              </div>
            )}
            {!collapsed && (
              <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 z-20 md:hidden bg-black/60 backdrop-blur-sm transition-opacity duration-200"
          onClick={closeMenu}
        />
      )}
      
      {/* Main Content Area */}
      <main className="flex-1 h-[calc(100vh-57px)] md:h-screen overflow-y-auto p-4 sm:p-6 md:p-8 lg:p-10 relative w-full bg-atmospheric">
        <div className="max-w-[1600px] mx-auto">
          {/* Keyed Route Transition Wrapper with fluid blur-lift-fade */}
          <div key={location.pathname} className="page-route-enter w-full">
            <Outlet />
          </div>
        </div>
      </main>
      
    </div>
  );
};

export default Layout;
