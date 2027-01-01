import { MALE_FIRST, FEMALE_FIRST, SURNAMES, futevoleiPairGenders } from '../utils/sampleNames';
import { PAIRS } from '../utils/entrants';
import { initialTeams as teams6 } from './mockTournament';

// ============================================================
// FUTEVÔLEI (EXEMPLO): 6 ou 9 equipes x 7 categorias, 2 duplas por categoria.
// Os ids das equipes começam com 'fv-': é assim que o servidor sabe de qual torneio é o login.
// ============================================================
const EXTRA_TEAMS = [
  { name: 'Guerreiros da Praia', shortName: 'GUE', color: '#ef4444', secondaryColor: '#450a0a', captain: 'Bruno Sales', contact: '(27) 99777-1010', city: 'Vila Velha - ES', logoText: '🛡️' },
  { name: 'Estrelas do Mar', shortName: 'EST', color: '#22c55e', secondaryColor: '#052e16', captain: 'Larissa Campos', contact: '(27) 99666-2020', city: 'Guarapari - ES', logoText: '⭐' },
  { name: 'Raios do Futevôlei', shortName: 'RAI', color: '#f97316', secondaryColor: '#431407', captain: 'Diego Moreira', contact: '(27) 99555-3030', city: 'Serra - ES', logoText: '⚡' }
];

/** As 9 equipes de exemplo; o torneio começa com as 6 primeiras. */
export const presetTeamsFv = [...teams6, ...EXTRA_TEAMS].map((team, i) => ({ ...team, id: `fv-team-${i + 1}` }));
export const TEAM_COUNTS = [6, 9];

const FORMAT = 'Set único de 18 pontos (2 de vantagem)';
const category = (key, name, gender, level, detail) => ({
  id: `fv-${key}`,
  name,
  gender,
  level,
  matchFormat: FORMAT,
  description: `${name}: 2 duplas por equipe${detail}`
});

export const initialCategoriesFv = [
  category('ini-masc', 'Iniciante Masculino', 'M', 'Iniciante', ''),
  category('ini-fem', 'Iniciante Feminino', 'F', 'Iniciante', ''),
  category('ini-mista', 'Iniciante Mista', 'X', 'Iniciante', ', cada uma com 1 homem e 1 mulher'),
  category('est-masc', 'Estreante Masculina', 'M', 'Estreante', ''),
  category('est-fem', 'Estreante Feminina', 'F', 'Estreante', ''),
  category('est-mista', 'Estreante Mista', 'X', 'Estreante', ', cada uma com 1 homem e 1 mulher'),
  category('kids', 'Kids', 'K', 'Kids', '')
];

// Nome e sobrenome combinados sem repetir dentro do exemplo
const exampleName = (firstNames, index) =>
  `${firstNames[index % firstNames.length]} ${SURNAMES[(index * 11 + Math.floor(index / firstNames.length)) % SURNAMES.length]}`;

const counters = { M: 0, F: 0 };
const allAthletes = presetTeamsFv.flatMap((team) =>
  initialCategoriesFv.flatMap((cat) =>
    PAIRS.flatMap((pair) =>
      futevoleiPairGenders(cat.gender, pair).map((g, slot) => ({
        id: `ath-${team.id}-${cat.id}-${pair}${slot + 1}`,
        name: exampleName(g === 'F' ? FEMALE_FIRST : MALE_FIRST, counters[g]++),
        teamId: team.id,
        categoryId: cat.id,
        pair
      }))
    )
  )
);

export const presetAthletesFv = allAthletes;
export const initialTeamsFv = presetTeamsFv.slice(0, 6);
export const initialAthletesFv = allAthletes.filter((a) => initialTeamsFv.some((t) => t.id === a.teamId));

export const initialCourtsFv = [1, 2, 3, 4].map((n) => ({
  id: `court-${n}`,
  name: `Quadra ${n}`,
  surface: 'Areia (Futevôlei)',
  status: 'livre',
  currentMatchId: null
}));

export const initialScoringRulesFv = {
  firstPlace: 100,
  secondPlace: 70,
  thirdPlace: 50,
  fourthPlace: 35,
  quarterFinalist: 20,
  bonusPerMatchWin: 5,
  rulesText: `1. FORMATO DOS JOGOS:
- Cada equipe tem 2 duplas por categoria, e cada dupla joga separada.
- Todos os jogos em SET ÚNICO DE 18 PONTOS, com 2 pontos de vantagem (ex.: 18-16, 19-17, 20-18).

2. SISTEMA DE DISPUTA:
- Duplas sorteadas em grupos, todos contra todos. As duas duplas da mesma equipe ficam em grupos diferentes.
- 6 equipes (12 duplas), grupos de 3: 4 grupos, passam os 2 primeiros para as quartas de final.
- 9 equipes (18 duplas), grupos de 3: 6 grupos, passam os 1ºs colocados e os 2 melhores 2ºs para as quartas de final.
- Grupos de 6 (opcional): com 2 grupos passam os 2 primeiros; com 3 grupos passam os 1ºs e o melhor 2º, direto para as semifinais.
- Desempate no grupo: 1º vitórias; 2º saldo de pontos; 3º pontos marcados.

3. PONTUAÇÃO DAS EQUIPES (somam as duas duplas):
- Campeão: 100 | Vice: 70 | 3º lugar: 50 | 4º lugar: 35 | Eliminado nas quartas: 20
- Cada vitória: +5 pontos

4. DUPLAS FIXAS:
- Cada dupla joga o torneio inteiro com os mesmos atletas. Troca por reserva, só com a autorização da organização.

5. TOLERÂNCIA:
- Máximo de 10 minutos para apresentação na quadra.`
};

// Regulamentos salvos antes das duplas fixas ainda têm a regra de escalação: troca só esse trecho
const OLD_RULE = /4\. ESCALAÇÃO:\r?\n- Obrigatória antes de cada jogo\.[^\r\n]*/;
const [NEW_RULE] = initialScoringRulesFv.rulesText.match(/4\. DUPLAS FIXAS:\r?\n[^\r\n]*/);
export const withoutLineupRule = (rules) =>
  OLD_RULE.test(rules?.rulesText || '') ? { ...rules, rulesText: rules.rulesText.replace(OLD_RULE, NEW_RULE) } : rules;
