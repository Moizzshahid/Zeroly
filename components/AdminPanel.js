'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

async function post(url, body) {
  let res;
  try {
    res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    return { ok: false, error: 'We couldn’t reach the server. Check your internet connection and try again.' };
  }
  const json = await res.json().catch(() => ({}));
  return {
    ok: res.ok,
    published: json.published,
    error: json.error || (res.ok ? undefined : `The server stopped before it could answer (status ${res.status}). It may have timed out. In Vercel, open Logs to see the exact reason.`),
  };
}

export default function AdminPanel({ tools, suggestions, currentPlans }) {
  const router = useRouter();
  const [toolId, setToolId] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [pasted, setPasted] = useState('');
  const [pricingUrl, setPricingUrl] = useState('');

  const check = async () => {
    if (!toolId) return;
    setBusy(true);
    setMsg(null);
    const r = await post('/api/admin/check', { toolId, pastedText: pasted, pricingUrl });
    setBusy(false);
    if (r.ok) {
      setMsg(r.published
        ? { kind: 'good', text: 'Published automatically. Every plan and price was found word for word on the official page.' }
        : { kind: 'bad', text: 'Needs your review. Some details couldn’t be matched word for word on the page. It’s in the list below.' });
      setPasted('');
      setPricingUrl('');
      router.refresh();
    } else {
      setMsg({ kind: 'bad', text: r.error || 'Something went wrong.' });
    }
  };

  const review = async (id, status) => {
    setBusy(true);
    const r = await post('/api/admin/review', { id, status });
    setBusy(false);
    setMsg(r.ok ? { kind: 'good', text: status === 'approved' ? 'Approved. The plans are now live on the site.' : 'Rejected. Nothing changed on the site.' } : { kind: 'bad', text: r.error || 'Something went wrong.' });
    router.refresh();
  };

  const logout = async () => { await post('/api/admin/logout', {}); router.refresh(); };

  return (
    <section className="adm">
      <div className="page-head adm-head">
        <h1>Admin</h1>
        <button className="btn ghost sm" onClick={logout}>Log out</button>
      </div>

      <div className="adm-box">
        <h2>Check a tool</h2>
        <p>Pick a tool. We find its pricing page and read the plans. If every price is found word for word on the page, it’s published automatically. Otherwise it waits for you below.</p>
        <div className="adm-row">
          <label htmlFor="tool" className="sr">Tool</label>
          <select id="tool" className="field" value={toolId} onChange={(e) => setToolId(e.target.value)}>
            <option value="">Choose a tool</option>
            {tools.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button className="btn" onClick={check} disabled={busy || !toolId}>{busy ? 'Working' : 'Check pricing page'}</button>
        </div>
        <div className="adm-url">
          <label htmlFor="purl">Pricing page address (optional)</label>
          <input id="purl" className="field" type="url" value={pricingUrl} onChange={(e) => setPricingUrl(e.target.value)} placeholder="https://example.com/pricing" />
          <p>Only needed if we can’t find the page by ourselves. It’s saved for that tool.</p>
        </div>
        <details className="adm-paste" open={Boolean(pasted)}>
          <summary>Page won’t load? Paste its pricing text instead</summary>
          <p>Open the tool’s pricing page in your own browser, press Ctrl A, then Ctrl C, and paste it here. Then click Check pricing page.</p>
          <label htmlFor="paste" className="sr">Pricing page text</label>
          <textarea id="paste" className="field" rows={6} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="Paste the page text here" />
        </details>
        {msg && <p className={`adm-msg ${msg.kind}`} role="status">{msg.text}</p>}
      </div>

      <h2 className="adm-title">Waiting for your review ({suggestions.length})</h2>
      {suggestions.length === 0 && <p className="plans-empty">Nothing is waiting. Anything that matches its page word for word is published without you.</p>}

      <ul className="adm-list">
        {suggestions.map((s) => {
          const now = currentPlans.filter((p) => p.tool_id === s.tool_id);
          const plans = s.proposed?.plans ?? [];
          return (
            <li key={s.id} className="adm-item">
              <div className="adm-item-head">
                <h3>{s.tools?.slug ? <Link href={`/tools/${s.tools.slug}`}>{s.tools.name}</Link> : s.tools?.name}</h3>
                {s.evidence_url && <a href={s.evidence_url} target="_blank" rel="noopener noreferrer">Open the page we read</a>}
              </div>
              {s.proposed?.review_note && <p className="adm-note">{s.proposed.review_note}</p>}
              <div className="adm-cols">
                <div>
                  <h4>On the site now</h4>
                  {now.length ? <ul>{now.map((p, i) => <li key={i}><b>{p.name}</b> {[p.price, p.billing].filter(Boolean).join(', ')}</li>)}</ul> : <p>No plans yet.</p>}
                </div>
                <div>
                  <h4>Suggested</h4>
                  {plans.length ? <ul>{plans.map((p, i) => <li key={i}><b>{p.name}</b> {p.is_free ? 'Free' : [p.price, p.billing].filter(Boolean).join(', ')}{p.evidence ? <small>“{p.evidence}”</small> : null}</li>)}</ul> : <p>No plans found.</p>}
                </div>
              </div>
              <div className="adm-actions">
                <button className="btn" disabled={busy} onClick={() => review(s.id, 'approved')}>Approve and publish</button>
                <button className="btn ghost" disabled={busy} onClick={() => review(s.id, 'rejected')}>Reject</button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
