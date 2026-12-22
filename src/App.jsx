import React, { Component, lazy, useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Auth from './pages/Auth';
import { useDialog } from './Store';
import { supabase } from './services/supabase';
import { checkTeamMembership, signOutUser } from './services/api';
import { CompanyProvider } from './CompanyContext';
import { AuthProvider, normalizeAppRole } from './AuthContext';
import { useLenisMotion } from './lib/motionEngine';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Customer360 = lazy(() => import('./pages/Customer360'));
const TripInventory = lazy(() => import('./pages/TripInventory'));
const ContentCommandCentre = lazy(() => import('./pages/ContentCommandCentre'));
const Settings = lazy(() => import('./pages/Settings'));
const UserManual = lazy(() => import('./pages/UserManual'));
const Logbook = lazy(() => import('./pages/Logbook'));
const SalespersonDashboard = lazy(() => import('./pages/SalespersonDashboard'));
const EnquiriesHub = lazy(() => import('./pages/EnquiriesHub'));
const SalesIntelligence = lazy(() => import('./pages/SalesIntelligence'));

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected render error' };
  }

  componentDidCatch(error) {
    console.error('Olixora CRM render error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#E9E4DA] p-6 font-sans">
          <div className="max-w-md w-full rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] p-6 shadow-md text-center space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[#FFEBE5] text-[#FF4A1C] mx-auto flex items-center justify-center font-bold text-lg">
              !
            </div>
            <h2 className="text-xl font-bold text-[#1D3B2C]">Workspace View Interrupted</h2>
            <p className="text-xs text-[#4E5D55] leading-relaxed">
              {this.state.message}
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.href = '/';
                }}
                className="px-4 py-2 rounded-xl bg-[#1D3B2C] text-[#F7F4EE] text-xs font-semibold cursor-pointer"
              >
                Return to Overview
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl bg-[#FFFFFF] border border-[#D4CEC2] text-[#1D3B2C] text-xs font-semibold cursor-pointer"
              >
                Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  useLenisMotion();
  const { showAlert } = useDialog();
  const [session, setSession] = useState(null);
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const verifyAccess = async (sessionData) => {
      if (!sessionData) {
        setSession(null);
        setMember(null);
        setLoading(false);
        return;
      }
      
      const email = sessionData.user.email;
      const membership = await checkTeamMembership(email);
      
      if (!membership) {
        // Kick them out immediately
        await signOutUser();
        showAlert('Access Denied', "Unauthorized: This email is not permitted to access this workspace.", 'error');
        setSession(null);
        setMember(null);
      } else {
        // Let them in with verified database membership
        setSession(sessionData);
        setMember(membership);
      }
      setLoading(false);
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      verifyAccess(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      verifyAccess(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-alt">
        <div className="text-accent font-semibold tracking-wide animate-pulse">Loading Olixora CRM...</div>
      </div>
    );
  }

  const isSalespersonOnly = normalizeAppRole(member) === 'salesperson';

  return (
    <AppErrorBoundary>
      <AuthProvider session={session} member={member} loading={loading}>
      <CompanyProvider>
        <BrowserRouter>
        <Routes>
            {/* Public Auth Route */}
            <Route path="/auth" element={!session ? <Auth /> : <Navigate to="/" />} />
            
            {/* Protected Routes */}
            <Route path="/" element={session ? <Layout /> : <Navigate to="/auth" />}>
              <Route index element={isSalespersonOnly ? <SalespersonDashboard /> : <Dashboard />} />
              <Route path="sales-dashboard" element={isSalespersonOnly ? <SalespersonDashboard /> : <SalesIntelligence />} />
              <Route path="my-leads" element={<EnquiriesHub mode="leads" />} />
              <Route path="follow-ups" element={<EnquiriesHub mode="follow-ups" />} />
              <Route path="logbook" element={<Logbook />} />
              <Route path="manual" element={<UserManual />} />

              {/* Manager & Super Admin Routes */}
              <Route path="leads" element={isSalespersonOnly ? <Navigate to="/my-leads" replace /> : <EnquiriesHub mode="leads" />} />
              <Route path="travelers" element={isSalespersonOnly ? <Navigate to="/" replace /> : <Customer360 defaultView="all" />} />
              <Route path="all-travelers" element={isSalespersonOnly ? <Navigate to="/" replace /> : <Customer360 defaultView="all" />} />
              <Route path="enquiries" element={isSalespersonOnly ? <Navigate to="/my-leads" replace /> : <Customer360 defaultView="enquiries" />} />
              <Route path="confirmed" element={isSalespersonOnly ? <Navigate to="/" replace /> : <Customer360 defaultView="confirmed" />} />
              <Route path="past-travelers" element={isSalespersonOnly ? <Navigate to="/" replace /> : <Customer360 defaultView="past" />} />
              <Route path="experiences" element={isSalespersonOnly ? <Navigate to="/" replace /> : <TripInventory />} />
              <Route path="organization" element={isSalespersonOnly ? <Navigate to="/" replace /> : <Settings defaultTab="members" />} />

              {/* Backward-compatible routes */}
              <Route path="customers" element={isSalespersonOnly ? <Navigate to="/" replace /> : <Customer360 defaultView="all" />} />
              <Route path="inventory" element={isSalespersonOnly ? <Navigate to="/" replace /> : <TripInventory />} />
              <Route path="content" element={isSalespersonOnly ? <Navigate to="/" replace /> : <ContentCommandCentre />} />
              <Route path="settings" element={isSalespersonOnly ? <Navigate to="/" replace /> : <Settings />} />
            </Route>
        </Routes>
        </BrowserRouter>
      </CompanyProvider>
      </AuthProvider>
    </AppErrorBoundary>
  );
}

export default App;
