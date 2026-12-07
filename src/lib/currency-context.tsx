'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Currency, RATES, CURRENCY_TO_COUNTRY, AFRICAN_COUNTRIES } from '@/lib/data';

interface CurrencyContextType {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  isAfrican: boolean;
  setIsAfrican: (isAfrican: boolean) => void;
}

// Default values for server-side rendering
const defaultContext: CurrencyContextType = {
  currency: 'USD',
  setCurrency: () => {},
  isAfrican: false,
  setIsAfrican: () => {},
};

const CurrencyContext = createContext<CurrencyContextType>(defaultContext);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<Currency>('USD');
  const [isAfrican, setIsAfricanState] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Try to detect from localStorage first
    const savedCurrency = localStorage.getItem('ticu-currency') as Currency | null;
    const savedRegion = localStorage.getItem('ticu-is-african');
    
    if (savedCurrency && savedCurrency in RATES) {
      setCurrencyState(savedCurrency);
    }
    
    if (savedRegion !== null) {
      setIsAfricanState(savedRegion === 'true');
    } else if (savedCurrency) {
      // Auto-detect region from currency
      const country = CURRENCY_TO_COUNTRY[savedCurrency];
      setIsAfricanState(country ? AFRICAN_COUNTRIES.includes(country as any) : false);
    }
  }, []);

  const setCurrency = (newCurrency: Currency) => {
    setCurrencyState(newCurrency);
    localStorage.setItem('ticu-currency', newCurrency);
    
    // Auto-detect region from currency
    const country = CURRENCY_TO_COUNTRY[newCurrency];
    const detectedAfrican = country ? AFRICAN_COUNTRIES.includes(country as any) : false;
    setIsAfricanState(detectedAfrican);
    localStorage.setItem('ticu-is-african', detectedAfrican.toString());
  };

  const value = {
    currency: mounted ? currency : 'USD',
    setCurrency,
    isAfrican: mounted ? isAfrican : false,
    setIsAfrican: setIsAfricanState,
  };

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}