import React, { useMemo, useState } from 'react';
import { AlertTriangle, CalendarClock, CheckCircle2, Lock, RotateCcw, Undo2, X } from 'lucide-react';
import { entryPair, entryTeamId } from '../utils/entrants';
import { buildBoard, moveChanges } from '../utils/scheduleBoard';
import { formatMatchDate, isMatchLocked } from '../utils/scheduler6';

const groupColor = (index) => `hsl(${(index * 137 + 175) % 360} 75% 62%)`;

/**
 * Todos os jogos em mini cards, usado pelos três torneios: horários nas linhas e quadras nas colunas.
 * Muda de lugar arrastando ou tocando no jogo e depois no destino (espaço livre ou outro jogo, que troca com ele).
 */
export const MiniCardBoard = ({
  games: matches,
  courts,
  teams,
  duration,
  conflicts,
  // Grupo de cores e de filtro: categoria ou fase
  groups,
  groupIdOf,
  groupId,
  onGroupChange,
  groupsLabel,
  titleOf,
  subtitleOf,
  renderName,
  actionsOf,
  onPlace,
  onUndo,
  canUndo,
  onEdit,
  editLabel = 'Dia e horário',
  undatedLabel = 'Dia a definir',
  emptyText
}) => {
  const [teamId, setTeamId] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [dropKey, setDropKey] = useState(null); // destino sob o card arrastado

  const { days, waiting } = useMemo(() => buildBoard(matches, courts, duration), [matches, courts, duration]);
  const conflictCount = Object.keys(conflicts).length;

  const selected = matches.find((m) => m.id === selectedId);
  const moving = selected && !isMatchLocked(selected) ? selected : null;
  const courtName = (id) => courts.find((c) => c.id === id)?.name;
  const groupOf = (m) => groups.find((g) => g.id === groupIdOf(m));
  const titleFor = (m) => titleOf?.(m) || groupOf(m)?.name || '';

  const isDimmed = (m) =>
    (groupId !== 'all' && groupIdOf(m) !== groupId) || (teamId !== 'all' && ![m.team1Id, m.team2Id].some((id) => entryTeamId(id) === teamId));

  const place = (match, target) => {
    setSelectedId(null);
    setDropKey(null);
    if (!match || isMatchLocked(match) || target?.id === match.id) return;
    if (target?.id && isMatchLocked(target)) {
      window.alert('Este jogo já começou ou terminou e não pode mudar de lugar.');
      return;
    }
    onPlace(moveChanges(match, target));
  };

  const handleCardClick = (m) => {
    if (m.id === selectedId) setSelectedId(null);
    else if (moving && !isMatchLocked(m)) place(moving, m);
    else setSelectedId(m.id);
  };

  // Área que recebe um card arrastado
  const dropZone = (key, target) => ({
    onDragOver: (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (dropKey !== key) setDropKey(key);
    },
    onDrop: (e) => {
      e.preventDefault();
      e.stopPropagation();
      place(matches.find((m) => m.id === e.dataTransfer.getData('text/plain')), target);
    }
  });

  const renderSide = (m, side) => {
    const team = teams.find((t) => t.id === entryTeamId(m[`team${side}Id`]));
    const pair = entryPair(m[`team${side}Id`]);
    return (
      <span className={`mini-team ${m.status === 'encerrada' && m.winnerId === m[`team${side}Id`] ? 'is-winner' : ''}`}>
        <i style={{ background: team?.color || 'var(--text-muted)' }} />
        <span>{renderName(m, side, team?.name)}</span>
        {pair && <b title={`Dupla ${pair}`}>D{pair}</b>}
      </span>
    );
  };

  const renderCard = (m) => {
    const locked = isMatchLocked(m);
    const live = m.status === 'em_andamento';
    const reasons = conflicts[m.id];
    const score = m.seriesScore ? [m.seriesScore.winsT1, m.seriesScore.winsT2] : [m.score?.gamesT1 ?? 0, m.score?.gamesT2 ?? 0];
    const classes = ['mini-card', m.id === selectedId && 'is-selected', reasons && 'has-conflict', live && 'is-live', m.status === 'encerrada' && 'is-done', isDimmed(m) && 'is-dimmed', dropKey === m.id && 'is-drop'];
    return (
      <button
        key={m.id}
        type="button"
        className={classes.filter(Boolean).join(' ')}
        style={{ '--cat': groupColor(groups.indexOf(groupOf(m))) }}
        aria-pressed={m.id === selectedId}
        title={[
          [titleFor(m), subtitleOf?.(m)].filter(Boolean).join(' • '),
          m.team1Players && `${m.team1Players} x ${m.team2Players}`,
          ...(reasons || [])
        ]
          .filter(Boolean)
          .join('\n')}
        draggable={!locked}
        onDragStart={(e) => {
          e.dataTransfer.setData('text/plain', m.id);
          e.dataTransfer.effectAllowed = 'move';
          setSelectedId(m.id);
        }}
        onDragEnd={() => setDropKey(null)}
        {...(locked ? {} : dropZone(m.id, m))}
        onClick={() => handleCardClick(m)}
      >
        <span className="mini-head">
          <strong>{titleFor(m)}</strong>
          {reasons && <AlertTriangle size={12} aria-label={`Conflito: ${reasons.join('; ')}`} />}
          {live && <em>AO VIVO</em>}
          {m.status === 'encerrada' && <Lock size={10} aria-label="Encerrado" />}
        </span>
        {subtitleOf && <span className="mini-phase">{subtitleOf(m)}</span>}
        {renderSide(m, 1)}
        {renderSide(m, 2)}
        {locked && (
          <span className="mini-score">
            {score[0]} x {score[1]}
          </span>
        )}
      </button>
    );
  };

  const renderSlot = (date, time, court, games) => {
    const key = `${date}|${time}|${court.id}`;
    const target = { matchDate: date || null, startTime: time, courtId: court.id };
    return (
      <div key={key} className={`board-cell ${dropKey === key ? 'is-drop' : ''}`} {...dropZone(key, target)}>
        {games.map(renderCard)}
        {games.length === 0 && (
          <button type="button" className={`board-free ${moving ? 'is-target' : ''}`} disabled={!moving} aria-label={`${moving ? 'Mover para' : 'Livre:'} ${court.name} às ${time}`} onClick={() => place(moving, target)}>
            {moving ? 'Mover para cá' : 'livre'}
          </button>
        )}
      </div>
    );
  };

  if (matches.length === 0) {
    return (
      <div className="glass-card" style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2.5rem 1rem' }}>
        {emptyText}
      </div>
    );
  }

  return (
    <div className="schedule-board">
      <div className="board-tools">
        <select className="form-control" aria-label={`Destacar ${groupsLabel}`} value={groupId} onChange={(e) => onGroupChange(e.target.value)}>
          <option value="all">Todas as {groupsLabel} ({matches.length} jogos)</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name} ({matches.filter((m) => groupIdOf(m) === g.id).length})
            </option>
          ))}
        </select>
        <select className="form-control" aria-label="Destacar equipe" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
          <option value="all">Todas as equipes</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <button type="button" className="btn btn-secondary" disabled={!canUndo} onClick={onUndo}>
          <Undo2 size={15} />
          <span>Desfazer</span>
        </button>
        <span className={`board-check ${conflictCount ? 'is-bad' : ''}`} role="status">
          {conflictCount ? <AlertTriangle size={15} /> : <CheckCircle2 size={15} />}
          {conflictCount ? `${conflictCount} ${conflictCount === 1 ? 'jogo com conflito' : 'jogos com conflito'}` : 'Sem conflitos'}
        </span>
      </div>
      <p className="board-help">Arraste um jogo, ou toque nele e depois no destino. Em cima de outro jogo, os dois trocam de lugar.</p>

      {waiting.length > 0 && (
        <section className={`board-waiting ${dropKey === 'waiting' ? 'is-drop' : ''}`} {...dropZone('waiting', null)}>
          <h3>Sem horário ({waiting.length})</h3>
          <div className="board-waiting-grid">{waiting.map(renderCard)}</div>
        </section>
      )}

      {days.map(({ date, count, rows }) => (
        <section key={date || 'sem-dia'} className="board-day">
          <h3>
            {date ? formatMatchDate(date) : undatedLabel} <small>{count} jogos</small>
          </h3>
          <div className="board-scroll">
            <div className="board-grid" style={{ gridTemplateColumns: `58px repeat(${courts.length}, minmax(150px, 1fr))` }}>
              <div className="board-corner" />
              {courts.map((c) => (
                <div key={c.id} className="board-court">
                  {c.name}
                </div>
              ))}
              {rows.map(({ time, cells }) => (
                <React.Fragment key={time}>
                  <div className="board-time">{time}</div>
                  {courts.map((c) => renderSlot(date, time, c, cells[c.id]))}
                </React.Fragment>
              ))}
            </div>
          </div>
        </section>
      ))}

      {selected && (
        <div className="board-bar" role="region" aria-label="Jogo selecionado">
          <div className="board-bar-info">
            <strong>
              {selected.team1Label || 'A definir'} x {selected.team2Label || 'A definir'}
            </strong>
            <span>
              {[titleFor(selected), subtitleOf?.(selected), formatMatchDate(selected.matchDate), selected.startTime || 'sem horário', courtName(selected.courtId)].filter(Boolean).join(' • ')}
            </span>
            {conflicts[selected.id]?.map((r) => (
              <span key={r} className="board-bar-alert">
                <AlertTriangle size={12} /> {r}
              </span>
            ))}
            {!moving && <span>Este jogo já começou ou terminou: o horário não muda mais.</span>}
          </div>
          <div className="board-bar-actions">
            {moving && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setSelectedId(null);
                  onEdit(selected);
                }}
              >
                <CalendarClock size={14} /> {editLabel}
              </button>
            )}
            {moving?.startTime && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => place(moving, null)}>
                <RotateCcw size={14} /> Tirar horário
              </button>
            )}
            {actionsOf(selected).map(({ label, icon: Icon, primary, disabled, onClick }) => (
              <button key={label} type="button" className={`btn ${primary ? 'btn-primary' : 'btn-secondary'} btn-sm`} disabled={disabled} onClick={onClick}>
                <Icon size={14} /> {label}
              </button>
            ))}
            <button type="button" className="btn btn-secondary btn-sm" aria-label="Fechar seleção" onClick={() => setSelectedId(null)}>
              <X size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
