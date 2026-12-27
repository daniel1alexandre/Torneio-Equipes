// Regras do Torneio de Futevôlei: cada equipe tem 2 duplas por categoria e cada dupla joga separada.
// Jogos em set único; grupos e depois mata-mata.
import { calcGroupStandings } from './standings6.js';
import { entryPair, entryTeamId, isAthleteOf } from './entrants.js';

export const SET_POINTS = 18;
export const SET_LEAD = 2;

/** Formatos de grupo que o administrador pode escolher. */
export const GROUP_FORMATS = [
  { id: 'g3', size: 3, label: 'Grupos de 3 duplas' },
  { id: 'g6', size: 6, label: 'Grupos de 6 duplas' }
];

export const groupSizeOf = (config) => (GROUP_FORMATS.find((f) => f.id === config?.groupFormat) || GROUP_FORMATS[0]).size;

/** Placar que encerra o set: 18 pontos ou mais, com 2 de vantagem (passando de 18, a diferença é exatamente 2). */
export const isValidSetScore = (a, b) => {
  const high = Math.max(a, b);
  const lead = Math.abs(a - b);
  return high === SET_POINTS ? lead >= SET_LEAD : high > SET_POINTS && lead === SET_LEAD;
};

/** Quantas duplas vão ao mata-mata: até 3 grupos = semifinais, 4 ou mais = quartas de final. */
export const knockoutSize = (groupCount, entrantCount) => {
  if (entrantCount < 4) return entrantCount >= 2 ? 2 : 0;
  return groupCount >= 4 && entrantCount >= 8 ? 8 : 4;
};

export const describeQualifiers = (groupCount, entrantCount) => {
  const spots = knockoutSize(groupCount, entrantCount);
  const extra = spots - groupCount;
  if (groupCount === 0) return '';
  if (groupCount === 1) return `Passam os ${spots} primeiros`;
  if (extra < 0) return `Passam os ${spots} melhores 1ºs colocados`;
  if (extra === 0) return 'Passam os 1ºs colocados';
  if (extra === groupCount) return 'Passam os 2 primeiros de cada grupo';
  return `Passam os 1ºs colocados e ${extra === 1 ? 'o melhor 2º' : `os ${extra} melhores 2ºs`}`;
};

export const countGames = (entrantCount, size) => {
  const groups = Math.max(1, Math.round(entrantCount / size));
  const spots = knockoutSize(groups, entrantCount);
  let games = spots === 2 ? 1 : spots; // semifinais + 3º lugar + final = 4; com quartas = 8
  for (let i = 0; i < groups; i++) {
    const n = Math.floor(entrantCount / groups) + (i < entrantCount % groups ? 1 : 0);
    games += (n * (n - 1)) / 2;
  }
  return { groups, spots, games };
};

