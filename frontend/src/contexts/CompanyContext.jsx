import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { orgApi, settingsApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';

const DEFAULT_COMPANY = {
  id: null,
  slug: 'optatech',
  name: 'Optatech Innovations',
  companyName: 'Optatech Innovations',
  legalName: 'Optatech Innovations Pvt. Ltd.',
  currency: 'INR',
  timezone: 'Asia/Kolkata',
  workStartTime: '09:30',
  workEndTime: '18:30',
  lateGraceMinutes: 15,
};

const CompanyContext = createContext({
  company: DEFAULT_COMPANY,
  companies: [],
  currency: 'INR',
  switchCompany: () => {},
  refreshCompany: async () => {},
});

export function CompanyProvider({ children }) {
  const { user } = useAuth();
  const [companies, setCompanies] = useState([]);
  const [company, setCompany] = useState(DEFAULT_COMPANY);

  const refreshCompany = useCallback(async () => {
    if (!user) return;
    try {
      const [list, active, fallbackSetting] = await Promise.all([
        orgApi.listCompanies().catch(() => []),
        orgApi.getActiveCompany().catch(() => null),
        settingsApi.getCompany().catch(() => null),
      ]);
      if (Array.isArray(list) && list.length) {
        setCompanies(list);
      }
      const chosen = active || list?.[0] || fallbackSetting;
      if (chosen) {
        if (chosen.id && !(localStorage.getItem('geoplanet_inventory_company_id') || localStorage.getItem('velocehr_company_id'))) {
          localStorage.setItem('geoplanet_inventory_company_id', chosen.id);
        }
        setCompany({
          ...DEFAULT_COMPANY,
          ...chosen,
          companyName: chosen.name || chosen.companyName || DEFAULT_COMPANY.name,
        });
      }
    } catch {
      // keep defaults
    }
  }, [user]);

  useEffect(() => {
    refreshCompany();
  }, [refreshCompany]);

  const switchCompany = useCallback(
    (companyId) => {
      const found = companies.find((c) => c.id === companyId || c.slug === companyId);
      if (found) {
        localStorage.setItem('geoplanet_inventory_company_id', found.id);
        setCompany({
          ...DEFAULT_COMPANY,
          ...found,
          companyName: found.name,
        });
      }
    },
    [companies]
  );

  return (
    <CompanyContext.Provider
      value={{
        company,
        companies,
        currency: company.currency || 'INR',
        switchCompany,
        refreshCompany,
      }}
    >
      {children}
    </CompanyContext.Provider>
  );
}

export const useCompany = () => useContext(CompanyContext);
