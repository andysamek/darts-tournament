import { useState, useEffect } from 'react';
import { Trophy, Target } from 'lucide-react';
import { supabase, Player, Match } from '../lib/supabase';
import { calculateStandings } from '../lib/pairingAlgorithms';

export default function TVDisplay() {
  const [standings, setStandings] = useState<ReturnType<typeof calculateStandings>>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [players, setPlayers] = useState<Map<string, Player>>(new Map());
  const [currentRound, setCurrentRound] = useState(0);

  useEffect(() => {
    loadData();

    const subscription = supabase
      .channel('tv-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, () => {
        loadData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tournament_settings' }, () => {
        loadData();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function loadData() {
    const [playersRes, matchesRes, settingsRes] = await Promise.all([
      supabase.from('players').select('*'),
      supabase.from('matches').select('*').order('round', { ascending: true }),
      supabase.from('tournament_settings').select('*').maybeSingle(),
    ]);

    if (playersRes.data && matchesRes.data) {
      const playersMap = new Map(playersRes.data.map(p => [p.id, p]));
      setPlayers(playersMap);
      setMatches(matchesRes.data);
      const standings = calculateStandings(playersRes.data, matchesRes.data);
      setStandings(standings);
    }

    if (settingsRes.data) {
      setCurrentRound(settingsRes.data.current_round);
    }
  }

  const currentRoundMatches = matches.filter(m => m.round === currentRound);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-2">
            <Target className="w-12 h-12 text-orange-500" />
            <h1 className="text-5xl font-bold text-white">Šípkový turnaj</h1>
          </div>
          <p className="text-xl text-gray-300">Kolo {currentRound}</p>
        </div>

        <div className="grid grid-cols-2 gap-8">
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
            <div className="flex items-center gap-3 mb-6">
              <Trophy className="w-8 h-8 text-yellow-400" />
              <h2 className="text-3xl font-bold text-white">Tabuľka</h2>
            </div>

            {standings.length === 0 ? (
              <div className="text-center py-12 text-gray-400 text-xl">
                Žiadne výsledky
              </div>
            ) : (
              <div className="space-y-2 max-h-[70vh] overflow-y-auto">
                {standings.map((standing, index) => (
                  <div
                    key={standing.id}
                    className={`flex items-center justify-between p-4 rounded-xl ${
                      index === 0
                        ? 'bg-gradient-to-r from-yellow-500/20 to-yellow-600/20 border-2 border-yellow-400'
                        : 'bg-white/5 border border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${
                          index === 0
                            ? 'bg-yellow-500 text-black'
                            : index === 1
                            ? 'bg-gray-300 text-black'
                            : index === 2
                            ? 'bg-orange-600 text-white'
                            : 'bg-white/10 text-white'
                        }`}
                      >
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <div className="text-white font-semibold text-xl">{standing.name}</div>
                        <div className="text-gray-400 text-sm">
                          Z: {standing.played} | V: {standing.wins} | R: {standing.draws} | P: {standing.losses}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-3xl font-bold text-blue-400">{standing.points}</div>
                      <div className="text-sm text-gray-400">
                        {standing.legsFor}:{standing.legsAgainst}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
            <div className="flex items-center gap-3 mb-6">
              <Target className="w-8 h-8 text-orange-500" />
              <h2 className="text-3xl font-bold text-white">Zápasy - Kolo {currentRound}</h2>
            </div>

            {currentRoundMatches.length === 0 ? (
              <div className="text-center py-12 text-gray-400 text-xl">
                Žiadne zápasy
              </div>
            ) : (
              <div className="space-y-4 max-h-[70vh] overflow-y-auto">
                {currentRoundMatches.map((match) => {
                  const player1 = players.get(match.player1_id);
                  const player2 = players.get(match.player2_id);

                  return (
                    <div
                      key={match.id}
                      className={`p-5 rounded-xl border-2 ${
                        match.completed
                          ? 'bg-green-500/10 border-green-500/50'
                          : 'bg-orange-500/10 border-orange-500/50'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-white font-semibold text-xl">
                            {player1?.name || 'Unknown'}
                          </span>
                          <span className="text-3xl font-bold text-white">
                            {match.player1_legs}
                          </span>
                        </div>
                        <div className="h-px bg-white/20"></div>
                        <div className="flex items-center justify-between">
                          <span className="text-white font-semibold text-xl">
                            {player2?.name || 'Unknown'}
                          </span>
                          <span className="text-3xl font-bold text-white">
                            {match.player2_legs}
                          </span>
                        </div>
                      </div>
                      {match.completed && (
                        <div className="mt-3 text-center">
                          <span className="inline-block px-3 py-1 bg-green-500 text-white text-sm font-semibold rounded-full">
                            DOKONČENÉ
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
