// Classificação de um grupo do Torneio de 6 Atletas (usada na tela do administrador e no servidor).
export const calcGroupStandings = (matches, teams, catId, groupName) => {
  const groupMatches = matches.filter(
    (m) => m.categoryId === catId && m.stage === 'grupo' && m.groupName === groupName
  );

  // Identify teams in this group
  const teamMap = {};
  groupMatches.forEach((m) => {
    if (m.team1Id && !teamMap[m.team1Id]) {
      const teamObj = teams.find((t) => t.id === m.team1Id);
      if (teamObj) {
        teamMap[m.team1Id] = {
          team: teamObj,
          matchesPlayed: 0,
          wins: 0,
          losses: 0,
          gamesWon: 0,
          gamesLost: 0,
          gameDiff: 0,
          points: 0
        };
      }
    }
    if (m.team2Id && !teamMap[m.team2Id]) {
      const teamObj = teams.find((t) => t.id === m.team2Id);
      if (teamObj) {
        teamMap[m.team2Id] = {
          team: teamObj,
          matchesPlayed: 0,
          wins: 0,
          losses: 0,
          gamesWon: 0,
          gamesLost: 0,
          gameDiff: 0,
          points: 0
        };
      }
    }
  });

  // Compute stats from finished matches
  groupMatches.forEach((m) => {
    if (m.status === 'encerrada' && m.winnerId) {
      const t1 = teamMap[m.team1Id];
      const t2 = teamMap[m.team2Id];
      const g1 = Number(m.score?.gamesT1 ?? m.score?.set1?.[0] ?? 0);
      const g2 = Number(m.score?.gamesT2 ?? m.score?.set1?.[1] ?? 0);

      if (t1) {
        t1.matchesPlayed += 1;
        t1.gamesWon += g1;
        t1.gamesLost += g2;
        if (m.winnerId === m.team1Id) {
          t1.wins += 1;
          t1.points += 3;
        } else {
          t1.losses += 1;
        }
      }

      if (t2) {
        t2.matchesPlayed += 1;
        t2.gamesWon += g2;
        t2.gamesLost += g1;
        if (m.winnerId === m.team2Id) {
          t2.wins += 1;
          t2.points += 3;
        } else {
          t2.losses += 1;
        }
      }
    }
  });

  // Calculate gameDiff
  Object.values(teamMap).forEach((item) => {
    item.gameDiff = item.gamesWon - item.gamesLost;
  });

  // Sort order: Wins desc, gameDiff desc, gamesWon desc
  return Object.values(teamMap).sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.gameDiff !== a.gameDiff) return b.gameDiff - a.gameDiff;
    return b.gamesWon - a.gamesWon;
  });
};
