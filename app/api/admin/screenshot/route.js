import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';
import { extractFromImage, cleanPlans } from '@/lib/extract.mjs';

export const runtime = 'nodejs';
export const maxDuration = 60;

const fail = (error, status) => NextResponse.json({ error }, { status });

async function handle(req) {
  if (!isAdmin()) return fail('Please log in again.', 401);
  const { toolId, image } = await req.json().catch(() => ({}));
  if (!toolId) return fail('Pick a tool first.', 400);
  if (typeof image !== 'string' || image.length < 1000 || image.length > 4_300_000 || !/^[A-Za-z0-9+/=]+$/.test(image)) {
    return fail('That screenshot couldn’t be used. Try a smaller PNG or JPG.', 400);
  }
  if (!process.env.GEMINI_API_KEY) return fail('GEMINI_API_KEY is missing on the server.', 503);

  const db = adminDb();
  const { data: t } = await db.from('tools').select('id,name,pricing_url,signup_url').eq('id', toolId).maybeSingle();
  if (!t) return fail('That tool was not found.', 404);

  const raw = await extractFromImage(t.name, image);
  const plans = cleanPlans(raw);
  if (!plans.length) return fail('We couldn’t find plans and prices in that screenshot. Try a clearer or larger one.', 422);

  // A screenshot can't be checked word for word in code, so it always waits for your review.
  const proposed = {
    plans,
    free_limits: raw.free_limits_quote ? String(raw.free_limits_quote).slice(0, 240) : null,
    needs_card: null,
    review_note: 'Read from a screenshot, so compare it with your screenshot before approving.',
  };
  await db.from('tools').update({ last_checked_at: new Date().toISOString() }).eq('id', t.id);
  await db.from('change_suggestions').delete().eq('tool_id', t.id).eq('status', 'pending');
  const { error } = await db.from('change_suggestions').insert({ tool_id: t.id, proposed, evidence_url: null, source_excerpt: 'Read from a screenshot added by the site owner' });
  if (error) return fail('Could not save the suggestion.', 500);
  return NextResponse.json({ ok: true, published: false });
}

export async function POST(req) {
  try {
    return await handle(req);
  } catch (e) {
    console.error('admin screenshot failed:', e);
    if (e?.name === 'TimeoutError') return fail('Gemini took too long to answer. Try again in a minute.', 504);
    return fail(`Server error: ${e?.message || 'unknown'}`, 500);
  }
}
