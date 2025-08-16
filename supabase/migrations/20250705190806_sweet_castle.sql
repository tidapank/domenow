/*
  # Create user statistics table

  1. New Tables
    - `user_statistics`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to auth.users)
      - `total_days_active` (integer, default 0)
      - `total_tasks_completed` (integer, default 0)
      - `total_pages_read` (integer, default 0)
      - `total_income_fcfa` (integer, default 0)
      - `total_appointments_honored` (integer, default 0)
      - `total_contacts_called` (integer, default 0)
      - `productivity_score` (numeric, default 0)
      - `last_activity_date` (date)
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())

  2. Security
    - Enable RLS on `user_statistics` table
    - Add policy for users to read their own statistics
*/

CREATE TABLE IF NOT EXISTS user_statistics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  total_days_active integer DEFAULT 0,
  total_tasks_completed integer DEFAULT 0,
  total_pages_read integer DEFAULT 0,
  total_income_fcfa integer DEFAULT 0,
  total_appointments_honored integer DEFAULT 0,
  total_contacts_called integer DEFAULT 0,
  productivity_score numeric DEFAULT 0,
  last_activity_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE user_statistics ENABLE ROW LEVEL SECURITY;

-- Policy: Users can read their own statistics
CREATE POLICY "Users can read their own statistics"
  ON user_statistics
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Policy: System can update statistics
CREATE POLICY "System can update statistics"
  ON user_statistics
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE TRIGGER update_user_statistics_updated_at
  BEFORE UPDATE ON user_statistics
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_user_statistics_user_id 
  ON user_statistics(user_id);