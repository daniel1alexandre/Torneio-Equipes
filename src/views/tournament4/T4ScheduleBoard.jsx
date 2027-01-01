import React, { useMemo, useState } from 'react';
import { Tv, UserCheck } from 'lucide-react';
import { useTournament4 } from '../../context/Tournament4Context';
import { MiniCardBoard } from '../../components/MiniCardBoard';
import { LineupName } from '../../components/tournament6/TeamLineupName';
import { findConflicts, tieToGame, TIE_DURATION } from '../../utils/scheduleBoard';
import { isQuarterPhase, isSemiPhase, isThirdPhase } from '../../utils/phases';

const PHASES = [
  { id: 'quartas', name: 'Quartas de Final' },
  { id: 'semi', name: 'Semifinais' },
  { id: 'terceiro', name: 'Decisão 3º Lugar' },
  { id: 'final', name: 'Grande Final' }
];
const phaseIdOf = ({ phase }) => (isQuarterPhase(phase) ? 'quartas' : isSemiPhase(phase) ? 'semi' : isThirdPhase(phase) ? 'terceiro' : 'final');

/** Quadro de mini cards do torneio de 4 atletas: cada card é um confronto (5 jogos). */
export const T4ScheduleBoard = (board) => {
  const { ties, courts, teams, setLineupModalTie, setScoreModalData } = useTournament4();
  const [phaseId, setPhaseId] = useState('all');
  const games = useMemo(() => ties.map(tieToGame), [ties]);
  const conflicts = useMemo(() => findConflicts(games, [], TIE_DURATION), [games]);
  const tieOf = (game) => ties.find((t) => t.id === game.id);

  const openScore = (tie) => {
    const next = tie.disputes.find((d) => d.status !== 'finalizada') || tie.disputes[0];
    setScoreModalData({ tieId: tie.id, disputeId: next?.id });
  };

  return (
    <MiniCardBoard
      {...board}
      games={games}
      courts={courts}
      teams={teams}
      duration={TIE_DURATION}
      conflicts={conflicts}
      groups={PHASES.filter((p) => games.some((g) => phaseIdOf(g) === p.id))}
      groupIdOf={phaseIdOf}
      groupId={phaseId}
      onGroupChange={setPhaseId}
      groupsLabel="fases"
      titleOf={(g) => g.phase}
      renderName={(g, side, name) => (
        <LineupName label={name || g[`team${side}Label`]} done={g.lineupDone[side - 1]} hidden={g.status === 'encerrada' || !g.team1Id || !g.team2Id} />
      )}
      actionsOf={(g) => [
        { label: 'Escalar', icon: UserCheck, disabled: !g.team1Id || !g.team2Id, onClick: () => setLineupModalTie(tieOf(g)) },
        { label: 'Placar', icon: Tv, primary: true, onClick: () => openScore(tieOf(g)) }
      ]}
      editLabel="Quadra e horário"
      undatedLabel="Jogos por quadra"
      emptyText="Nenhum confronto ainda. Use o botão Gerar Chave Eliminatória."
    />
  );
};
