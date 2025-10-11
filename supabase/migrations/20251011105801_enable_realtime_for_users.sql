/*
  # Enable Real-time Updates for Users Table

  1. Changes
    - Enable real-time replication for the `users` table
    - This allows clients to subscribe to INSERT, UPDATE, and DELETE events
  
  2. Notes
    - Real-time subscriptions require proper RLS policies to be in place
    - Clients will only receive updates for rows they have permission to view
*/

-- Enable real-time for the users table
ALTER PUBLICATION supabase_realtime ADD TABLE users;