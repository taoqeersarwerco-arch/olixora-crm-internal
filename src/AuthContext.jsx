import React, { createContext, useContext, useMemo } from 'react';

const AuthContext = createContext({
  session: null,
  member: null,
  appRole: null,
  isSuperAdmin: false,
  isManagerOrAdmin: false,
  isSalesperson: false,
  loading: false,
});

export function normalizeAppRole(member) {
  if (!member) return null;
  if (member.app_role && ['super_admin', 'sales_manager', 'salesperson'].includes(member.app_role)) {
    return member.app_role;
  }
  const raw = String(member.role || member.display_title || '').trim().toLowerCase();
  if (['super admin', 'founder & super admin', 'founder', 'owner', 'super_admin'].includes(raw)) {
    return 'super_admin';
  }
  if (['operations lead', 'sales manager', 'manager', 'sales_manager'].includes(raw)) {
    return 'sales_manager';
  }
  return 'salesperson';
}

export function AuthProvider({ session, member, loading = false, children }) {
  const value = useMemo(() => {
    const appRole = normalizeAppRole(member);
    return {
      session: session || null,
      member: member || null,
      appRole,
      isSuperAdmin: appRole === 'super_admin',
      isManagerOrAdmin: appRole === 'super_admin' || appRole === 'sales_manager',
      isSalesperson: appRole === 'salesperson',
      loading: Boolean(loading),
    };
  }, [session, member, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
