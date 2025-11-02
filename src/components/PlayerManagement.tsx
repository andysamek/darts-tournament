import { useState, useEffect } from 'react';
import { Plus, Trash2, Users } from 'lucide-react';
import { supabase, Player } from '../lib/supabase';

interface PlayerManagementProps {
  onPlayersChange: () => void;
  disabled: boolean;
}

export default function PlayerManagement({ onPlayersChange, disabled }: PlayerManagementProps) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadPlayers();
  }, []);

  async function loadPlayers() {
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .order('created_at', { ascending: true });

    if (!error && data) {
      setPlayers(data);
    }
  }

  async function addPlayer() {
    if (!newPlayerName.trim() || disabled) return;

    setLoading(true);
    const { error } = await supabase
      .from('players')
      .insert([{ name: newPlayerName.trim(), active: true }]);

    if (!error) {
      setNewPlayerName('');
      await loadPlayers();
      onPlayersChange();
    } else {
      alert('Chyba: Hráč s týmto menom už existuje');
    }
    setLoading(false);
  }

  async function removePlayer(id: string) {
    if (disabled) return;

    if (!confirm('Naozaj chceš odstrániť tohto hráča?')) return;

    const { error } = await supabase
      .from('players')
      .delete()
      .eq('id', id);

    if (!error) {
      await loadPlayers();
      onPlayersChange();
    }
  }

  async function togglePlayerActive(id: string, currentActive: boolean) {
    if (disabled) return;

    const { error } = await supabase
      .from('players')
      .update({ active: !currentActive })
      .eq('id', id);

    if (!error) {
      await loadPlayers();
      onPlayersChange();
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center gap-2 mb-4">
        <Users className="w-6 h-6 text-blue-600" />
        <h2 className="text-2xl font-bold text-gray-800">Hráči</h2>
        <span className="ml-auto text-sm text-gray-600">
          {players.filter(p => p.active).length} aktívnych
        </span>
      </div>

      <div className="flex gap-2 mb-4">
        <input
          type="text"
          value={newPlayerName}
          onChange={(e) => setNewPlayerName(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && addPlayer()}
          placeholder="Meno hráča..."
          disabled={disabled || loading}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100"
        />
        <button
          onClick={addPlayer}
          disabled={disabled || loading || !newPlayerName.trim()}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Pridať
        </button>
      </div>

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {players.map((player) => (
          <div
            key={player.id}
            className={`flex items-center justify-between p-3 rounded-lg border ${
              player.active ? 'bg-white border-gray-200' : 'bg-gray-50 border-gray-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={player.active}
                onChange={() => togglePlayerActive(player.id, player.active)}
                disabled={disabled}
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed"
              />
              <span className={`font-medium ${player.active ? 'text-gray-800' : 'text-gray-500'}`}>
                {player.name}
              </span>
            </div>
            <button
              onClick={() => removePlayer(player.id)}
              disabled={disabled}
              className="p-2 text-red-600 hover:bg-red-50 rounded-lg disabled:text-gray-400 disabled:hover:bg-transparent disabled:cursor-not-allowed"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        ))}
      </div>

      {players.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          Žiadni hráči. Pridaj prvého hráča!
        </div>
      )}
    </div>
  );
}
