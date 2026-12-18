import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient } from '@/api/client';

const AuthContext = createContext({
  user: null,
  loading: true,
  login: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = (localStorage.getItem('geoplanet_inventory_token') || localStorage.getItem('velocehr_token'));
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const res = await apiClient.get('/auth/me');
      setUser(res.data.data);
      return res.data.data;
    } catch {
      localStorage.removeItem('geoplanet_inventory_token'); localStorage.removeItem('velocehr_token');
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    const onUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener('velocehr:unauthorized', onUnauthorized);
    return () => window.removeEventListener('velocehr:unauthorized', onUnauthorized);
  }, [refreshUser]);

  const login = async (email, password) => {
    const res = await apiClient.post('/auth/login', { email, password });
    const { token, user: loggedInUser } = res.data.data;
    localStorage.setItem('velocehr_token', token);
    setUser(loggedInUser);
    return loggedInUser;
  };

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore network errors on sign out
    } finally {
      localStorage.removeItem('velocehr_token');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
