import React from 'react';
import { useTournament } from '../../context/TournamentContext';
import { PrintReport } from '../PrintReport';
import { DEFAULT_TOURNAMENT_NAME, compareMatchOrder, formatMatchDate, getCategorySchedule } from '../../utils/scheduler6';

// Resultado já lançado no app sai preenchido; os demais ficam em branco para anotar
const gameResult = (game) => {
  if (game?.status === 'dispensada') return '—';
  return game?.status === 'encerrada' ? `${game.score.gamesT1} x ${game.score.gamesT2}` : '';
};

/** Ordem dos jogos do Torneio de 6 Atletas, por categoria. */
export const PrintGameOrder = ({ categoryId = 'all' }) => {
  const { categories, matches, courts, scheduleConfig } = useTournament();
  const sections = categories
    .filter((c) => (categoryId === 'all' ? getCategorySchedule(scheduleConfig, c.id).enabled : c.id === categoryId))
    .map((cat) => ({
      id: cat.id,
      title: cat.name,
      games: matches
        .filter((m) => m.categoryId === cat.id)
        .sort(compareMatchOrder)
        .map((m) => ({
          id: m.id,
          when: [formatMatchDate(m.matchDate), m.startTime].filter(Boolean).join(' '),
          court: courts.find((c) => c.id === m.courtId)?.name,
          team1: m.team1Label,
          team2: m.team2Label,
          results: m.games?.map(gameResult)
        }))
    }))
    .filter(({ games }) => games.length > 0);

  return (
    <PrintReport
      tournamentName={scheduleConfig.tournamentName?.trim() || DEFAULT_TOURNAMENT_NAME}
      resultColumns={['1º jogo', '2º jogo', '3º jogo']}
      sections={sections}
    />
  );
};
