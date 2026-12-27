// Identifica a fase do mata-mata pelo nome do jogo
export const isThirdPhase = (phase = '') => /3[º°o]|terceiro|bronze/i.test(phase);
export const isSemiPhase = (phase = '') => /semi/i.test(phase);
export const isQuarterPhase = (phase = '') => /quartas/i.test(phase);
export const isFinalPhase = (phase = '') =>
  /final/i.test(phase) && !isSemiPhase(phase) && !isQuarterPhase(phase) && !isThirdPhase(phase);
