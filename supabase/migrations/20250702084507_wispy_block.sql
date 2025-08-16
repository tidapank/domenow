/*
  # Enhanced Appointments and Contacts System

  1. New Tables
    - `appointments`
      - `id` (uuid, primary key)
      - `daily_record_id` (uuid, foreign key to daily_records)
      - `time` (text, not null) - Time of appointment (HH:MM format)
      - `title` (text, not null) - Appointment description
      - `honored` (boolean, default false) - Whether appointment was honored
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())
    
    - `contacts`
      - `id` (uuid, primary key)
      - `daily_record_id` (uuid, foreign key to daily_records)
      - `name` (text, not null) - Contact name
      - `phone` (text, nullable) - Phone number
      - `notes` (text, nullable) - Additional notes
      - `called` (boolean, default false) - Whether contact was called
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())

  2. Security
    - Enable RLS on both tables
    - Add policies for users to manage their own appointments and contacts
*/

-- Create appointments table
CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  daily_record_id uuid REFERENCES daily_records(id) ON DELETE CASCADE NOT NULL,
  time text NOT NULL,
  title text NOT NULL,
  honored boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create contacts table
CREATE TABLE IF NOT EXISTS contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  daily_record_id uuid REFERENCES daily_records(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  phone text,
  notes text,
  called boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;

-- Policies for appointments
CREATE POLICY "Users can manage appointments in their own daily records"
  ON appointments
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

-- Policies for contacts
CREATE POLICY "Users can manage contacts in their own daily records"
  ON contacts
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

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_appointments_daily_record 
  ON appointments(daily_record_id, time);

CREATE INDEX IF NOT EXISTS idx_contacts_daily_record 
  ON contacts(daily_record_id, created_at);

-- Create triggers for updated_at
CREATE TRIGGER update_appointments_updated_at
  BEFORE UPDATE ON appointments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contacts_updated_at
  BEFORE UPDATE ON contacts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();