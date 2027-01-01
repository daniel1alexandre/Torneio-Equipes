import { entryTeamId, isAthleteOf } from './entrants.js';

// Programação automática (6 atletas e futevôlei) a partir dos dias e horários de cada categoria.

export const DEFAULT_TOURNAMENT_NAME = 'Torneio de Equipes';

export const toMinutes = (time) => {
  const [h, m] = (time || '').split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};

export const toTime = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

// '2027-01-16' -> 'sáb 16/01' (montado à mão para não sofrer com fuso horário)
export const formatMatchDate = (date) => {
  if (!date) return '';
  const [y, m, d] = date.split('-').map(Number);
  return `${WEEKDAYS[new Date(y, m - 1, d).getDay()]} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
};

// Ordem dos jogos: dia, horário e número do jogo (sem horário vai para o fim)
export const compareMatchOrder = (a, b) =>
  (a.matchDate || '9999').localeCompare(b.matchDate || '9999') ||
  (a.startTime || '99:99').localeCompare(b.startTime || '99:99') ||
  (a.matchNumber || 0) - (b.matchNumber || 0);

// Configuração de uma categoria, com os padrões quando ainda não foi preenchida
export const getCategorySchedule = (config, catId) => ({
  enabled: true,
  days: [{ date: '', start: config?.startTime || '08:00', end: config?.endTime || '20:00' }],
  ...config?.categories?.[catId]
});

// Quadras em que a categoria pode jogar. Nenhuma escolhida (ou só quadras que já foram apagadas) = qualquer quadra
export const getChosenCourts = (config, catId, courts) => {
  const ids = getCategorySchedule(config, catId).courtIds || [];
  return courts.filter((c) => ids.includes(c.id));
};

const getAllowedCourts = (config, catId, courts) => {
  const chosen = getChosenCourts(config, catId, courts);
  return chosen.length > 0 ? chosen : courts;
};

// Lista os problemas de preenchimento (vazio = pode gerar)
export const validateCategorySchedules = (config, categories) => {
  const errors = [];
  const active = categories.filter((c) => getCategorySchedule(config, c.id).enabled);
  if (active.length === 0) errors.push('Marque ao menos uma categoria para jogar.');
  active.forEach((cat) => {
    getCategorySchedule(config, cat.id).days.forEach((day) => {
      if (!day.date) errors.push(`${cat.name}: escolha o dia.`);
      else if (toMinutes(day.start) === null || toMinutes(day.end) === null) errors.push(`${cat.name}: preencha início e fim.`);
      else if (toMinutes(day.end) <= toMinutes(day.start)) errors.push(`${cat.name}: o fim deve ser depois do início.`);
    });
  });
  return errors;
};

// Grupos antes das semifinais, semifinais antes das decisões
export const stageRank = (m) => (m.stage === 'grupo' ? 0 : m.round || 1);

// Jogo que já começou ou terminou não muda de horário nem de quadra
export const isMatchLocked = (m) => m.status === 'encerrada' || m.status === 'em_andamento';

// Quem está no jogo: as equipes na categoria e os atletas inscritos
export const matchPeople = (m, athletes) =>
  [m.team1Id, m.team2Id].filter(Boolean).flatMap((entryId) => [
    `${entryId}#${m.categoryId}`,
    ...athletes
      .filter((a) => a.categoryId === m.categoryId && isAthleteOf(a, entryId))
      .map((a) => `${entryTeamId(entryId)}|${a.name.trim().toLowerCase()}`)
  ]);

/**
 * Distribui os jogos nas quadras respeitando:
 * - dias, horários e quadras de cada categoria;
 * - uma partida por vez em cada quadra;
 * - nenhum atleta (nem equipe na mesma categoria) em dois jogos ao mesmo tempo;
 * - cada fase só começa depois que a anterior termina.
 * Jogos encerrados ou ao vivo não mudam. Devolve { matches, scheduledCount, unplaced: {catId: n} }.
 */
