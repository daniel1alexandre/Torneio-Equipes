import React, { useEffect, useState } from 'react';
import { Check, Copy, KeyRound, Lock, Pencil, RefreshCw, Unlock, UserCheck } from 'lucide-react';
import { api } from '../../online/api';
import { useOnline } from '../../online/OnlineContext';
import { useTournament } from '../../context/TournamentContext';
import { TeamLogo } from '../../components/TeamLogo';
import { TeamLineupName } from '../../components/tournament6/TeamLineupName';
import { getLineupPhase, isLineupOpen } from '../../utils/lineupRules6';
import { compareMatchOrder, formatMatchDate } from '../../utils/scheduler6';

const PHASE_LABEL = { g12: '1º e 2º jogo', g3: '3º jogo (desempate)', g1: 'Dupla do jogo' };

/** Códigos de acesso das equipes. */
const TeamCodes = () => {
  const { teams, sync, sport } = useTournament();
  const { connected } = useOnline();
  const [codes, setCodes] = useState({});
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(null); // { teamId, code } enquanto o administrador digita um código
  const missing = teams.some((t) => !codes[t.id]);

  useEffect(() => {
    api('admin/codes')
      .then((data) => {
        setCodes(data.codes);
        setMessage('');
      })
      .catch((err) => setMessage(err.message));
  }, [connected]); // ao reconectar, busca de novo

  // Sem equipe: sorteia os que faltam. Com equipe: usa o código digitado ou sorteia um novo
  const create = async (team, code) => {
    if (team && codes[team.id] && !window.confirm(`Trocar o código de ${team.name}?\n\nO código atual deixa de funcionar e quem já entrou precisa entrar de novo.`)) return;
    try {
      setCodes((await api('admin/codes', { method: 'POST', body: team ? { teamId: team.id, code } : { scope: sport.id } })).codes);
      setEditing(null);
      setMessage(team ? `Código de ${team.name} salvo.` : '');
    } catch (err) {
      setMessage(err.message);
    }
  };

  const copyInvite = async (team) => {
    const link = `${window.location.origin}/?equipe=${encodeURIComponent(team.id)}`;
    await navigator.clipboard.writeText(`Acesso da equipe ${team.name}\n${link}\nCódigo: ${codes[team.id]}`);
    setMessage(`Convite de ${team.name} copiado. É só colar no WhatsApp do capitão.`);
  };

  return (
    <section className="glass-card" style={{ marginBottom: '1.5rem' }}>
      <div className="control-head">
        <h3>
          <KeyRound size={18} color="#ffb703" /> Códigos de acesso das equipes
        </h3>
        {missing && teams.length > 0 && (
          <button type="button" className="btn btn-primary btn-sm" disabled={sync.status !== 'saved'} onClick={() => create()}>
            Sortear códigos que faltam
          </button>
        )}
      </div>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.9rem' }}>
        Sorteie um código ou crie o seu com 6 a 12 letras e números. Evite o nome da equipe: fica fácil de adivinhar.
      </p>
      <div className="codes-grid">
        {teams.map((team) => (
          <div key={team.id} className="code-item">
            <strong>
              <span className="code-logo">
                <TeamLogo team={team} size={24} />
              </span>
              {team.name}
            </strong>
            {editing?.teamId === team.id ? (
              <form
                className="code-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  create(team, editing.code);
                }}
              >
                <input
                  autoFocus
                  required
                  className="form-control"
                  aria-label={`Novo código de ${team.name}`}
                  placeholder="Ex.: AREIA27"
                  minLength={6}
                  maxLength={12}
                  value={editing.code}
                  onChange={(e) => setEditing({ teamId: team.id, code: e.target.value.toUpperCase() })}
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  <Check size={13} />
                  <span>Salvar</span>
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(null)}>
                  Cancelar
                </button>
              </form>
            ) : (
              <>
                <code>{codes[team.id] || '------'}</code>
                {codes[team.id] && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => copyInvite(team)}>
                    <Copy size={13} />
                    <span>Copiar convite</span>
                  </button>
                )}
                <button type="button" className="btn btn-secondary btn-sm" disabled={sync.status !== 'saved'} onClick={() => setEditing({ teamId: team.id, code: '' })}>
                  <Pencil size={13} />
                  <span>Criar código</span>
                </button>
                <button type="button" className="btn btn-secondary btn-sm" disabled={sync.status !== 'saved'} onClick={() => create(team)}>
                  <RefreshCw size={13} />
                  <span>Sortear</span>
                </button>
              </>
            )}
          </div>
        ))}
      </div>
      {message && <p role="status" style={{ marginTop: '0.75rem', color: 'var(--accent-amber)', fontSize: '0.85rem' }}>{message}</p>}
    </section>
  );
};

