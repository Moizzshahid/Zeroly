'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function SuggestForm({ initialKind = 'tool' }) {
  const [kind, setKind] = useState(initialKind);
  const [f, setF] = useState({ name: '', url: '', note: '', website: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [done, setDone] = useState(false);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch('/api/suggest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, kind }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) setErr(json.error || 'Something went wrong. Please try again.');
      else setDone(true);
    } catch {
      setErr('We couldn’t reach the server. Check your connection and try again.');
    }
    setBusy(false);
  }

  if (done) {
    return (
      <div className="sg-done">
        <p className="sg-thanks">Thank you.</p>
        <p>We’ll take a look. If it checks out against the official page, it will show up on Zeroly.</p>
        <p><Link href="/tools" className="btn">Back to the tools</Link></p>
      </div>
    );
  }

  return (
    <form className="sg" onSubmit={submit} noValidate>
      <div className="seg" role="group" aria-label="What are you sending?">
        <button type="button" aria-pressed={kind === 'tool'} onClick={() => setKind('tool')}>A tool</button>
        <button type="button" aria-pressed={kind === 'offer'} onClick={() => setKind('offer')}>An offer</button>
      </div>

      <label>
        <span>{kind === 'offer' ? 'What is the offer?' : 'Tool name'}</span>
        <input value={f.name} onChange={set('name')} maxLength={80} placeholder={kind === 'offer' ? 'For example: 50% off for the first 3 months' : 'For example: Cursor'} autoComplete="off" required />
      </label>
      <label>
        <span>{kind === 'offer' ? 'Link to the offer (optional)' : 'Website'}</span>
        <input value={f.url} onChange={set('url')} maxLength={300} inputMode="url" placeholder="https://" autoComplete="off" />
      </label>
      <label>
        <span>Anything else we should know? (optional)</span>
        <textarea value={f.note} onChange={set('note')} maxLength={300} rows={3} />
      </label>
      <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={f.website} onChange={set('website')} />

      {err && <p className="sg-err" role="alert">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send it over'}</button>
    </form>
  );
}
