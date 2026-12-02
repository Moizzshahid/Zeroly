import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';
import { slugify } from '@/lib/plans.mjs';
import { CATS } from '@/lib/meta';

const fail = (error, status) => NextResponse.json({ error }, { status });

// One tool per line: Name | https://website | category | short description
export async function POST(req) {
  try {
    if (!isAdmin()) return fail('Please log in again.', 401);
    const { text } = await req.json().catch(() => ({}));
    const lines = String(text ?? '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 100);
    if (!lines.length) return fail('Write at least one tool, like: Linear | https://linear.app | devtools | Issue tracking', 400);

    const byId = new Map(CATS.map((c) => [c.id, c.id]));
    for (const c of CATS) byId.set(c.label.toLowerCase(), c.id);

    const db = adminDb();
    const { data: existing } = await db.from('tools').select('slug');
    const taken = new Set((existing ?? []).map((t) => t.slug));
    const rows = [];
    const problems = [];
    const skipped = [];

    for (const line of lines) {
      const [name, url, cat, ...desc] = line.split('|').map((x) => x.trim());
      const category = byId.get(String(cat ?? '').toLowerCase());
      let site = null;
      try { const u = new URL(url); if (u.protocol === 'https:') site = u.toString(); } catch {}
      if (!name || !site || !category) { problems.push(`${name || line}: needs a name, an https:// address and a valid category`); continue; }
      const slug = slugify(name);
      if (!slug || taken.has(slug)) { skipped.push(name); continue; }
      taken.add(slug);
      rows.push({ slug, name, category, description: desc.join(' | ') || name, signup_url: site });
    }

    if (rows.length) {
      const { error } = await db.from('tools').insert(rows);
      if (error) return fail('Could not save the tools.', 500);
      revalidatePath('/', 'layout');
    }
    return NextResponse.json({ ok: true, added: rows.length, skipped, problems });
  } catch (e) {
    console.error('admin tools failed:', e);
    return fail(`Server error: ${e?.message || 'unknown'}`, 500);
  }
}