/** Administrador: libera e encerra as escalações por jogo ou por categoria inteira. */
export const LineupControlView = () => {
  const { categories, matches, courts, setLineupWindow, setCoachLineupMatch } = useTournament();
  const [categoryId, setCategoryId] = useState('all');

  const visible = categories
    .filter((c) => categoryId === 'all' || c.id === categoryId)
    .map((cat) => ({ cat, list: matches.filter((m) => m.categoryId === cat.id && getLineupPhase(m)).sort(compareMatchOrder) }))
    .filter(({ list }) => list.length > 0);
  const openCount = matches.filter(isLineupOpen).length;

  const bulk = (list, open) => setLineupWindow(list.map((m) => m.id), open);

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-header-info">
          <h2>
            <UserCheck size={28} color="#06b6d4" />
            <span>Acesso & Escalações</span>
          </h2>
          <p>Libere para as equipes escalarem pelo celular e encerre quando quiser. Depois de encerrar, só você pode mudar.</p>
        </div>
      </div>

      <TeamCodes />

      <div className="control-head" style={{ marginBottom: '1rem' }}>
        <select className="form-control" style={{ width: 'auto' }} aria-label="Filtrar por categoria" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="all">Todas as categorias</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <span style={{ color: openCount > 0 ? '#2dd4bf' : 'var(--text-muted)', fontWeight: 700 }}>
          {openCount} {openCount === 1 ? 'escalação liberada' : 'escalações liberadas'}
        </span>
        {openCount > 0 && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => bulk(matches.filter(isLineupOpen), false)}>
            <Lock size={14} />
            <span>Encerrar todas</span>
          </button>
        )}
      </div>

      {visible.length === 0 && (
        <p className="glass-card" style={{ color: 'var(--text-secondary)' }}>
          Nenhum jogo para escalar agora. Os jogos aparecem aqui depois de gerar os grupos no Chaveamento, e saem quando começam.
        </p>
      )}

      {visible.map(({ cat, list }) => (
        <section key={cat.id} className="glass-card" style={{ marginBottom: '1.25rem' }}>
          <div className="control-head">
            <h3>{cat.name}</h3>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => bulk(list, true)}>
                <Unlock size={14} />
                <span>Liberar categoria</span>
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => bulk(list, false)}>
                <Lock size={14} />
                <span>Encerrar categoria</span>
              </button>
            </div>
          </div>
          {list.map((m) => {
            const open = isLineupOpen(m);
            return (
              <div key={m.id} className="control-match">
                <div style={{ flex: 1, minWidth: '230px' }}>
                  <strong>
                    <TeamLineupName match={m} side={1} /> x <TeamLineupName match={m} side={2} />
                  </strong>
                  <small>
                    {[formatMatchDate(m.matchDate), m.startTime, courts.find((c) => c.id === m.courtId)?.name, PHASE_LABEL[getLineupPhase(m)]].filter(Boolean).join(' • ')}
                  </small>
                </div>
                <span className={`portal-status ${open ? 'is-sent' : ''}`}>{open ? 'Liberada' : 'Fechada'}</span>
                <button type="button" className={`btn btn-sm ${open ? 'btn-secondary' : 'btn-primary'}`} onClick={() => setLineupWindow([m.id], !open)}>
                  {open ? <Lock size={14} /> : <Unlock size={14} />}
                  <span>{open ? 'Encerrar' : 'Liberar'}</span>
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCoachLineupMatch(m)}>
                  <UserCheck size={14} />
                  <span>Escalar eu mesmo</span>
                </button>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
};
