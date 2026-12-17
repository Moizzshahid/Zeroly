import { NextResponse } from 'next/server';
import { logAdmin } from '@/lib/adminLog';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';
import { parsePlanLines } from '@/lib/plans.mjs';

const fail = (error, status) => NextResponse.json({ error }, { status });

export async function POST(req) {
  try {
    if (!isAdmin()) return fail('Please log in again.', 401);
    const { toolId, planText, freeToUse, summary } = await req.json().catch(() => ({}));
    if (!toolId) return fail('Pick a tool first.', 400);
    const note = typeof summary === 'string' && summary.trim() ? summary.trim().slice(0, 240) : null;

    let plans;
    if (freeToUse) {
      plans = [{ name: 'Free to use', price: 'Free', price_monthly_usd: 0, is_free: true, billing: null, details: note || 'No paid plans: this tool is free to use.', evidence: null }];
    } else {
      const r = parsePlanLines(planText);
      if (!r.plans.length) return fail('Write at least one plan, like: Pro | $20/mo | what you get', 400);
      if (r.problems.length) return fail(r.problems[0], 400);
      plans = r.plans;
    }

    const db = adminDb();
    const { data: t } = await db.from('tools').select('id').eq('id', toolId).maybeSingle();
    if (!t) return fail('That tool was not found.', 404);

    // Same path as everything else, so the change is recorded and the totals are recalculated.
    await db.from('change_suggestions').delete().eq('tool_id', t.id).eq('status', 'pending');
    const { data: row, error } = await db
      .from('change_suggestions')
      .insert({ tool_id: t.id, proposed: { plans, free_limits: note, needs_card: null }, evidence_url: null, source_excerpt: 'Entered by the site owner' })
      .select('id')
      .single();
    if (error) return fail('Could not save the plans.', 500);
    await db.from('change_suggestions').update({ status: 'approved' }).eq('id', row.id).eq('status', 'pending');
    revalidatePath('/', 'layout');
    await logAdmin(db, 'Saved plans by hand', `${plans.length} plan${plans.length === 1 ? '' : 's'}`);
    return NextResponse.json({ ok: true, plans: plans.length });
  } catch (e) {
    console.error('admin manual failed:', e);
    return fail(`Server error: ${e?.message || 'unknown'}`, 500);
  }
}
