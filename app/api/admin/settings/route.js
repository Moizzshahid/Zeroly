import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';
import { logAdmin } from '@/lib/adminLog';
import { CATS } from '@/lib/meta';

const fail = (error, status = 400) => NextResponse.json({ error }, { status });
const str = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');

export async function POST(req) {
  try {
    if (!isAdmin()) return fail('Please log in again.', 401);
    const { key, value } = await req.json().catch(() => ({}));
    const db = adminDb();
    let clean;

    if (key === 'banner') {
      let link = str(value?.link, 300);
      if (link) { try { link = new URL(link).protocol.startsWith('http') ? new URL(link).toString() : ''; } catch { return fail('The banner link must be a full web address.'); } }
      clean = { on: value?.on === true, text: str(value?.text, 160), link, tone: ['info', 'good', 'warn'].includes(value?.tone) ? value.tone : 'info' };
      if (clean.on && clean.text.length < 3) return fail('Write the banner message first.');
    } else if (key === 'featured') {
      const slugs = [...new Set((Array.isArray(value) ? value : []).map((s) => String(s)))].slice(0, 6);
      if (slugs.length) {
        const { data } = await db.from('tools').select('slug').in('slug', slugs);
        const ok = new Set((data ?? []).map((t) => t.slug));
        clean = slugs.filter((s) => ok.has(s));
      } else clean = [];
    } else if (key === 'categories') {
      clean = {};
      for (const c of CATS) {
        const label = str(value?.[c.id]?.label, 40);
        const line = str(value?.[c.id]?.line, 90);
        if ((label && label !== c.label) || (line && line !== c.line)) clean[c.id] = { ...(label && label !== c.label ? { label } : {}), ...(line && line !== c.line ? { line } : {}) };
      }
    } else return fail('Bad request.');

    const { error } = await db.from('site_settings').upsert({ key, value: clean, updated_at: new Date().toISOString() });
    if (error) return fail('Could not save. Did you run supabase/round2b2.sql?', 500);
    await logAdmin(db, 'Changed site settings', key);
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(`Server error: ${e?.message || 'unknown'}`, 500);
  }
}
