'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CATS } from '@/lib/meta';

async function post(url, body) {
  let res;
  try {
    res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    return { ok: false, error: 'We couldn’t reach the server. Check your internet connection and try again.' };
  }
  const json = await res.json().catch(() => ({}));
  return {
    ...json,
    ok: res.ok,
    error: json.error || (res.ok ? undefined : `The server stopped before it could answer (status ${res.status}). It may have timed out. In Vercel, open Logs to see the exact reason.`),
  };
}

// Shrinks a screenshot so it uploads quickly, keeping it large enough to read.
async function toJpeg(file) {
  const bmp = await createImageBitmap(file);
  let side = 2600;
  for (let i = 0; i < 4; i++) {
    const scale = Math.min(1, side / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * scale));
    c.height = Math.max(1, Math.round(bmp.height * scale));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', 0.85);
    const b64 = url.split(',')[1];
    if (b64.length < 4_000_000) return { b64, url };
    side = Math.round(side * 0.7);
  }
  throw new Error('That screenshot is too large. Try a smaller one.');
}

const planLine = (p) => [p.name, p.is_free ? 'Free' : [p.price, p.billing].filter(Boolean).join(' '), p.details ?? ''].join(' | ').replace(/( \| )+$/, '');

export default function AdminPanel({ tools, suggestions, allPlans }) {
  const router = useRouter();
  const [toolId, setToolId] = useState('');
  const [mode, setMode] = useState('auto');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [pasted, setPasted] = useState('');
  const [pricingUrl, setPricingUrl] = useState('');
  const [shot, setShot] = useState(null);
  const [planText, setPlanText] = useState('');
  const [freeToUse, setFreeToUse] = useState(false);
  const [summary, setSummary] = useState('');
  const [toolsText, setToolsText] = useState('');
  const [sel, setSel] = useState([]);

  const read = tools.filter((t) => t.verified).length;
  const say = (ok, text) => setMsg({ kind: ok ? 'good' : 'bad', text });

  const loadShot = async (file) => {
    try { setShot(await toJpeg(file)); setMsg(null); } catch (e) { say(false, e.message || 'We couldn’t read that image.'); }
  };

  // Paste a screenshot straight from the clipboard.
  useEffect(() => {
    const onPaste = (e) => {
      const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith('image/'));
      if (!f) return;
      e.preventDefault();
      setMode('shot');
      loadShot(f);
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, []);

  const run = async (fn) => { setBusy(true); setMsg(null); try { await fn(); } finally { setBusy(false); } };

  const checkAuto = () => run(async () => {
    const r = await post('/api/admin/check', { toolId, pastedText: pasted, pricingUrl });
    if (r.ok) {
      say(r.published, r.published ? 'Published automatically. Every plan and price was found word for word on the official page.' : 'Needs your review. Some details couldn’t be matched word for word on the page. It’s in the list below.');
      setPasted(''); setPricingUrl(''); router.refresh();
    } else say(false, r.error);
  });

  const checkShot = () => run(async () => {
    const r = await post('/api/admin/screenshot', { toolId, image: shot.b64 });
    if (r.ok) { say(true, 'Read from your screenshot. It’s in the review list below: compare it with the screenshot, then approve.'); setShot(null); router.refresh(); }
    else say(false, r.error);
  });

  const saveManual = () => run(async () => {
    const r = await post('/api/admin/manual', { toolId, planText, freeToUse, summary });
    if (r.ok) { say(true, 'Saved and published. The tool page and the totals are updated.'); setPlanText(''); setSummary(''); setFreeToUse(false); router.refresh(); }
    else say(false, r.error);
  });

  const loadCurrent = () => {
    const cur = allPlans.filter((p) => p.tool_id === toolId);
    if (!cur.length) { say(false, 'This tool has no plans yet. Write them below.'); return; }
    setPlanText(cur.map(planLine).join('\n'));
    setMsg(null);
  };

  const addTools = () => run(async () => {
    const r = await post('/api/admin/tools', { text: toolsText });
    if (!r.ok) { say(false, r.error); return; }
    const extra = [r.skipped?.length ? `Skipped (already listed): ${r.skipped.join(', ')}.` : '', r.problems?.length ? `Problems: ${r.problems.join(' ')}` : ''].filter(Boolean).join(' ');
    say(!r.problems?.length, `Added ${r.added} ${r.added === 1 ? 'tool' : 'tools'}. ${extra}`.trim());
    if (r.added) { setToolsText(''); router.refresh(); }
  });

  const review = (ids, status) => run(async () => {
    const r = await post('/api/admin/review', { ids, status });
    say(r.ok, r.ok ? (status === 'approved' ? `Approved ${r.count}. The plans are now live on the site.` : `Rejected ${r.count}. Nothing changed on the site.`) : r.error);
    setSel((s) => s.filter((x) => !ids.includes(x)));
    router.refresh();
  });

  const logout = async () => { await post('/api/admin/logout', {}); router.refresh(); };
  const toggleSel = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <section className="adm">
      <div className="page-head adm-head">
        <div>
          <h1>Admin</h1>
          <p className="adm-stats">{tools.length} tools, {read} with plans read, {suggestions.length} waiting for review</p>
        </div>
        <button className="btn ghost sm" onClick={logout}>Log out</button>
      </div>

      <div className="adm-box">
        <h2>Fill in a tool’s plans</h2>
        <div className="adm-row">
          <label htmlFor="tool" className="sr">Tool</label>
          <select id="tool" className="field" value={toolId} onChange={(e) => setToolId(e.target.value)}>
            <option value="">Choose a tool</option>
            {tools.map((t) => <option key={t.id} value={t.id}>{t.name}{t.verified ? '' : ' (not read yet)'}</option>)}
          </select>
        </div>

        <div className="adm-modes" role="tablist" aria-label="How to fill in the plans">
          <button role="tab" aria-selected={mode === 'auto'} onClick={() => setMode('auto')}>Read the pricing page</button>
          <button role="tab" aria-selected={mode === 'shot'} onClick={() => setMode('shot')}>From a screenshot</button>
          <button role="tab" aria-selected={mode === 'hand'} onClick={() => setMode('hand')}>Write by hand</button>
        </div>

        {mode === 'auto' && (
          <div>
            <p>We find the pricing page and read the plans. If every price is found word for word on the page, it’s published automatically. Otherwise it waits for you below.</p>
            <div className="adm-url">
              <label htmlFor="purl">Pricing page address (optional)</label>
              <input id="purl" className="field" type="url" value={pricingUrl} onChange={(e) => setPricingUrl(e.target.value)} placeholder="https://example.com/pricing" />
              <p>Only needed if we can’t find the page by ourselves. It’s saved for that tool.</p>
            </div>
            <details className="adm-paste" open={Boolean(pasted)}>
              <summary>Page won’t load? Paste its text instead</summary>
              <p>Open the pricing page in your own browser, press Ctrl A, then Ctrl C, and paste it here.</p>
              <label htmlFor="paste" className="sr">Pricing page text</label>
              <textarea id="paste" className="field" rows={6} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="Paste the page text here" />
            </details>
            <button className="btn" onClick={checkAuto} disabled={busy || !toolId}>{busy ? 'Working' : 'Check pricing page'}</button>
          </div>
        )}

        {mode === 'shot' && (
          <div>
            <p>For pages that block bots. Take a screenshot of the pricing page, then press <kbd>Ctrl</kbd> <kbd>V</kbd> anywhere on this page, or choose the file. A screenshot can’t be checked by code, so it always waits for your review.</p>
            <label className="adm-file">
              <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && loadShot(e.target.files[0])} />
              Choose a screenshot
            </label>
            {shot && <img className="adm-shot" src={shot.url} alt="Your screenshot" />}
            <button className="btn" onClick={checkShot} disabled={busy || !toolId || !shot}>{busy ? 'Reading' : 'Read screenshot'}</button>
          </div>
        )}

        {mode === 'hand' && (
          <div>
            <label className="adm-check">
              <input type="checkbox" checked={freeToUse} onChange={(e) => setFreeToUse(e.target.checked)} />
              This tool is free to use (no plans or prices)
            </label>
            {!freeToUse && (
              <>
                <p>One plan per line: <code>Name | price | what you get</code>. Write monthly prices with <code>/mo</code> (like <code>$20/mo</code>) so they count in the stack budget. Use <code>Free</code> for a free plan.</p>
                <textarea className="field" rows={7} value={planText} onChange={(e) => setPlanText(e.target.value)} placeholder={'Free | Free | 100 requests a day\nPro | $20/mo | More requests\nTeam | $30/mo | Shared workspace'} aria-label="Plans" />
                <button className="btn ghost sm adm-load" onClick={loadCurrent} disabled={!toolId}>Load this tool’s current plans to edit them</button>
              </>
            )}
            <label htmlFor="summary" className="adm-label">What the free plan includes (optional)</label>
            <input id="summary" className="field" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Short sentence, like “Unlimited local use”" />
            <button className="btn" onClick={saveManual} disabled={busy || !toolId || (!freeToUse && !planText.trim())}>{busy ? 'Saving' : 'Save and publish'}</button>
          </div>
        )}

        {msg && <p className={`adm-msg ${msg.kind}`} role="status">{msg.text}</p>}
      </div>

      <details className="adm-box adm-add">
        <summary>Add new tools</summary>
        <p>One tool per line: <code>Name | https://website | category | short description</code>. Categories: {CATS.map((c) => c.id).join(', ')}.</p>
        <textarea className="field" rows={6} value={toolsText} onChange={(e) => setToolsText(e.target.value)} placeholder={'Linear | https://linear.app | devtools | Issue tracking for software teams\nCal.com | https://cal.com | productivity | Open-source scheduling'} aria-label="New tools" />
        <button className="btn" onClick={addTools} disabled={busy || !toolsText.trim()}>{busy ? 'Adding' : 'Add tools'}</button>
      </details>

      <div className="adm-title-row">
        <h2 className="adm-title">Waiting for your review ({suggestions.length})</h2>
        {suggestions.length > 0 && (
          <div className="adm-bulk">
            <label><input type="checkbox" checked={sel.length === suggestions.length} onChange={(e) => setSel(e.target.checked ? suggestions.map((s) => s.id) : [])} />Select all</label>
            <button className="btn sm" disabled={busy || !sel.length} onClick={() => review(sel, 'approved')}>Approve selected ({sel.length})</button>
            <button className="btn ghost sm" disabled={busy || !sel.length} onClick={() => review(sel, 'rejected')}>Reject selected</button>
          </div>
        )}
      </div>
      {suggestions.length === 0 && <p className="plans-empty">Nothing is waiting. Anything that matches its page word for word is published without you.</p>}

      <ul className="adm-list">
        {suggestions.map((s) => {
          const now = allPlans.filter((p) => p.tool_id === s.tool_id);
          const plans = s.proposed?.plans ?? [];
          return (
            <li key={s.id} className="adm-item">
              <div className="adm-item-head">
                <label className="adm-pick"><input type="checkbox" checked={sel.includes(s.id)} onChange={() => toggleSel(s.id)} aria-label={`Select ${s.tools?.name}`} /></label>
                <h3>{s.tools?.slug ? <Link href={`/tools/${s.tools.slug}`}>{s.tools.name}</Link> : s.tools?.name}</h3>
                {s.evidence_url && <a href={s.evidence_url} target="_blank" rel="noopener noreferrer">Open the page we read</a>}
              </div>
              {s.proposed?.review_note && <p className="adm-note">{s.proposed.review_note}</p>}
              <div className="adm-cols">
                <div>
                  <h4>On the site now</h4>
                  {now.length ? <ul>{now.map((p, i) => <li key={i}><b>{p.name}</b> {p.is_free ? 'Free' : [p.price, p.billing].filter(Boolean).join(', ')}</li>)}</ul> : <p>No plans yet.</p>}
                </div>
                <div>
                  <h4>Suggested</h4>
                  {plans.length ? <ul>{plans.map((p, i) => <li key={i}><b>{p.name}</b> {p.is_free ? 'Free' : [p.price, p.billing].filter(Boolean).join(', ')}{p.evidence ? <small>“{p.evidence}”</small> : null}</li>)}</ul> : <p>No plans found.</p>}
                </div>
              </div>
              <div className="adm-actions">
                <button className="btn" disabled={busy} onClick={() => review([s.id], 'approved')}>Approve and publish</button>
                <button className="btn ghost" disabled={busy} onClick={() => review([s.id], 'rejected')}>Reject</button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
