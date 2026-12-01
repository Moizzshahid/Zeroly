'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSaved } from '@/lib/useSaved';
import { CAT, freePlan, paidFrom } from '@/lib/meta';
import Status from '@/components/Status';
import ToolLogo from '@/components/ToolLogo';

export default function SavedList({ tools }) {
  const { saved, toggle } = useSaved();
  const [copied, setCopied] = useState(false);
  const list = saved.map((s) => tools.find((t) => t.slug === s)).filter(Boolean);

  const copy = async () => {
    const text = 'My Zeroly list:\n' + list.map((t) => `- ${t.name}: ${t.signup_url}`).join('\n');
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  };

  if (list.length === 0) {
    return (
      <div className="none">
        <p>Nothing saved yet.</p>
        <p>Press the bookmark on any tool to keep it here. Your list stays in this browser, so no account is needed.</p>
        <Link href="/tools" className="btn">Browse tools</Link>
      </div>
    );
  }

  return (
    <>
      <div className="ex-bar">
        <p><b>{list.length}</b> saved {list.length === 1 ? 'tool' : 'tools'}</p>
        <button className="btn ghost sm" onClick={copy}>{copied ? 'Copied' : 'Copy list'}</button>
      </div>
      <ul className="saved-list">
        {list.map((t) => (
          <li key={t.slug}>
            <Link href={`/tools/${t.slug}`} className="saved-link">
              <ToolLogo tool={t} />
              <span className="nm"><strong>{t.name}</strong><small>{CAT[t.category]?.label}</small></span>
              <Status s={freePlan(t)} />
              <span className="cl">{paidFrom(t)}</span>
            </Link>
            <button className="btn ghost sm" onClick={() => toggle(t.slug)}>Remove</button>
          </li>
        ))}
      </ul>
      <p className="hint">Saved on this device only. Clearing your browser data will clear this list.</p>
    </>
  );
}
