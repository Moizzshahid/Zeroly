import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { CAT, freePlan, paidFrom, money } from '@/lib/meta';
import ToolLogo from '@/components/ToolLogo';
import { SaveToggle } from '@/components/SaveButton';
import ReportButton from '@/components/ReportButton';
import { SITE_URL } from '@/lib/site';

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
  const [{ data: plans }, { data: similar }] = await Promise.all([
    supabase.from('plans').select('*').eq('tool_id', t.id).order('created_at'),
    supabase.from('tools').select('slug,name,description').eq('category', t.category).neq('id', t.id).neq('status', 'dead').limit(5),
  ]);
  const cat = CAT[t.category];
  const source = t.pricing_url || t.signup_url;

  // Search engines only get prices we actually checked.
  const offers = t.verified
    ? (plans ?? [])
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\u003c') }} />
      <Link href="/tools" className="back">All tools</Link>
      <div className="dt-top">
        <ToolLogo tool={t} size={72} />
        <div>
          <p className="dt-cat">{cat?.label}</p>
          <h1>{t.name}</h1>
        </div>
      </div>
      <p className="lead">{t.description}</p>

      <div className="dt-cols">
        <div>
          <section aria-label="Plans">
            <h2>Plans and pricing</h2>
            {plans?.length > 0 ? (
              <ul className="plans">
                {plans.map((p) => (
                  <li key={p.id}>
                    <div><strong>{p.name}</strong><span>{p.is_free ? 'Free' : [p.price, p.billing].filter(Boolean).join(', ')}</span></div>
                    {p.details && <p>{p.details}</p>}
                    {p.evidence && <p className="quote">From the official page: “{p.evidence}”</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="plans-empty">We haven’t read {t.name}’s plans yet. The official page has the current prices.</p>
            )}
          </section>

          {similar?.length > 0 && (
            <section className="similar" aria-label="Similar tools">
              <h2>Other {cat?.label.toLowerCase()} tools</h2>
              <ul>
                {similar.map((s) => (
                  <li key={s.slug}><Link href={`/tools/${s.slug}`}><strong>{s.name}</strong><span>{s.description}</span></Link></li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="facts" aria-label="Summary">
          <h2>At a glance</h2>
          <dl>
            <div><dt>Free plan</dt><dd>{freePlan(t)[1]}</dd></div>
            <div><dt>Paid plans from</dt><dd>{paidFrom(t)}</dd></div>
            {t.free_limits && t.verified && <div><dt>Free plan says</dt><dd>{t.free_limits}</dd></div>}
            {t.needs_card != null && t.verified && <div><dt>Credit card</dt><dd>{t.needs_card ? 'Required' : 'Not needed'}</dd></div>}
            <div><dt>Checked by us</dt><dd>{t.verified && t.last_verified ? t.last_verified : 'Not yet'}</dd></div>
          </dl>
          <p className="facts-note">
            {!t.verified ? 'Not checked yet. Look at the official page before you sign up.' : plans?.length && plans.every((p) => p.evidence) ? 'Quoted from the official pricing page on the date shown.' : 'Checked by the site owner against the official page on the date shown.'}
          </p>
          <SaveToggle slug={t.slug} name={t.name} />
          <a className="btn wide" href={t.signup_url} target="_blank" rel="noopener noreferrer">Open {t.name}</a>
          {t.verified && <a className="src" href={source} target="_blank" rel="noopener noreferrer">See the pricing page we read</a>}
          <ReportButton slug={t.slug} name={t.name} />
        </aside>
      </div>
    </article>
  );
}
