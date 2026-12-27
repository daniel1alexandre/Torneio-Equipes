// Quem disputa um jogo. No torneio de 6 atletas é a própria equipe ('team-1');
// no futevôlei é uma das duas duplas da equipe ('fv-team-1#2' = Dupla 2 da equipe fv-team-1).
export const PAIRS = [1, 2];

export const entryTeamId = (entryId) => entryId?.split('#')[0] ?? null;
export const entryPair = (entryId) => Number(entryId?.split('#')[1]) || null;

/** Atleta inscrito nesta equipe (ou exatamente nesta dupla). Reserva = atleta sem dupla. */
export const isAthleteOf = (athlete, entryId) =>
  athlete.teamId === entryTeamId(entryId) && (!entryPair(entryId) || athlete.pair === entryPair(entryId));

/** As duas duplas de cada equipe, com o nome que aparece nos jogos e nas tabelas. */
export const pairEntrants = (teams) =>
  teams.flatMap((team) =>
    PAIRS.map((pair) => ({
      ...team,
      id: `${team.id}#${pair}`,
      name: `${team.name} • Dupla ${pair}`,
      shortName: `${team.shortName || team.name} ${pair}`
    }))
  );
