/*
  # Add monthly financial goal to user preferences

  1. Changes
    - Add `monthly_financial_goal` column to `user_preferences` table
      - `monthly_financial_goal` (integer, default 0) - Monthly financial goal in FCFA

  2. Notes
    - This column will store the user's monthly financial target
    - Used to calculate progress percentage against daily income sum
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_preferences' AND column_name = 'monthly_financial_goal'
  ) THEN
    ALTER TABLE user_preferences ADD COLUMN monthly_financial_goal integer DEFAULT 0;
  END IF;
END $$;