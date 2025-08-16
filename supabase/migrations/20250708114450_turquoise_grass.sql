/*
  # Create daily objectives table

  1. New Tables
    - `daily_objectives`
      - `id` (uuid, primary key)
      - `daily_record_id` (uuid, foreign key to daily_records)
      - `title` (text, not null) - Objective title/description
      - `achieved` (boolean, default false) - Whether objective is achieved
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())

  2. Security
    - Enable RLS on `daily_objectives` table
    - Add policy for users to manage objectives in their own daily records
*/

CREATE TABLE IF NOT EXISTS daily_objectives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  daily_record_id uuid REFERENCES daily_records(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  achieved boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE daily_objectives ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only access objectives from their own daily records
CREATE POLICY "Users can manage objectives in their own daily records"
  ON daily_objectives
  FOR ALL
  TO authenticated
  USING (
    daily_record_id IN (
      SELECT id FROM daily_records WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    daily_record_id IN (
      SELECT id FROM daily_records WHERE user_id = auth.uid()
    )
  );

-- Create index for better performance on daily record queries
CREATE INDEX IF NOT EXISTS idx_daily_objectives_daily_record 
  ON daily_objectives(daily_record_id, created_at);

-- Create trigger for updated_at
CREATE TRIGGER update_daily_objectives_updated_at
  BEFORE UPDATE ON daily_objectives
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();