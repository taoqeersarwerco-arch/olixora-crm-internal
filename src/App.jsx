import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Customer360 from './pages/Customer360';
import TripInventory from './pages/TripInventory';
import ContentCommandCentre from './pages/ContentCommandCentre';
import Settings from './pages/Settings';
import UserManual from './pages/UserManual';
import Auth from './pages/Auth';
import { useDialog } from './Store';
import { supabase } from './services/supabase';
import { checkTeamMembership, signOutUser } from './services/api';
import { CompanyProvider } from './CompanyContext';
import { useLenisMotion } from './lib/motionEngine';

function App() {
  useLenisMotion();
  const { showAlert } = useDialog();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const verifyAccess = async (sessionData) => {
      if (!sessionData) {
        setSession(null);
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
      } else {
        // Let them in
        setSession(sessionData);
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

  return (
    <CompanyProvider>
      <BrowserRouter>
        <Routes>
            {/* Public Auth Route */}
            <Route path="/auth" element={!session ? <Auth /> : <Navigate to="/" />} />
            
            {/* Protected Routes */}
            <Route path="/" element={session ? <Layout /> : <Navigate to="/auth" />}>
              <Route index element={<Dashboard />} />
              <Route path="travelers" element={<Customer360 defaultView="all" />} />
              <Route path="all-travelers" element={<Customer360 defaultView="all" />} />
              <Route path="enquiries" element={<Customer360 defaultView="enquiries" />} />
              <Route path="confirmed" element={<Customer360 defaultView="confirmed" />} />
              <Route path="past-travelers" element={<Customer360 defaultView="past" />} />
              <Route path="experiences" element={<TripInventory />} />
              <Route path="organization" element={<Settings defaultTab="members" />} />
              
              {/* Backward-compatible routes */}
              <Route path="customers" element={<Customer360 defaultView="all" />} />
              <Route path="inventory" element={<TripInventory />} />
              <Route path="content" element={<ContentCommandCentre />} />
              <Route path="manual" element={<UserManual />} />
              <Route path="settings" element={<Settings />} />
            </Route>
        </Routes>
      </BrowserRouter>
    </CompanyProvider>
  );
}

export default App;
