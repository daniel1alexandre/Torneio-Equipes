// Gerador de nomes de exemplo (atletas e equipes) para testes e demonstrações.
// Todos os nomes são fictícios, montados aleatoriamente a partir das listas abaixo.

export const MALE_FIRST = [
  'Lucas', 'Pedro', 'Gabriel', 'Rafael', 'Bruno', 'Thiago', 'Marcelo', 'Vinicius', 'Felipe', 'Gustavo',
  'Rodrigo', 'Diego', 'André', 'Leonardo', 'Mateus', 'Eduardo', 'Caio', 'Henrique', 'Daniel', 'Fábio',
  'Ricardo', 'Renato', 'Igor', 'Murilo', 'Otávio', 'Samuel', 'Vitor', 'João', 'Arthur', 'Heitor'
];

export const FEMALE_FIRST = [
  'Fernanda', 'Juliana', 'Mariana', 'Beatriz', 'Camila', 'Larissa', 'Patrícia', 'Amanda', 'Carolina', 'Letícia',
  'Gabriela', 'Isabela', 'Natália', 'Bruna', 'Aline', 'Renata', 'Luana', 'Vanessa', 'Raquel', 'Bianca',
  'Helena', 'Laura', 'Manuela', 'Sofia', 'Valentina', 'Daniela', 'Priscila', 'Tatiane', 'Yasmin', 'Lívia'
];

export const SURNAMES = [
  'Silva', 'Santos', 'Oliveira', 'Souza', 'Costa', 'Pereira', 'Almeida', 'Ferreira', 'Rodrigues', 'Lima',
  'Carvalho', 'Gomes', 'Ribeiro', 'Martins', 'Rocha', 'Barbosa', 'Araújo', 'Moura', 'Cardoso', 'Teixeira',
  'Nogueira', 'Prado', 'Guedes', 'Siqueira', 'Dantas', 'Vilela', 'Neves', 'Ramos', 'Castro', 'Monteiro',
  'Pacheco', 'Freitas', 'Brandão', 'Moreira', 'Fonseca', 'Andrade', 'Campos', 'Duarte', 'Pinheiro', 'Sales'
];

const TEAM_PREFIX = [
  'Tubarões', 'Leões', 'Falcões', 'Panteras', 'Tigres', 'Águias', 'Lobos', 'Golfinhos', 'Raios', 'Titãs',
  'Guerreiros', 'Piratas', 'Dragões', 'Gaviões', 'Corsários', 'Furacões', 'Orcas', 'Jaguares'
];

const TEAM_SUFFIX = [
  'da Areia', 'do Litoral', 'Beach Club', 'Esporte Clube', 'da Orla', 'do Sol', 'Beach Tennis',
  'da Praia', 'Arena', 'do Atlântico', 'Team', 'da Baía'
];

// Mesmos ícones oferecidos no seletor de emoji do cadastro de equipes
const TEAM_ICONS = ['⚡', '🦈', '🦁', '🔥', '🦅', '🛡️', '👑', '⭐'];

const TEAM_COLORS = ['#028090', '#00a896', '#ffb703', '#f4a261', '#e76f51', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#22c55e', '#ef4444', '#14b8a6'];

const CITIES = [
  'Vitória - ES', 'Vila Velha - ES', 'Santos - SP', 'Guarujá - SP', 'Rio de Janeiro - RJ', 'Niterói - RJ',
  'Florianópolis - SC', 'Balneário Camboriú - SC', 'Salvador - BA', 'Recife - PE', 'Fortaleza - CE',
  'Natal - RN', 'Maceió - AL', 'João Pessoa - PB', 'Brasília - DF', 'Belo Horizonte - MG'
];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

const normalize = (s) => (s || '').trim().toLowerCase();

/**
 * Gera um nome completo fictício.
 * @param {'M'|'F'} gender  M = masculino, F = feminino
 * @param {Iterable<string>} usedNames nomes já existentes (evita repetição)
 */
export const generatePersonName = (gender = 'M', usedNames = []) => {
  const used = new Set([...usedNames].map(normalize));
  const firstList = gender === 'F' ? FEMALE_FIRST : MALE_FIRST;
  for (let i = 0; i < 200; i++) {
    const candidate = `${pick(firstList)} ${pick(SURNAMES)}`;
    if (!used.has(normalize(candidate))) return candidate;
  }
  // Fallback: sobrenome composto garante unicidade em listas muito grandes
  return `${pick(firstList)} ${pick(SURNAMES)} ${pick(SURNAMES)}`;
};

/** Quantidade de atletas de exemplo gerados por equipe nas categorias Masculina e Feminina. */
export const SAMPLE_ATHLETES_PER_CATEGORY = 3;

/**
 * Gêneros dos atletas de exemplo de uma equipe numa categoria.
 * 'M' → 3 homens, 'F' → 3 mulheres, 'X' (mista) → sempre 1 homem + 1 mulher.
 */
export const categoryAthleteGenders = (categoryGender, count = SAMPLE_ATHLETES_PER_CATEGORY) => {
  if (categoryGender === 'X') return ['M', 'F'];
  return Array.from({ length: count }, () => (categoryGender === 'F' ? 'F' : 'M'));
};

/** Gêneros dos 2 atletas de uma dupla de futevôlei. Kids de exemplo: Dupla 1 de meninos e Dupla 2 de meninas. */
export const futevoleiPairGenders = (categoryGender, pair) => {
  if (categoryGender === 'X') return ['M', 'F'];
  const g = categoryGender === 'F' || (categoryGender === 'K' && pair === 2) ? 'F' : 'M';
  return [g, g];
};

/** Nome vazio ou genérico ("Homem 1", "Mulher 2") = vaga ainda sem atleta real. */
export const isPlaceholderAthleteName = (name) =>
  !name || !name.trim() || /^(homem|mulher)\s*\d+$/i.test(name.trim());

/** Gera a identidade completa de uma equipe fictícia (nome, sigla, cor, ícone, cidade, capitão). */
export const generateTeamIdentity = (usedTeamNames = []) => {
  const used = new Set([...usedTeamNames].map(normalize));
  let name = '';
  for (let i = 0; i < 200; i++) {
    name = `${pick(TEAM_PREFIX)} ${pick(TEAM_SUFFIX)}`;
    if (!used.has(normalize(name))) break;
  }
  const captainGender = Math.random() < 0.5 ? 'M' : 'F';
  const ddd = String(11 + Math.floor(Math.random() * 80));
  const phone = `(${ddd}) 9${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`;
  return {
    name,
    shortName: name.replace(/[^A-Za-zÀ-ÿ]/g, '').substring(0, 3).toUpperCase(),
    color: pick(TEAM_COLORS),
    logoText: pick(TEAM_ICONS),
    city: pick(CITIES),
    captain: generatePersonName(captainGender),
    contact: phone
  };
};
