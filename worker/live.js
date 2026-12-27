// Sala ao vivo: mantém uma conexão aberta com cada aparelho e avisa quando algo é gravado.
// O aviso leva só o número da versão; cada aparelho busca os dados pela API, com as permissões de sempre.
import { DurableObject } from 'cloudflare:workers';

const TICKET_MS = 60_000;

export class LiveRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // Responde ao "ping" dos aparelhos sem acordar a sala
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS tickets (id TEXT PRIMARY KEY, expires_at INTEGER NOT NULL)');
  }

  // Senha de uso único para abrir a conexão (o endereço do Vercel não repassa o cookie)
  createTicket() {
    const id = crypto.randomUUID();
    this.ctx.storage.sql.exec('DELETE FROM tickets WHERE expires_at <= ?', Date.now());
    this.ctx.storage.sql.exec('INSERT INTO tickets (id, expires_at) VALUES (?, ?)', id, Date.now() + TICKET_MS);
    return id;
  }

  fetch(request) {
    const id = new URL(request.url).searchParams.get('ticket') || '';
    const used = this.ctx.storage.sql.exec('DELETE FROM tickets WHERE id = ? RETURNING expires_at', id).toArray()[0];
    if (!used || used.expires_at <= Date.now()) return new Response('Acesso negado', { status: 403 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    this.broadcast({ online: this.ctx.getWebSockets().length });
    return new Response(null, { status: 101, webSocket: client });
  }

  notify(scope, rev) {
    this.broadcast({ scope, rev });
  }

  broadcast(message, except) {
    const text = JSON.stringify(message);
    this.ctx.getWebSockets().forEach((ws) => {
      if (ws === except) return;
      try {
        ws.send(text);
      } catch {
        // conexão já caiu: o aparelho reconecta sozinho
      }
    });
  }

  left(ws) {
    this.broadcast({ online: this.ctx.getWebSockets().filter((w) => w !== ws).length }, ws);
  }

  webSocketMessage() {}

  webSocketClose(ws) {
    this.left(ws);
  }

  webSocketError(ws) {
    this.left(ws);
  }
}
