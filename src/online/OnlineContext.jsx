import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api';
import { connectLive } from './live';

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

  // Conexão ao vivo: uma por aparelho, compartilhada por todas as telas
  const isOnline = mode === 'admin' || mode === 'team';
  const listeners = useRef(new Set());
  const [connected, setConnected] = useState(false);
  const [devices, setDevices] = useState(0);

  useEffect(() => {
    if (!isOnline) return undefined;
    const disconnect = connectLive({
      onConnected: (value) => {
        setConnected(value);
        if (value) listeners.current.forEach((fn) => fn({})); // pode ter perdido avisos: confere tudo
      },
      onMessage: (message) => {
        if (message.online) setDevices(message.online);
        else listeners.current.forEach((fn) => fn(message));
      }
    });
    return () => {
      disconnect();
      setConnected(false);
    };
  }, [isOnline]);

  // Chama fn({ scope, rev }) a cada gravação no servidor e fn({}) ao reconectar
  const onLive = useCallback((fn) => {
    listeners.current.add(fn);
    return () => listeners.current.delete(fn);
  }, []);

  const value = useMemo(
    () => ({
      mode,
      isOnline,
      connected,
      devices,
      onLive,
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
    [mode, isOnline, connected, devices, onLive, check, enter]
  );

  return <OnlineContext.Provider value={value}>{children}</OnlineContext.Provider>;
};

export const useOnline = () => useContext(OnlineContext);
