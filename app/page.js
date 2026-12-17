import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { CATS, freePlan, paidFrom } from '@/lib/meta';
import { getSettings, catView } from '@/lib/settings';
import Status from '@/components/Status';
import { formatDate } from '@/lib/format';
import { describeChange } from '@/lib/changes';
import { KINDS, endLabel, daysLeft, isActive } from '@/lib/offerKinds';
import HeroPreview from '@/components/HeroPreview';
import StackBuilder from '@/components/StackBuilder';
import ToolLogo from '@/components/ToolLogo';
import ChangeLines from '@/components/ChangeLines';
import { SITE_URL, SITE_NAME, SITE_DESC } from '@/lib/site';

export const revalidate = 300;
export const metadata = { alternates: { canonical: '/' } };

export default async function Home() {
  const [{ data }, { data: planRows }, { count: modelCount }, { count: freeModels }, { data: recent }, { data: offerRows }, settings] = await Promise.all([
    supabase.from('tools').select('id,slug,name,category,description,signup_url,logo_url,verified,has_free_plan,min_paid_monthly').neq('status', 'dead'),
    supabase.from('plans').select('tool_id,name,price,price_monthly,is_free').order('created_at'),
    supabase.from('llm_models').select('id', { count: 'exact', head: true }).eq('active', true),
    supabase.from('llm_models').select('id', { count: 'exact', head: true }).eq('active', true).eq('is_free', true),
    supabase
      .from('plan_changes')
      .select('id,kind,changed_at,old_free,new_free,old_plans,new_plans,tools(name,slug,signup_url,logo_url)')
      .eq('kind', 'changed')
      .order('changed_at', { ascending: false })
      .limit(8),
    supabase.from('offers').select('id,tool_slug,title,summary,kind,value_text,ends_on,published_at').eq('status', 'published').order('published_at', { ascending: false }).limit(12),
    getSettings(),
  ]);
  const tools = data ?? [];
  const total = tools.length;
  const confirmed = tools.filter((t) => t.verified).length;
  const share = total ? Math.round((confirmed / total) * 100) : 0;
  const counts = tools.reduce((a, t) => ((a[t.category] = (a[t.category] || 0) + 1), a), {});
  const slugById = Object.fromEntries(tools.map((t) => [t.id, t.slug]));
  const plans = {};
  for (const p of planRows ?? []) {
    const s = slugById[p.tool_id];
    if (s) (plans[s] ||= []).push(p);
  }
  const fresh = (recent ?? []).filter((c) => c.tools).map((c) => ({ ...c, lines: describeChange(c) })).filter((c) => c.lines.length).slice(0, 3);

  const toolBySlug = Object.fromEntries(tools.map((t) => [t.slug, t]));
  const { CATS: cats } = catView(settings);
  const picks = settings.featured.map((s) => toolBySlug[s]).filter(Boolean);
  const now = Date.now();
  const offers = (offerRows ?? [])
    .filter((o) => isActive(o, now))
    .sort((a, b) => (daysLeft(a, now) ?? 9999) - (daysLeft(b, now) ?? 9999))
    .slice(0, 3);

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

      <section className="hero hm-hero">
        <div className="hero-copy">
          <p className="eyebrow"><span className="pulse" aria-hidden="true" />{total || 'Hundreds of'} tools, read from their own pricing pages</p>
          <h1>Every free plan,<br /><em>in one place.</em></h1>
          <p className="sub">Search AI and developer tools. See what’s free, what isn’t, and what it really costs, with the date we last checked.</p>
          <div className="cta-row">
            <Link href="/tools" className="btn">Browse all {total || ''} tools</Link>
            <Link href="/#stack" className="btn ghost">Plan a stack</Link>
          </div>
          <dl className="facts-line">
            <div><dd>{total}</dd><dt>tools listed</dt></div>
            <div><dd>{cats.length}</dd><dt>categories</dt></div>
            <div><dd>{confirmed}</dd><dt>confirmed so far</dt></div>
          </dl>
        </div>
        <HeroPreview tools={tools} />
      </section>

      {picks.length > 0 && (
        <section className="sec" aria-labelledby="picks-h">
          <div className="sec-head"><h2 id="picks-h">Hand-picked <em>this week</em></h2></div>
          <ul className="fresh picks">
            {picks.map((t) => (
              <li key={t.slug}>
                <Link href={`/tools/${t.slug}`}>
                  <span className="fr-top"><ToolLogo tool={t} size={40} /><strong>{t.name}</strong></span>
                  <span className="pick-desc">{t.description}</span>
                  <span className="pick-meta"><span><small>Free plan</small><Status s={freePlan(t)} /></span><span><small>Paid from</small>{paidFrom(t)}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {fresh.length > 0 && (
        <section className="sec" aria-labelledby="fresh-h">
          <div className="sec-head row">
            <h2 id="fresh-h">Fresh from the <em>pricing pages</em></h2>
            <Link href="/changes" className="more-link">All changes →</Link>
          </div>
          <ul className="fresh">
            {fresh.map((c) => (
              <li key={c.id}>
                <Link href="/changes">
                  <span className="fr-top">
                    <ToolLogo tool={c.tools} size={36} />
                    <strong>{c.tools.name}</strong>
                    <time dateTime={c.changed_at}>{formatDate(c.changed_at)}</time>
                  </span>
                  <ChangeLines lines={c.lines} limit={2} compact />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {offers.length > 0 && (
        <section className="sec" aria-labelledby="offers-h">
          <div className="sec-head row">
            <h2 id="offers-h">Offers <em>worth a look</em></h2>
            <Link href="/offers" className="more-link">All offers →</Link>
          </div>
          <ul className="fresh">
            {offers.map((o) => {
              const t = toolBySlug[o.tool_slug];
              return (
                <li key={o.id}>
                  <Link href="/offers">
                    <span className="fr-top">
                      {t ? <ToolLogo tool={t} size={36} /> : null}
                      <strong>{t?.name ?? 'Zeroly news'}</strong>
                      <span className="pill">{KINDS[o.kind] ?? 'Offer'}</span>
                    </span>
                    <span className="of-mini-title">{o.title}</span>
                    {o.value_text && <span className="of-value">{o.value_text}</span>}
                    <span className="of-end">{endLabel(o, now)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="sec" id="stack">
        <div className="sec-head">
          <h2>Plan a <em>stack</em></h2>
          <p>Pick what you’re building, choose a plan for each tool, and see the monthly total before you spend anything.</p>
        </div>
        <StackBuilder tools={tools} plans={plans} />
      </section>

      {(modelCount ?? 0) > 0 && (
        <section className="sec" aria-labelledby="api">
          <div className="api-band">
            <div>
              <h2 id="api">What does the <em>API</em> cost?</h2>
              <p>{modelCount} models with input and output prices per million tokens{freeModels ? `, ${freeModels} of them free` : ''}. Add your own usage and see which is cheapest.</p>
            </div>
            <Link href="/models" className="btn">See API prices</Link>
          </div>
        </section>
      )}

      <section className="sec" aria-labelledby="cats">
        <div className="sec-head"><h2 id="cats">Browse by <em>category</em></h2></div>
        <ul className="cat-grid">
          {cats.filter((c) => (counts[c.id] ?? 0) > 0).map((c) => (
            <li key={c.id}>
              <Link href={`/tools?cat=${c.id}`}>
                <span>{c.label}</span>
                <small>{c.line}</small>
                <b>{counts[c.id]} {counts[c.id] === 1 ? 'tool' : 'tools'}</b>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="sec honest" id="honest" aria-labelledby="honest-h">
        <div className="sec-head">
          <h2 id="honest-h">How we <em>check</em> prices</h2>
          <p>We would rather say “Unchecked” than guess. Every plan on Zeroly goes through the same three steps.</p>
        </div>
        <ol className="steps">
          <li><h3>We read the official page</h3><p>Plans come from the tool’s own pricing page, never from a blog or a review.</p></li>
          <li><h3>Code checks the quote</h3><p>The price has to appear on that page, word for word, before it goes live. If it can’t be found, the tool says Unchecked.</p></li>
          <li><h3>We put a date on it</h3><p>Each checked plan shows the day we checked it. When a plan changes, it appears on the <Link href="/changes">changes page</Link>.</p></li>
        </ol>
        {total > 0 && (
          <div className="meter" role="img" aria-label={`${confirmed} of ${total} tools confirmed`}>
            <div className="meter-bar"><i style={{ width: `${share}%` }} /></div>
            <p><b>{confirmed}</b> of {total} tools confirmed so far, and the number grows every week.</p>
          </div>
        )}
      </section>
    </>
  );
}
