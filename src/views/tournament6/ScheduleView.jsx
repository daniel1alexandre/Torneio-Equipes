import React, { useState } from 'react';
import { useTournament } from '../../context/TournamentContext';
import { ScheduleBoard } from '../../components/tournament6/ScheduleBoard';
import { CategoryScheduleConfig } from '../../components/tournament6/CategoryScheduleConfig';
import { PrintGameOrder } from '../../components/tournament6/PrintGameOrder';
import { getCategorySchedule } from '../../utils/scheduler6';
import { positionOf } from '../../utils/scheduleBoard';
import {
  Calendar,
  CalendarDays,
  Clock,
  CheckCircle,
  Trash2,
  Printer,
  Settings,
  LayoutGrid,
  Check,
  AlertCircle
} from 'lucide-react';

export const ScheduleView = () => {
  const {
    courts,
    matches,
    categories,
    scheduleConfig,
    setScheduleConfig,
    applyCourtCount,
    placeMatches,
    clearAllSchedule
  } = useTournament();

  // 3 Sub-abas da Programação: 'config' | 'config_programacao' | 'quadro' (abre no quadro quando já há jogos com horário)
  const [subTab, setSubTab] = useState(() => (matches.some((m) => m.startTime) ? 'quadro' : 'config_programacao'));

  // Estado local para a sub-aba de Configuração
  const [formCourts, setFormCourts] = useState(scheduleConfig?.courtCount || courts.length || 4);
  const [formDuration, setFormDuration] = useState(scheduleConfig?.matchDuration || 45);
  const [formStartTime, setFormStartTime] = useState(scheduleConfig?.startTime || '08:00');
  const [formEndTime, setFormEndTime] = useState(scheduleConfig?.endTime || '20:00');
  const [configSuccessMsg, setConfigSuccessMsg] = useState(false);

  // Categoria destacada no quadro (também é a que sai na impressão)
  const [selectedCatFilter, setSelectedCatFilter] = useState('all');

  // Modal para alocação manual de horário e quadra
  const [editingScheduleMatch, setEditingScheduleMatch] = useState(null);
  const [editCourtId, setEditCourtId] = useState(courts[0]?.id || '');
  const [editTime, setEditTime] = useState('09:00');
  const [editDate, setEditDate] = useState('');

  // Cálculos matemáticos de capacidade para a sub-aba Configuração
  const [startH, startM] = formStartTime.split(':').map(Number);
  const [endH, endM] = formEndTime.split(':').map(Number);
  const totalAvailableMinutes = Math.max(0, (endH * 60 + endM) - (startH * 60 + startM));
  const gamesPerCourt = formDuration > 0 ? Math.floor(totalAvailableMinutes / formDuration) : 0;
  // Dias diferentes já escolhidos na Configuração de Programação
  const tournamentDays = Math.max(
    1,
    new Set(
      categories
        .map((c) => getCategorySchedule(scheduleConfig, c.id))
        .filter((s) => s.enabled)
        .flatMap((s) => s.days.map((d) => d.date).filter(Boolean))
    ).size
  );
  const totalTournamentCapacity = gamesPerCourt * formCourts * tournamentDays;
  const totalMatchesCount = matches.length;

  const handleSaveConfig = (e) => {
    e.preventDefault();
    setScheduleConfig((prev) => ({
      ...prev,
      courtCount: Number(formCourts),
      matchDuration: Number(formDuration),
      startTime: formStartTime,
      endTime: formEndTime
    }));
    applyCourtCount(formCourts);
    setConfigSuccessMsg(true);
    setTimeout(() => setConfigSuccessMsg(false), 3500);
  };

  // No quadro com uma categoria destacada imprime só a categoria escolhida; nas outras abas, todas
  const printCategoryId = subTab === 'quadro' ? selectedCatFilter : 'all';
  const printCategoryName = categories.find((c) => c.id === printCategoryId)?.name;

  // Última mudança do quadro, para desfazer: as posições de antes
  const [undo, setUndo] = useState(null);
  const handlePlace = (changes) => {
    setUndo(Object.fromEntries(matches.filter((m) => changes[m.id]).map((m) => [m.id, positionOf(m)])));
    placeMatches(changes);
  };
  const handleUndo = () => {
    placeMatches(undo);
    setUndo(null);
  };

  // Nas abas de configuração a programação pode ser refeita: o desfazer antigo deixa de valer
  const openConfig = (tab) => {
    setUndo(null);
    setSubTab(tab);
  };

  const openEdit = (m) => {
    setEditingScheduleMatch(m);
    setEditCourtId(courts.some((c) => c.id === m.courtId) ? m.courtId : courts[0]?.id || '');
    setEditTime(m.startTime || '09:00');
    setEditDate(m.matchDate || getCategorySchedule(scheduleConfig, m.categoryId).days[0]?.date || '');
  };

  const handleConfirmEditSchedule = (e) => {
    e.preventDefault();
    if (!editingScheduleMatch) return;
    handlePlace({ [editingScheduleMatch.id]: { courtId: editCourtId, startTime: editTime, matchDate: editDate || null } });
    setEditingScheduleMatch(null);
  };

  return (
    <div className="view-container">
      {/* Header com Identidade DB Eventos */}
      <div className="page-header">
        <div className="page-header-info">
          <h2>
            <Calendar size={28} color="#06b6d4" />
            <span>Programação Oficial do Torneio</span>
          </h2>
          <p>
            Configure as quadras, defina os dias e horários de cada categoria e mude os jogos de lugar nos mini cards.
          </p>
        </div>

        <div className="page-header-actions">
          <button className="btn btn-secondary" onClick={() => window.print()}>
            <Printer size={16} />
            <span>Imprimir Ordem dos Jogos{printCategoryName ? ` (${printCategoryName})` : ''}</span>
          </button>
        </div>
      </div>

      {/* Sub-Abas de Navegação da Programação */}
      <div style={{ display: 'flex', gap: '0.6rem', marginBottom: '1.75rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.85rem', flexWrap: 'wrap' }}>
        <button
          className={`btn ${subTab === 'config' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => openConfig('config')}
        >
          <Settings size={16} />
          <span>1. Quadras & Duração</span>
        </button>

        <button
          className={`btn ${subTab === 'config_programacao' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => openConfig('config_programacao')}
        >
          <CalendarDays size={16} />
          <span>2. Configuração de Programação</span>
        </button>

        <button
          className={`btn ${subTab === 'quadro' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setSubTab('quadro')}
        >
          <LayoutGrid size={16} />
          <span>3. Jogos em Mini Cards</span>
        </button>
      </div>

      {/* =========================================================================
          SUB-ABA 1: CONFIGURAÇÃO
          ========================================================================= */}
      {subTab === 'config' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 0.8fr)', gap: '1.5rem', alignItems: 'flex-start' }}>
          {/* Formulário de Configuração */}
          <div className="glass-card">
            <h3 style={{ color: '#fff', fontSize: '1.25rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Settings size={20} color="#06b6d4" />
              <span>Quadras e Duração dos Jogos</span>
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
              Informe os dados da arena. Os dias e horários de cada categoria ficam na aba 2, onde a programação é gerada.
            </p>

            <form onSubmit={handleSaveConfig}>
              <div className="form-grid-2" style={{ marginBottom: '1.25rem' }}>
                <div className="form-group">
                  <label>Quantidade de Quadras Disponíveis</label>
                  <input
                    type="number"
                    min="1"
                    max="16"
                    required
                    className="form-control"
                    value={formCourts}
                    onChange={(e) => setFormCourts(e.target.value)}
                  />
                  <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    Quadras ativas para o torneio (ex: 4 quadras)
                  </small>
                </div>

                <div className="form-group">
                  <label>Tempo Estimado de Jogo (minutos)</label>
                  <select
                    className="form-control"
                    value={formDuration}
                    onChange={(e) => setFormDuration(e.target.value)}
                  >
                    <option value="30">30 minutos</option>
                    <option value="40">40 minutos</option>
                    <option value="45">45 minutos (Padrão)</option>
                    <option value="50">50 minutos</option>
                    <option value="60">60 minutos (1 hora)</option>
                    <option value="75">75 minutos</option>
                  </select>
                  <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    Intervalo entre os inícios de cada jogo
                  </small>
                </div>
              </div>

              <div className="form-grid-2" style={{ marginBottom: '1.5rem' }}>
                <div className="form-group">
                  <label>Horário Padrão de Início</label>
                  <input
                    type="time"
                    required
                    className="form-control"
                    value={formStartTime}
                    onChange={(e) => setFormStartTime(e.target.value)}
                  />
                  <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    Primeira chamada de jogos do dia
                  </small>
                </div>

                <div className="form-group">
                  <label>Horário Padrão de Término</label>
                  <input
                    type="time"
                    required
                    className="form-control"
                    value={formEndTime}
                    onChange={(e) => setFormEndTime(e.target.value)}
                  />
                  <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    Previsão de encerramento das quadras
                  </small>
                </div>
              </div>

              {configSuccessMsg && (
                <div style={{ background: 'rgba(0, 168, 150, 0.15)', border: '1px solid rgba(0, 168, 150, 0.4)', borderRadius: 'var(--radius-sm)', padding: '0.75rem', color: '#2dd4bf', fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '1rem' }}>
                  <Check size={16} />
                  <span>Quadras e duração salvas! Agora gere a programação na aba 2.</span>
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button type="submit" className="btn btn-primary">
                  <Check size={16} />
                  <span>Salvar</span>
                </button>

                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ color: '#f87171' }}
                  onClick={clearAllSchedule}
                >
                  <Trash2 size={15} />
                  <span>Limpar Horários</span>
                </button>
              </div>
            </form>
          </div>

          {/* Painel de Cálculo & Diagnóstico */}
          <div className="glass-card" style={{ background: 'rgba(13, 31, 45, 0.9)' }}>
            <h4 style={{ color: '#fff', fontSize: '1.05rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Clock size={18} color="#ffb703" />
              <span>Diagnóstico de Capacidade da Arena</span>
            </h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.65rem 0.85rem', background: 'rgba(0,0,0,0.3)', borderRadius: 'var(--radius-sm)' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Janela de Horário por Dia:</span>
                <strong style={{ color: '#fff' }}>{Math.floor(totalAvailableMinutes / 60)}h {totalAvailableMinutes % 60}min</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.65rem 0.85rem', background: 'rgba(0,0,0,0.3)', borderRadius: 'var(--radius-sm)' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Jogos por Quadra por Dia:</span>
                <strong style={{ color: '#2dd4bf' }}>{gamesPerCourt} partidas</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.65rem 0.85rem', background: 'rgba(0,0,0,0.3)', borderRadius: 'var(--radius-sm)' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Capacidade Total ({tournamentDays} {tournamentDays === 1 ? 'dia' : 'dias'}):</span>
                <strong style={{ color: '#22d3ee', fontSize: '1.05rem' }}>{totalTournamentCapacity} partidas</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.65rem 0.85rem', background: 'rgba(0,0,0,0.3)', borderRadius: 'var(--radius-sm)' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Partidas Cadastradas no Torneio:</span>
                <strong style={{ color: '#facc15' }}>{totalMatchesCount} confrontos</strong>
              </div>

              <div style={{ marginTop: '0.5rem', padding: '0.85rem', borderRadius: 'var(--radius-sm)', background: totalTournamentCapacity >= totalMatchesCount ? 'rgba(0, 168, 150, 0.15)' : 'rgba(239, 68, 68, 0.15)', border: `1px solid ${totalTournamentCapacity >= totalMatchesCount ? 'rgba(0, 168, 150, 0.3)' : 'rgba(239, 68, 68, 0.3)'}` }}>
                {totalTournamentCapacity >= totalMatchesCount ? (
                  <span style={{ color: '#2dd4bf', fontSize: '0.82rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CheckCircle size={16} /> A arena comporta todos os jogos no horário estipulado com folga.
                  </span>
                ) : (
                  <span style={{ color: '#f87171', fontSize: '0.82rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <AlertCircle size={16} /> Atenção: O torneio necessita de mais tempo ou mais quadras para comportar todos os jogos.
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUB-ABA 3: TODOS OS JOGOS EM MINI CARDS
          ========================================================================= */}
      {subTab === 'quadro' && (
        <ScheduleBoard
          categoryId={selectedCatFilter}
          onCategoryChange={setSelectedCatFilter}
          onPlace={handlePlace}
          onUndo={handleUndo}
          canUndo={!!undo}
          onEdit={openEdit}
        />
      )}

      {/* =========================================================================
          SUB-ABA 2: CONFIGURAÇÃO DE PROGRAMAÇÃO (CATEGORIAS, DIAS E HORÁRIOS)
          ========================================================================= */}
      {subTab === 'config_programacao' && <CategoryScheduleConfig />}

      {/* Folha que sai na impressão */}
      <PrintGameOrder categoryId={printCategoryId} />

      {/* Modal para Mover / Editar Quadra e Horário do Jogo */}
      {editingScheduleMatch && (
        <div className="modal-overlay" onClick={() => setEditingScheduleMatch(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                <Calendar size={18} color="#06b6d4" />
                <span>Mover Confronto na Programação</span>
              </h3>
            </div>
            <form onSubmit={handleConfirmEditSchedule}>
              <div className="modal-body">
                <div style={{ background: 'rgba(0,0,0,0.3)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '0.5rem' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)', fontWeight: 700 }}>
                    {categories.find((c) => c.id === editingScheduleMatch.categoryId)?.name} • {editingScheduleMatch.phase}
                  </div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#fff', marginTop: '4px' }}>
                    {editingScheduleMatch.team1Label} vs {editingScheduleMatch.team2Label}
                  </div>
                </div>

                <div className="form-group">
                  <label>Quadra de Destino</label>
                  <select
                    className="form-control"
                    value={editCourtId}
                    onChange={(e) => setEditCourtId(e.target.value)}
                  >
                    {courts.map((court) => (
                      <option key={court.id} value={court.id}>
                        {court.name} ({court.surface})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Dia do Confronto</label>
                  <input
                    type="date"
                    className="form-control"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label>Horário do Confronto</label>
                  <input
                    type="time"
                    required
                    className="form-control"
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditingScheduleMatch(null)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Confirmar Mudança
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