export const buildSchedule = ({ matches, courts, categories, athletes, config }) => {
  const duration = Number(config.matchDuration) || 45;
  const placed = []; // { id, date, start, end, courtId, people, categoryId, rank }
  const unplaced = {};
  const result = {};

  const addPlaced = (m, date, start, courtId) =>
    placed.push({ date, start, end: start + duration, courtId, people: matchPeople(m, athletes), categoryId: m.categoryId, rank: stageRank(m) });

  matches.filter(isMatchLocked).forEach((m) => {
    if (m.matchDate && m.startTime) addPlaced(m, m.matchDate, toMinutes(m.startTime), m.courtId);
  });

  // Tempo total disponível nas quadras permitidas: na disputa por quadra, quem tem menos escolhe primeiro
  const availableTime = (catId) =>
    getAllowedCourts(config, catId, courts).length *
    getCategorySchedule(config, catId).days.reduce((sum, d) => sum + toMinutes(d.end) - toMinutes(d.start), 0);

  // Intercala as categorias: 1º jogo de cada uma, depois o 2º, e assim por diante
  const queue = categories
    .filter((c) => getCategorySchedule(config, c.id).enabled)
    .flatMap((cat, catIndex) =>
      matches
        .filter((m) => m.categoryId === cat.id)
        .sort((a, b) => stageRank(a) - stageRank(b) || /grande final/i.test(a.phase) - /grande final/i.test(b.phase) || (a.matchNumber || 0) - (b.matchNumber || 0))
        .map((match, order) => ({ match, order, catIndex, time: availableTime(cat.id) }))
    )
    .filter(({ match }) => !isMatchLocked(match))
    .sort((a, b) => a.order - b.order || a.time - b.time || a.catIndex - b.catIndex);

  // Quadras disputadas por categorias com quadra escolhida ficam por último para as demais
  const activeIds = categories.filter((c) => getCategorySchedule(config, c.id).enabled).map((c) => c.id);
  const reservedBy = (courtId) => activeIds.filter((id) => getChosenCourts(config, id, courts).some((c) => c.id === courtId)).length;
  const courtsFor = Object.fromEntries(
    activeIds.map((id) => [id, [...getAllowedCourts(config, id, courts)].sort((a, b) => reservedBy(a.id) - reservedBy(b.id))])
  );

  const failedRank = {}; // fase que não coube: as fases seguintes também ficam de fora

  queue.forEach(({ match }) => {
    const catId = match.categoryId;
    const rank = stageRank(match);
    const people = matchPeople(match, athletes);
    const days = [...getCategorySchedule(config, catId).days].sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`));
    const previous = placed.filter((p) => p.categoryId === catId && p.rank < rank);
    let slot = null;

    if (failedRank[catId] === undefined || rank <= failedRank[catId]) {
      for (const day of days) {
        if (previous.some((p) => p.date > day.date)) continue;
        const earliest = Math.max(toMinutes(day.start), ...previous.filter((p) => p.date === day.date).map((p) => p.end));
        const latest = toMinutes(day.end) - duration;
        const sameDay = placed.filter((p) => p.date === day.date);
        const times = [...new Set([earliest, ...sameDay.map((p) => p.end)])].filter((t) => t >= earliest && t <= latest).sort((a, b) => a - b);

        for (const t of times) {
          const overlapping = sameDay.filter((p) => p.start < t + duration && t < p.end);
          if (overlapping.some((p) => p.people.some((x) => people.includes(x)))) continue;
          const court = courtsFor[catId].find((c) => !overlapping.some((p) => p.courtId === c.id));
          if (court) {
            slot = { date: day.date, start: t, courtId: court.id };
            break;
          }
        }
        if (slot) break;
      }
    }

    if (slot) {
      addPlaced(match, slot.date, slot.start, slot.courtId);
      result[match.id] = { matchDate: slot.date, startTime: toTime(slot.start), courtId: slot.courtId };
    } else {
      failedRank[catId] = Math.min(rank, failedRank[catId] ?? rank);
      unplaced[catId] = (unplaced[catId] || 0) + 1;
    }
  });

  return {
    matches: matches.map((m) =>
      isMatchLocked(m) ? m : { ...m, ...(result[m.id] || { matchDate: null, startTime: null, courtId: null }) }
    ),
    scheduledCount: Object.keys(result).length,
    unplaced
  };
};
