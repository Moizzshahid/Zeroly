import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { CAT, card, pk, api } from '@/lib/meta';
import ToolLogo from '@/components/ToolLogo';
import { SaveToggle } from '@/components/SaveButton';

export const revalidate = 300;

export async function generateMetadata({ params }) {
  const { data } = await supabase.from('tools').select('name,description').eq('slug', params.slug).maybeSingle();
  return data ? { title: `${data.name}: free plan and limits | Zeroly`, description: data.description } : {};
}

export default async function ToolPage({ params }) {
  const { data: t } = await supabase.from('tools').select('*').eq('slug', params.slug).maybeSingle();
  if (!t) notFound();
  const [{ data: plans }, { data: similar }] = await Promise.all([
    supabase.from('plans').select('*').eq('tool_id', t.id).order('created_at'),
    supabase.from('tools').select('slug,name,description').eq('category', t.category).neq('id', t.id).neq('status', 'dead').limit(5),
  ]);
  const cat = CAT[t.category];

  return (
    <article className="dt">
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
                    <div><strong>{p.name}</strong><span>{[p.price, p.billing].filter(Boolean).join(', ')}</span></div>
                    {p.details && <p>{p.details}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="plans-empty">We haven’t added plan details for {t.name} yet. The official page has the current prices.</p>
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

        <aside className="facts" aria-label="Free plan summary">
          <h2>Free plan</h2>
          <dl>
            <div><dt>Included</dt><dd>{t.free_limits ?? 'Not listed'}</dd></div>
            <div><dt>Card</dt><dd>{card(t.needs_card)[1]}</dd></div>
            <div><dt>Pakistan</dt><dd>{pk(t.works_in_pakistan)[1]}</dd></div>
            <div><dt>API</dt><dd>{api(t.has_api)[1]}</dd></div>
            <div><dt>Checked by us</dt><dd>{t.verified && t.last_verified ? t.last_verified : 'Not yet'}</dd></div>
          </dl>
          <p className="facts-note">
            {t.verified ? 'Confirmed against the official page on the date above.' : 'Not confirmed yet. Check the official page before you sign up.'}
          </p>
          <SaveToggle slug={t.slug} name={t.name} />
          <a className="btn wide" href={t.signup_url} target="_blank" rel="noopener noreferrer">Open {t.name}</a>
        </aside>
      </div>
    </article>
  );
}
