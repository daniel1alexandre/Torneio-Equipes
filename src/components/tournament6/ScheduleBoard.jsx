import React, { useMemo } from 'react';
import { Tv, UserCheck } from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import { MiniCardBoard } from '../MiniCardBoard';
import { TeamLineupName } from './TeamLineupName';
import { findConflicts } from '../../utils/scheduleBoard';

/** Quadro de mini cards dos torneios de 6 atletas e de futevôlei. */
export const ScheduleBoard = ({ categoryId, onCategoryChange, ...board }) => {
  const { matches, courts, categories, teams, athletes, scheduleConfig, setScoreModalMatch, setCoachLineupMatch, sport } = useTournament();
  const duration = Number(scheduleConfig?.matchDuration) || 45;
  const conflicts = useMemo(() => findConflicts(matches, athletes, duration), [matches, athletes, duration]);

  const actionsOf = (m) => [
    ...(sport.isFutevolei ? [] : [{ label: 'Escalar', icon: UserCheck, disabled: !m.team1Id || !m.team2Id, onClick: () => setCoachLineupMatch(m) }]),
    { label: 'Placar', icon: Tv, primary: true, onClick: () => setScoreModalMatch(m) }
  ];

  return (
    <MiniCardBoard
      {...board}
      games={matches}
      courts={courts}
      teams={teams}
      duration={duration}
      conflicts={conflicts}
      groups={categories}
      groupIdOf={(m) => m.categoryId}
      groupId={categoryId}
      onGroupChange={onCategoryChange}
      groupsLabel="categorias"
      subtitleOf={(m) => m.phase}
      renderName={(m, side, name) => <TeamLineupName match={m} side={side} name={name} />}
      actionsOf={actionsOf}
      emptyText="Nenhum jogo ainda. Gere os grupos no menu Chaveamento e depois a programação na aba 2."
    />
  );
};
