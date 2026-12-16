import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import ToolLogo from '@/components/ToolLogo';
import ChangeLines from '@/components/ChangeLines';
import { describeChange } from '@/lib/changes';
import { formatDate } from '@/lib/format';

export const revalidate = 300;
export const metadata = {
  title: 'Recent changes to free plans | Zeroly',
  description: 'Free plans and prices that changed recently, taken from the official pricing pages.',
  alternates: { canonical: '/changes' },
};

const month = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const TABS = [
  { id: 'all', label: 'Everything', href: '/changes' },
  { id: 'changed', label: 'Changed', href: '/changes?show=changed' },
  { id: 'added', label: 'New details', href: '/changes?show=added' },
];

export default async function ChangesPage({ searchParams }) {
  const show = ['changed', 'added'].includes(searchParams?.show) ? searchParams.show : 'all';
  let query = supabase
    .from('plan_changes')
    .select('id,kind,changed_at,old_free,new_free,old_plans,new_plans,tools(name,slug,signup_url,logo_url)')
    .order('changed_at', { ascending: false })
    .limit(80);
  if (show !== 'all') query = query.eq('kind', show);
  const { data } = await query;
  const items = (data ?? []).filter((c) => c.tools).map((c) => ({ ...c, lines: describeChange(c) })).filter((c) => c.lines.length > 0);

  const monthAgo = Date.now() - 30 * 24 * 3600 * 1000;
  const lately = items.filter((c) => c.kind === 'changed' && new Date(c.changed_at).getTime() >= monthAgo).length;

  const groups = [];
  for (const c of items) {
    const key = month.format(new Date(c.changed_at));
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(c);
    else groups.push({ key, items: [c] });
  }

  return (
    <>
      <section className="page-head">
        <h1>What <em>changed</em></h1>
        <p>When a free plan or a price changes after we’ve confirmed it, it lands here with the date and the before and after.</p>
        <div className="head-row">
          <div className="seg" role="group" aria-label="Show">
            {TABS.map((t) => (
              <Link key={t.id} href={t.href} aria-current={show === t.id ? 'page' : undefined} className={show === t.id ? 'on' : undefined}>{t.label}</Link>
            ))}
          </div>
          {lately > 0 && <p className="head-note"><b>{lately}</b> {lately === 1 ? 'plan' : 'plans'} changed in the last 30 days</p>}
        </div>
      </section>

      {items.length === 0 ? (
        <div className="none">
          <p>No changes recorded yet.</p>
          <p>This list fills up as we confirm tools and spot changes on their pricing pages.</p>
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.key} aria-label={g.key}>
            <h2 className="ch-month">{g.key}</h2>
            <ul className="ch-list">
              {g.items.map((c) => (
                <li key={c.id} className="ch-item">
                  <ToolLogo tool={c.tools} size={44} />
                  <div className="ch-body">
                    <div className="ch-head">
                      <Link href={`/tools/${c.tools.slug}`}>{c.tools.name}</Link>
                      <span className={c.kind === 'changed' ? 'tag chg' : 'tag'}>{c.kind === 'changed' ? 'Changed' : 'New details'}</span>
                      <time dateTime={c.changed_at}>{formatDate(c.changed_at)}</time>
                    </div>
                    <ChangeLines lines={c.lines} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}
