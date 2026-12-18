import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const THEME_STORAGE_KEY = 'geoplanet_inventory_theme';

const ThemeContext = createContext({
  theme: 'light',
  toggleTheme: () => {},
  setTheme: () => {},
});

function getInitialTheme() {
  if (typeof window === 'undefined') return 'light';
  const saved = localStorage.getItem(THEME_STORAGE_KEY) || localStorage.getItem('velocehr_theme');
  return saved === 'dark' ? 'dark' : 'light';
}

function applyDomTheme(nextTheme, atomic = false) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  if (atomic) {
    root.classList.add('theme-switching');
  }

  if (nextTheme === 'dark') {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }

  localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  localStorage.removeItem('velocehr_theme');

  if (atomic) {
    // Force synchronous style recalculation so Header, Sidebar, Main, Cards, and Portals
    // commit the new theme in the exact same frame with zero stagger.
    void root.offsetHeight;
    requestAnimationFrame(() => {
      root.classList.remove('theme-switching');
    });
  }
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme);

  useEffect(() => {
    applyDomTheme(theme, false);
  }, [theme]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === THEME_STORAGE_KEY && (e.newValue === 'dark' || e.newValue === 'light')) {
        applyDomTheme(e.newValue, true);
        setThemeState(e.newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setTheme = useCallback((nextOrUpdater) => {
    setThemeState((prev) => {
      const next = (typeof nextOrUpdater === 'function' ? nextOrUpdater(prev) : nextOrUpdater) === 'dark' ? 'dark' : 'light';
      if (next !== prev) applyDomTheme(next, true);
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      applyDomTheme(next, true);
      return next;
    });
  }, []);

  const value = useMemo(() => ({ theme, setTheme, toggleTheme }), [theme, setTheme, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
