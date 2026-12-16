import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { describeChange, summarize } from '@/lib/changes';

// What changed lately on the tools a visitor has saved. Saved tools live in their browser, so they send the list.
export async function GET(req) {
  const raw = new URL(req.url).searchParams.get('slugs') ?? '';
  const slugs = [...new Set(raw.split(',').map((s) => s.trim()).filter((s) => /^[a-z0-9-]{1,80}$/.test(s)))].slice(0, 60);
  const headers = { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600' };
  if (!slugs.length) return NextResponse.json({ items: [] }, { headers });

  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
  const { data: tools } = await supabase.from('tools').select('id,slug,name').in('slug', slugs);
  const byId = Object.fromEntries((tools ?? []).map((t) => [t.id, t]));
  const bySlug = Object.fromEntries((tools ?? []).map((t) => [t.slug, t]));
  const ids = (tools ?? []).map((t) => t.id);

  const [{ data: changes }, { data: offers }] = await Promise.all([
    ids.length
      ? supabase.from('plan_changes').select('id,tool_id,changed_at,old_free,new_free,old_plans,new_plans').in('tool_id', ids).eq('kind', 'changed').gte('changed_at', since).order('changed_at', { ascending: false }).limit(30)
      : { data: [] },
    supabase.from('offers').select('id,tool_slug,title,published_at').in('tool_slug', slugs).eq('status', 'published').gte('published_at', since).order('published_at', { ascending: false }).limit(20),
  ]);

  const items = [];
  for (const c of changes ?? []) {
    const lines = describeChange(c);
    const t = byId[c.tool_id];
    if (t && lines.length) items.push({ id: `c${c.id}`, type: 'change', slug: t.slug, name: t.name, at: c.changed_at, text: summarize(lines) });
  }
  for (const o of offers ?? []) {
    const t = bySlug[o.tool_slug];
    if (t) items.push({ id: `o${o.id}`, type: 'offer', slug: t.slug, name: t.name, at: o.published_at, text: o.title });
  }
  items.sort((a, b) => new Date(b.at) - new Date(a.at));
  return NextResponse.json({ items: items.slice(0, 30) }, { headers });
}
