import React, { createContext, useContext, useState, useEffect } from 'react';
import { getCompanySettings } from './services/api';

const CompanyContext = createContext();

export function CompanyProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchSettings = async () => {
    try {
      const data = await getCompanySettings();
      if (data) {
        setSettings(data);
      }
    } catch (error) {
      console.error("Failed to load company settings:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const refreshSettings = () => {
    fetchSettings();
  };

  return (
    <CompanyContext.Provider value={{ settings, loading, refreshSettings }}>
      {children}
    </CompanyContext.Provider>
  );
}

export function useCompanySettings() {
  return useContext(CompanyContext);
}
