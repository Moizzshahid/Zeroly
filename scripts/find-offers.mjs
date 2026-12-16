// Scheduled offer finder. Reads each tool's pricing, news and deals pages, asks Gemini to draft offers,
// checks every quote against the page in code, and saves them as "pending". You approve them in the admin.
import { createClient } from '@supabase/supabase-js';
import { draftOffersFromText, verifyOffers, offerPages } from '../lib/offers.mjs';

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY } = process.env;
const BATCH = Number(process.env.BATCH_SIZE || 25);
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !GEMINI_API_KEY) {
  console.error('Missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY or GEMINI_API_KEY.');
  process.exit(1);
}
const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const { data: all, error } = await db.from('tools').select('id,name,slug,signup_url,pricing_url').neq('status', 'dead').order('id');
if (error) throw error;
if (!all?.length) process.exit(0);

// A different slice every day, so every tool is read every few weeks.
const start = (Math.floor(Date.now() / 86400000) * BATCH) % all.length;
const slice = Array.from({ length: Math.min(BATCH, all.length) }, (_, i) => all[(start + i) % all.length]);

const { data: existing } = await db.from('offers').select('tool_slug,title,evidence');
const seen = new Set((existing ?? []).flatMap((o) => [`${o.tool_slug}|${norm(o.title)}`, `${o.tool_slug}|${norm(o.evidence)}`]));
const stats = { tools: 0, drafted: 0, none: 0, skipped: 0 };

for (const t of slice) {
  let pages;
  try { pages = await offerPages(t); } catch { pages = []; }
  if (!pages.length) { stats.skipped++; console.log(`SKIP  ${t.name}: no readable page`); continue; }
  stats.tools++;
  const text = pages.map((p) => `SOURCE: ${p.url}\n${p.text}`).join('\n\n');
  let drafts;
  try {
    drafts = verifyOffers(text, await draftOffersFromText(t.name, text));
  } catch (e) {
    if (/free limit/i.test(e.message)) { console.log('Gemini free limit reached. Stopping early; tomorrow continues.'); break; }
    console.log(`FAIL  ${t.name}: ${e.message}`);
    continue;
  }
  let added = 0;
  for (const d of drafts) {
    if (seen.has(`${t.slug}|${norm(d.title)}`) || seen.has(`${t.slug}|${norm(d.evidence)}`)) continue;
    const page = pages.find((p) => norm(p.text).includes(norm(d.evidence)));
    const { error: e } = await db.from('offers').insert({ ...d, tool_slug: t.slug, source_url: page?.url ?? pages[0].url, origin: 'ai', status: 'pending' });
    if (!e) { added++; seen.add(`${t.slug}|${norm(d.title)}`); }
  }
  stats.drafted += added;
  if (added) console.log(`DRAFT ${t.name}: ${added} offer(s) waiting for review`);
  else stats.none++;
  await sleep(2500);
}
console.log(`Done. Tools read: ${stats.tools}, offers drafted: ${stats.drafted}, nothing found: ${stats.none}, skipped: ${stats.skipped}.`);
