import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Player {
  id: string;
  name: string;
  created_at: string;
  active: boolean;
}

export interface Match {
  id: string;
  round: number;
  player1_id: string;
  player2_id: string;
  player1_legs: number;
  player2_legs: number;
  completed: boolean;
  created_at: string;
  completed_at: string | null;
}

export interface TournamentSettings {
  id: string;
  current_round: number;
  tournament_started: boolean;
  system_type: 'swiss' | 'round_robin';
  total_rounds: number;
  updated_at: string;
}

export interface PlayerStanding {
  id: string;
  name: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  legsFor: number;
  legsAgainst: number;
  points: number;
}
