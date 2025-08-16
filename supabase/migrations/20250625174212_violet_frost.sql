/*
  # Create updated_at trigger function

  1. Functions
    - `update_updated_at_column()` - Function to automatically update updated_at timestamp

  2. Triggers
    - Apply trigger to daily_records table
    - Apply trigger to tasks table

  This ensures that the updated_at column is automatically updated whenever a row is modified.
*/

-- Create function to update updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for daily_records table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'update_daily_records_updated_at'
  ) THEN
    CREATE TRIGGER update_daily_records_updated_at
      BEFORE UPDATE ON daily_records
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- Create trigger for tasks table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'update_tasks_updated_at'
  ) THEN
    CREATE TRIGGER update_tasks_updated_at
      BEFORE UPDATE ON tasks
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;