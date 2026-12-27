// O que muda entre os torneios que usam as mesmas telas (6 atletas e futevôlei)
import { initialTeams, initialCategories, initialAthletes, initialCourts, initialMatches, initialScoringRules } from './mockTournament';
import { initialTeamsFv, initialCategoriesFv, initialAthletesFv, initialCourtsFv, initialScoringRulesFv } from './mockFutevolei';

export const SPORTS = {
  t6: {
    id: 't6',
    name: 'Torneio 6 Atletas',
    // v3: torneio padrão com 6 equipes e 12 categorias (Masculino/Feminino/Mista A–D)
    storageKey: 'arenamaster_tournament_data_v3',
    teamPrefix: 'team',
    initial: {
      teams: initialTeams,
      categories: initialCategories,
      athletes: initialAthletes,
      courts: initialCourts,
      matches: initialMatches,
      scoringRules: initialScoringRules,
      scheduleConfig: { courtCount: 4, matchDuration: 45, startTime: '08:00', endTime: '20:00' }
    },
    pointsWord: 'Games',
    matchFormat: '1 Set até 6 games',
    bracketIntro: 'Grupos de 3 ou 4 equipes (Round-Robin) com 2 classificados por grupo para a fase eliminatória. Todos os jogos em 1 Set até 6 games.',
    sampleHint: '3 na Masculina/Feminina, 1 homem + 1 mulher na Mista',
    lineupHint: 'Técnico: escalar as duplas do 1º e 2º jogo antes do confronto',
    resultColumns: ['1º jogo', '2º jogo', '3º jogo']
  },
  fv: {
    id: 'fv',
    name: 'Futevôlei',
    isFutevolei: true,
    storageKey: 'arenamaster_futevolei_v1',
    teamPrefix: 'fv-team',
    initial: {
      teams: initialTeamsFv,
      categories: initialCategoriesFv,
      athletes: initialAthletesFv,
      courts: initialCourtsFv,
      matches: [],
      scoringRules: initialScoringRulesFv,
      scheduleConfig: { tournamentName: 'Torneio de Futevôlei', courtCount: 4, matchDuration: 30, startTime: '08:00', endTime: '20:00', groupFormat: 'g3' }
    },
    pointsWord: 'Pontos',
    matchFormat: 'Set único de 18 pontos (2 de vantagem)',
    bracketIntro: 'Cada dupla joga separada: grupos sorteados e depois mata-mata. Todos os jogos em set único de 18 pontos.',
    sampleHint: '2 duplas por categoria, com 1 homem e 1 mulher em cada dupla na Mista',
    lineupHint: 'Escalar as duas duplas antes do jogo',
    resultColumns: ['Placar']
  }
};
