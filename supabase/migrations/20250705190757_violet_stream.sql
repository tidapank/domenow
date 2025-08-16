/*
  # Create user preferences table

  1. New Tables
    - `user_preferences`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to auth.users)
      - `dark_mode` (boolean, default false)
      - `language` (text, default 'fr')
      - `notifications_enabled` (boolean, default true)
      - `task_reminders` (boolean, default true)
      - `appointment_reminders` (boolean, default true)
      - `daily_reports` (boolean, default false)
      - `sound_enabled` (boolean, default true)
      - `data_collection` (boolean, default true)
      - `analytics` (boolean, default false)
      - `auto_save` (boolean, default true)
      - `offline_mode` (boolean, default true)
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())

  2. Security
    - Enable RLS on `user_preferences` table
    - Add policy for users to manage their own preferences
*/

CREATE TABLE IF NOT EXISTS user_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  dark_mode boolean DEFAULT false,
  language text DEFAULT 'fr',
  notifications_enabled boolean DEFAULT true,
  task_reminders boolean DEFAULT true,
  appointment_reminders boolean DEFAULT true,
  daily_reports boolean DEFAULT false,
  sound_enabled boolean DEFAULT true,
  data_collection boolean DEFAULT true,
  analytics boolean DEFAULT false,
  auto_save boolean DEFAULT true,
  offline_mode boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

-- Policy: Users can manage their own preferences
CREATE POLICY "Users can manage their own preferences"
  ON user_preferences
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE TRIGGER update_user_preferences_updated_at
  BEFORE UPDATE ON user_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_user_preferences_user_id 
  ON user_preferences(user_id);