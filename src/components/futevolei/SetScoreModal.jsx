import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { AlertCircle, CheckCircle2, Flame, UserCheck, X } from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import { TeamLogo } from '../TeamLogo';
import { SET_POINTS, isValidSetScore } from '../../utils/futevolei';
import { isMatchLineupComplete } from '../../utils/lineupRules6';
import { isFinalPhase } from '../../utils/phases';

/** Placar do futevôlei: set único de 18 pontos com 2 de vantagem. */
export const SetScoreModal = () => {
  const { scoreModalMatch, matches } = useTournament();
  if (!scoreModalMatch) return null;
  const match = matches.find((m) => m.id === scoreModalMatch.id) || scoreModalMatch;
  return <SetScoreForm key={match.id} match={match} />;
};

const SetScoreForm = ({ match }) => {
  const { setScoreModalMatch, setCoachLineupMatch, updateMatchScore, finishMatch, entrants, categories } = useTournament();
  const [correction, setCorrection] = useState(null); // placar digitado para corrigir um jogo já encerrado
  const points = correction || [match.score?.gamesT1 || 0, match.score?.gamesT2 || 0];
  // Toques muito rápidos: soma sempre sobre o último valor, mesmo antes de a tela atualizar
  const latest = useRef(points);
  useEffect(() => {
    latest.current = points;
  });
  const sides = [1, 2].map((side) => entrants.find((e) => e.id === match[`team${side}Id`]));
  const finished = match.status === 'encerrada';
  const blocked = !finished && !isMatchLineupComplete(match);
  const close = () => setScoreModalMatch(null);

  // Cada ponto já é salvo: os outros aparelhos acompanham o jogo ao vivo
  const change = (index, value) => {
    const next = latest.current.map((p, i) => (i === index ? Math.max(0, Math.min(99, Number(value(p)) || 0)) : p));
    latest.current = next;
    if (finished) setCorrection(next);
    else updateMatchScore(match.id, { gamesT1: next[0], gamesT2: next[1] }, `${next[0]}x${next[1]}`);
  };

  const handleFinish = () => {
    const [a, b] = points;
    if (a === b) {
      window.alert('O jogo não pode terminar empatado.');
      return;
    }
    if (!isValidSetScore(a, b) && !window.confirm(`O placar ${a} x ${b} está fora da regra (${SET_POINTS} pontos com 2 de vantagem).\n\nEncerrar o jogo mesmo assim?`)) return;
    updateMatchScore(match.id, { gamesT1: a, gamesT2: b });
    finishMatch(match.id, a > b ? match.team1Id : match.team2Id);
    if (isFinalPhase(match.phase)) confetti({ particleCount: 130, spread: 85, origin: { y: 0.6 } });
    close();
  };

  return (
    <div className="modal-overlay" onClick={close}>
      <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="set-score-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 id="set-score-title">
              <Flame size={20} color="#ef4444" />
              <span>Placar do jogo</span>
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {categories.find((c) => c.id === match.categoryId)?.name} • {match.phase}
            </span>
          </div>
          <button type="button" className="modal-close-btn" aria-label="Fechar" onClick={close}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="set-score">
            {sides.map((entrant, i) => (
              <div key={i} className="set-side">
                <div className="set-logo" style={{ background: entrant?.color || '#3b82f6' }}>
                  <TeamLogo team={entrant} size="100%" fallback={String(i + 1)} />
                </div>
                <strong>{entrant?.name || match[`team${i + 1}Label`]}</strong>
                <small>{match[`team${i + 1}Players`]}</small>
                {!blocked && (
                  <div className="set-points">
                    <button type="button" className="btn btn-secondary" aria-label={`Tirar ponto de ${entrant?.name}`} onClick={() => change(i, (p) => p - 1)}>
                      −
                    </button>
                    <input type="number" min="0" max="99" className="form-control" aria-label={`Pontos de ${entrant?.name}`} value={points[i]} onChange={(e) => change(i, () => e.target.value)} />
                    <button type="button" className="btn btn-primary" aria-label={`Somar ponto para ${entrant?.name}`} onClick={() => change(i, (p) => p + 1)}>
                      +
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {blocked ? (
            <div role="alert" className="set-warning">
              <AlertCircle size={24} />
              <strong>Escalação pendente</strong>
              <p>As duas duplas precisam estar escaladas antes do jogo começar.</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  close();
                  setCoachLineupMatch(match);
                }}
              >
                <UserCheck size={16} />
                <span>Fazer escalação</span>
              </button>
            </div>
          ) : (
            <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Set único de {SET_POINTS} pontos, com 2 de vantagem.
              {finished && ' Jogo encerrado: para corrigir, mude o placar e salve de novo.'}
            </p>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={close}>
            Fechar
          </button>
          {!blocked && (
            <button type="button" className="btn btn-primary" onClick={handleFinish}>
              <CheckCircle2 size={16} />
              <span>{finished ? 'Salvar correção' : 'Encerrar jogo'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
