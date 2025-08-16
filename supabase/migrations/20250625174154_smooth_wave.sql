/*
  # Create daily records table

  1. New Tables
    - `daily_records`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to auth.users)
      - `date` (date, unique per user)
      - `arrival_time` (text, nullable) - Time when user arrived
      - `departure_time` (text, nullable) - Time when user left
      - `daily_objective` (text, nullable) - User's daily objective
      - `pages_read` (integer, nullable) - Number of pages read
      - `training_done` (boolean, default false) - Whether training was completed
      - `income_fcfa` (integer, nullable) - Income in FCFA
      - `appointments` (text, nullable) - Daily appointments
      - `contacts` (text, nullable) - People to contact
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())

  2. Security
    - Enable RLS on `daily_records` table
    - Add policy for users to manage their own records only
    - Add unique constraint on user_id and date combination
*/

CREATE TABLE IF NOT EXISTS daily_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL,
  arrival_time text,
  departure_time text,
  daily_objective text,
  pages_read integer,
  training_done boolean DEFAULT false,
  income_fcfa integer,
  appointments text,
  contacts text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Enable Row Level Security
ALTER TABLE daily_records ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only access their own daily records
CREATE POLICY "Users can manage their own daily records"
  ON daily_records
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create index for better performance on user queries
CREATE INDEX IF NOT EXISTS idx_daily_records_user_date 
  ON daily_records(user_id, date DESC);

-- Create index for date-based queries
CREATE INDEX IF NOT EXISTS idx_daily_records_date 
  ON daily_records(date DESC);