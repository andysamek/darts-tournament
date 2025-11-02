import { useState, useEffect } from 'react';
import { Play, SkipForward, RotateCcw } from 'lucide-react';
import { supabase, Player, Match, TournamentSettings } from '../lib/supabase';
import { generateRoundRobinPairings, generateSwissPairings, calculateStandings } from '../lib/pairingAlgorithms';

interface TournamentControlProps {
  onTournamentChange: () => void;
}

export default function TournamentControl({ onTournamentChange }: TournamentControlProps) {
  const [settings, setSettings] = useState<TournamentSettings | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const [settingsRes, playersRes, matchesRes] = await Promise.all([
      supabase.from('tournament_settings').select('*').maybeSingle(),
      supabase.from('players').select('*'),
      supabase.from('matches').select('*'),
    ]);

    if (settingsRes.data) setSettings(settingsRes.data);
    if (playersRes.data) setPlayers(playersRes.data);
    if (matchesRes.data) setMatches(matchesRes.data);
  }

  async function startTournament() {
    const activePlayers = players.filter(p => p.active);

    if (activePlayers.length < 2) {
      alert('Potrebuješ aspoň 2 aktívnych hráčov!');
      return;
    }

    setLoading(true);

    const systemType = activePlayers.length <= 10 ? 'round_robin' : 'swiss';
    let totalRounds = 1;

    if (systemType === 'round_robin') {
      const pairings = generateRoundRobinPairings(activePlayers, []);

      if (pairings.length === 0) {
        alert('Chyba pri vytváraní zápasov');
        setLoading(false);
        return;
      }

      const { error: matchError } = await supabase
        .from('matches')
        .insert(pairings.map(p => ({
          round: 1,
          player1_id: p.player1_id,
          player2_id: p.player2_id,
          player1_legs: 0,
          player2_legs: 0,
          completed: false,
        })));

      if (matchError) {
        alert('Chyba pri vytváraní zápasov');
        setLoading(false);
        return;
      }

      totalRounds = 1;
    } else {
      const standings = calculateStandings(activePlayers, []);
      const pairings = generateSwissPairings(activePlayers, standings, [], 1);

      if (pairings.length === 0) {
        alert('Chyba pri vytváraní zápasov');
        setLoading(false);
        return;
      }

      const { error: matchError } = await supabase
        .from('matches')
        .insert(pairings.map(p => ({
          round: 1,
          player1_id: p.player1_id,
          player2_id: p.player2_id,
          player1_legs: 0,
          player2_legs: 0,
          completed: false,
        })));

      if (matchError) {
        alert('Chyba pri vytváraní zápasov');
        setLoading(false);
        return;
      }

      totalRounds = Math.ceil(Math.log2(activePlayers.length)) + 1;
    }

    const { error: settingsError } = await supabase
      .from('tournament_settings')
      .update({
        tournament_started: true,
        current_round: 1,
        system_type: systemType,
        total_rounds: totalRounds,
      })
      .eq('id', settings!.id);

    if (!settingsError) {
      await loadData();
      onTournamentChange();
    }

    setLoading(false);
  }

  async function nextRound() {
    if (!settings || settings.system_type === 'round_robin') {
      alert('V round-robin systéme nie je ďalšie kolo');
      return;
    }

    const currentRoundMatches = matches.filter(m => m.round === settings.current_round);
    const allCompleted = currentRoundMatches.every(m => m.completed);

    if (!allCompleted) {
      alert('Všetky zápasy v tomto kole musia byť dokončené!');
      return;
    }

    setLoading(true);

    const nextRoundNum = settings.current_round + 1;
    const standings = calculateStandings(players, matches);
    const pairings = generateSwissPairings(players, standings, matches, nextRoundNum);

    if (pairings.length === 0) {
      alert('Nie je možné vytvoriť ďalšie párovanie');
      setLoading(false);
      return;
    }

    const { error: matchError } = await supabase
      .from('matches')
      .insert(pairings.map(p => ({
        round: nextRoundNum,
        player1_id: p.player1_id,
        player2_id: p.player2_id,
        player1_legs: 0,
        player2_legs: 0,
        completed: false,
      })));

    if (!matchError) {
      const { error: settingsError } = await supabase
        .from('tournament_settings')
        .update({ current_round: nextRoundNum })
        .eq('id', settings.id);

      if (!settingsError) {
        await loadData();
        onTournamentChange();
      }
    }

    setLoading(false);
  }

  async function resetTournament() {
    if (!confirm('Naozaj chceš resetovať celý turnaj? Všetky zápasy a výsledky budú vymazané!')) {
      return;
    }

    setLoading(true);

    await supabase.from('matches').delete().neq('id', '00000000-0000-0000-0000-000000000000');

    await supabase
      .from('tournament_settings')
      .update({
        tournament_started: false,
        current_round: 0,
        total_rounds: 0,
      })
      .eq('id', settings!.id);

    await loadData();
    onTournamentChange();
    setLoading(false);
  }

  const activePlayers = players.filter(p => p.active);
  const canStart = !settings?.tournament_started && activePlayers.length >= 2;
  const canNextRound = settings?.tournament_started && settings?.system_type === 'swiss';

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">Ovládanie turnaja</h2>

      {settings && (
        <div className="mb-4 p-4 bg-gray-50 rounded-lg">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <span className="text-gray-600">Status:</span>
              <span className="ml-2 font-semibold">
                {settings.tournament_started ? 'Aktívny' : 'Nezačatý'}
              </span>
            </div>
            <div>
              <span className="text-gray-600">Systém:</span>
              <span className="ml-2 font-semibold">
                {settings.system_type === 'swiss' ? 'Švajčiarsky' : 'Každý s každým'}
              </span>
            </div>
            <div>
              <span className="text-gray-600">Aktuálne kolo:</span>
              <span className="ml-2 font-semibold">{settings.current_round}</span>
            </div>
            <div>
              <span className="text-gray-600">Aktívni hráči:</span>
              <span className="ml-2 font-semibold">{activePlayers.length}</span>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <button
          onClick={startTournament}
          disabled={!canStart || loading}
          className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-semibold"
        >
          <Play className="w-5 h-5" />
          Spustiť turnaj
        </button>

        <button
          onClick={nextRound}
          disabled={!canNextRound || loading}
          className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-semibold"
        >
          <SkipForward className="w-5 h-5" />
          Ďalšie kolo
        </button>

        <button
          onClick={resetTournament}
          disabled={!settings?.tournament_started || loading}
          className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-semibold"
        >
          <RotateCcw className="w-5 h-5" />
          Resetovať turnaj
        </button>
      </div>
    </div>
  );
}
