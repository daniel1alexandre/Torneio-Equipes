import React, { useEffect, useState } from 'react';
import { LogIn, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { api } from '../online/api';
import { useOnline } from '../online/OnlineContext';

/** Moldura das telas antes de entrar (logo + cartão). */
export const EntryShell = ({ children }) => (
  <main className="entry-shell">
    <img src="/db-logo.jpg" alt="DB Eventos" className="entry-logo" />
    <h1>DB Eventos</h1>
    <p className="entry-sub">Torneio de Equipes • Beach Tennis, Padel & Futevôlei</p>
    {children}
  </main>
);

export const OfflineView = () => {
  const { retry } = useOnline();
  return (
    <EntryShell>
      <div className="glass-card entry-card" style={{ textAlign: 'center' }}>
        <p>Não foi possível falar com o servidor. Confira a internet e tente de novo.</p>
        <button type="button" className="btn btn-primary entry-submit" onClick={retry}>
          <RefreshCw size={16} />
          <span>Tentar de novo</span>
        </button>
      </div>
    </EntryShell>
  );
};

export const LoginView = () => {
  const { login } = useOnline();
  const linkedTeam = new URLSearchParams(window.location.search).get('equipe') || '';
  const [role, setRole] = useState('team');
  const [teams, setTeams] = useState([]);
  const [teamId, setTeamId] = useState(linkedTeam);
  const [secret, setSecret] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api('teams')
      .then((data) => setTeams(data.teams))
      .catch((err) => setError(err.message));
  }, []);

  const changeRole = (next) => {
    setRole(next);
    setSecret('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await login(role === 'admin' ? { role, password: secret } : { role, teamId, code: secret });
    } catch (err) {
      setError(err.message);
      setSending(false);
    }
  };

  const isTeam = role === 'team';
  return (
    <EntryShell>
      <form className="glass-card entry-card" onSubmit={handleSubmit}>
        <div className="entry-roles">
          <button type="button" aria-pressed={isTeam} className={`btn ${isTeam ? 'btn-primary' : 'btn-secondary'}`} onClick={() => changeRole('team')}>
            <Users size={16} />
            <span>Equipe</span>
          </button>
          <button type="button" aria-pressed={!isTeam} className={`btn ${isTeam ? 'btn-secondary' : 'btn-primary'}`} onClick={() => changeRole('admin')}>
            <ShieldCheck size={16} />
            <span>Administrador</span>
          </button>
        </div>

        {isTeam && (
          <div className="form-group">
            <label htmlFor="login-team">Sua equipe</label>
            <select id="login-team" required className="form-control" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
              <option value="">Escolha a equipe</option>
              {[...new Set(teams.map((t) => t.tournament))].map((tournament) => (
                <optgroup key={tournament} label={tournament}>
                  {teams
                    .filter((t) => t.tournament === tournament)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="login-secret">{isTeam ? 'Código da equipe' : 'Senha do administrador'}</label>
          <input
            key={role}
            id="login-secret"
            required
            className={`form-control ${isTeam ? 'code-input' : ''}`}
            type={isTeam ? 'text' : 'password'}
            autoComplete={isTeam ? 'one-time-code' : 'current-password'}
            autoCapitalize={isTeam ? 'characters' : 'none'}
            maxLength={isTeam ? 12 : 200}
            placeholder={isTeam ? 'Ex.: K7M2QX' : ''}
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
          />
        </div>

        {error && <p role="alert" className="entry-error">{error}</p>}

        <button type="submit" className="btn btn-primary entry-submit" disabled={sending}>
          <LogIn size={16} />
          <span>{sending ? 'Entrando...' : 'Entrar'}</span>
        </button>
        {isTeam && <small className="entry-hint">O código é enviado pela organização do torneio.</small>}
      </form>
    </EntryShell>
  );
};
