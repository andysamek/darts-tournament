import { useState } from 'react';
import { Monitor, Settings } from 'lucide-react';
import PlayerManagement from './components/PlayerManagement';
import TournamentControl from './components/TournamentControl';
import MatchesPanel from './components/MatchesPanel';
import StandingsTable from './components/StandingsTable';
import TVDisplay from './components/TVDisplay';

function App() {
  const [view, setView] = useState<'admin' | 'tv'>('admin');
  const [refreshKey, setRefreshKey] = useState(0);
  const [tournamentStarted, setTournamentStarted] = useState(false);

  function handleDataChange() {
    setRefreshKey(prev => prev + 1);
  }

  if (view === 'tv') {
    return (
      <div className="relative">
        <TVDisplay key={refreshKey} />
        <button
          onClick={() => setView('admin')}
          className="fixed top-4 right-4 px-4 py-2 bg-white/20 backdrop-blur-sm text-white rounded-lg hover:bg-white/30 flex items-center gap-2 border border-white/30"
        >
          <Settings className="w-5 h-5" />
          Admin
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-800 mb-2">
              Šípkový turnaj - Admin
            </h1>
            <p className="text-gray-600">
              Správa hráčov, zápasov a výsledkov
            </p>
          </div>
          <button
            onClick={() => setView('tv')}
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 flex items-center gap-2 shadow-lg"
          >
            <Monitor className="w-5 h-5" />
            TV Zobrazenie
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-6">
            <PlayerManagement
              onPlayersChange={handleDataChange}
              disabled={tournamentStarted}
            />
            <TournamentControl
              onTournamentChange={() => {
                handleDataChange();
                setTournamentStarted(true);
              }}
            />
          </div>

          <div className="lg:col-span-2 space-y-6">
            <StandingsTable key={refreshKey} />
            <MatchesPanel key={refreshKey} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
