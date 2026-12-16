import { isAdmin, adminConfigured } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';
import AdminLogin from '@/components/AdminLogin';
import AdminPanel from '@/components/AdminPanel';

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
  const [{ data: tools }, { data: suggestions }, { data: plans }, { data: latest, count: modelCount }, { data: reports }, offersRes, liveRes, sugRes] = await Promise.all([
    db.from('tools').select('id,name,slug,verified,category,last_checked_at,signup_url,pricing_url,logo_url').order('name'),
    db.from('change_suggestions').select('id,tool_id,proposed,evidence_url,created_at,tools(name,slug)').eq('status', 'pending').order('created_at'),
    db.from('plans').select('tool_id,name,price,billing,details,is_free').order('created_at'),
    db.from('llm_models').select('updated_at', { count: 'exact' }).eq('active', true).order('updated_at', { ascending: false }).limit(1),
    db.from('tool_reports').select('id,message,created_at,tools(name,slug)').eq('status', 'new').order('created_at'),
    db.from('offers').select('*').eq('status', 'pending').order('created_at', { ascending: false }),
    db.from('offers').select('id,tool_slug,title,ends_on,kind').eq('status', 'published').order('published_at', { ascending: false }).limit(30),
    db.from('tool_suggestions').select('id,kind,name,url,note,created_at').eq('status', 'new').order('created_at'),
  ]);

  return (
    <AdminPanel
      tools={tools ?? []}
      suggestions={suggestions ?? []}
      allPlans={plans ?? []}
      modelInfo={{ count: modelCount ?? 0, updated: latest?.[0]?.updated_at ?? null }}
      reports={reports ?? []}
      inbox={{
        ready: !offersRes.error,
        pending: offersRes.data ?? [],
        live: liveRes.data ?? [],
        suggestions: sugRes.data ?? [],
        tools: (tools ?? []).map((t) => ({ slug: t.slug, name: t.name })),
      }}
    />
  );
}
