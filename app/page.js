import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { CATS } from '@/lib/meta';
import HeroPreview from '@/components/HeroPreview';
import StackBuilder from '@/components/StackBuilder';

export const revalidate = 300;

export default async function Home() {
  const { data } = await supabase
    .from('tools')
    .select('slug,name,category,description,signup_url,verified,needs_card,works_in_pakistan')
    .neq('status', 'dead');
  const tools = data ?? [];
  const total = tools.length;
  const confirmed = tools.filter((t) => t.verified).length;
  const counts = tools.reduce((a, t) => ((a[t.category] = (a[t.category] || 0) + 1), a), {});

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>Every free plan,<br />in one place.</h1>
          <p className="sub">
            Free tiers, limits and plans for AI and developer tools. Search what you need, hide what asks for a card, and
            see which ones we’ve actually checked.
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
          <p>Pick what you’re building. Swap any part, then copy the list.</p>
        </div>
        <StackBuilder tools={tools} />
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
            confirmed, with the date we last checked it, and the <Link href="/changes">recent changes</Link> page records
            when a confirmed plan changes. If a limit or card rule isn’t confirmed, we say “unchecked” instead of guessing.
          </p>
        </div>
        <p className="count"><b>{confirmed}</b><span> of {total} tools confirmed so far</span></p>
      </section>
    </>
  );
}
