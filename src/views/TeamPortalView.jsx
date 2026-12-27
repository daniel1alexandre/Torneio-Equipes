import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, Calendar, CheckCircle2, ClipboardList, LogOut, MapPin, Send, WifiOff } from 'lucide-react';
import { api } from '../online/api';
import { useOnline } from '../online/OnlineContext';
import { getAutoLineupGame3, validateTeamLineup } from '../utils/lineupRules6';
import { validatePair } from '../utils/futevolei';
import { formatMatchDate } from '../utils/scheduler6';

// Conferência periódica: rara com a conexão ao vivo, frequente sem ela
const POLL_LIVE = 60000;
const POLL_INTERVAL = 10000;

const STATUS = {
  em_andamento: { label: 'Ao vivo', className: 'is-live' },
  encerrada: { label: 'Encerrado', className: 'is-done' }
};

const splitPair = (pair) => {
  const [a = '', b = ''] = (pair || '').split('&').map((s) => s.trim());
  return [a, b];
};

const whenText = (m) => [formatMatchDate(m.date), m.time].filter(Boolean).join(' • ') || 'Horário a definir';

// No futevôlei mostra qual dupla da equipe joga
const titleOf = (m) => (m.pair ? `Dupla ${m.pair} x ${m.opponent.name}` : `x ${m.opponent.name}`);

const MatchCard = ({ match, onLineup }) => {
  const status = STATUS[match.status] || { label: 'Agendado', className: '' };
  const played = match.games.filter((g) => g.status === 'encerrada' || g.status === 'em_andamento');
  return (
    <article className={`portal-card ${status.className}`}>
      <div className="portal-row">
        <strong className="portal-cat">{match.category}</strong>
        <span className={`portal-status ${status.className}`}>
          {match.won === null ? status.label : match.won ? 'Vitória' : 'Derrota'}
        </span>
      </div>
      <h3>{titleOf(match)}</h3>
      <p className="portal-meta">{match.phase}</p>
      <p className="portal-meta">
        <Calendar size={14} /> {whenText(match)}
      </p>
      <p className="portal-meta">
        <MapPin size={14} /> {match.court || 'Quadra a definir'}
      </p>
      {match.points && match.status !== 'agendada' && match.status !== 'pendente' && (
        <div className="portal-score">
          <strong>
            {match.points[0]} x {match.points[1]}
          </strong>
        </div>
      )}
      {played.length > 0 && (
        <div className="portal-score">
          <strong>
            {match.series[0]} x {match.series[1]}
          </strong>
          {played.map((g) => (
            <span key={g.order}>
              {g.order}º: {g.score[0]}x{g.score[1]}
            </span>
          ))}
        </div>
      )}
      {match.lineup.some(Boolean) && (
        <ul className="portal-lineup">
          {match.lineup.map((pair, i) => pair && <li key={i}>{match.single ? 'Dupla' : `${i + 1}º jogo`}: {pair}</li>)}
        </ul>
      )}
      {match.lineupOpen && (
        <button type="button" className="btn btn-primary portal-wide" onClick={onLineup}>
          <ClipboardList size={16} />
          <span>Fazer escalação</span>
        </button>
      )}
    </article>
  );
};

