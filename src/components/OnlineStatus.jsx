import React from 'react';
import { Cloud, CloudOff, CloudUpload, LogOut, Smartphone } from 'lucide-react';
import { useOnline } from '../online/OnlineContext';
import { useTournament } from '../context/TournamentContext';
import { useTournament4 } from '../context/Tournament4Context';

const LABELS = {
  connecting: ['Conectando...', CloudUpload],
  empty: ['Aguardando envio', CloudUpload],
  saving: ['Salvando...', CloudUpload],
  saved: ['Salvo online', Cloud],
  offline: ['Sem conexão', CloudOff],
  error: ['Não salvou', CloudOff]
};

/** Situação da gravação online e botão de sair (só para o administrador conectado). */
export const OnlineStatus = ({ tournamentMode }) => {
  const { mode, logout, connected, devices } = useOnline();
  const { sync: sync6 } = useTournament();
  const { sync: sync4 } = useTournament4();
  if (mode !== 'admin') return null;
  const sync = tournamentMode === 'tournament4' ? sync4 : sync6;
  const isPending = ({ status }) => status !== 'saved' && status !== 'empty';
  const [label, Icon] = LABELS[sync.status];
  const failed = sync.status === 'offline' || sync.status === 'error';
  const title = failed ? `${sync.message} Suas mudanças ficam neste aparelho e são enviadas quando voltar.` : connected
      ? `Atualização na hora. Aparelhos conectados agora: ${devices}`
      : 'Reconectando. Enquanto isso, os dados são conferidos a cada poucos segundos.';

  const handleLogout = () => {
    if ((isPending(sync6) || isPending(sync4)) && !window.confirm('Ainda há mudanças que não foram enviadas. Sair mesmo assim?')) return;
    logout().catch((err) => window.alert(err.message));
  };

  return (
    <>
      <span role="status" className="online-status" title={title} style={{ color: failed ? '#ffb703' : '#d5fff8' }}>
        <Icon size={14} /> {label}
        {connected && !failed && devices > 1 && (
          <>
            <Smartphone size={14} aria-label="Aparelhos conectados:" /> {devices}
          </>
        )}
      </span>
      <button type="button" className="btn-topbar" onClick={handleLogout}>
        <LogOut size={14} />
        <span>Sair</span>
      </button>
    </>
  );
};

/** Primeiro acesso: o servidor está vazio e o administrador escolhe enviar os dados deste aparelho. */
export const FirstUpload = ({ tournamentMode, onCancel }) => {
  const t6 = useTournament();
  const t4 = useTournament4();
  const is4 = tournamentMode === 'tournament4';
  const { sync, teams } = is4 ? t4 : t6;
  // Cada torneio pergunta só quando é aberto
  if (tournamentMode === 'home' || sync.status !== 'empty') return null;
  const athleteCount = is4 ? teams.length * 4 : t6.athletes.length;
  const gameCount = is4 ? t4.ties.length : t6.matches.length;
  return (
    <div className="modal-overlay">
      <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="first-upload-title">
        <div className="modal-header">
          <h3 id="first-upload-title">Enviar o torneio de {is4 ? 4 : 6} atletas para o sistema online</h3>
        </div>
        <div className="modal-body">
          <p>
            O sistema online ainda não tem este torneio. Este aparelho tem <strong>{teams.length} equipes</strong>, <strong>{athleteCount} atletas</strong> e{' '}
            <strong>{gameCount} {is4 ? 'confrontos' : 'jogos'}</strong>.
          </p>
          <p style={{ marginTop: '0.75rem', color: 'var(--text-secondary)' }}>
            Se o torneio certo está em outro aparelho ou navegador, volte ao início e entre como administrador por lá.
          </p>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Voltar ao início
          </button>
          <button type="button" className="btn btn-primary" onClick={sync.uploadLocalData}>
            <CloudUpload size={16} />
            <span>Enviar os dados deste aparelho</span>
          </button>
        </div>
      </div>
    </div>
  );
};
