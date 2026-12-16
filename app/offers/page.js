import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import ToolLogo from '@/components/ToolLogo';
import { KINDS, endLabel, daysLeft, isActive } from '@/lib/offerKinds';
import { formatDate } from '@/lib/format';

export const revalidate = 300;
export const metadata = {
  title: 'News and offers on AI and developer tools | Zeroly',
  description: 'Discounts, free credits and trials on AI and developer tools, found on each tool’s own pages and checked by hand before they appear here.',
  alternates: { canonical: '/offers' },
};

const FILTERS = [
  { id: 'all', label: 'Everything' },
  { id: 'discount', label: 'Discounts' },
  { id: 'credits', label: 'Free credits' },
  { id: 'trial', label: 'Trials' },
  { id: 'free', label: 'Free access' },
  { id: 'launch', label: 'Launches' },
];

function Card({ o, tool, ended = false }) {
  const left = daysLeft(o);
  const soon = left != null && left >= 0 && left <= 7;
  return (
    <li className={ended ? 'of-card ended' : 'of-card'}>
      <div className="of-top">
        {tool ? (
          <Link href={`/tools/${tool.slug}`} className="of-tool"><ToolLogo tool={tool} size={34} /><span>{tool.name}</span></Link>
        ) : (
          <span className="of-tool"><span>Zeroly news</span></span>
        )}
        <span className="pill">{KINDS[o.kind] ?? 'Offer'}</span>
      </div>
      <h3>{o.title}</h3>
      {o.value_text && <p className="of-value">{o.value_text}</p>}
      {o.summary && <p className="of-sum">{o.summary}</p>}
      <div className="of-foot">
        <span className={soon ? 'of-end soon' : 'of-end'}>{endLabel(o)}</span>
        {o.source_url && <a href={o.source_url} target="_blank" rel="noopener noreferrer">See the offer ↗</a>}
      </div>
      {o.published_at && <p className="of-date">Posted {formatDate(o.published_at)}</p>}
    </li>
  );
}

export default async function OffersPage({ searchParams }) {
  const kind = FILTERS.some((f) => f.id === searchParams?.kind) ? searchParams.kind : 'all';
  const [{ data: rows }, { data: tools }] = await Promise.all([
    supabase.from('offers').select('*').eq('status', 'published').order('published_at', { ascending: false }).limit(120),
    supabase.from('tools').select('slug,name,signup_url,logo_url'),
  ]);
  const bySlug = Object.fromEntries((tools ?? []).map((t) => [t.slug, t]));
  const all = (rows ?? []).filter((o) => kind === 'all' || o.kind === kind);
  const now = Date.now();
  const active = all.filter((o) => isActive(o, now)).sort((a, b) => (daysLeft(a, now) ?? 9999) - (daysLeft(b, now) ?? 9999) || new Date(b.published_at) - new Date(a.published_at));
  const ended = all.filter((o) => !isActive(o, now) && daysLeft(o, now) >= -14).slice(0, 6);

  return (
    <>
      <section className="page-head">
        <h1>News and <em>offers</em></h1>
        <p>Discounts, free credits and trials, found on each tool’s own pages. Every offer is checked by hand before it shows up here.</p>
        <div className="head-row">
          <div className="seg" role="group" aria-label="Type of offer">
            {FILTERS.map((f) => (
              <Link key={f.id} href={f.id === 'all' ? '/offers' : `/offers?kind=${f.id}`} className={kind === f.id ? 'on' : undefined} aria-current={kind === f.id ? 'page' : undefined}>{f.label}</Link>
            ))}
          </div>
          <a className="head-note rss" href="/feed.xml">RSS feed</a>
        </div>
      </section>

      {active.length === 0 ? (
        <div className="none">
          <p>No offers on right now.</p>
          <p>New ones show up here as soon as we confirm them. Spotted one we missed? <Link href="/suggest?kind=offer">Send it to us</Link>.</p>
        </div>
      ) : (
        <ul className="of-grid">
          {active.map((o) => <Card key={o.id} o={o} tool={bySlug[o.tool_slug]} />)}
        </ul>
      )}

      {ended.length > 0 && (
        <section aria-labelledby="ended-h">
          <h2 className="ch-month" id="ended-h">Recently ended</h2>
          <ul className="of-grid">
            {ended.map((o) => <Card key={o.id} o={o} tool={bySlug[o.tool_slug]} ended />)}
          </ul>
        </section>
      )}
    </>
  );
}
