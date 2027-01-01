// Quadro da programação: organiza os jogos por dia, horário e quadra e aponta os conflitos.
import { compareMatchOrder, isMatchLocked, matchPeople, stageRank, toMinutes, toTime } from './scheduler6.js';

export const positionOf = (m) => ({ matchDate: m.matchDate || null, startTime: m.startTime || null, courtId: m.courtId || null });

const NO_POSITION = { matchDate: null, startTime: null, courtId: null };

/**
 * Devolve { days: [{ date, rows: [{ time, cells: { courtId: [jogos] } }] }], waiting: [jogos sem horário ou quadra] }.
 * Cada dia termina com um horário vago, para poder empurrar jogos para o fim.
 */
export const buildBoard = (matches, courts, duration) => {
  const courtIds = new Set(courts.map((c) => c.id));
  const isPlaced = (m) => m.startTime && courtIds.has(m.courtId);
  const placed = matches.filter(isPlaced);
  const days = [...new Set(placed.map((m) => m.matchDate || ''))].sort((a, b) => (a || '9999').localeCompare(b || '9999'));
  return {
    days: days.map((date) => {
      const games = placed.filter((m) => (m.matchDate || '') === date);
      const times = [...new Set(games.map((m) => m.startTime))].sort();
      const next = toMinutes(times.at(-1)) + duration;
      if (next < 24 * 60) times.push(toTime(next));
      return {
        date,
        count: games.length,
        rows: times.map((time) => ({
          time,
          cells: Object.fromEntries(courts.map((c) => [c.id, games.filter((m) => m.startTime === time && m.courtId === c.id)]))
        }))
      };
    }),
    waiting: matches.filter((m) => !isPlaced(m)).sort(compareMatchOrder)
  };
};

/** Novas posições ao levar um jogo para o lugar de outro (os dois trocam), para um espaço livre ou para "sem horário" (null). */
export const moveChanges = (match, target) => {
  if (!target) return { [match.id]: NO_POSITION };
  if (target.id) return { [match.id]: positionOf(target), [target.id]: positionOf(match) };
  return { [match.id]: target };
};

/** Tempo reservado para um confronto do torneio de 4 atletas (5 jogos), em minutos. */
export const TIE_DURATION = 60;

/** Confronto do torneio de 4 atletas no formato de jogo usado pelo quadro. */
export const tieToGame = (tie) => ({
  ...tie,
  status: tie.status === 'finalizado' ? 'encerrada' : tie.status,
  winnerId: tie.score?.winnerId,
  seriesScore: { winsT1: tie.score?.disputesWonT1 ?? 0, winsT2: tie.score?.disputesWonT2 ?? 0 },
  lineupDone: [!!tie.lineupTeam1?.confirmed, !!tie.lineupTeam2?.confirmed]
});

// No torneio de 4 atletas a chave diz para qual confronto vão o vencedor e o perdedor
const feeds = (a, b) => a.nextTieId === b.id || a.thirdPlaceTieId === b.id;

/** Conflitos dos jogos que ainda vão acontecer: { [id do jogo]: [motivos] }. */
export const findConflicts = (matches, athletes, duration) => {
  const games = matches
    .filter((m) => m.startTime && toMinutes(m.startTime) !== null)
    .map((m) => ({ m, date: m.matchDate || '', start: toMinutes(m.startTime), people: new Set(matchPeople(m, athletes)), rank: stageRank(m) }));
  const conflicts = {};
  const add = (m, reason) => {
    if (isMatchLocked(m)) return;
    conflicts[m.id] = [...new Set([...(conflicts[m.id] || []), reason])];
  };
  const checkOrder = (first, later) => {
    if (later.date < first.date || (later.date === first.date && later.start < first.start + duration)) {
      add(later.m, 'Começa antes de terminar a fase anterior');
    }
  };
  games.forEach((a, i) => {
    games.slice(i + 1).forEach((b) => {
      const overlap = a.date === b.date && a.start < b.start + duration && b.start < a.start + duration;
      if (overlap && a.m.courtId && a.m.courtId === b.m.courtId) {
        [a.m, b.m].forEach((m) => add(m, 'Dois jogos na mesma quadra ao mesmo tempo'));
      }
      if (overlap && [...a.people].some((p) => b.people.has(p))) {
        [a.m, b.m].forEach((m) => add(m, 'Equipe ou atleta com dois jogos ao mesmo tempo'));
      }
      if (a.m.categoryId === b.m.categoryId && a.rank !== b.rank && a.date && b.date) {
        if (a.rank < b.rank) checkOrder(a, b);
        else checkOrder(b, a);
      }
      if (feeds(a.m, b.m)) checkOrder(a, b);
      if (feeds(b.m, a.m)) checkOrder(b, a);
    });
  });
  return conflicts;
};
