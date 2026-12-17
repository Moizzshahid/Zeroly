import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { freePlan, paidFrom } from '@/lib/meta';
import { getSettings, catView } from '@/lib/settings';
import { formatDate, hostOf } from '@/lib/format';
import { preparePlans } from '@/lib/planParse';
import { endLabel, isActive } from '@/lib/offerKinds';
import ToolLogo from '@/components/ToolLogo';
import Status from '@/components/Status';
import ComparePicker from '@/components/ComparePicker';

export const metadata = {
  title: 'Compare tools side by side | Zeroly',
  description: 'Put up to three AI or developer tools next to each other: free plan, prices, what each plan includes and current offers.',
  robots: { index: false, follow: true },
};

const money = (n) => `$${Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
const planPrice = (p) => (p.isFree ? 'Free' : p.monthly != null ? `${money(p.monthly)}/mo` : p.yearly != null ? `${money(p.yearly)}/yr` : p.priceText);

export default async function ComparePage({ searchParams }) {
  const wanted = [...new Set(String(searchParams?.tools ?? '').split(',').map((s) => s.trim()).filter((s) => /^[a-z0-9-]{1,80}$/.test(s)))].slice(0, 3);
  const [{ data: all }, settings] = await Promise.all([
    supabase.from('tools').select('id,slug,name,category,description,signup_url,logo_url,verified,last_verified,has_free_plan,min_paid_monthly,needs_card,free_limits').neq('status', 'dead').order('name'),
    getSettings(),
  ]);
  const { CAT } = catView(settings);
  const tools = (all ?? []);
  const picked = wanted.map((s) => tools.find((t) => t.slug === s)).filter(Boolean);
  const slugs = picked.map((t) => t.slug);

  let planRows = [];
  let offerRows = [];
  if (picked.length) {
    const [p, o] = await Promise.all([
      supabase.from('plans').select('*').in('tool_id', picked.map((t) => t.id)).order('created_at'),
      supabase.from('offers').select('tool_slug,title,ends_on').in('tool_slug', slugs).eq('status', 'published'),
    ]);
    planRows = p.data ?? [];
    offerRows = (o.data ?? []).filter((x) => isActive(x));
  }

  const cheapest = Math.min(...picked.map((t) => (t.verified && t.min_paid_monthly != null ? Number(t.min_paid_monthly) : Infinity)));
  const cols = Math.max(1, picked.length);

  return (
    <>
      <section className="page-head">
        <h1>Compare <em>side by side</em></h1>
        <p>Pick up to three tools and see their free plans, prices and offers next to each other. Everything comes from the official pricing pages.</p>
        <ComparePicker all={tools.map((t) => ({ slug: t.slug, name: t.name }))} picked={slugs} />
      </section>

      {picked.length === 0 ? (
        <div className="none"><p>Nothing to compare yet.</p><p>Search for a tool above, or tick “Compare” on up to three cards in <Link href="/tools">the tools list</Link>.</p></div>
      ) : (
        <div className="cmp-grid" style={{ '--cols': cols }}>
          {picked.map((t) => {
            const plans = preparePlans(planRows.filter((p) => p.tool_id === t.id));
            const offers = offerRows.filter((o) => o.tool_slug === t.slug);
            const host = hostOf(t.signup_url);
            const lowest = t.verified && t.min_paid_monthly != null && Number(t.min_paid_monthly) === cheapest && picked.length > 1;
            return (
              <article key={t.id} className="cmp-card">
                <header className="cmp-head">
                  <ToolLogo tool={t} size={48} />
                  <div>
                    <Link href={`/tools/${t.slug}`}><h2>{t.name}</h2></Link>
                    <span>{CAT[t.category]?.label}</span>
                  </div>
                  <Link className="cmp-x" href={slugs.length > 1 ? `/compare?tools=${slugs.filter((s) => s !== t.slug).join(',')}` : '/compare'} aria-label={`Remove ${t.name}`}>×</Link>
                </header>
                <section className="cmp-sec"><h3>Free plan</h3><p className="cmp-big"><Status s={freePlan(t)} /></p>{t.verified && t.free_limits && <p className="cmp-note">{t.free_limits}</p>}</section>
                <section className="cmp-sec"><h3>Paid plans from</h3><p className="cmp-big">{paidFrom(t)}</p>{lowest && <span className="cmp-tag">Lowest paid plan here</span>}</section>
                <section className="cmp-sec"><h3>Credit card to start</h3><p>{t.verified && t.needs_card != null ? (t.needs_card ? 'Required' : 'Not needed') : 'Not listed'}</p></section>
                <section className="cmp-sec">
                  <h3>Plans</h3>
                  {plans.length ? <ul className="cmp-plans">{plans.map((p) => <li key={p.id}><span>{p.name}</span><b>{planPrice(p)}</b></li>)}</ul> : <p className="ad-faint">Not read yet.</p>}
                </section>
                <section className="cmp-sec"><h3>Offers</h3>{offers.length ? <ul className="cmp-offers">{offers.map((o) => <li key={o.title}>{o.title}<span>{endLabel(o)}</span></li>)}</ul> : <p className="ad-faint">None right now.</p>}</section>
                <section className="cmp-sec"><h3>Last checked</h3><p>{t.verified && t.last_verified ? formatDate(t.last_verified) : 'Not yet'}</p></section>
                <footer className="cmp-foot">
                  <a className="btn" href={t.signup_url} target="_blank" rel="noopener noreferrer">Visit {host ?? t.name} ↗</a>
                  <Link className="btn ghost" href={`/tools/${t.slug}`}>Full pricing</Link>
                </footer>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
