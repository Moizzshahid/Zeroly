import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import ToolLogo from '@/components/ToolLogo';

export const revalidate = 300;
export const metadata = {
  title: 'Recent changes to free plans | Zeroly',
  description: 'Free plans and prices that changed recently, taken from the official pricing pages.',
  alternates: { canonical: '/changes' },
};

const q = (s) => `“${s}”`;

function describe(c) {
  const out = [];
  if ((c.old_free || '') !== (c.new_free || '')) {
    out.push(c.old_free ? `Free plan: ${q(c.old_free)} became ${c.new_free ? q(c.new_free) : 'not stated'}` : `Free plan: ${q(c.new_free)}`);
  }
  const before = new Map((c.old_plans ?? []).map((p) => [p.name, p]));
  const after = new Map((c.new_plans ?? []).map((p) => [p.name, p]));
  for (const [name, p] of after) {
    const old = before.get(name);
    if (!old) out.push(`Plan added: ${name}${p.price ? `, ${p.price}` : ''}`);
    else if ((old.price || '') !== (p.price || '')) out.push(`${name}: ${old.price || 'no price'} became ${p.price || 'no price'}`);
  }
  for (const name of before.keys()) if (!after.has(name)) out.push(`Plan removed: ${name}`);
  return out;
}

const date = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export default async function ChangesPage({ searchParams }) {
  const show = ['changed', 'added'].includes(searchParams?.show) ? searchParams.show : 'all';
  let query = supabase
    .from('plan_changes')
    .select('id,kind,changed_at,old_free,new_free,old_plans,new_plans,tools(name,slug,signup_url,logo_url)')
    .order('changed_at', { ascending: false })
    .limit(80);
  if (show !== 'all') query = query.eq('kind', show);
  const { data } = await query;
  const items = data ?? [];

  return (
    <>
      <section className="page-head">
        <h1>Recent changes</h1>
        <p>When a free plan changes after we’ve confirmed it, it shows up here with the date.</p>
        <div className="toggles">
          <Link href="/changes" aria-current={show === 'all'} className={show === 'all' ? 'tab on' : 'tab'}>All</Link>
          <Link href="/changes?show=changed" className={show === 'changed' ? 'tab on' : 'tab'}>Changed</Link>
          <Link href="/changes?show=added" className={show === 'added' ? 'tab on' : 'tab'}>New details</Link>
        </div>
      </section>

      {items.length === 0 ? (
        <div className="none">
          <p>No changes recorded yet.</p>
          <p>This list fills up as we confirm tools and spot changes on their pricing pages.</p>
        </div>
      ) : (
        <ul className="feed">
          {items.map((c) => {
            const lines = describe(c);
            return (
              <li key={c.id}>
                <ToolLogo tool={{ name: c.tools?.name ?? '?', slug: c.tools?.slug, signup_url: c.tools?.signup_url, logo_url: c.tools?.logo_url }} size={44} />
                <div>
                  <div className="feed-head">
                    <Link href={`/tools/${c.tools?.slug}`}>{c.tools?.name}</Link>
                    <span className={c.kind === 'changed' ? 'tag chg' : 'tag'}>{c.kind === 'changed' ? 'Changed' : 'New details'}</span>
                    <time dateTime={c.changed_at}>{date(c.changed_at)}</time>
                  </div>
                  <ul>{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
