// Pontos extras da Classificação Geral: ficam marcados em team.extras, ex.: { uniforme: true }
export const EXTRA_POINTS = 10;

export const TEAM_EXTRAS = [
  { id: 'uniforme', label: 'Uniforme', icon: '👕' },
  { id: 'bandeira', label: 'Bandeira', icon: '🚩' }
];

export const getExtraPoints = (team) => TEAM_EXTRAS.filter((extra) => team.extras?.[extra.id]).length * EXTRA_POINTS;

// Usado ao reiniciar o torneio
export const clearExtras = (teams) => teams.map((team) => (team.extras ? { ...team, extras: {} } : team));