const LineupForm = ({ match, athletes, onSubmit }) => {
  const isDecider = match.lineupOpen === 'g3';
  const isSingle = match.lineupOpen === 'g1';
  const saved = match.lineup.map(splitPair);
  const [pairs, setPairs] = useState(() => {
    // Futevôlei: já vem com a escalação enviada ou com os titulares da dupla
    if (isSingle) return [match.lineupConfirmed ? saved[0] : [match.options[0] || '', match.options[1] || '']];
    if (!isDecider) return [saved[0], saved[1]];
    if (saved[2][0]) return [saved[2]];
    const auto = getAutoLineupGame3(athletes, { p1: saved[0][0], p2: saved[0][1] }, { p1: saved[1][0], p2: saved[1][1] });
    return [[auto.p1, auto.p2]];
  });
  const [feedback, setFeedback] = useState(null);
  const [sending, setSending] = useState(false);
  const alreadySent = isDecider ? !!match.lineup[2] : match.lineupConfirmed;

  const change = (game, slot, name) => {
    setFeedback(null);
    setPairs((prev) => prev.map((p, i) => (i === game ? p.map((n, j) => (j === slot ? name : n)) : p)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const asGame = ([p1, p2]) => ({ p1, p2 });
    const pairError = isSingle && validatePair(pairs[0], match.options);
    if (pairError) {
      setFeedback({ ok: false, text: pairError });
      return;
    }
    const check = isSingle ? { isValid: true } : validateTeamLineup({
      allTeamAthletes: athletes,
      g1: asGame(isDecider ? saved[0] : pairs[0]),
      g2: asGame(isDecider ? saved[1] : pairs[1]),
      g3: isDecider ? asGame(pairs[0]) : undefined,
      isGame3Active: isDecider
    });
    if (!check.isValid) {
      setFeedback({ ok: false, text: check.errors[0] });
      return;
    }
    setSending(true);
    try {
      await onSubmit({ matchId: match.id, side: match.side, phase: match.lineupOpen, pairs });
      setFeedback({ ok: true, text: 'Escalação enviada! Você pode mudar até a organização encerrar.' });
    } catch (err) {
      setFeedback({ ok: false, text: err.message });
    }
    setSending(false);
  };

  return (
    <form className="portal-card is-open" onSubmit={handleSubmit}>
      <div className="portal-row">
        <strong className="portal-cat">{match.category}</strong>
        {alreadySent && (
          <span className="portal-status is-sent">
            <CheckCircle2 size={13} /> Enviada
          </span>
        )}
      </div>
      <h3>{titleOf(match)}</h3>
      <p className="portal-meta">
        <Calendar size={14} /> {whenText(match)} • {match.court || 'Quadra a definir'}
      </p>
      {pairs.map((pair, game) => {
        const title = isSingle ? `Dupla ${match.pair}` : isDecider ? '3º jogo (desempate)' : `${game + 1}º jogo`;
        return (
          <fieldset key={title}>
            <legend>{title}</legend>
            {pair.map((name, slot) => (
              <select key={slot} required className="form-control" aria-label={`${title}, atleta ${slot + 1}`} value={name} onChange={(e) => change(game, slot, e.target.value)}>
                <option value="">Atleta {slot + 1}</option>
                {athletes.map((a, i) => (
                  <option key={i} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            ))}
          </fieldset>
        );
      })}
      {athletes.length < 2 && <p className="entry-error">Faltam atletas inscritos nesta categoria. Fale com a organização.</p>}
      {feedback && (
        <p role="status" className={feedback.ok ? 'portal-ok' : 'entry-error'}>
          {feedback.text}
        </p>
      )}
      <button type="submit" className="btn btn-primary portal-wide" disabled={sending}>
        <Send size={16} />
        <span>{sending ? 'Enviando...' : alreadySent ? 'Enviar alteração' : 'Enviar escalação'}</span>
      </button>
    </form>
  );
};

const StandingsTable = ({ table }) => (
  <article className="portal-card">
    <div className="portal-row">
      <strong className="portal-cat">{table.category}</strong>
      <span className="portal-status">{table.group}</span>
    </div>
    <table className="portal-table">
      <thead>
        <tr>
          <th>{table.rows.some((r) => r.name.includes(' • Dupla ')) ? 'Dupla' : 'Equipe'}</th>
          <th title="Jogos">J</th>
          <th title="Vitórias">V</th>
          <th title="Derrotas">D</th>
          <th title="Saldo">SG</th>
          <th title="Pontos">Pts</th>
        </tr>
      </thead>
      <tbody>
        {table.rows.map((r, i) => (
          <tr key={r.name} className={r.mine ? 'is-mine' : ''}>
            <td>
              {i + 1}º {r.name}
            </td>
            <td>{r.played}</td>
            <td>{r.wins}</td>
            <td>{r.losses}</td>
            <td>{r.diff}</td>
            <td>
              <strong>{r.points}</strong>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </article>
);

/** Tela da equipe no celular: jogos, classificação e escalação (quando liberada). */
export const TeamPortalView = () => {
  const { logout, sessionExpired, connected, onLive } = useOnline();
  const [data, setData] = useState(null);
  const [offline, setOffline] = useState(false);
  const [tab, setTab] = useState('jogos');
  const [categoryId, setCategoryId] = useState('all');
  const rev = useRef(null);
  const scope = useRef(null); // torneio desta equipe

  const receive = useCallback((next) => {
    if (rev.current !== null && next.rev < rev.current) return; // resposta antiga chegou depois da nova
    rev.current = next.rev;
    scope.current = next.scope;
    setData(next);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const next = await api(`team/overview${rev.current === null ? '' : `?rev=${rev.current}`}`);
      if (!next.unchanged) receive(next);
      setOffline(false);
    } catch (err) {
      if (err.status === 401) sessionExpired();
      else setOffline(true);
    }
  }, [receive, sessionExpired]);

  useEffect(() => {
    refresh();
    return onLive((message) => {
      if (message.scope && ((scope.current && message.scope !== scope.current) || message.rev === rev.current)) return;
      refresh();
    });
  }, [refresh, onLive]);

  useEffect(() => {
    const tick = () => document.visibilityState === 'visible' && refresh();
    const timer = setInterval(tick, connected ? POLL_LIVE : POLL_INTERVAL);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [refresh, connected]);

  const submitLineup = async (body) => {
    try {
      receive(await api('team/lineup', { method: 'POST', body }));
    } catch (err) {
      if (err.status === 401) sessionExpired();
      if (err.status === 403) refresh(); // encerrou enquanto a pessoa escolhia
      throw err;
    }
  };

  const handleLogout = () => logout().catch((err) => window.alert(err.message));

  if (!data) {
    return <main className="entry-shell">{offline ? 'Sem conexão. Tentando de novo...' : 'Carregando...'}</main>;
  }

  const { team, matches, standings } = data;
  const open = matches.filter((m) => m.lineupOpen);
  const pendingCount = open.filter((m) => (m.lineupOpen === 'g3' ? !m.lineup[2] : !m.lineupConfirmed)).length;
  const inCategory = (item) => categoryId === 'all' || item.categoryId === categoryId;
  const categories = [...new Map(matches.map((m) => [m.categoryId, m.category])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const upcoming = matches.filter((m) => m.status !== 'encerrada' && inCategory(m));
  const finished = matches.filter((m) => m.status === 'encerrada' && inCategory(m));

  const tabs = [
    { id: 'jogos', label: 'Jogos', icon: Calendar },
    { id: 'classificacao', label: 'Classificação', icon: Award },
    { id: 'escalacao', label: 'Escalação', icon: ClipboardList, badge: pendingCount }
  ];

  return (
    <div className="portal">
      <header className="portal-header">
        <div className="portal-avatar" style={{ background: team.color || '#028090' }}>
          {team.logoUrl ? <img src={team.logoUrl} alt="" /> : team.logoText || '🛡️'}
        </div>
        <div className="portal-title">
          <h1>{team.name}</h1>
          <p>{data.tournamentName}</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
          <LogOut size={14} />
          <span>Sair</span>
        </button>
      </header>

      {offline && (
        <p className="portal-offline">
          <WifiOff size={14} /> Sem conexão. As informações podem estar desatualizadas.
        </p>
      )}

      <main className="portal-content">
        {tab !== 'escalacao' && categories.length > 1 && (
          <select className="form-control" aria-label="Filtrar por categoria" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="all">Todas as categorias</option>
            {categories.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        )}

        {tab === 'jogos' && (
          <>
            {upcoming.length + finished.length === 0 && <p className="portal-empty">Os jogos ainda não foram definidos.</p>}
            {upcoming.map((m) => (
              <MatchCard key={`${m.id}-${m.side}`} match={m} onLineup={() => setTab('escalacao')} />
            ))}
            {finished.length > 0 && <h2>Encerrados</h2>}
            {finished.map((m) => (
              <MatchCard key={`${m.id}-${m.side}`} match={m} />
            ))}
          </>
        )}

        {tab === 'classificacao' && (
          <>
            {standings.filter(inCategory).length === 0 && <p className="portal-empty">A classificação aparece quando os grupos forem definidos.</p>}
            {standings.filter(inCategory).map((t) => (
              <StandingsTable key={t.categoryId + t.group} table={t} />
            ))}
          </>
        )}

        {tab === 'escalacao' && (
          <>
            {open.length === 0 && <p className="portal-empty">Nenhuma escalação liberada agora. Quando a organização liberar, ela aparece aqui.</p>}
            {open.map((m) => (
              <LineupForm key={`${m.id}-${m.side}-${m.lineupOpen}`} match={m} athletes={m.options ? m.options.map((name) => ({ name })) : data.athletes.filter((a) => a.categoryId === m.categoryId)} onSubmit={submitLineup} />
            ))}
          </>
        )}
      </main>

      <nav className="portal-nav">
        {tabs.map(({ id, label, icon: Icon, badge }) => (
          <button key={id} type="button" className={tab === id ? 'active' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <Icon size={20} />
            <span>{label}</span>
            {badge > 0 && <b aria-label={`${badge} pendentes`}>{badge}</b>}
          </button>
        ))}
      </nav>
    </div>
  );
};
