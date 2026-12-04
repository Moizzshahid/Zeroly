import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';
import { resolvePlans, verifyProposal, reviewReasons, rootDomain } from '@/lib/extract.mjs';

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
    await db.from('tools').update({ pricing_url: clean }).eq('id', t.id);
    t.pricing_url = clean;
  }

  const pasted = typeof pastedText === 'string' && pastedText.trim().length >= 200 ? pastedText.trim().slice(0, 20000) : null;
  const result = await resolvePlans(t, { pasted, budgetMs: 48000 });
  await db.from('tools').update({ last_checked_at: new Date().toISOString() }).eq('id', t.id);
  if (result.error) return fail(`${result.error} You can open the page yourself, copy its text, and paste it into the box below the tool list.`, 422);

  // Publish automatically only when every quote is found word for word on the page.
  const v = verifyProposal(result.text, result.proposed);
  const [{ data: allTools }, { data: current }] = await Promise.all([
    db.from('tools').select('signup_url'),
    db.from('plans').select('name,price_monthly').eq('tool_id', t.id),
  ]);
  const root = rootDomain(t.signup_url);
  const siblingCount = (allTools ?? []).filter((x) => rootDomain(x.signup_url) === root).length;
  const reasons = [...v.reasons, ...reviewReasons({ tool: t, text: result.text, cleaned: v.cleaned, siblingCount, current: current ?? [] })];
  const ok = reasons.length === 0;
  const proposed = { ...v.cleaned, ...(ok ? {} : { review_note: reasons.join(' ') }) };

  await db.from('change_suggestions').delete().eq('tool_id', t.id).eq('status', 'pending');
  const { data: row, error } = await db
    .from('change_suggestions')
    .insert({ tool_id: t.id, proposed, evidence_url: result.url, source_excerpt: result.text.slice(0, 1500) })
    .select('id')
    .single();
  if (error) return fail('Could not save the suggestion.', 500);

  if (ok) {
    await db.from('change_suggestions').update({ status: 'approved' }).eq('id', row.id).eq('status', 'pending');
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, published: true, plans: v.cleaned.plans.length });
  }
  return NextResponse.json({ ok: true, published: false });
}

export async function POST(req) {
  try {
    return await handle(req);
  } catch (e) {
    console.error('admin check failed:', e);
    if (e?.name === 'TimeoutError') return fail('Gemini took too long to answer. Try again in a minute.', 504);
    return fail(`Server error: ${e?.message || 'unknown'}`, 500);
  }
}
