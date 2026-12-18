import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

const ThemeContext = createContext({
  theme: 'light',
  toggleTheme: () => {},
  setTheme: () => {},
});

function applyDomTheme(nextTheme) {
  const root = document.documentElement;
  if (nextTheme === 'dark') {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }
  localStorage.setItem('geoplanet_inventory_theme', nextTheme);
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    const saved = (localStorage.getItem('geoplanet_inventory_theme') || localStorage.getItem('velocehr_theme'));
    return saved === 'dark' ? 'dark' : 'light';
  });
  const timerRef = useRef(null);

  useEffect(() => {
    applyDomTheme(theme);
  }, [theme]);

  const applyWithTransition = (nextOrUpdater) => {
    const nextTheme = typeof nextOrUpdater === 'function' ? nextOrUpdater(theme) : nextOrUpdater;
    if (nextTheme === theme) return;

    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (typeof document !== 'undefined' && typeof document.startViewTransition === 'function' && !prefersReduced) {
      document.startViewTransition(() => {
        flushSync(() => {
          setThemeState(nextTheme);
        });
        applyDomTheme(nextTheme);
      });
      return;
    }

    const root = document.documentElement;
    if (timerRef.current) clearTimeout(timerRef.current);
    root.classList.add('theme-transition');
    void root.offsetWidth;
    setThemeState(nextTheme);
    applyDomTheme(nextTheme);
    timerRef.current = setTimeout(() => {
      root.classList.remove('theme-transition');
    }, 380);
  };

  const setTheme = (next) => applyWithTransition(next);
  const toggleTheme = () => applyWithTransition((prev) => (prev === 'light' ? 'dark' : 'light'));

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
