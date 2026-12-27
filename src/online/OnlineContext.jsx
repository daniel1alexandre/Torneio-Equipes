import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api';

const OnlineContext = createContext(null);

// Lembra quem entrou neste aparelho, para o administrador continuar mesmo sem internet
const ROLE_KEY = 'arenamaster_online_role';

/**
 * mode: 'loading' | 'local' (servidor não ativado: app só neste aparelho)
 *     | 'login' | 'admin' | 'team' | 'offline' (não deu para falar com o servidor)
 */
export const OnlineProvider = ({ children }) => {
  const [mode, setMode] = useState('loading');

  const enter = useCallback((role) => {
    if (role) localStorage.setItem(ROLE_KEY, role);
    else localStorage.removeItem(ROLE_KEY);
    setMode(role || 'login');
  }, []);

  const check = useCallback(async () => {
    try {
      const { configured, role } = await api('status');
      if (configured) enter(role);
      else setMode('local');
    } catch (err) {
      const lastRole = localStorage.getItem(ROLE_KEY);
      if (lastRole === 'admin') setMode('admin');
      else setMode(err.status === 404 && !lastRole ? 'local' : 'offline');
    }
  }, [enter]);

  useEffect(() => {
    check();
  }, [check]);

  const value = useMemo(
    () => ({
      mode,
      isOnline: mode === 'admin' || mode === 'team',
      retry: () => {
        setMode('loading');
        check();
      },
      login: async (credentials) => enter((await api('login', { method: 'POST', body: credentials })).role),
      logout: async () => {
        await api('logout', { method: 'POST' });
        enter(null);
      },
      sessionExpired: () => enter(null)
    }),
    [mode, check, enter]
  );

  return <OnlineContext.Provider value={value}>{children}</OnlineContext.Provider>;
};

export const useOnline = () => useContext(OnlineContext);
