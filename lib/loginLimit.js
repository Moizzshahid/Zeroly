import crypto from 'node:crypto';
import { adminDb } from '@/lib/supabaseAdmin';

// Stops anyone from guessing the admin password.
// - 5 wrong tries from one address locks that address for 15 minutes.
// - 40 wrong tries from everyone together locks the login for 15 minutes
//   (this covers an attacker who rotates addresses).
// Attempts are stored in Supabase so the limit holds across Vercel's servers.
// If the table is missing, it falls back to server memory, which is weaker but never fails open.

const PER_IP = 5;
const GLOBAL = 40;
const WINDOW_MS = 15 * 60 * 1000;

const memory = new Map(); // key -> [timestamps]
const recent = (list, since) => (list ?? []).filter((t) => t >= since);

export function clientKey(req) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  return crypto.createHash('sha256').update(`${ip}:${process.env.ADMIN_SECRET || 'zeroly'}`).digest('hex').slice(0, 32);
}

export async function lockState(key) {
  const since = Date.now() - WINDOW_MS;
  try {
    const db = adminDb();
    const iso = new Date(since).toISOString();
    const [mine, all] = await Promise.all([
      db.from('admin_login_attempts').select('id', { count: 'exact', head: true }).eq('ip_hash', key).gte('created_at', iso),
      db.from('admin_login_attempts').select('id', { count: 'exact', head: true }).gte('created_at', iso),
    ]);
    if (mine.error || all.error) throw new Error('table unavailable');
    return { locked: (mine.count ?? 0) >= PER_IP || (all.count ?? 0) >= GLOBAL, retryMinutes: 15 };
  } catch {
    const mine = recent(memory.get(key), since);
    const all = [...memory.values()].reduce((n, l) => n + recent(l, since).length, 0);
    return { locked: mine.length >= PER_IP || all >= GLOBAL, retryMinutes: 15 };
  }
}

export async function recordFailure(key) {
  const now = Date.now();
  memory.set(key, [...recent(memory.get(key), now - WINDOW_MS), now]);
  try {
    const db = adminDb();
    await db.from('admin_login_attempts').insert({ ip_hash: key });
    // Housekeeping: attempts older than a day are of no use.
    await db.from('admin_login_attempts').delete().lt('created_at', new Date(now - 24 * 3600 * 1000).toISOString());
  } catch {
    /* memory copy above still counts */
  }
}

export async function clearFailures(key) {
  memory.delete(key);
  try {
    await adminDb().from('admin_login_attempts').delete().eq('ip_hash', key);
  } catch {
    /* nothing to clear */
  }
}
