import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchCurrentAdmin, loginAdmin, logoutAdmin } from '../services/authApi.js';

const AuthContext = createContext(null);

/**
 * Provides authenticated admin session state across `/admin/*` routes.
 * Never persists tokens or credentials in localStorage — relies solely on
 * the server's HttpOnly PostgreSQL-backed session cookie.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchCurrentAdmin();
      setUser(res.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (credentials) => {
    const res = await loginAdmin(credentials);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutAdmin();
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return ctx;
}
