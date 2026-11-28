'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { search } from '@/lib/search';
import { CAT, card, pk } from '@/lib/meta';
import Status from '@/components/Status';

const POPULAR = ['google-ai-studio', 'groq', 'openrouter', 'cursor', 'ideogram', 'elevenlabs', 'supabase', 'vercel'];

export default function HeroIndex({ tools }) {
  const [q, setQ] = useState('');
  const [hideCard, setHideCard] = useState(false);
  const [hidePk, setHidePk] = useState(false);
  const router = useRouter();

  const list = useMemo(() => {
    const base = q.trim() ? search(tools, q) : POPULAR.map((s) => tools.find((t) => t.slug === s)).filter(Boolean);
    return base.filter((t) => !(hideCard && t.needs_card === true) && !(hidePk && t.works_in_pakistan === false));
  }, [tools, q, hideCard, hidePk]);

  const p = new URLSearchParams();
  if (q.trim()) p.set('q', q.trim());
  if (hideCard) p.set('nocard', '1');
  if (hidePk) p.set('pk', '1');
  const href = `/tools${p.toString() ? `?${p}` : ''}`;

  return (
    <div className="finder">
      <form onSubmit={(e) => { e.preventDefault(); router.push(href); }} role="search">
        <label htmlFor="hq" className="sr">Search free tools</label>
        <input id="hq" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${tools.length} tools, like “image generator” or “database”`} autoComplete="off" />
      </form>
      <div className="toggles">
        <button type="button" aria-pressed={hideCard} onClick={() => setHideCard(!hideCard)}>Hide tools that need a card</button>
        <button type="button" aria-pressed={hidePk} onClick={() => setHidePk(!hidePk)}>Hide tools blocked in Pakistan</button>
      </div>

      <div className="idx" aria-live="polite">
        <div className="idx-head">
          <span>{q.trim() ? `${list.length} ${list.length === 1 ? 'match' : 'matches'}` : 'Popular starting points'}</span>
          <span>Card</span><span>Pakistan</span>
        </div>
        {list.slice(0, 8).map((t) => (
          <Link key={t.slug} href={`/tools/${t.slug}`} className="idx-row">
            <span className="idx-name"><strong>{t.name}</strong><small>{CAT[t.category]?.label}</small></span>
            <Status s={card(t.needs_card)} />
            <Status s={pk(t.works_in_pakistan)} />
          </Link>
        ))}
        {list.length === 0 && <p className="idx-none">Nothing matches. Try a broader word, like “image” or “chat”, or turn a filter off.</p>}
      </div>
      <Link className="idx-all" href={href}>{q.trim() ? `See all ${list.length} matches` : `Browse all ${tools.length} tools`}</Link>
    </div>
  );
}
