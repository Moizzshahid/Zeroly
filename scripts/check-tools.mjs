// Scheduled checker. Reads pricing pages, verifies every quote in code, and publishes automatically
// only when everything matches the page word for word. Anything doubtful is queued for your review.
import { createClient } from '@supabase/supabase-js';
import { resolvePlans, verifyProposal, reviewReasons, rootDomain, probe, UA } from '../lib/extract.mjs';

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY } = process.env;
const BATCH = Number(process.env.BATCH_SIZE || 40);

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !GEMINI_API_KEY) {
  console.error('Missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY or GEMINI_API_KEY.');
  process.exit(1);
}

const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// For pages built with JavaScript we use a real headless browser (installed by the workflow). Best effort only.
let browser = null;
async function rendered(url) {
  try {
    if (!browser) {
      const { chromium } = await import('playwright');
      browser = await chromium.launch();
    }
    const page = await browser.newPage({ userAgent: UA });
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 25000 });
      const text = (await page.innerText('body')).replace(/\s+/g, ' ').trim();
      return text.length >= 500 ? text.slice(0, 20000) : null;
    } finally {
      await page.close();
    }
  } catch {
    return null;
  }
}

async function fetchText(url) {
  const p = await probe(url);
  if (p.state === 'ok') return p.text;
  if (p.state === 'short') return await rendered(url);
  return null;
}

const key = (plans) => JSON.stringify((plans ?? []).map((p) => `${p.name}|${p.price ?? ''}`.toLowerCase()).sort());

const { data: tools, error } = await db
  .from('tools')
  .select('id,name,signup_url,pricing_url,verified')
  .neq('status', 'dead')
  .order('last_checked_at', { ascending: true, nullsFirst: true })
  .limit(BATCH);
if (error) throw error;

const { data: allTools } = await db.from('tools').select('signup_url');
const stats = { published: 0, review: 0, same: 0, unreadable: 0, failed: 0 };

for (const t of tools) {
  let r;
  try {
    r = await resolvePlans(t, { fetchText, budgetMs: 90000 });
  } catch (e) {
    if (/free limit/i.test(e.message)) { console.log('Gemini free limit reached. Stopping early; the next run continues.'); break; }
    stats.failed++;
    console.log(`FAIL    ${t.name}: ${e.message}`);
    continue;
  }
  await db.from('tools').update({ last_checked_at: new Date().toISOString() }).eq('id', t.id);

  if (r.error) { stats.unreadable++; console.log(`SKIP    ${t.name}: ${r.error}`); continue; }

  const v = verifyProposal(r.text, r.proposed);
  const { data: current } = await db.from('plans').select('name,price,price_monthly').eq('tool_id', t.id);
  const root = rootDomain(t.signup_url);
  const siblingCount = (allTools ?? []).filter((x) => rootDomain(x.signup_url) === root).length;
  const reasons = [...v.reasons, ...reviewReasons({ tool: t, text: r.text, cleaned: v.cleaned, siblingCount, current: current ?? [] })];
  const ok = reasons.length === 0;
  if (t.verified && key(current) === key(v.cleaned.plans) && ok) { stats.same++; console.log(`SAME    ${t.name}`); await sleep(2500); continue; }

  const proposed = { ...v.cleaned, ...(ok ? {} : { review_note: reasons.join(' ') }) };
  await db.from('change_suggestions').delete().eq('tool_id', t.id).eq('status', 'pending');
  const { data: row } = await db
    .from('change_suggestions')
    .insert({ tool_id: t.id, proposed, evidence_url: r.url, source_excerpt: r.text.slice(0, 1500) })
    .select('id')
    .single();

  if (ok && row) {
    await db.from('change_suggestions').update({ status: 'approved' }).eq('id', row.id).eq('status', 'pending');
    stats.published++;
    console.log(`PUBLISH ${t.name}: ${v.cleaned.plans.length} plans, every quote matched the page`);
  } else {
    stats.review++;
    console.log(`REVIEW  ${t.name}: ${reasons.join(' ')}`);
  }
  await sleep(2500);
}

if (browser) await browser.close();
console.log(`Done. Published: ${stats.published}, needs review: ${stats.review}, unchanged: ${stats.same}, unreadable: ${stats.unreadable}, failed: ${stats.failed}.`);
