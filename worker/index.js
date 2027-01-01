// API do Torneio de Equipes (Cloudflare Worker + banco D1).
// Toda permissão é conferida aqui: a equipe só recebe e só altera o que é dela.
import { applyTeamLineup, getLineupPhase, isLineupOpen, validateTeamLineup } from '../src/utils/lineupRules6.js';
import { DEFAULT_TOURNAMENT_NAME, compareMatchOrder } from '../src/utils/scheduler6.js';
import { calcGroupStandings } from '../src/utils/standings6.js';
import { entryPair, entryTeamId, pairEntrants } from '../src/utils/entrants.js';
import { pairNames } from '../src/utils/futevolei.js';
import { waitUntil } from 'cloudflare:workers';

export { LiveRoom } from './live.js';

const STATE_KEYS = ['teams', 'categories', 'athletes', 'courts', 'matches', 'scoringRules', 'scheduleConfig'];
const LIST_KEYS = ['teams', 'categories', 'athletes', 'courts', 'matches', 'ties'];
// Cada torneio tem as suas partes e a sua versão, no mesmo banco
const SCOPES = {
  t6: { keys: STATE_KEYS, meta: 'meta', prefix: '' },
  t4: { keys: ['teams', 'ties', 'courts', 'rules'], meta: 'meta_t4', prefix: 't4_' },
  fv: { keys: STATE_KEYS, meta: 'meta_fv', prefix: 'fv_' }
};
// Torneios em que as equipes entram com código. As equipes de futevôlei têm id começando com 'fv-'
const TEAM_SCOPES = { t6: 'Torneio 6 Atletas', fv: 'Futevôlei' };
const scopeOfTeam = (teamId) => (String(teamId || '').startsWith('fv-') ? 'fv' : 't6');
const MAX_VALUE = 1_800_000; // limite do D1 por linha: 2 MB
const SESSION_SECONDS = 30 * 24 * 60 * 60;
const ATTEMPT_WINDOW = 10 * 60;
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem letras e números parecidos

class ApiError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

const now = () => Math.floor(Date.now() / 1000);

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers }
  });

const sha256 = async (text) => {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
};

// Compara os hashes sem parar no primeiro caractere diferente
const sameSecret = async (a, b) => {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
};

// 'Leões-2027' e 'leoes2027' valem o mesmo código
const cleanCode = (text) =>
  String(text || '').slice(0, 200).normalize('NFD').toUpperCase().replace(/[^A-Z0-9]/g, '');

const isConfigured = (env) => (env.ADMIN_PASSWORD || '').length >= 8;

const readBody = async (request) => {
  if (!(request.headers.get('Content-Type') || '').includes('application/json')) throw new ApiError(415, 'Formato inválido.');
  try {
    const body = await request.json();
    if (body && typeof body === 'object') return body;
  } catch {
    // cai no erro abaixo
  }
  throw new ApiError(400, 'Pedido inválido.');
};

/* ---------- Dados do torneio ---------- */

const getScope = (name) => {
  if (!Object.hasOwn(SCOPES, name)) throw new ApiError(400, 'Torneio inválido.');
  return SCOPES[name];
};

const loadState = async (env, wanted, scopeName = 't6') => {
  const { keys: all, meta: metaTable, prefix } = getScope(scopeName);
  const keys = (wanted || all).map((k) => prefix + k);
  const [meta, rows] = await env.DB.batch([
    env.DB.prepare(`SELECT rev FROM ${metaTable} WHERE id = 1`),
    env.DB.prepare(`SELECT key, value FROM state WHERE key IN (${keys.map(() => '?').join(',')})`).bind(...keys)
  ]);
  return {
    rev: meta.results[0].rev,
    state: Object.fromEntries(rows.results.map((r) => [r.key.slice(prefix.length), JSON.parse(r.value)]))
  };
};

const currentRev = async (env, scopeName = 't6') =>
  (await env.DB.prepare(`SELECT rev FROM ${getScope(scopeName).meta} WHERE id = 1`).first('rev')) ?? 0;

const liveRoom = (env) => env.LIVE.get(env.LIVE.idFromName('torneio'));

