import React, { useState } from 'react';
import { AlertCircle, Check, UserCheck, X } from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import { entryPair, isAthleteOf } from '../../utils/entrants';
import { getPairOptions, validatePair } from '../../utils/futevolei';

/** Escalação do futevôlei: quem joga por cada dupla neste jogo. */
export const PairLineupModal = () => {
  const { coachLineupMatch, matches } = useTournament();
  if (!coachLineupMatch) return null;
  const match = matches.find((m) => m.id === coachLineupMatch.id) || coachLineupMatch;
  return <PairLineupForm key={match.id} match={match} />;
};

const PairLineupForm = ({ match }) => {
  const { setCoachLineupMatch, savePairLineup, athletes, matches, entrants, categories } = useTournament();
  const sides = [1, 2].map((side) => {
    const entryId = match[`team${side}Id`];
    return {
      side,
      entrant: entrants.find((e) => e.id === entryId),
      confirmed: !!match[`lineupTeam${side}Confirmed`],
      options: entryId ? getPairOptions(athletes, matches, entryId, match.categoryId) : [],
      titular: athletes.filter((a) => a.categoryId === match.categoryId && entryId && isAthleteOf(a, entryId)).map((a) => a.name)
    };
  });
  // Começa com a escalação já feita ou, se ainda não há, com os titulares da dupla
  const [pairs, setPairs] = useState(() =>
    sides.map(({ side, confirmed, titular }) => {
      const [a = '', b = ''] = confirmed ? (match.lineupGame1?.[`t${side}Players`] || '').split(' & ') : titular;
      return [a, b];
    })
  );
  const [error, setError] = useState('');
  const close = () => setCoachLineupMatch(null);

  const change = (index, slot, name) => {
    setError('');
    setPairs((prev) => prev.map((p, i) => (i === index ? p.map((n, j) => (j === slot ? name : n)) : p)));
  };

  const handleSave = (e) => {
    e.preventDefault();
    for (const [i, { entrant, options }] of sides.entries()) {
      const problem = validatePair(pairs[i], options);
      if (problem) {
        setError(`${entrant.name}: ${problem}`);
        return;
      }
    }
    savePairLineup(match.id, { 1: pairs[0], 2: pairs[1] });
    close();
  };

  const ready = sides.every((s) => s.entrant);
  return (
    <div className="modal-overlay" onClick={close}>
      <form className="modal-content" role="dialog" aria-modal="true" aria-labelledby="pair-lineup-title" onClick={(e) => e.stopPropagation()} onSubmit={handleSave}>
        <div className="modal-header">
          <div>
            <h3 id="pair-lineup-title">
              <UserCheck size={20} color="#06b6d4" />
              <span>Escalação do jogo</span>
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {categories.find((c) => c.id === match.categoryId)?.name} • {match.phase}
            </span>
          </div>
          <button type="button" className="modal-close-btn" aria-label="Fechar" onClick={close}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {!ready && <p style={{ color: 'var(--text-secondary)' }}>As duplas deste jogo ainda não foram definidas.</p>}
          {ready &&
            sides.map(({ side, entrant, options, confirmed }, i) => (
              <fieldset key={side} className="pair-field" style={{ borderLeftColor: entrant.color }}>
                <legend>
                  {entrant.name} {confirmed && <Check size={14} color="#2dd4bf" aria-label="escalada" />}
                </legend>
                {[0, 1].map((slot) => (
                  <select key={slot} required className="form-control" aria-label={`Dupla ${entryPair(entrant.id)}, atleta ${slot + 1}`} value={pairs[i][slot]} onChange={(e) => change(i, slot, e.target.value)}>
                    <option value="">Atleta {slot + 1}</option>
                    {options.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                ))}
                {options.length < 2 && <small>Faltam atletas nesta dupla. Cadastre na aba Equipes.</small>}
              </fieldset>
            ))}
          {error && (
            <p role="alert" className="entry-error">
              <AlertCircle size={14} /> {error}
            </p>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={close}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={!ready}>
            <Check size={16} />
            <span>Confirmar escalação</span>
          </button>
        </div>
      </form>
    </div>
  );
};