const shuffle = (list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** Sorteia os grupos sem juntar as duas duplas da mesma equipe (enquanto houver outro grupo). */
export const drawGroups = (entrants, size) => {
  const groups = Array.from({ length: Math.max(1, Math.round(entrants.length / size)) }, () => []);
  const teamIds = shuffle([...new Set(entrants.map((e) => entryTeamId(e.id)))]);
  // Equipes com duas duplas primeiro: precisam de dois grupos diferentes
  const pairsOf = (teamId) => entrants.filter((e) => entryTeamId(e.id) === teamId);
  teamIds.sort((a, b) => pairsOf(b).length - pairsOf(a).length);
  teamIds.forEach((teamId) => {
    shuffle(pairsOf(teamId)).forEach((entrant) => {
      const hasTeam = (g) => g.some((e) => entryTeamId(e.id) === teamId);
      const [target] = shuffle(groups).sort((a, b) => hasTeam(a) - hasTeam(b) || a.length - b.length);
      target.push(entrant);
    });
  });
  return groups;
};

// Rodadas do todos contra todos (método do círculo): ninguém joga duas vezes na mesma rodada
const roundRobin = (group) => {
  const list = group.length % 2 ? [...group, null] : [...group];
  const games = [];
  for (let r = 0; r < list.length - 1; r++) {
    for (let i = 0; i < list.length / 2; i++) {
      const [a, b] = [list[i], list[list.length - 1 - i]];
      if (a && b) games.push([a, b]);
    }
    list.splice(1, 0, list.pop());
  }
  return games;
};

export const pairNames = (athletes, entryId, categoryId) =>
  athletes.filter((a) => a.categoryId === categoryId && isAthleteOf(a, entryId)).map((a) => a.name).join(' & ');

/** Gera os jogos de uma categoria: grupos sorteados e mata-mata em aberto. */
export const buildFutevoleiMatches = ({ categoryId, entrants, athletes, size }) => {
  const registered = entrants.filter((e) => athletes.some((a) => a.categoryId === categoryId && isAthleteOf(a, e.id)));
  const list = registered.length >= 2 ? registered : entrants;
  if (list.length < 2) return [];

  const groups = drawGroups(list, size);
  const spots = knockoutSize(groups.length, list.length);
  const base = `match-${categoryId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const matches = [];
  const add = (suffix, fields) =>
    matches.push({
      id: `${base}-${suffix}`,
      categoryId,
      single: true, // um jogo só por confronto (sem melhor de 3)
      groupName: null,
      matchNumber: matches.length + 1,
      team1Id: null,
      team1Players: 'A definir',
      team2Id: null,
      team2Players: 'A definir',
      courtId: null,
      status: 'pendente',
      startTime: null,
      score: { gamesT1: 0, gamesT2: 0, currentPoints: '0-0' },
      winnerId: null,
      nextMatchId: null,
      ...fields
    });

  // Intercala os grupos: o 1º jogo de cada um, depois o 2º...
  const queues = groups.map((group, g) => roundRobin(group).map((pair, i) => ({ pair, name: `Grupo ${String.fromCharCode(65 + g)}`, order: i + 1 })));
  const longest = Math.max(...queues.map((q) => q.length));
  for (let i = 0; i < longest; i++) {
    queues.forEach((queue) => {
      if (!queue[i]) return;
      const { pair: [a, b], name, order } = queue[i];
      add(`g${matches.length + 1}`, {
        stage: 'grupo',
        groupName: name,
        phase: `${name} - Jogo ${order}`,
        team1Id: a.id,
        team1Label: a.name,
        team1Players: pairNames(athletes, a.id, categoryId) || 'A definir',
        team2Id: b.id,
        team2Label: b.name,
        team2Players: pairNames(athletes, b.id, categoryId) || 'A definir',
        status: 'agendada'
      });
    });
  }

  const knockout = (suffix, phase, round, labels, links = {}) =>
    add(suffix, { stage: 'mata_mata', phase, round, team1Label: labels[0], team2Label: labels[1], ...links });
  const id = (suffix) => `${base}-${suffix}`;
  const open = 'Classificado dos grupos';

  if (spots === 8) {
    for (let q = 1; q <= 4; q++) {
      knockout(`q${q}`, `Quartas de Final ${q}`, 1, [open, open], { nextMatchId: id(`s${Math.ceil(q / 2)}`), nextMatchSlot: q % 2 ? 1 : 2 });
    }
  }
  const first = spots === 8 ? 2 : 1; // rodada das semifinais
  if (spots >= 4) {
    for (let s = 1; s <= 2; s++) {
      knockout(`s${s}`, `Semifinal ${s}`, first, spots === 8 ? [`Venc. Quartas ${s * 2 - 1}`, `Venc. Quartas ${s * 2}`] : [open, open], {
        nextMatchId: id('fin'),
        nextMatchSlot: s,
        thirdPlaceMatchId: id('3rd'),
        thirdPlaceMatchSlot: s
      });
    }
    knockout('3rd', 'Decisão de 3º e 4º Lugar', first + 1, ['Perd. Semifinal 1', 'Perd. Semifinal 2']);
    knockout('fin', 'Grande Final', first + 1, ['Venc. Semifinal 1', 'Venc. Semifinal 2']);
  } else {
    knockout('fin', 'Grande Final', 1, ['1º colocado', '2º colocado']);
  }
  return matches;
};

/**
 * Classificados da categoria, do melhor para o pior: primeiro a posição no grupo e depois a campanha.
 * Usa médias por jogo para comparar grupos de tamanhos diferentes.
 */
export const getQualifiers = (matches, entrants, categoryId) => {
  const groupMatches = matches.filter((m) => m.categoryId === categoryId && m.stage === 'grupo');
  const groupNames = [...new Set(groupMatches.map((m) => m.groupName))];
  const rows = groupNames.flatMap((name) =>
    calcGroupStandings(matches, entrants, categoryId, name).map((row, position) => ({ ...row, group: name, position }))
  );
  const average = (row, key) => (row.matchesPlayed ? row[key] / row.matchesPlayed : 0);
  rows.sort(
    (a, b) =>
      a.position - b.position ||
      average(b, 'wins') - average(a, 'wins') ||
      average(b, 'gameDiff') - average(a, 'gameDiff') ||
      average(b, 'gamesWon') - average(a, 'gamesWon')
  );
  return rows.slice(0, knockoutSize(groupNames.length, rows.length));
};

const permutations = (list) =>
  list.length <= 1 ? [list] : list.flatMap((x, i) => permutations([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [x, ...rest]));

/** Confrontos do mata-mata: melhor contra pior, evitando repetir o grupo e juntar duplas da mesma equipe. */
export const seedKnockout = (qualifiers) => {
  const half = qualifiers.length / 2;
  const top = qualifiers.slice(0, half);
  const ideal = qualifiers.slice(half).reverse();
  const cost = (order) =>
    order.reduce((sum, row, i) => {
      const sameGroup = row.group === top[i].group ? 1000 : 0;
      const sameTeam = entryTeamId(row.team.id) === entryTeamId(top[i].team.id) ? 100 : 0;
      return sum + sameGroup + sameTeam + Math.abs(ideal.indexOf(row) - i);
    }, 0);
  const best = permutations(ideal).reduce((a, b) => (cost(b) < cost(a) ? b : a));
  const games = top.map((row, i) => [row, best[i]]);
  // Melhores campanhas em lados opostos da chave: 1º e 4º de um lado, 2º e 3º do outro
  return half === 4 ? [games[0], games[3], games[1], games[2]] : games;
};

const hasStarted = (m) => m.status === 'encerrada' || m.status === 'em_andamento';

// Coloca uma dupla em um dos lados do jogo. Se mudou a dupla, a escalação antiga daquele lado é apagada
const setSide = (match, slot, entrant, label, athletes) => {
  if (match[`team${slot}Id`] === entrant.id) return match;
  const next = {
    ...match,
    lineupOpen: null,
    [`team${slot}Id`]: entrant.id,
    [`team${slot}Label`]: label,
    [`team${slot}Players`]: pairNames(athletes, entrant.id, match.categoryId) || 'A definir',
    [`lineupTeam${slot}Confirmed`]: false,
    lineupGame1: { ...match.lineupGame1, [`t${slot}Players`]: '' }
  };
  return { ...next, status: next.team1Id && next.team2Id && !hasStarted(match) ? 'agendada' : match.status };
};

/** Encerra o jogo, leva vencedor e perdedor adiante e, no fim dos grupos, monta o mata-mata. */
export const finishFutevoleiMatch = ({ matches, matchId, winnerId, entrants, athletes }) => {
  const current = matches.find((m) => m.id === matchId);
  if (!current) return matches;
  const winner = entrants.find((e) => e.id === winnerId);
  const loser = entrants.find((e) => e.id === (winnerId === current.team1Id ? current.team2Id : current.team1Id));

  const updated = matches.map((m) => {
    if (m.id === matchId) return { ...m, status: 'encerrada', winnerId, lineupOpen: null, score: { ...m.score, currentPoints: 'Encerrado' } };
    if (hasStarted(m)) return m; // correção de placar não mexe em jogo que já começou
    if (winner && m.id === current.nextMatchId) return setSide(m, current.nextMatchSlot, winner, winner.name, athletes);
    if (loser && m.id === current.thirdPlaceMatchId) return setSide(m, current.thirdPlaceMatchSlot, loser, loser.name, athletes);
    return m;
  });

  if (current.stage !== 'grupo') return updated;
  const inCategory = updated.filter((m) => m.categoryId === current.categoryId);
  const knockout = inCategory.filter((m) => m.stage === 'mata_mata');
  if (inCategory.some((m) => m.stage === 'grupo' && m.status !== 'encerrada') || knockout.some(hasStarted)) return updated;

  const games = seedKnockout(getQualifiers(updated, entrants, current.categoryId));
  const firstRound = knockout.filter((m) => m.round === 1).sort((a, b) => a.matchNumber - b.matchNumber);
  return updated.map((m) => {
    const game = games[firstRound.findIndex((f) => f.id === m.id)];
    if (!game) return m;
    const label = (row) => `${row.team.name} (${row.position + 1}º ${row.group.replace('Grupo ', '')})`;
    return setSide(setSide(m, 1, game[0].team, label(game[0]), athletes), 2, game[1].team, label(game[1]), athletes);
  });
};

/**
 * Atletas que podem jogar por uma dupla neste jogo: os dois titulares e os reservas da equipe na
 * categoria. Reserva que já foi escalado por uma dupla não pode jogar pela outra.
 */
export const getPairOptions = (athletes, matches, entryId, categoryId) => {
  const teamId = entryTeamId(entryId);
  const otherId = `${teamId}#${entryPair(entryId) === 1 ? 2 : 1}`;
  const usedByOther = new Set(
    matches
      .filter((m) => m.categoryId === categoryId)
      .flatMap((m) => [1, 2].filter((s) => m[`team${s}Id`] === otherId && m[`lineupTeam${s}Confirmed`]).flatMap((s) => (m.lineupGame1?.[`t${s}Players`] || '').split(' & ')))
  );
  return athletes
    .filter((a) => a.teamId === teamId && a.categoryId === categoryId)
    .filter((a) => a.pair === entryPair(entryId) || (!a.pair && !usedByOther.has(a.name)))
    .sort((a, b) => (b.pair || 0) - (a.pair || 0))
    .map((a) => a.name);
};

/** Devolve a mensagem de erro da dupla escolhida, ou null se estiver certa. */
export const validatePair = (pair, options) => {
  if (pair.length !== 2 || pair.some((n) => !n)) return 'Escolha os 2 atletas da dupla.';
  if (pair[0] === pair[1]) return 'Escolha dois atletas diferentes para a dupla.';
  if (pair.some((n) => !options.includes(n))) return 'Escolha atletas inscritos nesta dupla ou reservas livres.';
  return null;
};
