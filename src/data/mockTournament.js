import { MALE_FIRST, FEMALE_FIRST, SURNAMES } from '../utils/sampleNames';

export const initialScoringRules = {
  firstPlace: 100,
  secondPlace: 70,
  thirdPlace: 50,
  fourthPlace: 35,
  quarterFinalist: 20,
  bonusPerMatchWin: 5,
  title: "Regulamento Oficial do Torneio Inter-Equipes",
  rulesText: `1. FORMATO DE DISPUTA DOS JOGOS:
- Todas as partidas serão disputadas em 1 SET ÚNICO ATÉ 6 GAMES.
- Em caso de empate em 5 x 5, o set vai a 7 games (vitória por 7 x 5).
- Em caso de empate em 6 x 6, será disputado um TIE-BREAK DE 7 PONTOS (com vantagem mínima obrigatória de 2 pontos, ex: 7-5, 8-6, 9-7).

2. SISTEMA DE DISPUTA (GRUPOS E MATA-MATA):
- As equipes serão divididas em grupos de 3 ou 4 equipes conforme o número de inscritos na categoria.
- Fase de Grupos: Todos jogam contra todos dentro do grupo (Round Robin).
- Classificam-se as 2 (DUAS) MELHORES EQUIPES de cada grupo para a fase eliminatória (Mata-Mata).
- Critérios de desempate no grupo:
  1º Maior número de vitórias
  2º Maior saldo de games (Games Pró - Games Contra)
  3º Maior número de games pró
  4º Confronto direto (quando empate entre duas equipes)

3. PONTUAÇÃO GERAL DE EQUIPES:
- Campeão da Categoria: 100 pontos
- Vice-Campeão: 70 pontos
- 3º Lugar: 50 pontos
- 4º Lugar: 35 pontos
- Quartas de final / Participação: 20 pontos
- Bônus por partida vencida: +5 pontos

4. TOLERÂNCIA:
- Tolerância máxima de 10 minutos para apresentação na quadra designada.`
};

// ============================================================
// TORNEIO PADRÃO (EXEMPLO): 6 equipes x 12 categorias
// Masculino e Feminino A–D: 3 atletas por equipe
// Mista A–D: 1 homem + 1 mulher por equipe
// Para iniciar um torneio novo use "Limpar Nomes dos Atletas".
// ============================================================

export const initialTeams = [
  { id: "team-1", name: "Tubarões da Areia", shortName: "TUB", color: "#06b6d4", secondaryColor: "#083344", captain: "Rodrigo Alencar", contact: "(11) 98877-1122", city: "Santos - SP", logoText: "🦈" },
  { id: "team-2", name: "Leões do Padel & Tennis", shortName: "LEO", color: "#ffb703", secondaryColor: "#451a03", captain: "Felipe Bernardes", contact: "(19) 99123-4567", city: "Campinas - SP", logoText: "🦁" },
  { id: "team-3", name: "Valkyrias Beach Club", shortName: "VAL", color: "#ec4899", secondaryColor: "#500724", captain: "Camila Guimarães", contact: "(11) 97321-9988", city: "São Paulo - SP", logoText: "⚡" },
  { id: "team-4", name: "Fênix Esporte Clube", shortName: "FNX", color: "#00a896", secondaryColor: "#022c22", captain: "Marcelo Dantas", contact: "(13) 98112-3344", city: "Guarujá - SP", logoText: "🔥" },
  { id: "team-5", name: "Águias do Litoral", shortName: "AGU", color: "#3b82f6", secondaryColor: "#172554", captain: "Ricardo Fonseca", contact: "(27) 99845-2211", city: "Vitória - ES", logoText: "🦅" },
  { id: "team-6", name: "Reis da Orla", shortName: "REI", color: "#8b5cf6", secondaryColor: "#2e1065", captain: "Helena Duarte", contact: "(21) 98760-5544", city: "Rio de Janeiro - RJ", logoText: "👑" }
];

const CATEGORY_GROUPS = [
  { prefix: "Masculino", gender: "M", key: "masc", athletes: 3 },
  { prefix: "Feminino", gender: "F", key: "fem", athletes: 3 },
  { prefix: "Mista", gender: "X", key: "mista", athletes: 2 }
];
const CATEGORY_LEVELS = ["A", "B", "C", "D"];

export const initialCategories = CATEGORY_GROUPS.flatMap((group) =>
  CATEGORY_LEVELS.map((level) => ({
    id: `cat-${group.key}-${level.toLowerCase()}`,
    name: `${group.prefix} ${level}`,
    gender: group.gender,
    level,
    matchFormat: "1 Set até 6 games (5x5 vai a 7, 6x6 tiebreak de 7)",
    description:
      group.gender === "X"
        ? `Mista ${level} — 1 homem + 1 mulher por equipe`
        : `${group.prefix} ${level} — 3 atletas por equipe`
  }))
);

// Nomes fixos (sempre os mesmos) para o torneio de exemplo.
// A combinação nome + sobrenome abaixo nunca se repete dentro do torneio.
const exampleName = (firstNames, index) =>
  `${firstNames[index % firstNames.length]} ${SURNAMES[(index * 7 + Math.floor(index / firstNames.length)) % SURNAMES.length]}`;

const buildInitialAthletes = () => {
  const athletes = [];
  let menIndex = 0;
  let womenIndex = 0;
  initialTeams.forEach((team) => {
    initialCategories.forEach((cat) => {
      const group = CATEGORY_GROUPS.find((g) => g.gender === cat.gender);
      for (let slot = 0; slot < group.athletes; slot++) {
        const isWoman = cat.gender === "F" || (cat.gender === "X" && slot === 1);
        athletes.push({
          id: `ath-${team.id}-${cat.id}-${slot + 1}`,
          name: isWoman ? exampleName(FEMALE_FIRST, womenIndex++) : exampleName(MALE_FIRST, menIndex++),
          teamId: team.id,
          categoryId: cat.id
        });
      }
    });
  });
  return athletes;
};

export const initialAthletes = buildInitialAthletes();

export const initialCourts = [
  { id: "court-1", name: "Quadra 1 - Central", surface: "Areia Coberta (Arena Show)", status: "livre", currentMatchId: null },
  { id: "court-2", name: "Quadra 2 - Patrocinador", surface: "Areia Externa", status: "livre", currentMatchId: null },
  { id: "court-3", name: "Quadra 3 - Sunset", surface: "Areia Fina", status: "livre", currentMatchId: null },
  { id: "court-4", name: "Quadra 4 - Pro Court", surface: "Areia Tratada", status: "livre", currentMatchId: null }
];

// Os jogos são criados pelo sorteio do chaveamento (menu Chaveamento → sortear categorias).
export const initialMatches = [];
