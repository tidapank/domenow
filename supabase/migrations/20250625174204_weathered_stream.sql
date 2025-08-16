/*
  # Create tasks table

  1. New Tables
    - `tasks`
      - `id` (uuid, primary key)
      - `daily_record_id` (uuid, foreign key to daily_records)
      - `title` (text, not null) - Task title/description
      - `duration_minutes` (integer, not null) - Expected duration in minutes
      - `priority` (text, not null) - Priority level A/B/C/D
      - `completed` (boolean, default false) - Whether task is completed
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())

  2. Security
    - Enable RLS on `tasks` table
    - Add policy for users to manage tasks in their own daily records
    - Add check constraint for priority values
*/

CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  daily_record_id uuid REFERENCES daily_records(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  duration_minutes integer NOT NULL DEFAULT 30,
  priority text NOT NULL DEFAULT 'B',
  completed boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_priority CHECK (priority IN ('A', 'B', 'C', 'D'))
);

-- Enable Row Level Security
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only access tasks from their own daily records
CREATE POLICY "Users can manage tasks in their own daily records"
  ON tasks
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
CREATE INDEX IF NOT EXISTS idx_tasks_daily_record 
  ON tasks(daily_record_id, created_at);

-- Create index for priority-based queries
CREATE INDEX IF NOT EXISTS idx_tasks_priority 
  ON tasks(priority, completed);

-- Create index for completion status queries
CREATE INDEX IF NOT EXISTS idx_tasks_completed 
  ON tasks(completed, created_at DESC);