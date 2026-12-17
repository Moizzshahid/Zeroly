import { isAdmin, adminConfigured } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';
import AdminLogin from '@/components/AdminLogin';
import AdminShell from '@/components/AdminShell';
import { describeChange, summarize } from '@/lib/changes';
import { CATS } from '@/lib/meta';
import { DEFAULT_SETTINGS, catView } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin | Zeroly', robots: { index: false, follow: false } };

export default async function AdminPage() {
  if (!adminConfigured()) {
    return (
      <section className="page-head">
        <h1>Admin</h1>
        <p>The admin assistant isn’t set up yet. Add these environment variables on your host, then redeploy: <code>ADMIN_PASSWORD</code>, <code>ADMIN_SECRET</code>, <code>SUPABASE_SERVICE_ROLE_KEY</code> and <code>GEMINI_API_KEY</code>.</p>
      </section>
    );
  }
  if (!isAdmin()) return <AdminLogin />;

  const db = adminDb();
  const [{ data: tools }, { data: suggestions }, { data: plans }, { data: latest, count: modelCount }, { data: reports }, offersRes, liveRes, sugRes, changesRes, settingsRes, logRes] = await Promise.all([
    db.from('tools').select('id,name,slug,verified,category,last_checked_at,signup_url,pricing_url,logo_url,description,status').order('name'),
    db.from('change_suggestions').select('id,tool_id,proposed,evidence_url,created_at,tools(name,slug)').eq('status', 'pending').order('created_at'),
    db.from('plans').select('id,tool_id,name,price,billing,details,is_free').order('created_at'),
    db.from('llm_models').select('updated_at', { count: 'exact' }).eq('active', true).order('updated_at', { ascending: false }).limit(1),
    db.from('tool_reports').select('id,message,created_at,tools(name,slug)').eq('status', 'new').order('created_at'),
    db.from('offers').select('*').eq('status', 'pending').order('created_at', { ascending: false }),
    db.from('offers').select('id,tool_slug,title,ends_on,kind').eq('status', 'published').order('published_at', { ascending: false }).limit(30),
    db.from('tool_suggestions').select('id,kind,name,url,note,created_at').eq('status', 'new').order('created_at'),
    db.from('plan_changes').select('id,changed_at,old_free,new_free,old_plans,new_plans,tools(name)').eq('kind', 'changed').order('changed_at', { ascending: false }).limit(300),
    db.from('site_settings').select('key,value'),
    db.from('admin_log').select('id,action,detail,created_at').order('created_at', { ascending: false }).limit(100),
  ]);

  const map = Object.fromEntries((settingsRes.data ?? []).map((r) => [r.key, r.value]));
  const settings = {
    banner: { ...DEFAULT_SETTINGS.banner, ...(map.banner ?? {}) },
    featured: Array.isArray(map.featured) ? map.featured : [],
    categories: map.categories ?? {},
  };
  const changes = (changesRes.data ?? []).map((c) => {
    const lines = describeChange(c);
    return { id: c.id, tool: c.tools?.name ?? 'Unknown tool', at: c.changed_at, real: lines.length, text: summarize(lines, 3) };
  });
  const toolList = tools ?? [];
  const live = toolList.filter((t) => t.status !== 'dead');

  const data = {
    tools: toolList,
    confirmed: live.filter((t) => t.verified).length,
    suggestions: suggestions ?? [],
    plans: plans ?? [],
    modelInfo: { count: modelCount ?? 0, updated: latest?.[0]?.updated_at ?? null },
    reports: reports ?? [],
    inbox: {
      ready: !offersRes.error,
      pending: offersRes.data ?? [],
      live: liveRes.data ?? [],
      suggestions: sugRes.data ?? [],
      tools: toolList.map((t) => ({ slug: t.slug, name: t.name })),
    },
    changes,
    junk: changes.filter((c) => c.real === 0).length,
    settings,
    cats: catView(settings).CATS.map((c) => ({ id: c.id, label: c.label, line: c.line })),
    log: logRes.data ?? [],
    ready: { offers: !offersRes.error, settings: !settingsRes.error, log: !logRes.error },
  };
  return <AdminShell data={data} />;
}
