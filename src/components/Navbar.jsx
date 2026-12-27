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

// Só aparece com o acesso online ativado
const TAB_LINEUPS = { id: 'lineups', label: 'Acesso & Escalações', icon: UserCheck };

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
  const { activeTab: activeTab6, setActiveTab: setActiveTab6, matches: matches6 } = useTournament();
  const { activeTab4, setActiveTab4, ties: ties4 } = useTournament4();

  const { isOnline } = useOnline();

  const liveCount6 = matches6.filter((m) => m.status === 'em_andamento').length;
  const liveCount4 = ties4.filter((t) => t.status === 'em_andamento').length;

  const isT6 = tournamentMode === 'tournament6';
  const isT4 = tournamentMode === 'tournament4';
  const tabs = isT6 ? (isOnline ? [TABS_T6[0], TAB_LINEUPS, ...TABS_T6.slice(1)] : TABS_T6) : isT4 ? TABS_T4 : [];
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
                <span className="brand-tag">{isT4 ? '4 Atletas' : isT6 ? '6 Atletas' : 'Oficial'}</span>
              </h1>
              <p>Torneio de Equipes • Beach Tennis & Padel</p>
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
            <button
              className={`btn-topbar tone-teal ${isT6 ? 'is-active' : ''}`}
              onClick={() => setTournamentMode('tournament6')}
              title="Torneio de Equipes com 6 atletas"
            >
              🎾 <span>Torneio 6 Atletas</span>
            </button>
            <button
              className={`btn-topbar tone-gold ${isT4 ? 'is-active' : ''}`}
              onClick={() => setTournamentMode('tournament4')}
              title="Torneio de Equipes com 4 atletas (2H + 2M)"
            >
              🏆 <span>Torneio 4 Atletas</span>
            </button>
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
