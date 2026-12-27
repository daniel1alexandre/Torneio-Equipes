import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { useOnline } from './OnlineContext';
import { isEqual, merge3 } from '../utils/merge3';

const SAVE_DELAY = 400;
// Conferência periódica: rara com a conexão ao vivo, frequente sem ela
const POLL_LIVE = 60000;
const POLL_INTERVAL = 8000;

const clone = (value) => JSON.parse(JSON.stringify(value));

const readBase = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};

/**
 * Mantém os dados do administrador iguais aos do servidor.
 * Cada mudança local é enviada; mudanças de fora (escalações das equipes, outro aparelho)
 * chegam na hora pela conexão ao vivo e são mescladas sem apagar o que está sendo editado.
 * `base` é a última versão em comum e fica salva para retomar depois de ficar sem internet.
 */
export const useTournamentSync = ({ scope, storageKey, state, applyState }) => {
  const { mode, connected, onLive, sessionExpired } = useOnline();
  const enabled = mode === 'admin';
  const baseKey = `${storageKey}_syncBase`;
  const [status, setStatus] = useState('connecting'); // connecting | empty | saving | saved | offline | error
  const [message, setMessage] = useState('');
  const base = useRef(null);
  const latest = useRef(state);
  const busy = useRef(false);
  const ready = useRef(false);
  const again = useRef(false); // chegou aviso durante uma gravação: conferir de novo no fim

  useEffect(() => {
    latest.current = state;
  });

  const setBase = useCallback(
    (next) => {
      base.current = next;
      try {
        localStorage.setItem(baseKey, JSON.stringify(next));
      } catch {
        localStorage.removeItem(baseKey);
      }
    },
    [baseKey]
  );

  const receive = useCallback(
    ({ rev, state: remote }) => {
      const local = clone(latest.current);
      const merged = base.current ? merge3(base.current.state, local, remote) : remote;
      setBase({ rev, state: remote });
      if (!isEqual(merged, local)) {
        latest.current = merged;
        applyState(merged);
      }
    },
    [applyState, setBase]
  );

  const sync = useCallback(
    async function run({ poll = false, upload = false } = {}) {
      if (!enabled) return;
      if (busy.current) {
        again.current = true;
        return;
      }
      busy.current = true;
      try {
        if (!ready.current && !upload) {
          const data = await api(`admin/state?scope=${scope}`);
          if (data.rev === 0) {
            setStatus('empty');
            return;
          }
          base.current = readBase(baseKey);
          if (!base.current && !localStorage.getItem(`${storageKey}_backupAntesDoOnline`)) {
            // Primeira vez neste aparelho: guarda o que havia aqui antes de receber os dados online
            try {
              localStorage.setItem(`${storageKey}_backupAntesDoOnline`, JSON.stringify(latest.current));
            } catch {
              // sem espaço para a cópia: segue com os dados do servidor
            }
          }
          receive(data);
          ready.current = true;
        } else if (poll) {
          const data = await api(`admin/state?scope=${scope}&rev=${base.current.rev}`);
          if (!data.unchanged) receive(data);
        }

        for (let attempt = 0; attempt < 5; attempt++) {
          const snapshot = clone(latest.current);
          const known = base.current || { rev: 0, state: {} };
          const changes = Object.fromEntries(Object.entries(snapshot).filter(([k, v]) => !isEqual(v, known.state[k])));
          if (Object.keys(changes).length === 0) break;
          setStatus('saving');
          try {
            const { rev } = await api('admin/state', { method: 'PUT', body: { scope, baseRev: known.rev, changes } });
            setBase({ rev, state: { ...known.state, ...changes } });
            ready.current = true;
          } catch (err) {
            if (err.status !== 409) throw err;
            receive(await api(`admin/state?scope=${scope}`)); // alguém salvou antes: mescla e tenta de novo
            ready.current = true;
          }
        }
        setStatus('saved');
      } catch (err) {
        if (err.status === 401) sessionExpired();
        setStatus(err.status === 0 || err.status >= 500 || err.status === 404 ? 'offline' : 'error');
        setMessage(err.message);
      } finally {
        busy.current = false;
        if (again.current) {
          again.current = false;
          setTimeout(() => run({ poll: true }), 0);
        }
      }
    },
    [enabled, scope, storageKey, baseKey, receive, setBase, sessionExpired]
  );

  useEffect(() => {
    if (!enabled) return undefined;
    sync({ poll: true });
    // Aviso do servidor: ignora o de outro torneio e o eco da própria gravação
    return onLive((message) => {
      if (message.scope && (message.scope !== scope || message.rev === base.current?.rev)) return;
      sync({ poll: true });
    });
  }, [enabled, scope, sync, onLive]);

  useEffect(() => {
    if (!enabled) return undefined;
    const refresh = () => document.visibilityState === 'visible' && sync({ poll: true });
    const timer = setInterval(refresh, connected ? POLL_LIVE : POLL_INTERVAL);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('online', refresh);
    };
  }, [enabled, connected, sync]);

  // Envia a mudança local logo depois da última edição
  useEffect(() => {
    if (!enabled || !ready.current) return undefined;
    const timer = setTimeout(() => sync(), SAVE_DELAY);
    return () => clearTimeout(timer);
  }, [enabled, sync, state]);

  return { status, message, uploadLocalData: () => sync({ upload: true }) };
};
