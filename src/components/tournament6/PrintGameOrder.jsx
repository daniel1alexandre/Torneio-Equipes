import React from 'react';
import { createPortal } from 'react-dom';
import { useTournament } from '../../context/TournamentContext';
import { DEFAULT_TOURNAMENT_NAME, compareMatchOrder, formatMatchDate, getCategorySchedule } from '../../utils/scheduler6';

/**
 * Folha impressa da ordem dos jogos: nome do torneio, categoria e os jogos em ordem.
 * Só aparece na impressão (ver .print-sheet no index.css).
 */
export const PrintGameOrder = ({ categoryId = 'all' }) => {
  const { categories, matches, courts, scheduleConfig } = useTournament();
  const sections = categories
    .filter((c) => (categoryId === 'all' ? getCategorySchedule(scheduleConfig, c.id).enabled : c.id === categoryId))
    .map((cat) => ({ cat, games: matches.filter((m) => m.categoryId === cat.id).sort(compareMatchOrder) }))
    .filter(({ games }) => games.length > 0);

  return createPortal(
    <div className="print-sheet">
      <h1>{scheduleConfig.tournamentName?.trim() || DEFAULT_TOURNAMENT_NAME}</h1>
      {sections.length === 0 && <p>Nenhum jogo gerado.</p>}
      {sections.map(({ cat, games }) => (
        <section key={cat.id}>
          <h2>{cat.name}</h2>
          <table>
            <thead>
              <tr>
                <th className="col-order">Nº</th>
                <th className="col-when">Dia e hora</th>
                <th className="col-court">Quadra</th>
                <th>Jogo</th>
                <th className="col-check">OK</th>
              </tr>
            </thead>
            <tbody>
              {games.map((m, i) => (
                <tr key={m.id}>
                  <td className="col-order">{i + 1}</td>
                  <td>{[formatMatchDate(m.matchDate), m.startTime].filter(Boolean).join(' · ') || '—'}</td>
                  <td>{courts.find((c) => c.id === m.courtId)?.name || '—'}</td>
                  <td>
                    <strong>{m.team1Label}</strong> x <strong>{m.team2Label}</strong>
                  </td>
                  <td className="col-check"><span className="check-box" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>,
    document.body
  );
};
