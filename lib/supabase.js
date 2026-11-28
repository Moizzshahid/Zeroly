import { createClient } from '@supabase/supabase-js';

// Public, read-only client. Row Level Security on the database only allows SELECT.
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);
