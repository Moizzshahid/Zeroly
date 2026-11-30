'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const cardText = (v) => (v === true ? 'Required' : v === false ? 'Not needed' : 'Not stated');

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
  const [ov, setOv] = useState({});
  const setO = (id, key, value) => setOv((o) => ({ ...o, [id]: { ...o[id], [key]: value } }));

  const check = async () => {
    if (!toolId) return;
    setBusy(true);
    setMsg(null);
    const r = await post('/api/admin/check', { toolId, pastedText: pasted, pricingUrl });
    setBusy(false);
    setMsg(r.ok ? { kind: 'good', text: 'Done. The suggestion is in the list below. Read it, then approve or reject.' } : { kind: 'bad', text: r.error || 'Something went wrong.' });
    if (r.ok) { setPasted(''); setPricingUrl(''); router.refresh(); }
  };

  const review = async (id, status) => {
    setBusy(true);
    const r = await post('/api/admin/review', { id, status, card: ov[id]?.card, pakistan: ov[id]?.pakistan });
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
        <p>Pick a tool. We read its pricing page and suggest the plans. Nothing goes live until you approve it below.</p>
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
          <p>Use this when the real pricing page is at a different address. It’s saved for that tool, so you only type it once.</p>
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
      {suggestions.length === 0 && <p className="plans-empty">Nothing is waiting. Check a tool above, or wait for the next scheduled run.</p>}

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
              <dl className="adm-facts">
                <div><dt>Free plan includes</dt><dd>{s.proposed?.free_limits || 'Not stated'}</dd></div>
                <div><dt>Card needed</dt><dd>{cardText(s.proposed?.needs_card)}</dd></div>
              </dl>
              <div className="adm-cols">
                <div>
                  <h4>On the site now</h4>
                  {now.length ? <ul>{now.map((p, i) => <li key={i}><b>{p.name}</b> {[p.price, p.billing].filter(Boolean).join(', ')}</li>)}</ul> : <p>No plans yet.</p>}
                </div>
                <div>
                  <h4>Suggested</h4>
                  {plans.length ? <ul>{plans.map((p, i) => <li key={i}><b>{p.name}</b> {[p.price, p.billing].filter(Boolean).join(', ')}{p.details ? <small>{p.details}</small> : null}</li>)}</ul> : <p>No plans found.</p>}
                </div>
              </div>
              <div className="adm-ov">
                <p>Only set these if you tested the sign-up yourself.</p>
                <label>Card needed
                  <select className="field" value={ov[s.id]?.card ?? ''} onChange={(e) => setO(s.id, 'card', e.target.value)}>
                    <option value="">Keep what the page says</option>
                    <option value="true">Required</option>
                    <option value="false">Not needed</option>
                  </select>
                </label>
                <label>Works from Pakistan
                  <select className="field" value={ov[s.id]?.pakistan ?? ''} onChange={(e) => setO(s.id, 'pakistan', e.target.value)}>
                    <option value="">I haven’t checked</option>
                    <option value="true">Works</option>
                    <option value="false">Blocked</option>
                  </select>
                </label>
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
