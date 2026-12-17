import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { freePlan, paidFrom } from '@/lib/meta';
import { getSettings, catView } from '@/lib/settings';
import { formatDate, hostOf } from '@/lib/format';
import { preparePlans } from '@/lib/planParse';
import { SITE_URL } from '@/lib/site';
import ToolLogo from '@/components/ToolLogo';
import PlanCards from '@/components/PlanCards';
import { SaveToggle } from '@/components/SaveButton';
import ReportButton from '@/components/ReportButton';
import ShareButton from '@/components/ShareButton';
import { endLabel, isActive } from '@/lib/offerKinds';
import '../../tool-page.css';

export const revalidate = 300;

export async function generateMetadata({ params }) {
  const { data } = await supabase.from('tools').select('name,description').eq('slug', params.slug).maybeSingle();
  if (!data) return {};
  const title = `${data.name}: free plan and pricing | Zeroly`;
  const path = `/tools/${params.slug}`;
  return {
    title,
    description: data.description,
    alternates: { canonical: path },
    openGraph: { type: 'website', siteName: 'Zeroly', title, description: data.description, url: path },
    twitter: { card: 'summary_large_image', title, description: data.description },
  };
}

export default async function ToolPage({ params }) {
  const { data: t } = await supabase.from('tools').select('*').eq('slug', params.slug).maybeSingle();
  if (!t) notFound();
  const [{ data: rows }, { data: similar }, { data: offerRows }, settings] = await Promise.all([
    supabase.from('plans').select('*').eq('tool_id', t.id).order('created_at'),
    supabase.from('tools').select('slug,name,description,logo_url,signup_url').eq('category', t.category).neq('id', t.id).neq('status', 'dead').limit(5),
    supabase.from('offers').select('id,title,ends_on,source_url').eq('tool_slug', params.slug).eq('status', 'published').order('published_at', { ascending: false }).limit(5),
    getSettings(),
  ]);

  const liveOffers = (offerRows ?? []).filter((o) => isActive(o));
  const { CAT } = catView(settings);
  const cat = CAT[t.category];
  const plans = preparePlans(rows);
  const source = t.pricing_url || t.signup_url;
  const host = hostOf(t.signup_url);
  const [freeKind, freeText] = freePlan(t);
  const checked = t.verified && t.last_verified ? formatDate(t.last_verified) : null;
  const quoted = Boolean(rows?.length) && rows.every((p) => p.evidence);

  // Search engines only get prices we actually checked.
  const offers = t.verified
    ? (rows ?? [])
        .filter((p) => p.is_free || p.price_monthly != null)
        .map((p) => ({ '@type': 'Offer', name: p.name, price: p.is_free ? 0 : Number(p.price_monthly), priceCurrency: 'USD' }))
    : [];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: t.name,
    description: t.description,
    applicationCategory: cat?.label,
    url: `${SITE_URL}/tools/${t.slug}`,
    ...(offers.length ? { offers } : {}),
  };

  return (
    <article className="dt">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <Link href="/tools" className="back">← All tools</Link>

      <header className="tp-head">
        <ToolLogo tool={t} size={64} />
        <div className="tp-title">
          {cat && <Link href={`/tools?cat=${t.category}`} className="tp-cat">{cat.label}</Link>}
          <h1>{t.name}</h1>
        </div>
        <div className="tp-actions">
          <a className="btn" href={t.signup_url} target="_blank" rel="noopener noreferrer">Visit {host ?? t.name} ↗</a>
          <SaveToggle slug={t.slug} name={t.name} />
          <Link className="btn ghost" href={`/compare?tools=${t.slug}`}>Compare</Link>
          <ShareButton title={`${t.name} on Zeroly`} />
        </div>
      </header>

      <p className="lead">{t.description}</p>

      {liveOffers.length > 0 && (
        <div className="tp-offer">
          <span className="pill">Offer</span>
          <p><strong>{liveOffers[0].title}</strong> <span>{endLabel(liveOffers[0])}</span></p>
          <Link href="/offers">{liveOffers.length > 1 ? `See all ${liveOffers.length} offers →` : 'See the offer →'}</Link>
        </div>
      )}

      <dl className="glance">
        <div>
          <dt>Free plan</dt>
          <dd><span className={`dot ${freeKind}`} aria-hidden="true" />{freeText}</dd>
        </div>
        <div>
          <dt>Paid plans from</dt>
          <dd>{paidFrom(t)}</dd>
        </div>
        <div>
          <dt>Credit card to start</dt>
          <dd>{t.verified && t.needs_card != null ? (t.needs_card ? 'Required' : 'Not needed') : 'Not listed'}</dd>
        </div>
        <div>
          <dt>Last checked</dt>
          <dd>{checked ?? 'Not yet'}</dd>
        </div>
      </dl>
      {t.free_limits && t.verified && (
        <p className="glance-note"><b>On the free plan:</b> {t.free_limits}</p>
      )}

      <section className="tp-sec" aria-labelledby="plans-h">
        <div className="tp-sec-head">
          <h2 id="plans-h">Plans and pricing</h2>
          {t.verified && (
            <p className="tp-meta">
              {quoted ? 'Quoted from the official pricing page' : 'Checked against the official page'}
              {checked ? ` on ${checked}` : ''}.{' '}
              <a href={source} target="_blank" rel="noopener noreferrer">Open that page ↗</a>
            </p>
          )}
        </div>

        {!t.verified && (
          <p className="tp-note">We haven’t verified {t.name}’s plans yet, so treat anything here as a guess. The official page has the real prices.</p>
        )}

        {plans.length > 0 ? (
          <PlanCards plans={plans} />
        ) : (
          t.verified && <p className="plans-empty">We haven’t read {t.name}’s plans yet. The official page has the current prices.</p>
        )}
      </section>

      {similar?.length > 0 && (
        <section className="similar" aria-labelledby="similar-h">
          <h2 id="similar-h">More {cat?.label.toLowerCase()} tools</h2>
          <ul>
            {similar.map((s) => (
              <li key={s.slug}>
                <Link href={`/tools/${s.slug}`}>
                  <ToolLogo tool={s} size={34} />
                  <span className="sim-main"><strong>{s.name}</strong><span>{s.description}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="tp-report">
        <ReportButton slug={t.slug} name={t.name} />
      </div>
    </article>
  );
}
