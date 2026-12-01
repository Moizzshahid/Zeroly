'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { search } from '@/lib/search';
import { CAT, freePlan, paidFrom } from '@/lib/meta';
import Status from '@/components/Status';
import ToolLogo from '@/components/ToolLogo';

const CHIPS = ['all', 'text', 'code', 'image', 'voice', 'agents', 'nocode', 'hosting', 'data'];
const DEMO = ['image generator', 'database', 'speech to text', 'AI agents', 'free hosting'];

export default function HeroPreview({ tools }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [onlyFree, setOnlyFree] = useState(false);
  const [demo, setDemo] = useState(true);
  const router = useRouter();

  // A quiet demo that types a few searches until you touch the box.
  useEffect(() => {
    if (!demo) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setDemo(false); return; }
    let i = 0, j = 0, timer;
    const tick = () => {
      const word = DEMO[i];
      if (j <= word.length) { setQ(word.slice(0, j)); j++; timer = setTimeout(tick, 70); }
      else timer = setTimeout(() => { j = 0; i = (i + 1) % DEMO.length; setQ(''); timer = setTimeout(tick, 350); }, 1900);
    };
    timer = setTimeout(tick, 1000);
    return () => clearTimeout(timer);
  }, [demo]);

  const stopDemo = () => { if (demo) { setDemo(false); setQ(''); } };

  const list = useMemo(
    () => search(tools, q).filter((t) => (cat === 'all' || t.category === cat) && !(onlyFree && t.has_free_plan !== true)),
    [tools, q, cat, onlyFree]
  );

  const p = new URLSearchParams();
  if (q.trim() && !demo) p.set('q', q.trim());
  if (cat !== 'all') p.set('cat', cat);
  if (onlyFree) p.set('free', '1');
  const href = `/tools${p.toString() ? `?${p}` : ''}`;

  return (
    <div className="pv" aria-label="Live preview of the tool search">
      <div className="pv-bar" aria-hidden="true"><i></i><i></i><i></i><span>zeroly.app/tools</span></div>
      <div className="pv-body">
        <form onSubmit={(e) => { e.preventDefault(); router.push(href); }} role="search">
          <label htmlFor="hq" className="sr">Search free tools</label>
          <input id="hq" type="search" value={q} onFocus={stopDemo} onChange={(e) => { setDemo(false); setQ(e.target.value); }} placeholder={`Search ${tools.length} tools`} autoComplete="off" />
        </form>
        <div className="pv-tabs" role="group" aria-label="Category">
          {CHIPS.map((id) => (
            <button key={id} type="button" aria-pressed={cat === id} onClick={() => { stopDemo(); setCat(id); }}>{id === 'all' ? 'All' : CAT[id].label}</button>
          ))}
        </div>
        <div className="pv-list" aria-live="polite">
          <div className="pv-head"><span>Tool</span><span>Free plan</span><span>Paid from</span></div>
          {list.slice(0, 7).map((t) => (
            <Link key={t.slug} href={`/tools/${t.slug}`} className="pv-row">
              <ToolLogo tool={t} />
              <span className="pv-name"><strong>{t.name}</strong><small>{CAT[t.category]?.label}</small></span>
              <Status s={freePlan(t)} />
              <span className="cl">{paidFrom(t)}</span>
            </Link>
          ))}
          {list.length === 0 && <p className="pv-none">Nothing matches. Try a broader word, like “image” or “chat”.</p>}
        </div>
        <div className="pv-foot">
          <label className="pv-sw"><input type="checkbox" checked={onlyFree} onChange={(e) => { stopDemo(); setOnlyFree(e.target.checked); }} />Only tools with a free plan</label>
          <Link href={href}>{list.length} {list.length === 1 ? 'tool' : 'tools'}, open the full table</Link>
        </div>
      </div>
    </div>
  );
}
