import React, { useState } from 'react';
import { useTournament } from '../../context/TournamentContext';
import { formatMatchDate } from '../../utils/scheduler6';
import {
  LayoutGrid,
  Calendar,
  Play,
  Plus,
  Clock,
  CheckCircle,
  Activity,
  Tv,
  Trash2,
  GripVertical,
  Layers,
  ArrowRight,
  Filter,
  Zap,
  Sparkles,
  ChevronRight,
  X
} from 'lucide-react';
import { TeamLogo } from '../../components/TeamLogo';

export const CourtsView = () => {
  const {
    courts,
    matches,
    entrants,
    categories,
    addCourt,
    deleteCourt,
    assignMatchToCourt,
    unassignCourt,
    setScoreModalMatch,
    setAssignCourtData,
    setActiveTab
  } = useTournament();

  const [showAddCourtModal, setShowAddCourtModal] = useState(false);
  const [newCourtName, setNewCourtName] = useState('');
  const [newCourtSurface, setNewCourtSurface] = useState('Areia (Beach Tennis / Futevôlei)');

  // Drag and Drop State
  const [draggingMatchId, setDraggingMatchId] = useState(null);
  const [dragOverCourtId, setDragOverCourtId] = useState(null);

  // Category filter for pending matches
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Summary counts
  const totalCourts = courts.length;
  const busyCourts = courts.filter((c) => c.status === 'em_andamento').length;
  const freeCourts = totalCourts - busyCourts;
  const finishedMatchesCount = matches.filter((m) => m.status === 'encerrada').length;

  // Active / Busy match IDs
  const busyMatchIds = new Set(
    courts
      .filter((c) => c.status === 'em_andamento' && c.currentMatchId)
      .map((c) => c.currentMatchId)
  );

  // Pending matches waiting to be scheduled or assigned to a court
  const pendingMatches = matches.filter(
    (m) => m.status !== 'encerrada' && !busyMatchIds.has(m.id)
  );

  const filteredPendingMatches = pendingMatches.filter(
    (m) => categoryFilter === 'all' || m.categoryId === categoryFilter
  );

  const handleCreateCourt = (e) => {
    e.preventDefault();
    if (!newCourtName.trim()) return;
    addCourt({
      name: newCourtName.trim(),
      surface: newCourtSurface
    });
    setNewCourtName('');
    setShowAddCourtModal(false);
  };

  // Drag Handlers
  const handleDragStart = (e, matchId) => {
    e.dataTransfer.setData('text/plain', matchId);
    e.dataTransfer.effectAllowed = 'copyMove';
    setDraggingMatchId(matchId);
  };

  const handleDragEnd = () => {
    setDraggingMatchId(null);
    setDragOverCourtId(null);
  };

  const handleDragOver = (e, courtId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverCourtId !== courtId) {
      setDragOverCourtId(courtId);
    }
  };

  const handleDragLeave = (courtId) => {
    if (dragOverCourtId === courtId) {
      setDragOverCourtId(null);
    }
  };

  const handleDropOnCourt = (e, court) => {
    e.preventDefault();
    const matchId = e.dataTransfer.getData('text/plain') || draggingMatchId;
    setDragOverCourtId(null);
    setDraggingMatchId(null);

    if (!matchId) return;

    if (court.status === 'em_andamento' && court.currentMatchId) {
      const confirmReplace = window.confirm(
        `A ${court.name} já está com um jogo em andamento. Deseja substituir e iniciar o novo confronto nesta quadra?`
      );
      if (!confirmReplace) return;
    }

    assignMatchToCourt(matchId, court.id);
  };

  // Quick launch pending match into the first available court
  const handleQuickLaunchMatch = (matchId) => {
    const firstFreeCourt = courts.find((c) => c.status !== 'em_andamento');
    if (firstFreeCourt) {
      assignMatchToCourt(matchId, firstFreeCourt.id);
    } else {
      setAssignCourtData({ matchId });
    }
  };

  return (
    <div className="view-container" style={{ maxWidth: '100%', padding: '1rem 1.5rem' }}>
      {/* Top Header & Compact Metrics Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          marginBottom: '1rem',
          paddingBottom: '0.75rem',
          borderBottom: '1px solid var(--border-color)'
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.4rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <LayoutGrid size={24} color="#00a896" />
            <span>Mapa das Quadras & Controle Ao Vivo</span>
          </h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Arraste os próximos confrontos diretamente para as quadras disponíveis ou clique para escolher.
          </span>
        </div>

        {/* Compact Stats Badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '20px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid var(--border-color)',
              fontSize: '0.78rem'
            }}
          >
            <span style={{ color: 'var(--text-secondary)' }}>Quadras:</span>
            <strong style={{ color: '#fff' }}>{totalCourts}</strong>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '20px',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              fontSize: '0.78rem',
              color: '#f87171'
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', animation: 'pulse 1.5s infinite' }} />
            <span>Ao Vivo:</span>
            <strong>{busyCourts}</strong>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '20px',
              background: 'rgba(0, 168, 150, 0.15)',
              border: '1px solid rgba(0, 168, 150, 0.4)',
              fontSize: '0.78rem',
              color: '#2dd4bf'
            }}
          >
            <span>Livres:</span>
            <strong>{freeCourts}</strong>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '20px',
              background: 'rgba(255, 183, 3, 0.15)',
              border: '1px solid rgba(255, 183, 3, 0.4)',
              fontSize: '0.78rem',
              color: '#fbbf24'
            }}
          >
            <span>Encerradas:</span>
            <strong>{finishedMatchesCount}</strong>
          </div>

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setShowAddCourtModal(true)}
            style={{ height: '34px', padding: '0 10px', fontSize: '0.78rem', gap: '4px' }}
          >
            <Plus size={14} />
            <span>Adicionar Quadra</span>
          </button>
        </div>
      </div>

      {/* Main Split Layout: Quadras (Esquerda/Centro) e Próximos Jogos (Direita) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 340px', gap: '1.25rem', alignItems: 'start' }}>
        
        {/* LADO ESQUERDO: Mapa de Quadras Compacto */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Quadras da Arena ({courts.length})
            </span>
            {freeCourts > 0 && (
              <span style={{ fontSize: '0.75rem', color: '#2dd4bf', fontWeight: 600 }}>
                💡 {freeCourts} {freeCourts === 1 ? 'quadra disponível para receber jogos' : 'quadras disponíveis para receber jogos'}
              </span>
            )}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '0.85rem'
            }}
          >
            {courts.map((court) => {
              const currentMatch = matches.find((m) => m.id === court.currentMatchId);
              const isBusy = court.status === 'em_andamento' && currentMatch;
              const team1 = entrants.find((t) => t.id === currentMatch?.team1Id);
              const team2 = entrants.find((t) => t.id === currentMatch?.team2Id);
              const category = categories.find((c) => c.id === currentMatch?.categoryId);
              const isDragOver = dragOverCourtId === court.id;

              return (
                <div
                  key={court.id}
                  onDragOver={(e) => handleDragOver(e, court.id)}
                  onDragLeave={() => handleDragLeave(court.id)}
                  onDrop={(e) => handleDropOnCourt(e, court)}
                  style={{
                    background: isBusy
                      ? 'rgba(239, 68, 68, 0.05)'
                      : isDragOver
                      ? 'rgba(0, 168, 150, 0.18)'
                      : 'var(--bg-card)',
                    border: isDragOver
                      ? '2px dashed #00a896'
                      : isBusy
                      ? '1px solid rgba(239, 68, 68, 0.4)'
                      : '1px solid var(--border-color)',
                    borderRadius: '12px',
                    padding: '0.85rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    minHeight: '190px',
                    position: 'relative',
                    transition: 'all 0.15s ease',
                    boxShadow: isDragOver
                      ? '0 0 15px rgba(0, 168, 150, 0.4)'
                      : '0 2px 8px rgba(0,0,0,0.2)'
                  }}
                >
                  {/* Topo do Card da Quadra */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <strong style={{ color: '#fff', fontSize: '0.95rem' }}>{court.name}</strong>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          color: 'var(--text-secondary)',
                          background: 'rgba(255,255,255,0.06)',
                          padding: '1px 6px',
                          borderRadius: '4px'
                        }}
                      >
                        {court.surface?.split(' ')[0] || 'Areia'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {isBusy ? (
                        <span
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            background: 'rgba(239, 68, 68, 0.2)',
                            color: '#f87171',
                            padding: '2px 8px',
                            borderRadius: '12px',
                            fontSize: '0.7rem',
                            fontWeight: 800
                          }}
                        >
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#ef4444' }} />
                          AO VIVO
                        </span>
                      ) : (
                        <span
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            background: 'rgba(0, 168, 150, 0.15)',
                            color: '#2dd4bf',
                            padding: '2px 8px',
                            borderRadius: '12px',
                            fontSize: '0.7rem',
                            fontWeight: 800
                          }}
                        >
                          LIVRE
                        </span>
                      )}

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (window.confirm(`Excluir a ${court.name}?`)) {
                            deleteCourt(court.id);
                          }
                        }}
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px' }}
                        title="Excluir Quadra"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  {/* Conteúdo do Card: AO VIVO ou DISPONÍVEL */}
                  {isBusy ? (
                    <div>
                      {/* Categoria e Fase */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--accent-cyan)', marginBottom: '0.4rem', fontWeight: 600 }}>
                        <span>{category?.name || 'Categoria'}</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{currentMatch.phase}</span>
                      </div>

                      {/* Equipe 1 */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: 'rgba(0,0,0,0.25)',
                          padding: '4px 8px',
                          borderRadius: '6px',
                          marginBottom: '4px',
                          borderLeft: `3px solid ${team1?.color || '#06b6d4'}`
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                          <TeamLogo team={team1} size={20} fallback="1" />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ color: '#fff', fontSize: '0.82rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {team1?.name || currentMatch.team1Label}
                            </div>
                            <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {currentMatch.team1Players || 'Escalação'}
                            </div>
                          </div>
                        </div>
                        <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#fff', marginLeft: '6px' }}>
                          {currentMatch.score?.gamesT1 ?? currentMatch.score?.set1?.[0] ?? 0}
                        </div>
                      </div>

                      {/* Equipe 2 */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: 'rgba(0,0,0,0.25)',
                          padding: '4px 8px',
                          borderRadius: '6px',
                          marginBottom: '0.5rem',
                          borderLeft: `3px solid ${team2?.color || '#ffb703'}`
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                          <TeamLogo team={team2} size={20} fallback="2" />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ color: '#fff', fontSize: '0.82rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {team2?.name || currentMatch.team2Label}
                            </div>
                            <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {currentMatch.team2Players || 'Escalação'}
                            </div>
                          </div>
                        </div>
                        <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#fff', marginLeft: '6px' }}>
                          {currentMatch.score?.gamesT2 ?? currentMatch.score?.set1?.[1] ?? 0}
                        </div>
                      </div>

                      {/* Botões de Ação Ao Vivo */}
                      <div style={{ display: 'flex', gap: '6px', marginTop: '0.4rem' }}>
                        <button
                          className="btn btn-primary btn-sm"
                          style={{ flex: 1, padding: '4px', fontSize: '0.75rem', height: '30px', gap: '4px' }}
                          onClick={() => setScoreModalMatch(currentMatch)}
                        >
                          <Tv size={13} />
                          <span>Placar</span>
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '4px 8px', fontSize: '0.72rem', height: '30px' }}
                          onClick={() => unassignCourt(court.id)}
                          title="Liberar quadra"
                        >
                          Liberar
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Área de Drop / Quadra Disponível */
                    <div
                      style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '1.5px dashed var(--border-color)',
                        borderRadius: '8px',
                        padding: '1rem 0.5rem',
                        textAlign: 'center',
                        background: isDragOver ? 'rgba(0, 168, 150, 0.1)' : 'transparent',
                        cursor: 'pointer'
                      }}
                      onClick={() => {
                        if (filteredPendingMatches.length > 0) {
                          assignMatchToCourt(filteredPendingMatches[0].id, court.id);
                        } else {
                          setAssignCourtData({ courtId: court.id });
                        }
                      }}
                    >
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          background: isDragOver ? 'rgba(0, 168, 150, 0.3)' : 'rgba(0, 168, 150, 0.15)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginBottom: '0.4rem',
                          color: '#2dd4bf'
                        }}
                      >
                        <Play size={16} />
                      </div>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#fff' }}>
                        {isDragOver ? 'Solte o jogo aqui!' : 'Quadra Disponível'}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        {isDragOver ? 'Confronto será iniciado' : 'Arraste um jogo ou clique para escolher'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* LADO DIREITO: Painel de Próximos Jogos a Serem Lançados */}
        <div
          className="glass-card"
          style={{
            position: 'sticky',
            top: '80px',
            padding: '1rem',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            display: 'flex',
            flexDirection: 'column',
            maxHeight: 'calc(100vh - 100px)'
          }}
        >
          {/* Header do Painel */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Clock size={16} color="#06b6d4" />
              <strong style={{ fontSize: '0.92rem', color: '#fff' }}>Próximos Jogos</strong>
            </div>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 800,
                color: '#22d3ee',
                background: 'rgba(6, 182, 212, 0.15)',
                padding: '2px 8px',
                borderRadius: '12px'
              }}
            >
              {filteredPendingMatches.length} aguardando
            </span>
          </div>

          {/* Dica de Arrastar */}
          <div
            style={{
              fontSize: '0.72rem',
              color: 'var(--text-secondary)',
              background: 'rgba(0,0,0,0.25)',
              padding: '6px 8px',
              borderRadius: '6px',
              marginBottom: '0.75rem',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <GripVertical size={13} style={{ color: 'var(--accent-cyan)' }} />
            <span>Arraste o card para dentro de qualquer quadra livre.</span>
          </div>

          {/* Filtro por Categoria */}
          <div style={{ marginBottom: '0.75rem' }}>
            <select
              className="form-control"
              style={{ fontSize: '0.78rem', padding: '5px 8px', height: '32px' }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">Todas as Categorias ({pendingMatches.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({pendingMatches.filter((m) => m.categoryId === c.id).length})
                </option>
              ))}
            </select>
          </div>

          {/* Lista de Jogos Próximos / Draggable Cards */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.6rem',
              overflowY: 'auto',
              flex: 1,
              paddingRight: '2px'
            }}
          >
            {filteredPendingMatches.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                <CheckCircle size={24} style={{ color: '#00a896', margin: '0 auto 0.5rem', opacity: 0.7 }} />
                <p>Nenhum jogo aguardando quadra no momento.</p>
              </div>
            ) : (
              filteredPendingMatches.map((match) => {
                const cat = categories.find((c) => c.id === match.categoryId);
                const t1 = entrants.find((t) => t.id === match.team1Id);
                const t2 = entrants.find((t) => t.id === match.team2Id);
                const isDragging = draggingMatchId === match.id;

                return (
                  <div
                    key={match.id}
                    draggable={true}
                    onDragStart={(e) => handleDragStart(e, match.id)}
                    onDragEnd={handleDragEnd}
                    style={{
                      background: isDragging ? 'rgba(6, 182, 212, 0.2)' : 'rgba(0,0,0,0.3)',
                      border: isDragging ? '1px dashed #06b6d4' : '1px solid var(--border-color)',
                      borderRadius: '8px',
                      padding: '0.65rem 0.75rem',
                      cursor: 'grab',
                      transition: 'all 0.15s ease',
                      boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#a78bfa' }}>
                        {cat?.name || 'Geral'} • {match.phase}
                      </span>
                      <GripVertical size={13} style={{ color: 'var(--text-muted)', opacity: 0.7 }} />
                    </div>

                    {/* Confronto */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', marginBottom: '6px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <TeamLogo team={t1} size={16} fallback="1" />
                        <span style={{ fontSize: '0.78rem', color: '#fff', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {t1?.name || match.team1Label}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <TeamLogo team={t2} size={16} fallback="2" />
                        <span style={{ fontSize: '0.78rem', color: '#fff', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {t2?.name || match.team2Label}
                        </span>
                      </div>
                    </div>

                    {/* Ação rápida para lançar */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '4px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>
                        {match.startTime ? `Previsto: ${[formatMatchDate(match.matchDate), match.startTime].filter(Boolean).join(' ')}` : 'Aguardando'}
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{
                          padding: '2px 8px',
                          fontSize: '0.7rem',
                          height: '24px',
                          color: '#2dd4bf',
                          borderColor: 'rgba(0, 168, 150, 0.4)',
                          gap: '3px'
                        }}
                        onClick={() => handleQuickLaunchMatch(match.id)}
                        title="Lançar na primeira quadra disponível"
                      >
                        <Play size={10} />
                        <span>Lançar</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Modal Adicionar Quadra */}
      {showAddCourtModal && (
        <div className="modal-overlay" onClick={() => setShowAddCourtModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                <Plus size={20} color="#00a896" />
                <span>Nova Quadra da Arena</span>
              </h3>
            </div>
            <form onSubmit={handleCreateCourt}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Nome da Quadra</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    placeholder="Ex: Quadra 5 - Central"
                    value={newCourtName}
                    onChange={(e) => setNewCourtName(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Tipo de Piso / Superfície</label>
                  <select
                    className="form-control"
                    value={newCourtSurface}
                    onChange={(e) => setNewCourtSurface(e.target.value)}
                  >
                    <option value="Areia (Beach Tennis / Futevôlei)">Areia (Beach Tennis / Futevôlei)</option>
                    <option value="Piso Rápido (Hard Court)">Piso Rápido (Hard Court)</option>
                    <option value="Saibro (Clay Court)">Saibro (Clay Court)</option>
                    <option value="Grama Sintética (Padel)">Grama Sintética (Padel)</option>
                    <option value="Poliesportiva Coberta">Poliesportiva Coberta</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowAddCourtModal(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Criar Quadra
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
