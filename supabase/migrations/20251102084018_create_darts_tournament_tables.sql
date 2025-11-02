/*
  # Darts Tournament Management System

  ## Overview
  This migration creates the complete database schema for a darts tournament application
  supporting both Swiss-system (11+ players) and round-robin (≤10 players) formats.

  ## Tables Created

  ### 1. players
  Stores all registered players in the tournament
  - `id` (uuid, primary key) - Unique player identifier
  - `name` (text, unique) - Player name
  - `created_at` (timestamptz) - Registration timestamp
  - `active` (boolean) - Whether player is active in tournament

  ### 2. matches
  Stores all matches and their results
  - `id` (uuid, primary key) - Unique match identifier
  - `round` (integer) - Round number in tournament
  - `player1_id` (uuid) - First player reference
  - `player2_id` (uuid) - Second player reference
  - `player1_legs` (integer) - Legs won by player 1 (0-2)
  - `player2_legs` (integer) - Legs won by player 2 (0-2)
  - `completed` (boolean) - Whether match is finished
  - `created_at` (timestamptz) - Match creation timestamp
  - `completed_at` (timestamptz) - Match completion timestamp

  ### 3. tournament_settings
  Stores global tournament configuration
  - `id` (uuid, primary key) - Settings identifier
  - `current_round` (integer) - Active round number
  - `tournament_started` (boolean) - Whether tournament has begun
  - `system_type` (text) - 'swiss' or 'round_robin'
  - `total_rounds` (integer) - Total planned rounds
  - `updated_at` (timestamptz) - Last update timestamp

  ## Security
  - RLS enabled on all tables
  - Public access policies (no authentication required as per requirements)
  - Policies allow full CRUD operations for tournament management

  ## Notes
  - Leg scoring: 2-0 (win), 1-1 (draw), 0-2 (loss)
  - Points: 2 for win, 1 for draw, 0 for loss
  - Swiss system used for 11+ players
  - Round-robin used for ≤10 players
*/

-- Create players table
CREATE TABLE IF NOT EXISTS players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now(),
  active boolean DEFAULT true
);

-- Create matches table
CREATE TABLE IF NOT EXISTS matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  round integer NOT NULL,
  player1_id uuid REFERENCES players(id) ON DELETE CASCADE,
  player2_id uuid REFERENCES players(id) ON DELETE CASCADE,
  player1_legs integer DEFAULT 0 CHECK (player1_legs >= 0 AND player1_legs <= 2),
  player2_legs integer DEFAULT 0 CHECK (player2_legs >= 0 AND player2_legs <= 2),
  completed boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  CONSTRAINT valid_legs CHECK (
    (completed = false) OR 
    (player1_legs + player2_legs = 2)
  )
);

-- Create tournament settings table
CREATE TABLE IF NOT EXISTS tournament_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  current_round integer DEFAULT 0,
  tournament_started boolean DEFAULT false,
  system_type text DEFAULT 'swiss' CHECK (system_type IN ('swiss', 'round_robin')),
  total_rounds integer DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

-- Insert default tournament settings
INSERT INTO tournament_settings (id, current_round, tournament_started, system_type, total_rounds)
VALUES (gen_random_uuid(), 0, false, 'swiss', 0)
ON CONFLICT DO NOTHING;

-- Enable RLS
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE tournament_settings ENABLE ROW LEVEL SECURITY;

-- Create policies for players (public access)
CREATE POLICY "Anyone can view players"
  ON players FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert players"
  ON players FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update players"
  ON players FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete players"
  ON players FOR DELETE
  USING (true);

-- Create policies for matches (public access)
CREATE POLICY "Anyone can view matches"
  ON matches FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert matches"
  ON matches FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update matches"
  ON matches FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete matches"
  ON matches FOR DELETE
  USING (true);

-- Create policies for tournament_settings (public access)
CREATE POLICY "Anyone can view settings"
  ON tournament_settings FOR SELECT
  USING (true);

CREATE POLICY "Anyone can update settings"
  ON tournament_settings FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_matches_round ON matches(round);
CREATE INDEX IF NOT EXISTS idx_matches_completed ON matches(completed);
CREATE INDEX IF NOT EXISTS idx_players_active ON players(active);
