import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';
import { logAdmin } from '@/lib/adminLog';
import { describeChange } from '@/lib/changes';

const fail = (error, status = 400) => NextResponse.json({ error }, { status });

// Removes stored "changes" that were never real (rewording, spacing, lost numbers).
export async function POST(req) {
  try {
    if (!isAdmin()) return fail('Please log in again.', 401);
    const b = await req.json().catch(() => ({}));
    const db = adminDb();

    if (b.action === 'delete') {
      const { error } = await db.from('plan_changes').delete().eq('id', b.id);
      if (error) return fail('Could not delete that change.', 500);
      await logAdmin(db, 'Deleted a change', String(b.id));
    } else if (b.action === 'purge') {
      // The server decides what is junk, never the browser.
      const { data, error } = await db.from('plan_changes').select('id,kind,old_free,new_free,old_plans,new_plans').eq('kind', 'changed').limit(2000);
      if (error) return fail('Could not read the changes.', 500);
      const junk = (data ?? []).filter((c) => describeChange(c).length === 0).map((c) => c.id);
      for (let i = 0; i < junk.length; i += 100) await db.from('plan_changes').delete().in('id', junk.slice(i, i + 100));
      await logAdmin(db, 'Cleaned the changes list', `${junk.length} junk rows deleted`);
      revalidatePath('/', 'layout');
      return NextResponse.json({ ok: true, removed: junk.length });
    } else return fail('Bad request.');

    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(`Server error: ${e?.message || 'unknown'}`, 500);
  }
}
