/*
  # Create Users and Balances System

  1. New Tables
    - `users`
      - `id` (uuid, primary key) - Unique identifier for each user
      - `name` (text) - User's display name
      - `email` (text, unique) - User's email address
      - `balance` (numeric) - User's current balance amount
      - `created_at` (timestamptz) - Timestamp when user was created
      - `updated_at` (timestamptz) - Timestamp when user was last updated
  
  2. Security
    - Enable RLS on `users` table
    - Add policy for authenticated users to read all user data (admin panel needs this)
    - Add policy for authenticated users to update balance values
  
  3. Notes
    - Balance uses numeric type for precise decimal handling
    - Default balance is set to 0
    - Timestamps automatically managed with triggers
*/

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  balance numeric(10, 2) NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add trigger to auto-update updated_at
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can view all users (for admin panel)
CREATE POLICY "Authenticated users can view all users"
  ON users
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Authenticated users can update user balances
CREATE POLICY "Authenticated users can update balances"
  ON users
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Insert sample data for testing
INSERT INTO users (name, email, balance) VALUES
  ('Alice Johnson', 'alice@example.com', 1500.00),
  ('Bob Smith', 'bob@example.com', 2750.50),
  ('Charlie Davis', 'charlie@example.com', 500.00),
  ('Diana Prince', 'diana@example.com', 3200.00)
ON CONFLICT (email) DO NOTHING;