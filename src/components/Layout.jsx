import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Users, Map, Calendar, Settings, Menu, X, Mountain, LayoutDashboard, BookOpen } from 'lucide-react';
import { useCompanySettings } from '../CompanyContext';

  const Layout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { settings } = useCompanySettings();

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-surface overflow-hidden">
      
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between px-5 py-4 bg-white border-b border-border shrink-0 z-20">
        <div className="flex items-center gap-2.5">
          {settings?.logo_url ? (
            <img src={settings.logo_url} alt="Logo" className="w-9 h-9 object-contain" />
          ) : (
            <div className="w-9 h-9 rounded-btn bg-accent flex items-center justify-center" style={{ boxShadow: '0 2px 8px rgba(37,99,235,0.25)' }}>
              <Mountain size={18} color="white" strokeWidth={2.5} />
            </div>
          )}
          <h1 className="text-xl font-sans font-bold text-ink">{settings?.company_name || 'Olixora'}</h1>
        </div>
        <button 
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-btn text-ink-soft hover:bg-surface-alt transition-colors duration-fast"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-30 w-64 bg-surface-alt border-r border-border p-6 flex flex-col gap-8 transform transition-transform duration-slow ease-spring
        md:relative md:translate-x-0 shrink-0
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Mobile close button inside sidebar */}
        <button 
          onClick={closeMenu}
          className="md:hidden absolute top-6 right-6 p-2 rounded-btn text-ink-soft hover:bg-white/60"
        >
          <X size={20} />
        </button>

        {/* Brand */}
        <div className="hidden md:flex items-center gap-3 pt-2">
          {settings?.logo_url ? (
            <img src={settings.logo_url} alt="Logo" className="w-10 h-10 object-contain" />
          ) : (
            <div className="w-10 h-10 rounded-btn bg-accent flex items-center justify-center" style={{ boxShadow: '0 2px 8px rgba(37,99,235,0.25)' }}>
              <Mountain size={20} color="white" strokeWidth={2.5} />
            </div>
          )}
          <div>
            <h1 className="text-xl font-sans font-bold tracking-tight text-ink leading-none">{settings?.company_name || 'Olixora'}</h1>
            <span className="text-[10px] font-medium text-ink-muted tracking-wide">Travel CRM</span>
          </div>
        </div>
        
        {/* Navigation */}
        <nav className="flex flex-col gap-1.5 flex-1 mt-4 md:mt-0">
          <span className="text-[10px] font-semibold text-ink-muted uppercase tracking-[0.12em] px-4 mb-2">Workspace</span>
          <NavLink 
            to="/" 
            end
            onClick={closeMenu}
            className={({isActive}) => isActive ? 'nav-item-active' : 'nav-item-inactive'}
          >
            <LayoutDashboard size={18} />
            Overview
          </NavLink>
          <NavLink 
            to="/customers" 
            onClick={closeMenu}
            className={({isActive}) => isActive ? 'nav-item-active' : 'nav-item-inactive'}
          >
            <Users size={18} />
            Customer 360
          </NavLink>
          <NavLink 
            to="/inventory" 
            onClick={closeMenu}
            className={({isActive}) => isActive ? 'nav-item-active' : 'nav-item-inactive'}
          >
            <Map size={18} />
            Trip Inventory
          </NavLink>
          <NavLink 
            to="/content" 
            onClick={closeMenu}
            className={({isActive}) => isActive ? 'nav-item-active' : 'nav-item-inactive'}
          >
            <Calendar size={18} />
            Content Command
          </NavLink>
          <NavLink 
            to="/manual" 
            onClick={closeMenu}
            className={({isActive}) => isActive ? 'nav-item-active' : 'nav-item-inactive'}
          >
            <BookOpen size={18} />
            User Manual
          </NavLink>
        </nav>

        {/* Footer */}
        <div className="mt-auto pt-6 border-t border-border">
          <NavLink 
            to="/settings" 
            onClick={closeMenu}
            className={({isActive}) => isActive ? 'nav-item-active' : 'nav-item-inactive'}
          >
            <Settings size={18} />
            Settings
          </NavLink>
        </div>
      </aside>

      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 z-20 md:hidden"
          style={{ background: 'rgba(15,20,25,0.2)', backdropFilter: 'blur(4px)' }}
          onClick={closeMenu}
        />
      )}
      
      {/* Main Content Area */}
      <main className="flex-1 h-[calc(100vh-65px)] md:h-screen overflow-y-auto p-5 md:p-10 lg:p-12 relative w-full">
        <div className="max-w-[1600px] mx-auto">
          <Outlet />
        </div>
      </main>
      
    </div>
  );
};

export default Layout;
