import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';
import { logAdmin } from '@/lib/adminLog';
import { CATS } from '@/lib/meta';

const fail = (error, status = 400) => NextResponse.json({ error }, { status });
const str = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
const https = (v) => {
  if (!v) return null;
  try { const u = new URL(String(v)); return u.protocol === 'https:' ? u.toString() : false; } catch { return false; }
};

// Edit, archive, restore or delete tools that are already listed.
export async function POST(req) {
  try {
    if (!isAdmin()) return fail('Please log in again.', 401);
    const b = await req.json().catch(() => ({}));
    const db = adminDb();

    if (b.action === 'update') {
      const f = b.fields ?? {};
      const row = {};
      if ('name' in f) { row.name = str(f.name, 80); if (row.name.length < 2) return fail('The name is too short.'); }
      if ('description' in f) row.description = str(f.description, 300);
      if ('category' in f) { if (!CATS.some((c) => c.id === f.category)) return fail('Pick a valid category.'); row.category = f.category; }
      if ('signup_url' in f) { const u = https(f.signup_url); if (!u) return fail('The website must be an https:// address.'); row.signup_url = u; }
      if ('pricing_url' in f) { const u = https(f.pricing_url); if (u === false) return fail('The pricing page must be an https:// address.'); row.pricing_url = u; }
      if (!Object.keys(row).length) return fail('Nothing to change.');
      const { data: before } = await db.from('tools').select('name').eq('id', b.id).maybeSingle();
      if (!before) return fail('That tool was not found.', 404);
      const { error } = await db.from('tools').update(row).eq('id', b.id);
      if (error) return fail('Could not save the tool.', 500);
      await logAdmin(db, 'Edited a tool', `${before.name}: ${Object.keys(row).join(', ')}`);
    } else if (b.action === 'bulk') {
      const ids = Array.isArray(b.ids) ? b.ids.slice(0, 200) : [];
      if (!ids.length || !['archive', 'restore'].includes(b.op)) return fail('Pick at least one tool.');
      const { error } = await db.from('tools').update({ status: b.op === 'archive' ? 'dead' : 'live' }).in('id', ids);
      if (error) return fail('Could not update the tools.', 500);
      await logAdmin(db, b.op === 'archive' ? 'Archived tools' : 'Restored tools', `${ids.length} tool${ids.length === 1 ? '' : 's'}`);
    } else if (b.action === 'delete') {
      const { data: t } = await db.from('tools').select('id,name').eq('id', b.id).maybeSingle();
      if (!t) return fail('That tool was not found.', 404);
      for (const table of ['plans', 'change_suggestions', 'plan_changes', 'tool_reports']) await db.from(table).delete().eq('tool_id', t.id);
      const { error } = await db.from('tools').delete().eq('id', t.id);
      if (error) return fail('This tool is still linked to other data, so it can’t be deleted. Archive it instead.', 409);
      await logAdmin(db, 'Deleted a tool', t.name);
    } else return fail('Bad request.');

    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(`Server error: ${e?.message || 'unknown'}`, 500);
  }
}
