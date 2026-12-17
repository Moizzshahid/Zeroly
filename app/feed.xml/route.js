import { supabase } from '@/lib/supabase';
import { SITE_URL, SITE_NAME, SITE_DESC } from '@/lib/site';
import { describeChange, summarize } from '@/lib/changes';

export const revalidate = 900;
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// One feed for plan changes and published offers.
export async function GET() {
  const [{ data: changes }, { data: offers }, { data: tools }] = await Promise.all([
    supabase.from('plan_changes').select('id,tool_id,changed_at,old_free,new_free,old_plans,new_plans').eq('kind', 'changed').order('changed_at', { ascending: false }).limit(40),
    supabase.from('offers').select('id,tool_slug,title,summary,source_url,published_at').eq('status', 'published').order('published_at', { ascending: false }).limit(40),
    supabase.from('tools').select('id,slug,name'),
  ]);
  const byId = Object.fromEntries((tools ?? []).map((t) => [t.id, t]));
  const bySlug = Object.fromEntries((tools ?? []).map((t) => [t.slug, t]));

  const items = [];
  for (const c of changes ?? []) {
    const t = byId[c.tool_id];
    const lines = describeChange(c);
    if (t && lines.length) items.push({ title: `${t.name}: plan changed`, link: `${SITE_URL}/tools/${t.slug}`, guid: `change-${c.id}`, date: c.changed_at, text: summarize(lines, 4) });
  }
  for (const o of offers ?? []) {
    const t = bySlug[o.tool_slug];
    items.push({ title: `${t ? `${t.name}: ` : ''}${o.title}`, link: o.source_url || `${SITE_URL}/offers`, guid: `offer-${o.id}`, date: o.published_at, text: o.summary || o.title });
  }
  items.sort((a, b) => new Date(b.date) - new Date(a.date));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/feed.xsl"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${esc(SITE_NAME)}: changes and offers</title>
<link>${SITE_URL}</link>
<description>${esc(SITE_DESC)}</description>
<language>en</language>
<atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
${items.slice(0, 60).map((i) => `<item><title>${esc(i.title)}</title><link>${esc(i.link)}</link><guid isPermaLink="false">${esc(i.guid)}</guid><pubDate>${new Date(i.date).toUTCString()}</pubDate><description>${esc(i.text)}</description></item>`).join('\n')}
</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
