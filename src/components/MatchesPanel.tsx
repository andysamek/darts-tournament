import { useState, useEffect } from 'react';
import { Edit2, Check, X } from 'lucide-react';
import { supabase, Player, Match } from '../lib/supabase';

export default function MatchesPanel() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [players, setPlayers] = useState<Map<string, Player>>(new Map());
  const [editingMatch, setEditingMatch] = useState<string | null>(null);
  const [editLegs, setEditLegs] = useState<{ player1: number; player2: number }>({ player1: 0, player2: 0 });

  useEffect(() => {
    loadData();

    const matchesSubscription = supabase
      .channel('matches-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, () => {
        loadData();
      })
      .subscribe();

    return () => {
      matchesSubscription.unsubscribe();
    };
  }, []);

  async function loadData() {
    const [matchesRes, playersRes] = await Promise.all([
      supabase.from('matches').select('*').order('round', { ascending: true }).order('created_at', { ascending: true }),
      supabase.from('players').select('*'),
    ]);

    if (matchesRes.data) setMatches(matchesRes.data);
    if (playersRes.data) {
      const playersMap = new Map(playersRes.data.map(p => [p.id, p]));
      setPlayers(playersMap);
    }
  }

  function startEditing(match: Match) {
    setEditingMatch(match.id);
    setEditLegs({ player1: match.player1_legs, player2: match.player2_legs });
  }

  function cancelEditing() {
    setEditingMatch(null);
    setEditLegs({ player1: 0, player2: 0 });
  }

  async function saveResult(matchId: string) {
    const { player1, player2 } = editLegs;

    if (player1 + player2 !== 2) {
      alert('Súčet legov musí byť 2 (napr. 2-0, 1-1, 0-2)');
      return;
    }

    const { error } = await supabase
      .from('matches')
      .update({
        player1_legs: player1,
        player2_legs: player2,
        completed: true,
        completed_at: new Date().toISOString(),
      })
      .eq('id', matchId);

    if (!error) {
      setEditingMatch(null);
      await loadData();
    }
  }

  const groupedMatches = matches.reduce((acc, match) => {
    if (!acc[match.round]) {
      acc[match.round] = [];
    }
    acc[match.round].push(match);
    return acc;
  }, {} as Record<number, Match[]>);

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">Zápasy</h2>

      {Object.keys(groupedMatches).length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          Žiadne zápasy. Spusti turnaj!
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedMatches)
            .sort(([a], [b]) => Number(b) - Number(a))
            .map(([round, roundMatches]) => (
              <div key={round}>
                <h3 className="text-lg font-semibold text-gray-700 mb-3 border-b pb-2">
                  Kolo {round}
                </h3>
                <div className="space-y-2">
                  {roundMatches.map((match) => {
                    const player1 = players.get(match.player1_id);
                    const player2 = players.get(match.player2_id);
                    const isEditing = editingMatch === match.id;

                    return (
                      <div
                        key={match.id}
                        className={`p-4 rounded-lg border-2 ${
                          match.completed
                            ? 'bg-green-50 border-green-200'
                            : 'bg-yellow-50 border-yellow-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-semibold text-gray-800">
                                {player1?.name || 'Unknown'}
                              </span>
                              {isEditing ? (
                                <input
                                  type="number"
                                  min="0"
                                  max="2"
                                  value={editLegs.player1}
                                  onChange={(e) => setEditLegs({ ...editLegs, player1: parseInt(e.target.value) || 0 })}
                                  className="w-16 px-2 py-1 border border-gray-300 rounded text-center"
                                />
                              ) : (
                                <span className="text-xl font-bold text-gray-700">
                                  {match.player1_legs}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-gray-800">
                                {player2?.name || 'Unknown'}
                              </span>
                              {isEditing ? (
                                <input
                                  type="number"
                                  min="0"
                                  max="2"
                                  value={editLegs.player2}
                                  onChange={(e) => setEditLegs({ ...editLegs, player2: parseInt(e.target.value) || 0 })}
                                  className="w-16 px-2 py-1 border border-gray-300 rounded text-center"
                                />
                              ) : (
                                <span className="text-xl font-bold text-gray-700">
                                  {match.player2_legs}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="ml-4 flex gap-2">
                            {isEditing ? (
                              <>
                                <button
                                  onClick={() => saveResult(match.id)}
                                  className="p-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                                >
                                  <Check className="w-5 h-5" />
                                </button>
                                <button
                                  onClick={cancelEditing}
                                  className="p-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                                >
                                  <X className="w-5 h-5" />
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() => startEditing(match)}
                                className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                              >
                                <Edit2 className="w-5 h-5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
