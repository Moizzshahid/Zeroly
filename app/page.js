import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { CATS } from '@/lib/meta';
import HeroPreview from '@/components/HeroPreview';
import StackBuilder from '@/components/StackBuilder';

export const revalidate = 300;

export default async function Home() {
  const [{ data }, { data: planRows }] = await Promise.all([
    supabase.from('tools').select('id,slug,name,category,description,signup_url,logo_url,verified,has_free_plan,min_paid_monthly').neq('status', 'dead'),
    supabase.from('plans').select('tool_id,name,price,price_monthly,is_free').order('created_at'),
  ]);
  const tools = data ?? [];
  const slugById = Object.fromEntries(tools.map((t) => [t.id, t.slug]));
  const plans = {};
  for (const p of planRows ?? []) {
    const s = slugById[p.tool_id];
    if (s) (plans[s] ||= []).push(p);
  }
  const total = tools.length;
  const confirmed = tools.filter((t) => t.verified).length;
  const counts = tools.reduce((a, t) => ((a[t.category] = (a[t.category] || 0) + 1), a), {});

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>Every free plan,<br />in one place.</h1>
          <p className="sub">
            Free tiers, plans and prices for AI and developer tools. Search what you need, see what each plan costs, and price
            out your whole stack.
          </p>
          <div className="cta-row">
            <Link href="/tools" className="btn">Browse all {total || ''} tools</Link>
            <Link href="/#stack" className="btn ghost">Plan a stack</Link>
          </div>
          <dl className="facts-line">
            <div><dd>{total}</dd><dt>tools listed</dt></div>
            <div><dd>{CATS.length}</dd><dt>categories</dt></div>
            <div><dd>{confirmed}</dd><dt>confirmed so far</dt></div>
          </dl>
        </div>
        <HeroPreview tools={tools} />
      </section>

      <section className="sec" id="stack">
        <div className="sec-head">
          <h2>Plan a stack</h2>
          <p>Pick what you’re building, choose a plan for each tool, and see your monthly cost against your budget.</p>
        </div>
        <StackBuilder tools={tools} plans={plans} />
      </section>

      <section className="sec" aria-labelledby="cats">
        <div className="sec-head"><h2 id="cats">Browse by category</h2></div>
        <ul className="cats">
          {CATS.map((c) => (
            <li key={c.id}>
              <Link href={`/tools?cat=${c.id}`}>
                <span>{c.label}</span>
                <small>{c.line}</small>
                <b>{counts[c.id] ?? 0}</b>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="sec honest" id="honest">
        <div className="sec-head">
          <h2>We show what we haven’t checked</h2>
          <p>
            Free tiers change every few months, and most directories hide that. Here, every tool is marked confirmed or not
            confirmed, with the date we last checked it. Every plan is quoted from the tool’s official pricing page, and the
            <Link href="/changes"> recent changes</Link> page records when a confirmed plan changes. If we haven’t read a tool’s
            plans yet, we say “unchecked” instead of guessing.
          </p>
        </div>
        <p className="count"><b>{confirmed}</b><span> of {total} tools confirmed so far</span></p>
      </section>
    </>
  );
}