// Grava tudo ou nada, e só se ninguém gravou desde baseRev. Devolve a nova versão ou null.
const saveState = async (env, baseRev, changes, scopeName = 't6') => {
  const { meta, prefix } = getScope(scopeName);
  const statements = Object.entries(changes).map(([key, value]) =>
    env.DB.prepare(
      `INSERT INTO state (key, value) SELECT ?1, ?2 WHERE (SELECT rev FROM ${meta} WHERE id = 1) = ?3
       ON CONFLICT (key) DO UPDATE SET value = excluded.value`
    ).bind(prefix + key, JSON.stringify(value), baseRev)
  );
  statements.push(env.DB.prepare(`UPDATE ${meta} SET rev = rev + 1 WHERE id = 1 AND rev = ?`).bind(baseRev));
  const results = await env.DB.batch(statements);
  if (results.at(-1).meta.changes !== 1) return null;
  // Avisa os outros aparelhos sem atrasar a resposta; se falhar, a conferência periódica resolve
  waitUntil(liveRoom(env).notify(scopeName, baseRev + 1).catch((err) => console.error(err)));
  return baseRev + 1;
};

/* ---------- Sessões ---------- */

const cookie = (request, value, maxAge) =>
  `sessao=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;

const sessionToken = (request) => /(?:^|;\s*)sessao=([a-f0-9]{64})/.exec(request.headers.get('Cookie') || '')?.[1];

const getSession = async (request, env) => {
  const token = sessionToken(request);
  if (!token || !isConfigured(env)) return null;
  const row = await env.DB.prepare(
    `SELECT s.role, s.team_id, s.auth_tag, c.code FROM sessions s LEFT JOIN team_codes c ON c.team_id = s.team_id
     WHERE s.token_hash = ? AND s.expires_at > ?`
  ).bind(await sha256(token), now()).first();
  if (!row) return null;
  const secret = row.role === 'admin' ? env.ADMIN_PASSWORD : row.code;
  if (!secret || (await sha256(secret)) !== row.auth_tag) return null; // senha ou código trocado
  return { role: row.role, teamId: row.team_id };
};

const requireRole = async (request, env, role) => {
  const session = await getSession(request, env);
  if (!session) throw new ApiError(401, 'Entre novamente para continuar.');
  if (session.role !== role) throw new ApiError(403, 'Sem permissão.');
  return session;
};

const createSession = async (request, env, role, teamId, secret) => {
  const token = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(now()),
    env.DB.prepare('DELETE FROM attempts WHERE expires_at <= ?').bind(now()),
    env.DB.prepare('INSERT INTO sessions (token_hash, role, team_id, auth_tag, expires_at) VALUES (?, ?, ?, ?, ?)').bind(
      await sha256(token), role, teamId, await sha256(secret), now() + SESSION_SECONDS
    )
  ]);
  return json({ role, teamId }, 200, { 'Set-Cookie': cookie(request, token, SESSION_SECONDS) });
};

// Conta a tentativa antes de conferir a senha; o acerto zera a contagem deste aparelho
const countAttempt = async (env, key, limit) => {
  const count = await env.DB.prepare(
    `INSERT INTO attempts (key, count, expires_at) VALUES (?1, 1, ?2)
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN expires_at <= ?3 THEN 1 ELSE count + 1 END,
       expires_at = CASE WHEN expires_at <= ?3 THEN ?2 ELSE expires_at END
     RETURNING count`
  ).bind(key, now() + ATTEMPT_WINDOW, now()).first('count');
  if (count > limit) throw new ApiError(429, 'Muitas tentativas. Aguarde 10 minutos e tente de novo.');
};

const login = async (request, env) => {
  if (!isConfigured(env)) throw new ApiError(503, 'O acesso online ainda não foi ativado.');
  const body = await readBody(request);
  const isAdmin = body.role === 'admin';
  const target = isAdmin ? 'admin' : `team:${String(body.teamId || '').slice(0, 80)}`;
  const typed = String((isAdmin ? body.password : body.code) || '').slice(0, 200);
  const ipKey = `${target}|${request.headers.get('CF-Connecting-IP') || 'local'}`;
  await countAttempt(env, ipKey, 10);
  await countAttempt(env, target, 200);

  let secret = env.ADMIN_PASSWORD;
  if (!isAdmin) {
    secret = await env.DB.prepare('SELECT code FROM team_codes WHERE team_id = ?').bind(String(body.teamId || '')).first('code');
    const { state } = await loadState(env, ['teams'], scopeOfTeam(body.teamId));
    if (!state.teams?.some((t) => t.id === body.teamId)) secret = null;
  }
  const guess = isAdmin ? typed : cleanCode(typed);
  if (!secret || !(await sameSecret(guess, secret))) {
    throw new ApiError(401, isAdmin ? 'Senha incorreta.' : 'Código incorreto para esta equipe.');
  }
  await env.DB.prepare('DELETE FROM attempts WHERE key = ?').bind(ipKey).run();
  return createSession(request, env, isAdmin ? 'admin' : 'team', isAdmin ? null : body.teamId, secret);
};

const logout = async (request, env) => {
  const token = sessionToken(request);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
  return json({ ok: true }, 200, { 'Set-Cookie': cookie(request, '', 0) });
};

/* ---------- Administrador ---------- */

const adminGetState = async (env, url) => {
  const known = url.searchParams.get('rev');
  const scope = url.searchParams.get('scope') || 't6';
  if (known !== null && Number(known) === (await currentRev(env, scope))) return json({ unchanged: true });
  return json(await loadState(env, null, scope));
};

const adminPutState = async (request, env) => {
  const { baseRev, changes, scope = 't6' } = await readBody(request);
  const allowed = getScope(scope).keys;
  const keys = changes && typeof changes === 'object' ? Object.keys(changes) : [];
  if (!Number.isInteger(baseRev) || keys.length === 0 || keys.some((k) => !allowed.includes(k))) throw new ApiError(400, 'Dados inválidos.');
  keys.forEach((k) => {
    const value = changes[k];
    if (LIST_KEYS.includes(k) ? !Array.isArray(value) : value === null || typeof value !== 'object') throw new ApiError(400, 'Dados inválidos.');
    if (new TextEncoder().encode(JSON.stringify(value)).length > MAX_VALUE) throw new ApiError(413, 'Dados grandes demais. Use logos menores.');
  });
  const rev = await saveState(env, baseRev, changes, scope);
  return rev === null ? json({ error: 'Outro aparelho salvou antes.' }, 409) : json({ rev });
};

const newCode = () => {
  let code = '';
  while (code.length < 6) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1));
    if (byte < 248) code += CODE_CHARS[byte % 31]; // 248 = 8 x 31, sem favorecer nenhuma letra
  }
  return code;
};

const listCodes = async (env) => {
  const { results } = await env.DB.prepare('SELECT team_id, code FROM team_codes').all();
  return json({ codes: Object.fromEntries(results.map((r) => [r.team_id, r.code])) });
};

// Com teamId troca o código da equipe (derruba quem estava logado), sorteado ou escolhido pelo
// administrador (code); sem teamId sorteia os que faltam
const createCodes = async (request, env) => {
  const { teamId, code, scope: wanted = 't6' } = await readBody(request);
  const scope = teamId ? scopeOfTeam(teamId) : wanted;
  if (!Object.hasOwn(TEAM_SCOPES, scope)) throw new ApiError(400, 'Torneio inválido.');
  const custom = code === undefined ? null : cleanCode(code);
  if (custom !== null && (!teamId || custom.length < 6 || custom.length > 12)) {
    throw new ApiError(400, 'O código precisa ter de 6 a 12 letras ou números.');
  }
  const teams = (await loadState(env, ['teams'], scope)).state.teams || [];
  const targets = teamId ? teams.filter((t) => t.id === teamId) : teams;
  if (targets.length === 0) throw new ApiError(404, 'Equipe não encontrada.');
  const sql = teamId
    ? 'INSERT INTO team_codes (team_id, code) VALUES (?, ?) ON CONFLICT (team_id) DO UPDATE SET code = excluded.code'
    : 'INSERT INTO team_codes (team_id, code) VALUES (?, ?) ON CONFLICT (team_id) DO NOTHING';
  await env.DB.batch(targets.map((t) => env.DB.prepare(sql).bind(t.id, custom || newCode())));
  return listCodes(env);
};

/* ---------- Equipe ---------- */

// Lados do jogo que são desta equipe. No futevôlei podem ser os dois (Dupla 1 x Dupla 2)
const sidesOf = (m, teamId) => [1, 2].filter((side) => entryTeamId(m[`team${side}Id`]) === teamId);

// Monta só o que a equipe pode ver. A escalação do adversário nunca sai do servidor.
const teamView = (state, teamId, scope) => {
  const { teams = [], categories = [], athletes = [], courts = [], matches = [], scheduleConfig = {} } = state;
  const me = teams.find((t) => t.id === teamId);
  if (!me) throw new ApiError(401, 'Equipe não encontrada no torneio.');

  const entrants = scope === 'fv' ? pairEntrants(teams) : teams;
  const myMatches = matches
    .filter((m) => sidesOf(m, teamId).length > 0)
    .sort(compareMatchOrder)
    .flatMap((m) => sidesOf(m, teamId).map((side) => ({ m, side })))
    .map(({ m, side }) => {
      const other = side === 1 ? 2 : 1;
      const opponent = entrants.find((t) => t.id === m[`team${other}Id`]);
      const confirmed = !!m[`lineupTeam${side}Confirmed`];
      return {
        id: m.id,
        side,
        pair: entryPair(m[`team${side}Id`]),
        single: !!m.single,
        categoryId: m.categoryId,
        category: categories.find((c) => c.id === m.categoryId)?.name || '',
        phase: m.phase,
        date: m.matchDate || null,
        time: m.startTime || null,
        court: courts.find((c) => c.id === m.courtId)?.name || null,
        status: m.status,
        opponent: { name: opponent?.name || m[`team${other}Label`] || 'A definir', color: opponent?.color || null },
        won: m.status === 'encerrada' ? m.winnerId === m[`team${side}Id`] : null,
        points: m.single ? [m.score?.[`gamesT${side}`] || 0, m.score?.[`gamesT${other}`] || 0] : null,
        series: [m.seriesScore?.[`winsT${side}`] || 0, m.seriesScore?.[`winsT${other}`] || 0],
        games: (m.games || []).map((g) => ({
          order: g.order,
          status: g.status,
          score: [g.score?.[`gamesT${side}`] || 0, g.score?.[`gamesT${other}`] || 0]
        })),
        lineupOpen: isLineupOpen(m) ? getLineupPhase(m) : null,
        lineupConfirmed: confirmed,
        // Futevôlei: dupla fixa, sempre a cadastrada (jogo encerrado guarda quem jogou)
        lineup: m.single
          ? [m.status === 'encerrada' ? m[`team${side}Players`] : pairNames(athletes, m[`team${side}Id`], m.categoryId) || null]
          : [1, 2, 3].map((n) => {
          const pair = m[`lineupGame${n}`]?.[`t${side}Players`];
          return confirmed && pair && !/a definir/i.test(pair) ? pair : null;
        })
      };
    });

  const standings = categories.flatMap((cat) => {
    const groups = [
      ...new Set(
        matches.filter((m) => m.categoryId === cat.id && m.stage === 'grupo' && sidesOf(m, teamId).length > 0).map((m) => m.groupName)
      )
    ];
    return groups.map((group) => ({
      categoryId: cat.id,
      category: cat.name,
      group,
      rows: calcGroupStandings(matches, entrants, cat.id, group).map((r) => ({
        name: r.team.name,
        color: r.team.color,
        mine: entryTeamId(r.team.id) === teamId,
        played: r.matchesPlayed,
        wins: r.wins,
        losses: r.losses,
        diff: r.gameDiff,
        points: r.points
      }))
    }));
  });

  return {
    scope,
    tournamentName: scheduleConfig.tournamentName?.trim() || DEFAULT_TOURNAMENT_NAME,
    team: { id: me.id, name: me.name, color: me.color, logoText: me.logoText, logoUrl: me.logoUrl },
    athletes: athletes.filter((a) => a.teamId === teamId).map((a) => ({ name: a.name, categoryId: a.categoryId })),
    matches: myMatches,
    standings
  };
};

const teamOverview = async (env, url, teamId) => {
  const known = url.searchParams.get('rev');
  const scope = scopeOfTeam(teamId);
  if (known !== null && Number(known) === (await currentRev(env, scope))) return json({ unchanged: true });
  const { rev, state } = await loadState(env, null, scope);
  return json({ rev, ...teamView(state, teamId, scope) });
};

const splitPair = (str) => {
  const [p1 = '', p2 = ''] = (str || '').split('&').map((s) => s.trim());
  return { p1, p2 };
};

const submitLineup = async (request, env, teamId) => {
  const { matchId, phase, pairs } = await readBody(request);
  const scope = scopeOfTeam(teamId);
  const size = phase === 'g12' ? 2 : 1;
  const validShape =
    Array.isArray(pairs) && pairs.length === size && pairs.every((p) => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === 'string'));
  if (!['g12', 'g3'].includes(phase) || !validShape) throw new ApiError(400, 'Escalação inválida.');

  // Se o administrador salvar no mesmo instante, lê de novo e repete toda a conferência
  for (let attempt = 0; attempt < 5; attempt++) {
    const { rev, state } = await loadState(env, ['matches', 'athletes'], scope);
    const match = (state.matches || []).find((m) => m.id === matchId);
    const [side] = match ? sidesOf(match, teamId) : [];
    if (!side) throw new ApiError(404, 'Jogo não encontrado.');
    if (!isLineupOpen(match) || getLineupPhase(match) !== phase) throw new ApiError(403, 'A escalação deste jogo está encerrada.');

    checkSeriesLineup(state, match, side, teamId, phase, pairs);

    const updated = applyTeamLineup(match, side, phase, pairs.map((p) => p.join(' & ')));
    const newRev = await saveState(env, rev, { matches: state.matches.map((m) => (m.id === matchId ? updated : m)) }, scope);
    if (newRev !== null) return teamOverview(env, new URL('https://x/'), teamId);
  }
  throw new ApiError(409, 'O servidor está ocupado. Tente enviar de novo.');
};

// Regras do torneio de 6 atletas: revezamento entre os jogos da melhor de 3
const checkSeriesLineup = (state, match, side, teamId, phase, pairs) => {
  const roster = (state.athletes || []).filter((a) => a.teamId === teamId && a.categoryId === match.categoryId);
  if (pairs.flat().some((n) => !roster.some((a) => a.name === n))) throw new ApiError(400, 'Escolha atletas inscritos nesta categoria.');

  const chosen = pairs.map(([p1, p2]) => ({ p1, p2 }));
  const saved = (n) => splitPair(match[`lineupGame${n}`]?.[`t${side}Players`]);
  const check = validateTeamLineup({
    allTeamAthletes: roster,
    g1: phase === 'g3' ? saved(1) : chosen[0],
    g2: phase === 'g3' ? saved(2) : chosen[1],
    g3: phase === 'g3' ? chosen[0] : undefined,
    isGame3Active: phase === 'g3'
  });
  if (!check.isValid) throw new ApiError(400, check.errors[0]);
};

/* ---------- Conexão ao vivo ---------- */

const openLive = async (request, env) => {
  if (!(await getSession(request, env))) throw new ApiError(401, 'Entre novamente para continuar.');
  const url = new URL('/api/live', request.url);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.searchParams.set('ticket', await liveRoom(env).createTicket());
  return json({ url: url.href });
};

/* ---------- Rotas ---------- */

const handle = async (request, env) => {
  const url = new URL(request.url);
  const route = `${request.method} ${url.pathname}`;

  if (route === 'GET /api/status') return json({ configured: isConfigured(env), ...(await getSession(request, env)) });
  if (route === 'POST /api/login') return login(request, env);
  if (route === 'POST /api/logout') return logout(request, env);
  if (route === 'POST /api/live') return openLive(request, env);
  if (route === 'GET /api/live') {
    if (request.headers.get('Upgrade') !== 'websocket') throw new ApiError(426, 'Conexão inválida.');
    return liveRoom(env).fetch(request);
  }
  if (route === 'GET /api/teams') {
    // Lista pública da tela de login: só o nome, a cor e o torneio
    if (!isConfigured(env)) return json({ teams: [] });
    // No futevôlei não há escalação nem tela de códigos: só aparece quem já tem um código
    const { results } = await env.DB.prepare('SELECT team_id FROM team_codes').all();
    const canLogin = (scope, id) => scope !== 'fv' || results.some((r) => r.team_id === id);
    const lists = await Promise.all(
      Object.entries(TEAM_SCOPES).map(async ([scope, tournament]) =>
        ((await loadState(env, ['teams'], scope)).state.teams || [])
          .filter((t) => canLogin(scope, t.id))
          .map(({ id, name, color, logoText }) => ({ id, name, color, logoText, tournament }))
      )
    );
    return json({ teams: lists.flat() });
  }

  if (url.pathname.startsWith('/api/admin/')) {
    await requireRole(request, env, 'admin');
    if (route === 'GET /api/admin/state') return adminGetState(env, url);
    if (route === 'PUT /api/admin/state') return adminPutState(request, env);
    if (route === 'GET /api/admin/codes') return listCodes(env);
    if (route === 'POST /api/admin/codes') return createCodes(request, env);
  }

  if (url.pathname.startsWith('/api/team/')) {
    const { teamId } = await requireRole(request, env, 'team');
    if (route === 'GET /api/team/overview') return teamOverview(env, url, teamId);
    if (route === 'POST /api/team/lineup') return submitLineup(request, env, teamId);
  }

  throw new ApiError(404, 'Endereço não encontrado.');
};

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (err) {
      if (err instanceof ApiError) return json({ error: err.message, ...err.extra }, err.status);
      console.error(err);
      return json({ error: 'Erro no servidor. Tente de novo.' }, 500);
    }
  }
};
