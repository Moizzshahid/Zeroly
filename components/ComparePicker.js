'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

// Add or remove tools from a comparison. The address always holds the picks, so any comparison can be shared.
export default function ComparePicker({ all, picked }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [copied, setCopied] = useState(false);
  const go = (slugs) => router.push(slugs.length ? `/compare?tools=${slugs.join(',')}` : '/compare');
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? all.filter((t) => !picked.includes(t.slug) && t.name.toLowerCase().includes(s)).slice(0, 6) : [];
  }, [q, all, picked]);
  const byslug = Object.fromEntries(all.map((t) => [t.slug, t.name]));
  const copy = async () => {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  };

  return (
    <div className="cmp-picker">
      <div className="cmp-chips">
        {picked.map((s) => (
          <span key={s} className="cmp-chip">{byslug[s] ?? s}<button type="button" aria-label={`Remove ${byslug[s] ?? s}`} onClick={() => go(picked.filter((x) => x !== s))}>×</button></span>
        ))}
        {picked.length > 1 && <button type="button" className="linkbtn" onClick={copy}>{copied ? 'Link copied' : 'Copy link'}</button>}
      </div>
      {picked.length < 3 ? (
        <div className="cmp-add">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={picked.length ? 'Add another tool' : 'Search for a tool to compare'} aria-label="Add a tool to compare" autoComplete="off" />
          {hits.length > 0 && (
            <ul>{hits.map((t) => <li key={t.slug}><button type="button" onClick={() => { setQ(''); go([...picked, t.slug]); }}>{t.name}</button></li>)}</ul>
          )}
        </div>
      ) : <p className="ad-faint">You’re comparing three tools, the most we can fit side by side. Remove one to swap it.</p>}
    </div>
  );
}
