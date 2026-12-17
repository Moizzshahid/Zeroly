// Offer finder. Two ways to find offers, both verified in code, and nothing goes live until you approve it:
//   pages  : reads each tool's pricing, news and deals pages
//   search : asks Gemini with Google Search, then opens the pages it points to and checks the quote
// Settings (environment): MODE = pages | search | both, BATCH_SIZE = a number or "all"
import { createClient } from '@supabase/supabase-js';
import { draftOffersFromText, verifyOffers, offerPages, searchOffers, verifySearchResults } from '../lib/offers.mjs';

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY } = process.env;
const MODE = ['pages', 'search', 'both'].includes(process.env.MODE) ? process.env.MODE : 'both';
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

const everything = String(process.env.BATCH_SIZE || '25').toLowerCase() === 'all';
const BATCH = everything ? all.length : Math.max(1, Number(process.env.BATCH_SIZE) || 25);
// Scheduled runs read a different slice every day, so every tool is covered every few weeks.
const start = everything ? 0 : (Math.floor(Date.now() / 86400000) * BATCH) % all.length;
const slice = Array.from({ length: Math.min(BATCH, all.length) }, (_, i) => all[(start + i) % all.length]);
console.log(`Mode: ${MODE}. Reading ${slice.length} of ${all.length} tools.`);

const { data: existing } = await db.from('offers').select('tool_slug,title,evidence');
const seen = new Set((existing ?? []).flatMap((o) => [`${o.tool_slug}|${norm(o.title)}`, `${o.tool_slug}|${norm(o.evidence)}`]));
const stats = { tools: 0, drafted: 0, skipped: 0 };
let stop = false;

async function save(tool, drafts, fallbackUrl) {
  let added = 0;
  for (const d of drafts) {
    if (seen.has(`${tool.slug}|${norm(d.title)}`) || seen.has(`${tool.slug}|${norm(d.evidence)}`)) continue;
    const { error: e } = await db.from('offers').insert({ ...d, tool_slug: tool.slug, source_url: d.source_url ?? fallbackUrl, origin: 'ai', status: 'pending' });
    if (!e) { added++; seen.add(`${tool.slug}|${norm(d.title)}`); seen.add(`${tool.slug}|${norm(d.evidence)}`); }
  }
  return added;
}

for (const t of slice) {
  if (stop) break;
  let added = 0;
  stats.tools++;
  try {
    if (MODE !== 'search') {
      const pages = await offerPages(t).catch(() => []);
      if (pages.length) {
        const text = pages.map((p) => `SOURCE: ${p.url}\n${p.text}`).join('\n\n');
        const drafts = verifyOffers(text, await draftOffersFromText(t.name, text)).map((d) => ({ ...d, source_url: pages.find((p) => norm(p.text).includes(norm(d.evidence)))?.url ?? pages[0].url }));
        added += await save(t, drafts, pages[0].url);
      } else stats.skipped++;
    }
    if (MODE !== 'pages') {
      const found = await searchOffers(t);
      const drafts = await verifySearchResults(t, found);
      added += await save(t, drafts, t.signup_url);
    }
  } catch (e) {
    if (/free limit/i.test(e.message)) { console.log('Gemini free limit reached. Stopping early; the next run continues.'); stop = true; }
    else console.log(`FAIL  ${t.name}: ${e.message}`);
  }
  stats.drafted += added;
  if (added) console.log(`DRAFT ${t.name}: ${added} offer(s) waiting for review`);
  await sleep(2500);
}
console.log(`Done. Tools read: ${stats.tools}, offers drafted: ${stats.drafted}, tools with no readable page: ${stats.skipped}.`);
