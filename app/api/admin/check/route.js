import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';
import { pageText, extract } from '@/lib/extract';

export const runtime = 'nodejs';
export const maxDuration = 60;

const fail = (error, status) => NextResponse.json({ error }, { status });

async function handle(req) {
  if (!isAdmin()) return fail('Please log in again.', 401);
  const { toolId, pastedText, pricingUrl } = await req.json().catch(() => ({}));
  if (!toolId) return fail('Pick a tool first.', 400);
  if (!process.env.GEMINI_API_KEY) return fail('GEMINI_API_KEY is missing on the server.', 503);

  const db = adminDb();
  const { data: t } = await db.from('tools').select('id,name,signup_url,pricing_url').eq('id', toolId).maybeSingle();
  if (!t) return fail('That tool was not found.', 404);

  if (typeof pricingUrl === 'string' && pricingUrl.trim()) {
    let clean;
    try {
      const u = new URL(pricingUrl.trim());
      if (u.protocol !== 'https:') throw new Error('not https');
      clean = u.toString();
    } catch {
      return fail('That address isn’t valid. It must start with https://', 400);
    }
    await db.from('tools').update({ pricing_url: clean }).eq('id', t.id); // remembered for next time and for the scheduled checker
    t.pricing_url = clean;
  }

  let text = null;
  let used = null;
  if (typeof pastedText === 'string' && pastedText.trim().length >= 200) {
    // You copied the page text yourself from your own browser, so we don't need to fetch it.
    text = pastedText.trim().slice(0, 20000);
    used = t.pricing_url || t.signup_url;
  } else {
    const origin = new URL(t.signup_url).origin;
    for (const url of [t.pricing_url, `${origin}/pricing`, t.signup_url].filter(Boolean)) {
      text = await pageText(url);
      if (text) { used = url; break; }
    }
  }
  await db.from('tools').update({ last_checked_at: new Date().toISOString() }).eq('id', t.id);
  if (!text) return fail(`We couldn’t read ${t.name}’s pricing page. It may block bots or load its prices with JavaScript. Open the page yourself, copy its text, and paste it into the box below the tool list.`, 422);

  let proposed;
  try {
    proposed = await extract(t.name, text);
  } catch (e) {
    return fail(e.message, 502);
  }
  if (!proposed.plans?.length && !proposed.free_limits) return fail('The page was readable, but no plan details were found on it.', 422);

  await db.from('change_suggestions').delete().eq('tool_id', t.id).eq('status', 'pending');
  const { error } = await db.from('change_suggestions').insert({ tool_id: t.id, proposed, evidence_url: used, source_excerpt: text.slice(0, 1500) });
  if (error) return fail('Could not save the suggestion.', 500);
  return NextResponse.json({ ok: true });
}

export async function POST(req) {
  try {
    return await handle(req);
  } catch (e) {
    console.error('admin check failed:', e);
    if (e?.name === 'TimeoutError') return fail('Gemini took too long to answer. Try again in a minute, or paste a shorter piece of the pricing text.', 504);
    return fail(`Server error: ${e?.message || 'unknown'}`, 500);
  }
}
