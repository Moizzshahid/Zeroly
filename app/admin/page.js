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
  const [{ data: tools }, { data: suggestions }, { data: plans }] = await Promise.all([
    db.from('tools').select('id,name,slug,verified,category,last_checked_at,signup_url,pricing_url,logo_url').order('name'),
    db.from('change_suggestions').select('id,tool_id,proposed,evidence_url,created_at,tools(name,slug)').eq('status', 'pending').order('created_at'),
    db.from('plans').select('tool_id,name,price,billing,details,is_free').order('created_at'),
  ]);

  return <AdminPanel tools={tools ?? []} suggestions={suggestions ?? []} allPlans={plans ?? []} />;
}
