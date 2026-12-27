import React, { useState, useEffect } from 'react';
import { ActiveSportProvider, TournamentProvider, useTournament } from './context/TournamentContext';
import { Tournament4Provider, useTournament4 } from './context/Tournament4Context';
import { Navbar } from './components/Navbar';
import { FirstUpload } from './components/OnlineStatus';

// Acesso online: login do administrador e das equipes
import { OnlineProvider, useOnline } from './online/OnlineContext';
import { EntryShell, LoginView, OfflineView } from './views/LoginView';
import { TeamPortalView } from './views/TeamPortalView';
import { LineupControlView } from './views/tournament6/LineupControlView';

// Views - Torneio 6 Atletas (Existentes)
import { CourtsView } from './views/tournament6/CourtsView';
import { ScheduleView } from './views/tournament6/ScheduleView';
import { BracketsView } from './views/tournament6/BracketsView';
import { StandingsView } from './views/tournament6/StandingsView';
import { TeamsView } from './views/tournament6/TeamsView';
import { CategoriesView } from './views/tournament6/CategoriesView';
import { RulesSettingsView } from './views/tournament6/RulesSettingsView';
import { ScoreModal } from './components/tournament6/ScoreModal';
import { CourtAssignModal } from './components/tournament6/CourtAssignModal';
import { CoachLineupModal6 } from './components/tournament6/CoachLineupModal6';

// Janelas do Futevôlei (as telas são as mesmas do torneio de 6 atletas)
import { PairLineupModal } from './components/futevolei/PairLineupModal';
import { SetScoreModal } from './components/futevolei/SetScoreModal';

// Views - Torneio 4 Atletas (Novas)
import { HomeSelectionView } from './views/HomeSelectionView';
import { T4ScheduleView } from './views/tournament4/T4ScheduleView';
import { T4BracketsView } from './views/tournament4/T4BracketsView';
import { T4ConfrontosView } from './views/tournament4/T4ConfrontosView';
import { T4StandingsView } from './views/tournament4/T4StandingsView';
import { T4TeamsView } from './views/tournament4/T4TeamsView';
import { T4CourtsView } from './views/tournament4/T4CourtsView';
import { T4RulesView } from './views/tournament4/T4RulesView';
import { T4LineupModal } from './views/tournament4/T4LineupModal';
import { T4ScoreModal } from './views/tournament4/T4ScoreModal';

const TournamentAppContent = () => {
  // Controle de modo do torneio: 'home' | 'tournament6' | 'tournament4' | 'futevolei'
  const [tournamentMode, setTournamentMode] = useState(() => {
    return localStorage.getItem('arenamaster_tournament_mode') || 'home';
  });

  useEffect(() => {
    localStorage.setItem('arenamaster_tournament_mode', tournamentMode);
  }, [tournamentMode]);

  // Contexto 6 Atletas
  const { activeTab: activeTab6 } = useTournament('t6');
  const { activeTab: activeTabFv } = useTournament('fv');

  // Contexto 4 Atletas
  const { activeTab4 } = useTournament4();

  // Telas do Torneio 6 Atletas e do Futevôlei
  const renderTournament6View = (tab) => {
    switch (tab) {
      case 'courts':
        return <CourtsView />;
      case 'schedule':
        return <ScheduleView />;
      case 'brackets':
        return <BracketsView />;
      case 'standings':
        return <StandingsView />;
      case 'teams':
        return <TeamsView />;
      case 'categories':
        return <CategoriesView />;
      case 'rules':
        return <RulesSettingsView />;
      case 'lineups':
        return <LineupControlView />;
      default:
        return <ScheduleView />;
    }
  };

  // Renderizador das telas do Torneio 4 Atletas
  const renderTournament4View = () => {
    switch (activeTab4) {
      case 'schedule':
        return <T4ScheduleView />;
      case 'brackets':
        return <T4BracketsView />;
      case 'confrontos':
        return <T4ConfrontosView />;
      case 'standings':
        return <T4StandingsView />;
      case 'teams':
        return <T4TeamsView />;
      case 'courts':
        return <T4CourtsView />;
      case 'rules':
        return <T4RulesView />;
      default:
        return <T4ScheduleView />;
    }
  };

  return (
    <div className="app-container">
      {/* Barra de Navegação Unificada */}
      <Navbar tournamentMode={tournamentMode} setTournamentMode={setTournamentMode} />

      <main className="main-content">
        {tournamentMode === 'home' && (
          <HomeSelectionView onSelectMode={(mode) => setTournamentMode(mode)} />
        )}

        {tournamentMode === 'tournament6' && renderTournament6View(activeTab6)}

        {tournamentMode === 'futevolei' && (
          <ActiveSportProvider value="fv">
            {renderTournament6View(activeTabFv)}
            <SetScoreModal />
            <CourtAssignModal />
            <PairLineupModal />
          </ActiveSportProvider>
        )}

        {tournamentMode === 'tournament4' && renderTournament4View()}
      </main>

      {/* Modais Globais - Torneio 6 Atletas */}
      {tournamentMode === 'tournament6' && (
        <>
          <ScoreModal />
          <CourtAssignModal />
          <CoachLineupModal6 />
        </>
      )}

      {/* Modais Globais - Torneio 4 Atletas */}
      {tournamentMode === 'tournament4' && (
        <>
          <T4LineupModal />
          <T4ScoreModal />
        </>
      )}

      <FirstUpload tournamentMode={tournamentMode} onCancel={() => setTournamentMode('home')} />

      {/* Rodapé Oficial */}
      <footer
        style={{
          textAlign: 'center',
          padding: '1.5rem',
          color: 'var(--text-muted)',
          fontSize: '0.8rem',
          borderTop: '1px solid var(--border-color)',
          marginTop: 'auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px'
        }}
      >
        <img
          src="/db-logo.jpg"
          alt="DB Eventos"
          style={{ width: '20px', height: '20px', borderRadius: '4px', objectFit: 'cover' }}
        />
        <span>DB Eventos - Gerenciamento de Torneios de Beach Tennis, Padel & Futevôlei • Todos os direitos reservados</span>
      </footer>
    </div>
  );
};

// Escolhe a tela conforme quem entrou. 'local' = acesso online não ativado: app completo só neste aparelho.
const AppByRole = () => {
  const { mode } = useOnline();
  if (mode === 'loading') return <EntryShell>Carregando...</EntryShell>;
  if (mode === 'offline') return <OfflineView />;
  if (mode === 'login') return <LoginView />;
  if (mode === 'team') return <TeamPortalView />;
  return (
    <TournamentProvider>
      <TournamentProvider sportId="fv">
        <Tournament4Provider>
          <TournamentAppContent />
        </Tournament4Provider>
      </TournamentProvider>
    </TournamentProvider>
  );
};

export function App() {
  return (
    <OnlineProvider>
      <AppByRole />
    </OnlineProvider>
  );
}

export default App;
