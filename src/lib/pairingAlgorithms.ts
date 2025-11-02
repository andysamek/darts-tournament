import { Player, Match, PlayerStanding } from './supabase';

export function generateRoundRobinPairings(players: Player[], existingMatches: Match[]): Match[] {
  const activePlayers = players.filter(p => p.active);
  const n = activePlayers.length;

  if (n < 2) return [];

  const allPairings: Match[] = [];
  const matchedPairs = new Set<string>();

  existingMatches.forEach(match => {
    const pairKey1 = `${match.player1_id}-${match.player2_id}`;
    const pairKey2 = `${match.player2_id}-${match.player1_id}`;
    matchedPairs.add(pairKey1);
    matchedPairs.add(pairKey2);
  });

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const player1 = activePlayers[i];
      const player2 = activePlayers[j];
      const pairKey = `${player1.id}-${player2.id}`;

      if (!matchedPairs.has(pairKey)) {
        allPairings.push({
          id: crypto.randomUUID(),
          round: 1,
          player1_id: player1.id,
          player2_id: player2.id,
          player1_legs: 0,
          player2_legs: 0,
          completed: false,
          created_at: new Date().toISOString(),
          completed_at: null,
        });
      }
    }
  }

  return allPairings;
}

export function generateSwissPairings(
  players: Player[],
  standings: PlayerStanding[],
  existingMatches: Match[],
  currentRound: number
): Match[] {
  const activePlayers = players.filter(p => p.active);

  if (activePlayers.length < 2) return [];

  const sortedStandings = [...standings].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const aDiff = a.legsFor - a.legsAgainst;
    const bDiff = b.legsFor - b.legsAgainst;
    return bDiff - aDiff;
  });

  const matchedPairs = new Map<string, Set<string>>();
  existingMatches.forEach(match => {
    if (!matchedPairs.has(match.player1_id)) {
      matchedPairs.set(match.player1_id, new Set());
    }
    if (!matchedPairs.has(match.player2_id)) {
      matchedPairs.set(match.player2_id, new Set());
    }
    matchedPairs.get(match.player1_id)!.add(match.player2_id);
    matchedPairs.get(match.player2_id)!.add(match.player1_id);
  });

  const newPairings: Match[] = [];
  const paired = new Set<string>();

  for (let i = 0; i < sortedStandings.length; i++) {
    const player1 = sortedStandings[i];
    if (paired.has(player1.id)) continue;

    for (let j = i + 1; j < sortedStandings.length; j++) {
      const player2 = sortedStandings[j];
      if (paired.has(player2.id)) continue;

      const hasPlayed = matchedPairs.get(player1.id)?.has(player2.id) || false;

      if (!hasPlayed) {
        newPairings.push({
          id: crypto.randomUUID(),
          round: currentRound,
          player1_id: player1.id,
          player2_id: player2.id,
          player1_legs: 0,
          player2_legs: 0,
          completed: false,
          created_at: new Date().toISOString(),
          completed_at: null,
        });
        paired.add(player1.id);
        paired.add(player2.id);
        break;
      }
    }
  }

  return newPairings;
}

export function calculateStandings(players: Player[], matches: Match[]): PlayerStanding[] {
  const standings: PlayerStanding[] = players
    .filter(p => p.active)
    .map(player => ({
      id: player.id,
      name: player.name,
      played: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      legsFor: 0,
      legsAgainst: 0,
      points: 0,
    }));

  const standingsMap = new Map(standings.map(s => [s.id, s]));

  matches
    .filter(m => m.completed)
    .forEach(match => {
      const p1Standing = standingsMap.get(match.player1_id);
      const p2Standing = standingsMap.get(match.player2_id);

      if (!p1Standing || !p2Standing) return;

      p1Standing.played++;
      p2Standing.played++;

      p1Standing.legsFor += match.player1_legs;
      p1Standing.legsAgainst += match.player2_legs;
      p2Standing.legsFor += match.player2_legs;
      p2Standing.legsAgainst += match.player1_legs;

      if (match.player1_legs === 2) {
        p1Standing.wins++;
        p1Standing.points += 2;
        p2Standing.losses++;
      } else if (match.player2_legs === 2) {
        p2Standing.wins++;
        p2Standing.points += 2;
        p1Standing.losses++;
      } else if (match.player1_legs === 1 && match.player2_legs === 1) {
        p1Standing.draws++;
        p2Standing.draws++;
        p1Standing.points += 1;
        p2Standing.points += 1;
      }
    });

  return standings.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const aDiff = a.legsFor - a.legsAgainst;
    const bDiff = b.legsFor - b.legsAgainst;
    if (bDiff !== aDiff) return bDiff - aDiff;
    return b.legsFor - a.legsFor;
  });
}
