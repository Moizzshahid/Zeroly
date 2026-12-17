'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { post } from '@/lib/adminPost';
import { formatDate } from '@/lib/format';

export default function AdminChanges({ changes }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const junk = changes.filter((c) => c.real === 0);
  const real = changes.filter((c) => c.real > 0);

  async function purge() {
    if (!window.confirm(`Delete ${junk.length} rows that aren’t real changes? The real ones stay.`)) return;
    setBusy(true); setMsg(null);
    const r = await post('/api/admin/changes', { action: 'purge' });
    setBusy(false);
    setMsg(r.ok ? { good: true, text: `Deleted ${r.removed} junk rows.` } : { good: false, text: r.error });
    if (r.ok) router.refresh();
  }
  async function remove(id) {
    if (!window.confirm('Delete this change from the site?')) return;
    const r = await post('/api/admin/changes', { action: 'delete', id });
    if (r.ok) router.refresh(); else setMsg({ good: false, text: r.error });
  }

  return (
    <div className="ad-stack">
      <header className="ad-title"><h2>Changes</h2><p>The public Changes page only shows real changes: a different price, limit or plan. Rows that are just rewording are hidden already. Delete them here to tidy the database.</p></header>
      <div className="adm-box ad-cta">
        <div>
          <h3>{junk.length} of {changes.length} stored changes aren’t real</h3>
          <p>Examples: “$0/mo → Free”, a price that lost its number, or a plan that was only renamed.</p>
        </div>
        <button className="btn" disabled={busy || junk.length === 0} onClick={purge}>{busy ? 'Cleaning…' : junk.length ? `Delete ${junk.length} junk rows` : 'Nothing to clean'}</button>
      </div>
      {msg && <p className={msg.good ? 'adm-msg good' : 'adm-msg bad'} role="status">{msg.text}</p>}

      <h3 className="ad-sub">Real changes on the site ({real.length})</h3>
      <ul className="ad-list">
        {real.map((c) => (
          <li key={c.id}>
            <div><strong>{c.tool}</strong><span className="ad-faint">{formatDate(c.at)}</span></div>
            <p>{c.text}</p>
            <button className="btn ghost sm" onClick={() => remove(c.id)}>Delete</button>
          </li>
        ))}
        {real.length === 0 && <li className="ad-faint">No real changes recorded yet.</li>}
      </ul>
    </div>
  );
}
