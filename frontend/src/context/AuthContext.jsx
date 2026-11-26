import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearToken, getToken, setToken } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setCurrentToken] = useState(() => getToken());
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setSession(null);
      setLoading(false);
      return null;
    }
    try {
      const data = await api('/auth/session');
      setSession(data);
      return data;
    } catch {
      setSession(null);
      setCurrentToken(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (email, password) => {
    const data = await api('/auth/login', { method: 'POST', body: { email, password } });
    setToken(data.token);
    setCurrentToken(data.token);
    const loaded = await refresh();
    return loaded || { user: data.user, tenant: data.tenant, contexts: [], defaultContextId: data.defaultContextId };
  }, [refresh]);

  const logout = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {
      // Local logout still succeeds if the revocation request fails.
    }
    clearToken();
    setCurrentToken(null);
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({ token, session, loading, login, logout, refresh }),
    [token, session, loading, login, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
