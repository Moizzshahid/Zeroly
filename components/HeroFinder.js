'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { search } from '@/lib/search';
import { CAT } from '@/lib/meta';

const IDEAS = ['image generator', 'database', 'speech to text', 'free hosting', 'code editor', 'run models locally'];

export default function HeroFinder({ tools }) {
  const [q, setQ] = useState('');
  const router = useRouter();
  const results = useMemo(() => (q.trim() ? search(tools, q) : []), [tools, q]);
  const go = (e) => { e.preventDefault(); router.push(`/tools?q=${encodeURIComponent(q.trim())}`); };

  return (
    <div className="tagwrap">
      <div className="tag">
        <p className="tag-price" aria-hidden="true">$0</p>
        <form onSubmit={go} role="search">
          <label htmlFor="hero-q">What do you need, for free?</label>
          <input id="hero-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="image, database, voice" autoComplete="off" />
        </form>

        {q.trim() ? (
          results.length ? (
            <>
              <ul className="hits">
                {results.slice(0, 6).map((t) => (
                  <li key={t.slug}>
                    <Link href={`/tools/${t.slug}`}>
                      <i style={{ background: CAT[t.category]?.color }} aria-hidden="true"></i>
                      <strong>{t.name}</strong>
                      <span>{CAT[t.category]?.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link className="hits-all" href={`/tools?q=${encodeURIComponent(q.trim())}`}>See all {results.length} matches</Link>
            </>
          ) : (
            <p className="hits-none">Nothing matches “{q}”. Try a broader word, like “image” or “chat”.</p>
          )
        ) : (
          <div className="ideas">
            <span>Not sure? Try</span>
            {IDEAS.map((i) => (
              <button type="button" key={i} onClick={() => setQ(i)}>{i}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
