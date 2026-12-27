import { api } from './api';

const PING_INTERVAL = 25000;
const MAX_RETRY = 30000;

/**
 * Conexão ao vivo com o servidor. Reconecta sozinha quando cai (celular bloqueado, troca de rede).
 * onMessage recebe { scope, rev } quando algo é gravado e { online } quando muda o número de aparelhos.
 * Devolve a função que encerra a conexão.
 */
export const connectLive = ({ onMessage, onConnected }) => {
  let socket = null;
  let closed = false;
  let opening = false;
  let failures = 0;
  let retryTimer = null;
  let answered = true;

  const lost = () => {
    socket = null;
    onConnected(false);
    if (closed) return;
    clearTimeout(retryTimer);
    // Espera crescente e um pouco sorteada, para os aparelhos não voltarem todos juntos
    retryTimer = setTimeout(open, Math.min(MAX_RETRY, 1000 * 2 ** failures) * (0.7 + Math.random() * 0.6));
    failures += 1;
  };

  const drop = () => {
    const old = socket;
    if (!old) return;
    old.onopen = old.onclose = old.onmessage = null;
    old.close();
    lost();
  };

  const open = async () => {
    if (closed || socket || opening) return;
    opening = true;
    try {
      const { url } = await api('live', { method: 'POST' });
      if (closed) return;
      const current = new WebSocket(url);
      socket = current;
      current.onopen = () => {
        failures = 0;
        answered = true;
        onConnected(true);
      };
      current.onmessage = ({ data }) => {
        answered = true;
        if (data !== 'pong') onMessage(JSON.parse(data));
      };
      current.onclose = lost;
    } catch {
      lost();
    } finally {
      opening = false;
    }
  };

  const ping = setInterval(() => {
    if (socket?.readyState !== WebSocket.OPEN) return;
    if (!answered) {
      drop(); // sem resposta desde o último ping: a rede caiu sem avisar
      return;
    }
    answered = false;
    socket.send('ping');
  }, PING_INTERVAL);

  const wake = () => {
    if (document.visibilityState !== 'visible' || socket) return;
    clearTimeout(retryTimer);
    failures = 0;
    open();
  };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('online', wake);
  window.addEventListener('offline', drop);
  open();

  return () => {
    closed = true;
    clearTimeout(retryTimer);
    clearInterval(ping);
    document.removeEventListener('visibilitychange', wake);
    window.removeEventListener('online', wake);
    window.removeEventListener('offline', drop);
    if (socket) {
      socket.onclose = null;
      socket.close();
    }
  };
};
