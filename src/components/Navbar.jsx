import React from 'react';
import { useTournament } from '../context/TournamentContext';
import { useTournament4 } from '../context/Tournament4Context';
import { useOnline } from '../online/OnlineContext';
import { OnlineStatus } from './OnlineStatus';
import {
  LayoutGrid,
  Calendar,
  GitFork,
  Shield,
  Users,
  Award,
  Sliders,
  Home,
  Swords,
  UserCheck
} from 'lucide-react';

// Abas de cada modalidade (mesma estrutura de navegação da Copa das Federações)
const TABS_T6 = [
  { id: 'schedule', label: 'Programação', icon: Calendar },
  { id: 'courts', label: 'Mapa das Quadras', icon: LayoutGrid, live: true },
  { id: 'brackets', label: 'Chaveamento', icon: GitFork },
  { id: 'standings', label: 'Classificação', icon: Award },
  { id: 'teams', label: 'Equipes', icon: Shield },
  { id: 'categories', label: 'Categorias', icon: Users },
  { id: 'rules', label: 'Regras & Pontuação', icon: Sliders }
];

// Só no torneio de 6 atletas, com o acesso online ativado (no futevôlei as duplas são fixas)
const TAB_LINEUPS = { id: 'lineups', label: 'Acesso & Escalações', icon: UserCheck };

// Botão do torneio escolhido, ao lado de Início
const CURRENT = {
  tournament6: { icon: '🎾', label: 'Torneio 6 Atletas', tag: '6 Atletas', tone: 'tone-teal' },
  tournament4: { icon: '🏆', label: 'Torneio 4 Atletas', tag: '4 Atletas', tone: 'tone-gold' },
  futevolei: { icon: '🏐', label: 'Futevôlei', tag: 'Futevôlei', tone: 'tone-coral' }
};

const TABS_T4 = [
  { id: 'schedule', label: 'Programação', icon: Calendar },
  { id: 'brackets', label: 'Chaveamento', icon: GitFork },
  { id: 'confrontos', label: 'Confrontos & Súmulas', icon: Swords, live: true },
  { id: 'standings', label: 'Classificação Geral', icon: Award },
  { id: 'teams', label: 'Equipes (2H + 2M)', icon: Shield },
  { id: 'courts', label: 'Quadras Ao Vivo', icon: LayoutGrid },
  { id: 'rules', label: 'Regras Eliminatória', icon: Sliders }
];

export const Navbar = ({ tournamentMode, setTournamentMode }) => {
  // 6 atletas e futevôlei usam as mesmas abas
  const { activeTab: activeTab6, setActiveTab: setActiveTab6, matches: matches6 } = useTournament(tournamentMode === 'futevolei' ? 'fv' : 't6');
  const { activeTab4, setActiveTab4, ties: ties4 } = useTournament4();

  const { isOnline } = useOnline();

  const liveCount6 = matches6.filter((m) => m.status === 'em_andamento').length;
  const liveCount4 = ties4.filter((t) => t.status === 'em_andamento').length;

  const current = CURRENT[tournamentMode];
  const isT6 = tournamentMode === 'tournament6' || tournamentMode === 'futevolei';
  const isT4 = tournamentMode === 'tournament4';
  const tabs = isT6 ? (isOnline && tournamentMode === 'tournament6' ? [TABS_T6[0], TAB_LINEUPS, ...TABS_T6.slice(1)] : TABS_T6) : isT4 ? TABS_T4 : [];
  const activeTab = isT6 ? activeTab6 : activeTab4;
  const setActiveTab = isT6 ? setActiveTab6 : setActiveTab4;
  const liveCount = isT6 ? liveCount6 : liveCount4;

  return (
    <>
      {/* BARRA DE TOPO */}
      <header className="topbar">
        <div className="topbar-container">
          <div
            className="brand-section"
            onClick={() => setTournamentMode('home')}
            title="Voltar para a tela inicial"
          >
            <img src="/db-logo.jpg" alt="DB Eventos" className="brand-logo" />
            <div className="brand-titles">
              <h1>
                DB Eventos
                <span className="brand-tag">{current?.tag || 'Oficial'}</span>
              </h1>
              <p>Torneio de Equipes • Beach Tennis, Padel & Futevôlei</p>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              className={`btn-topbar ${tournamentMode === 'home' ? 'is-active' : ''}`}
              onClick={() => setTournamentMode('home')}
            >
              <Home size={14} />
              <span>Início</span>
            </button>
            {current && (
              <span className={`btn-topbar is-current is-active ${current.tone}`}>
                {current.icon} <span>{current.label}</span>
              </span>
            )}
            <OnlineStatus tournamentMode={tournamentMode} />
          </div>
        </div>
      </header>

      {/* BARRA DE NAVEGAÇÃO PRINCIPAL */}
      {tabs.length > 0 && (
        <nav className="nav-bar">
          <div className="nav-container">
            {tabs.map(({ id, label, icon: Icon, live }) => (
              <button
                key={id}
                className={`nav-tab ${activeTab === id ? 'active' : ''}`}
                onClick={() => setActiveTab(id)}
              >
                <Icon size={15} />
                <span>{label}</span>
                {live && liveCount > 0 && <span className="nav-badge-live">{liveCount} AO VIVO</span>}
              </button>
            ))}
          </div>
        </nav>
      )}
    </>
  );
};
