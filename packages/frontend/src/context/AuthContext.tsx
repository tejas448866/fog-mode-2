import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { UserProfile } from '@fogmode/shared';
import { api, getStoredToken, setStoredToken } from '../api/client';
import { readOfflineCache, writeOfflineCache } from '../api/offlineCache';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<void>;
  demoLogin: () => Promise<void>;
  logout: () => void;
  setUser: (u: UserProfile) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .me()
      .then((res) => {
        setUser(res.user);
        writeOfflineCache({ user: res.user });
      })
      .catch(() => {
        const cached = readOfflineCache();
        if (!navigator.onLine && cached?.user) {
          setUser(cached.user);
        } else {
          setStoredToken(null);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login({ email, password });
    setStoredToken(res.token);
    setUser(res.user);
    writeOfflineCache({ user: res.user });
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string, phone?: string) => {
      const res = await api.register({ name, email, password, phone });
      setStoredToken(res.token);
      setUser(res.user);
      writeOfflineCache({ user: res.user });
    },
    []
  );

  const demoLogin = useCallback(async () => {
    const res = await api.demoLogin();
    setStoredToken(res.token);
    setUser(res.user);
    writeOfflineCache({ user: res.user });
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, demoLogin, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
