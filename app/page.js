import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { CATS } from '@/lib/meta';
import HeroPreview from '@/components/HeroPreview';
import StackBuilder from '@/components/StackBuilder';
import { SITE_URL, SITE_NAME, SITE_DESC } from '@/lib/site';

export const revalidate = 300;
export const metadata = { alternates: { canonical: '/' } };

export default async function Home() {
  const [{ data }, { data: planRows }, { count: modelCount }, { count: freeModels }] = await Promise.all([
    supabase.from('tools').select('id,slug,name,category,description,signup_url,logo_url,verified,has_free_plan,min_paid_monthly').neq('status', 'dead'),
    supabase.from('plans').select('tool_id,name,price,price_monthly,is_free').order('created_at'),
    supabase.from('llm_models').select('id', { count: 'exact', head: true }).eq('active', true),
    supabase.from('llm_models').select('id', { count: 'exact', head: true }).eq('active', true).eq('is_free', true),
  ]);
  const tools = data ?? [];
  const total = tools.length;
  const confirmed = tools.filter((t) => t.verified).length;
  const counts = tools.reduce((a, t) => ((a[t.category] = (a[t.category] || 0) + 1), a), {});
  const slugById = Object.fromEntries(tools.map((t) => [t.id, t.slug]));
  const plans = {};
  for (const p of planRows ?? []) {
    const s = slugById[p.tool_id];
    if (s) (plans[s] ||= []).push(p);
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESC,
    potentialAction: { '@type': 'SearchAction', target: `${SITE_URL}/tools?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <section className="hero">
        <div className="hero-copy">
          <h1>Every free plan,<br />in one place.</h1>
          <p className="sub">Search {total || 'hundreds of'} AI and developer tools. See what’s free, what isn’t, and what it costs.</p>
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
          <p>Pick what you’re building, choose a plan for each tool, and see the monthly total.</p>
        </div>
        <StackBuilder tools={tools} plans={plans} />
      </section>

      {(modelCount ?? 0) > 0 && (
        <section className="sec" aria-labelledby="api">
          <div className="api-band">
            <div>
              <h2 id="api">What does the API cost?</h2>
              <p>{modelCount} models with input and output prices per million tokens{freeModels ? `, ${freeModels} of them free` : ''}. Add your own usage and see which is cheapest.</p>
            </div>
            <Link href="/models" className="btn">See API prices</Link>
          </div>
        </section>
      )}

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
          <h2>How we check prices</h2>
          <p>
            Every plan comes from the tool’s own pricing page. Before anything goes live, code checks that the price is really
            on that page. If it can’t, the tool says Unchecked. When a checked plan changes, you’ll see it on
            the <Link href="/changes">changes page</Link>.
          </p>
        </div>
        <p className="count"><b>{confirmed}</b><span> of {total} tools confirmed so far</span></p>
      </section>
    </>
  );
}
