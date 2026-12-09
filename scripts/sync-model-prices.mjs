// Refreshes the API price table from OpenRouter. Runs daily from the same workflow as the plan checker.
import { createClient } from '@supabase/supabase-js';
import { syncModels } from '../lib/models.mjs';

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
try {
  const r = await syncModels(db);
  console.log(`Model prices updated: ${r.models} models, ${r.changed} price changes, ${r.retired} no longer listed.`);
} catch (e) {
  console.error(`Model price sync failed: ${e.message}`);
  process.exit(1);
}
