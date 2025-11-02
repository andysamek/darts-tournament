import { useState, useEffect } from 'react';
import { Trophy } from 'lucide-react';
import { supabase, Player, Match } from '../lib/supabase';
import { calculateStandings } from '../lib/pairingAlgorithms';

export default function StandingsTable() {
  const [standings, setStandings] = useState<ReturnType<typeof calculateStandings>>([]);

  useEffect(() => {
    loadStandings();

    const matchesSubscription = supabase
      .channel('standings-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, () => {
        loadStandings();
      })
      .subscribe();

    return () => {
      matchesSubscription.unsubscribe();
    };
  }, []);

  async function loadStandings() {
    const [playersRes, matchesRes] = await Promise.all([
      supabase.from('players').select('*'),
      supabase.from('matches').select('*'),
    ]);

    if (playersRes.data && matchesRes.data) {
      const standings = calculateStandings(playersRes.data, matchesRes.data);
      setStandings(standings);
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center gap-2 mb-4">
        <Trophy className="w-6 h-6 text-yellow-600" />
        <h2 className="text-2xl font-bold text-gray-800">Tabuľka</h2>
      </div>

      {standings.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          Žiadne výsledky
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b-2 border-gray-300">
                <th className="text-left py-2 px-2 font-semibold text-gray-700">#</th>
                <th className="text-left py-2 px-2 font-semibold text-gray-700">Hráč</th>
                <th className="text-center py-2 px-2 font-semibold text-gray-700">Z</th>
                <th className="text-center py-2 px-2 font-semibold text-gray-700">V</th>
                <th className="text-center py-2 px-2 font-semibold text-gray-700">R</th>
                <th className="text-center py-2 px-2 font-semibold text-gray-700">P</th>
                <th className="text-center py-2 px-2 font-semibold text-gray-700">L+</th>
                <th className="text-center py-2 px-2 font-semibold text-gray-700">L-</th>
                <th className="text-center py-2 px-2 font-semibold text-gray-700">Diff</th>
                <th className="text-center py-2 px-2 font-semibold text-gray-700 bg-blue-100">Body</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((standing, index) => (
                <tr
                  key={standing.id}
                  className={`border-b border-gray-200 ${
                    index === 0 ? 'bg-yellow-50' : index % 2 === 0 ? 'bg-gray-50' : 'bg-white'
                  }`}
                >
                  <td className="py-2 px-2 font-semibold">{index + 1}</td>
                  <td className="py-2 px-2 font-semibold text-gray-800">{standing.name}</td>
                  <td className="py-2 px-2 text-center">{standing.played}</td>
                  <td className="py-2 px-2 text-center text-green-600">{standing.wins}</td>
                  <td className="py-2 px-2 text-center text-gray-600">{standing.draws}</td>
                  <td className="py-2 px-2 text-center text-red-600">{standing.losses}</td>
                  <td className="py-2 px-2 text-center">{standing.legsFor}</td>
                  <td className="py-2 px-2 text-center">{standing.legsAgainst}</td>
                  <td className="py-2 px-2 text-center font-semibold">
                    {standing.legsFor - standing.legsAgainst > 0 ? '+' : ''}
                    {standing.legsFor - standing.legsAgainst}
                  </td>
                  <td className="py-2 px-2 text-center font-bold text-blue-700 bg-blue-50">
                    {standing.points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
