import React from 'react';
import { Cloud, CloudOff, CloudUpload, LogOut } from 'lucide-react';
import { useOnline } from '../online/OnlineContext';
import { useTournament } from '../context/TournamentContext';

const LABELS = {
  connecting: ['Conectando...', CloudUpload],
  empty: ['Aguardando envio', CloudUpload],
  saving: ['Salvando...', CloudUpload],
  saved: ['Salvo online', Cloud],
  offline: ['Sem conexão', CloudOff],
  error: ['Não salvou', CloudOff]
};

/** Situação da gravação online e botão de sair (só para o administrador conectado). */
export const OnlineStatus = () => {
  const { mode, logout } = useOnline();
  const { sync } = useTournament();
  if (mode !== 'admin') return null;
  const [label, Icon] = LABELS[sync.status];
  const failed = sync.status === 'offline' || sync.status === 'error';
  const title = failed ? `${sync.message} Suas mudanças ficam neste aparelho e são enviadas quando voltar.` : 'Dados do torneio de 6 atletas';

  const handleLogout = () => {
    if (sync.status !== 'saved' && !window.confirm('Ainda há mudanças que não foram enviadas. Sair mesmo assim?')) return;
    logout().catch((err) => window.alert(err.message));
  };

  return (
    <>
      <span role="status" className="online-status" title={title} style={{ color: failed ? '#ffb703' : '#d5fff8' }}>
        <Icon size={14} /> {label}
      </span>
      <button type="button" className="btn-topbar" onClick={handleLogout}>
        <LogOut size={14} />
        <span>Sair</span>
      </button>
    </>
  );
};

/** Primeiro acesso: o servidor está vazio e o administrador escolhe enviar os dados deste aparelho. */
export const FirstUpload = () => {
  const { sync, teams, athletes, matches } = useTournament();
  if (sync.status !== 'empty') return null;
  return (
    <div className="modal-overlay">
      <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="first-upload-title">
        <div className="modal-header">
          <h3 id="first-upload-title">Enviar o torneio para o sistema online</h3>
        </div>
        <div className="modal-body">
          <p>
            O sistema online ainda está vazio. Este aparelho tem <strong>{teams.length} equipes</strong>, <strong>{athletes.length} atletas</strong> e{' '}
            <strong>{matches.length} jogos</strong>.
          </p>
          <p style={{ marginTop: '0.75rem', color: 'var(--text-secondary)' }}>
            Se o torneio certo está em outro aparelho ou navegador, feche esta página e entre como administrador por lá.
          </p>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={sync.uploadLocalData}>
            <CloudUpload size={16} />
            <span>Enviar os dados deste aparelho</span>
          </button>
        </div>
      </div>
    </div>
  );
};
