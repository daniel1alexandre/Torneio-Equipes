import React, { useState } from 'react';
import { AlertCircle, CalendarDays, Check, Copy, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import { DEFAULT_TOURNAMENT_NAME, formatMatchDate, getCategorySchedule, getChosenCourts, validateCategorySchedules } from '../../utils/scheduler6';

/** Dia + início + fim, usado em cada categoria e no preenchimento rápido. */
const DayFields = ({ day, onChange, label }) => (
  <>
    <input type="date" className="form-control" style={{ width: '160px' }} aria-label={`Dia ${label}`} value={day.date} onChange={(e) => onChange({ ...day, date: e.target.value })} />
    <input type="time" className="form-control" style={{ width: '115px' }} aria-label={`Início ${label}`} value={day.start} onChange={(e) => onChange({ ...day, start: e.target.value })} />
    <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>até</span>
    <input type="time" className="form-control" style={{ width: '115px' }} aria-label={`Fim ${label}`} value={day.end} onChange={(e) => onChange({ ...day, end: e.target.value })} />
  </>
);

/** Quadras em que a categoria joga. Nenhuma marcada = qualquer quadra livre. */
const CourtPicker = ({ courts, chosen, onChange, label }) => {
  const ids = chosen.map((c) => c.id);
  const chip = (key, text, active, onClick) => (
    <button key={key} type="button" aria-pressed={active} className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`} onClick={onClick}>
      {active && <Check size={13} />}
      <span>{text}</span>
    </button>
  );
  return (
    <div role="group" aria-label={`Quadras ${label}`} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
      <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Quadras:</span>
      {chip('any', 'Qualquer', ids.length === 0, () => onChange([]))}
      {courts.map((c) => chip(c.id, c.name, ids.includes(c.id), () => onChange(ids.includes(c.id) ? ids.filter((id) => id !== c.id) : [...ids, c.id])))}
    </div>
  );
};

/**
 * Configuração de Programação: quais categorias jogam, em quais dias, horários e quadras.
 * As alterações são salvas na hora; a grade só muda ao clicar em "Gerar Programação".
 */
export const CategoryScheduleConfig = () => {
  const { categories, matches, courts, scheduleConfig, setScheduleConfig, generateScheduleFromConfig } = useTournament();
  const [bulkDay, setBulkDay] = useState({ date: '', start: scheduleConfig.startTime || '08:00', end: scheduleConfig.endTime || '20:00' });
  const [feedback, setFeedback] = useState(null); // { type: 'ok' | 'warn' | 'error', lines: [] }

  const updateCategory = (catId, changes) => {
    setFeedback(null);
    setScheduleConfig((prev) => ({
      ...prev,
      categories: { ...prev.categories, [catId]: { ...getCategorySchedule(prev, catId), ...changes } }
    }));
  };

  const applyToAll = () => {
    setFeedback(null);
    setScheduleConfig((prev) => ({
      ...prev,
      categories: {
        ...prev.categories,
        ...Object.fromEntries(
          categories
            .filter((c) => getCategorySchedule(prev, c.id).enabled)
            .map((c) => [c.id, { ...getCategorySchedule(prev, c.id), days: [{ ...bulkDay }] }])
        )
      }
    }));
  };

  const handleGenerate = () => {
    const errors = validateCategorySchedules(scheduleConfig, categories);
    if (matches.length === 0) errors.unshift('Ainda não há jogos: gere os grupos na aba Chaveamento primeiro.');
    if (courts.length === 0) errors.unshift('Cadastre ao menos uma quadra na aba 1.');
    if (errors.length > 0) {
      setFeedback({ type: 'error', lines: [...new Set(errors)] });
      return;
    }
    const hasSchedule = matches.some((m) => m.startTime && m.status !== 'encerrada' && m.status !== 'em_andamento');
    if (hasSchedule && !window.confirm('Refazer a programação? Os dias, horários e quadras dos jogos que ainda não começaram serão substituídos.')) return;

    const { scheduledCount, unplaced } = generateScheduleFromConfig();
    const missing = categories.filter((c) => unplaced[c.id]).map((c) => `${c.name}: ${unplaced[c.id]} jogo(s) não couberam. Aumente o período, adicione um dia ou marque mais quadras.`);
    setFeedback({
      type: missing.length > 0 ? 'warn' : 'ok',
      lines: [`${scheduledCount} jogos programados. Veja e mude os jogos na aba 3.`, ...missing]
    });
  };

  const feedbackColor = { ok: '#2dd4bf', warn: '#ffb703', error: '#f87171' }[feedback?.type];

  return (
    <div className="glass-card">
      <h3 style={{ color: '#fff', fontSize: '1.25rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <CalendarDays size={20} color="#06b6d4" />
        <span>Configuração de Programação</span>
      </h3>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
        Marque as categorias que vão jogar e defina os dias, horários e quadras de cada uma.
      </p>

      <div className="form-group" style={{ maxWidth: '460px' }}>
        <label htmlFor="tournament-name">Nome do Torneio (sai na impressão)</label>
        <input
          id="tournament-name"
          type="text"
          className="form-control"
          placeholder={DEFAULT_TOURNAMENT_NAME}
          value={scheduleConfig.tournamentName || ''}
          onChange={(e) => setScheduleConfig((prev) => ({ ...prev, tournamentName: e.target.value }))}
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', padding: '0.85rem 1rem', margin: '1rem 0', background: 'rgba(6, 182, 212, 0.1)', border: '1px solid rgba(6, 182, 212, 0.3)', borderRadius: 'var(--radius-md)' }}>
        <strong style={{ color: '#22d3ee', fontSize: '0.85rem' }}>Preencher todas:</strong>
        <DayFields day={bulkDay} onChange={setBulkDay} label="para todas" />
        <button type="button" className="btn btn-secondary btn-sm" disabled={!bulkDay.date} onClick={applyToAll}>
          <Copy size={14} />
          <span>Aplicar às categorias marcadas</span>
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        {categories.map((cat) => {
          const { enabled, days } = getCategorySchedule(scheduleConfig, cat.id);
          const count = matches.filter((m) => m.categoryId === cat.id).length;
          const setDays = (next) => updateCategory(cat.id, { days: next });
          return (
            <div key={cat.id} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-start', padding: '0.75rem 1rem', background: 'rgba(0,0,0,0.25)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', opacity: enabled ? 1 : 0.6 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '190px', minHeight: '40px', cursor: 'pointer' }}>
                <input type="checkbox" style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }} checked={enabled} onChange={(e) => updateCategory(cat.id, { enabled: e.target.checked })} />
                <span>
                  <strong style={{ color: '#fff', display: 'block' }}>{cat.name}</strong>
                  <small style={{ color: 'var(--text-muted)' }}>{count} jogos</small>
                </span>
              </label>

              {enabled ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1, minWidth: '260px' }}>
                  {days.map((day, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                      <DayFields day={day} label={`${i + 1} de ${cat.name}`} onChange={(next) => setDays(days.map((d, j) => (j === i ? next : d)))} />
                      {day.date && <span style={{ color: 'var(--accent-cyan)', fontSize: '0.78rem', fontWeight: 700 }}>{formatMatchDate(day.date)}</span>}
                      {days.length > 1 && (
                        <button type="button" className="btn btn-secondary btn-sm" style={{ color: '#f87171' }} title={`Remover este dia de ${cat.name}`} onClick={() => setDays(days.filter((_, j) => j !== i))}>
                          <Trash2 size={13} />
                        </button>
                      )}
                      {i === days.length - 1 && (
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDays([...days, { ...day, date: '' }])}>
                          <Plus size={13} />
                          <span>Outro dia</span>
                        </button>
                      )}
                    </div>
                  ))}
                  <CourtPicker
                    courts={courts}
                    chosen={getChosenCourts(scheduleConfig, cat.id, courts)}
                    label={`de ${cat.name}`}
                    onChange={(courtIds) => updateCategory(cat.id, { courtIds })}
                  />
                </div>
              ) : (
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', alignSelf: 'center' }}>Não entra na programação</span>
              )}
            </div>
          );
        })}
      </div>

      {feedback && (
        <div role="status" style={{ marginTop: '1rem', padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', border: `1px solid ${feedbackColor}`, background: 'rgba(0,0,0,0.3)', color: feedbackColor, fontSize: '0.85rem', display: 'flex', gap: '8px' }}>
          {feedback.type === 'ok' ? <Check size={16} style={{ flexShrink: 0 }} /> : <AlertCircle size={16} style={{ flexShrink: 0 }} />}
          <div style={{ flex: 1 }}>{feedback.lines.map((line) => <div key={line}>{line}</div>)}</div>
          <button type="button" aria-label="Fechar aviso" style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }} onClick={() => setFeedback(null)}>
            <X size={14} />
          </button>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1.25rem' }}>
        <button type="button" className="btn btn-primary" onClick={handleGenerate}>
          <Sparkles size={16} />
          <span>Gerar Programação</span>
        </button>
        <small style={{ color: 'var(--text-muted)' }}>
          {courts.length} quadra(s) • {scheduleConfig.matchDuration || 45} min por jogo (ajuste na aba 1). Os dias, horários e quadras acima são salvos automaticamente.
        </small>
      </div>
    </div>
  );
};
