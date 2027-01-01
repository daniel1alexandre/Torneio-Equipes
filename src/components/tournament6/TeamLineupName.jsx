import React from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import { isTeamLineupComplete } from '../../utils/lineupRules6';

/** Nome colorido pela escalação: verde com ✓ = escalada; amarelo com relógio = pendente. */
export const LineupName = ({ label, done, hidden }) => {
  if (hidden) return <>{label}</>;
  return (
    <span
      title={done ? 'Equipe escalada' : 'Escalação pendente'}
      style={{
        color: done ? '#2dd4bf' : 'var(--accent-amber)',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px'
      }}
    >
      {label}
      {done ? <CheckCircle2 size={12} aria-label="escalada" /> : <Clock size={11} aria-label="escalação pendente" />}
    </span>
  );
};

/**
 * Nome da equipe no card do jogo, colorido pela escalação:
 * verde com ✓ = equipe já escalada; amarelo com relógio = escalação pendente.
 * Futevôlei (duplas fixas), jogos encerrados ou sem as duas equipes definidas mostram só o nome.
 */
export const TeamLineupName = ({ match, side, name }) => {
  const hidden = match.single || match.status === 'encerrada' || !match.team1Id || !match.team2Id;
  return <LineupName label={name || match[`team${side}Label`]} done={!hidden && isTeamLineupComplete(match, side)} hidden={hidden} />;
};
