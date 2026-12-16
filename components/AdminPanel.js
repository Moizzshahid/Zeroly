'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CATS } from '@/lib/meta';
import ToolLogo from '@/components/ToolLogo';
import OffersInbox from '@/components/OffersInbox';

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

// Logos stay small: SVGs are sent as they are, other images are shrunk to 256 px.
async function toLogo(file) {
  if (file.type === 'image/svg+xml') {
    const text = await file.text();
    if (text.length > 400_000) throw new Error('That SVG is too large.');
    return { b64: btoa(unescape(encodeURIComponent(text))), url: URL.createObjectURL(file), mime: 'image/svg+xml' };
  }
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('Use a PNG, JPG, WebP or SVG image.');
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 256 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * scale));
  c.height = Math.max(1, Math.round(bmp.height * scale));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const url = c.toDataURL('image/png');
  return { b64: url.split(',')[1], url, mime: 'image/png' };
}

const planLine = (p) => [p.name, p.is_free ? 'Free' : [p.price, p.billing].filter(Boolean).join(' '), p.details ?? ''].join(' | ').replace(/( \| )+$/, '');

export default function AdminPanel({ tools, suggestions, allPlans, modelInfo, reports, inbox }) {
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
  const [logo, setLogo] = useState(null);
  const modeRef = useRef('auto');
  const [guide, setGuide] = useState(null);
  const [gBusy, setGBusy] = useState(false);
  const guideRef = useRef(null);
  useEffect(() => { modeRef.current = mode; }, [mode]);

  const read = tools.filter((t) => t.verified).length;
  const say = (ok, text) => setMsg({ kind: ok ? 'good' : 'bad', text });

  const loadShot = async (file) => {
    try { setShot(await toJpeg(file)); setMsg(null); } catch (e) { say(false, e.message || 'We couldn’t read that image.'); }
  };

  const runGuidedShot = async (file) => {
    const id = guideRef.current;
    if (!id) return;
    setGBusy(true);
    setMsg(null);
    try {
      const img = await toJpeg(file);
      const r = await post('/api/admin/screenshot', { toolId: id, image: img.b64 });
      if (r.ok) router.refresh(); else say(false, r.error);
    } catch (e) {
      say(false, e.message || 'We couldn’t read that image.');
    } finally {
      setGBusy(false);
    }
  };

  const loadLogo = async (file) => {
    try { setLogo(await toLogo(file)); setMsg(null); } catch (e) { say(false, e.message || 'We couldn’t read that image.'); }
  };

  // Paste a screenshot (or, in the Logo tab, a logo) straight from the clipboard.
  useEffect(() => {
    const onPaste = (e) => {
      const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith('image/'));
      if (!f) return;
      e.preventDefault();
      if (guideRef.current) runGuidedShot(f);
      else if (modeRef.current === 'logo') loadLogo(f);
      else { setMode('shot'); loadShot(f); }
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

  const refreshModels = () => run(async () => {
    const r = await post('/api/admin/models', {});
    if (r.ok) { say(true, `API prices updated: ${r.models} models, ${r.changed} price changes.`); router.refresh(); }
    else say(false, r.error);
  });

  const markDone = (id) => run(async () => {
    const r = await post('/api/admin/reports', { id });
    if (r.ok) router.refresh(); else say(false, r.error);
  });

  const uploadLogo = () => run(async () => {
    const r = await post('/api/admin/logo', { toolId, image: logo.b64, mime: logo.mime });
    if (r.ok) { say(true, 'Logo saved. It now shows for this tool everywhere on the site.'); setLogo(null); router.refresh(); }
    else say(false, r.error);
  });

  const fillIn = (id) => { setToolId(id); setMode('shot'); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const needsHelp = tools.filter((t) => !t.verified && t.last_checked_at);
  const current = tools.find((t) => t.id === toolId);
  const gTool = guide ? tools.find((t) => t.id === guide.ids[guide.i]) : null;
  const gSug = gTool ? suggestions.find((s) => s.tool_id === gTool.id) : null;
  guideRef.current = gTool?.id ?? null;
  const nextGuide = () => setGuide((g) => (g && g.i + 1 < g.ids.length ? { ...g, i: g.i + 1 } : null));
  const guideFree = () => run(async () => {
    const r = await post('/api/admin/manual', { toolId: gTool.id, freeToUse: true });
    if (r.ok) { router.refresh(); nextGuide(); } else say(false, r.error);
  });
  const guideReview = (status) => run(async () => {
    const r = await post('/api/admin/review', { ids: [gSug.id], status });
    if (r.ok) { router.refresh(); nextGuide(); } else say(false, r.error);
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

      {inbox && <OffersInbox {...inbox} />}

      {!guide && needsHelp.length > 0 && (
        <div className="adm-box adm-cta">
          <div>
            <h2>{needsHelp.length} tools need a hand</h2>
            <p>Their sites block automated readers. Guided mode walks you through them one by one, about 20 seconds each.</p>
          </div>
          <button className="btn" onClick={() => setGuide({ ids: needsHelp.map((t) => t.id), i: 0 })}>Start guided mode</button>
        </div>
      )}

      {guide && gTool && (
        <div className="adm-box adm-guide">
          <p className="adm-stats">Tool {guide.i + 1} of {guide.ids.length}</p>
          <h2>{gTool.name}</h2>
          <ol>
            <li><a href={gTool.pricing_url || gTool.signup_url} target="_blank" rel="noopener noreferrer">Open its pricing page</a> in a new tab.</li>
            <li>Screenshot the plans (Windows: <kbd>Win</kbd> <kbd>Shift</kbd> <kbd>S</kbd>).</li>
            <li>Come back here and press <kbd>Ctrl</kbd> <kbd>V</kbd>. It reads the screenshot by itself.</li>
          </ol>
          {gBusy && <p className="adm-msg" role="status">Reading your screenshot…</p>}
          {msg && <p className={`adm-msg ${msg.kind}`} role="status">{msg.text}</p>}
          {gSug && (
            <div className="adm-guide-res">
              <h4>What we read. Compare it with your screenshot:</h4>
              {gSug.proposed?.review_note && <p className="adm-note">{gSug.proposed.review_note}</p>}
              <ul>
                {(gSug.proposed?.plans ?? []).map((p, i) => <li key={i}><b>{p.name}</b> {p.is_free ? 'Free' : [p.price, p.billing].filter(Boolean).join(', ')}</li>)}
              </ul>
              <div className="adm-actions">
                <button className="btn" disabled={busy} onClick={() => guideReview('approved')}>Approve and next</button>
                <button className="btn ghost" disabled={busy} onClick={() => guideReview('rejected')}>Reject and next</button>
              </div>
            </div>
          )}
          <div className="adm-actions adm-guide-foot">
            <button className="btn ghost sm" onClick={guideFree} disabled={busy}>This tool is free to use</button>
            <button className="btn ghost sm" onClick={nextGuide}>Skip</button>
            <button className="btn ghost sm" onClick={() => setGuide(null)}>Stop</button>
          </div>
        </div>
      )}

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
          <button role="tab" aria-selected={mode === 'logo'} onClick={() => setMode('logo')}>Logo</button>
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

        {mode === 'logo' && (
          <div>
            <p>Upload the tool’s real logo (PNG, JPG, WebP or SVG, under 400 KB). You can also copy an image and press <kbd>Ctrl</kbd> <kbd>V</kbd> here. It replaces the logo everywhere on the site.</p>
            {current && <div className="adm-logo-now"><ToolLogo tool={current} size={48} /><span>Current logo for {current.name}</span></div>}
            <label className="adm-file">
              <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => e.target.files?.[0] && loadLogo(e.target.files[0])} />
              Choose a logo file
            </label>
            {logo && <div className="adm-logo-new"><span className="logo" style={{ width: 64, height: 64 }}><img src={logo.url} alt="New logo preview" /></span><span>New logo</span></div>}
            <button className="btn" onClick={uploadLogo} disabled={busy || !toolId || !logo}>{busy ? 'Uploading' : 'Save logo'}</button>
          </div>
        )}

        {msg && !guide && <p className={`adm-msg ${msg.kind}`} role="status">{msg.text}</p>}
      </div>

      <details className="adm-box adm-add">
        <summary>Add new tools</summary>
        <p>One tool per line: <code>Name | https://website | category | short description</code>. Categories: {CATS.map((c) => c.id).join(', ')}.</p>
        <textarea className="field" rows={6} value={toolsText} onChange={(e) => setToolsText(e.target.value)} placeholder={'Linear | https://linear.app | devtools | Issue tracking for software teams\nCal.com | https://cal.com | productivity | Open-source scheduling'} aria-label="New tools" />
        <button className="btn" onClick={addTools} disabled={busy || !toolsText.trim()}>{busy ? 'Adding' : 'Add tools'}</button>
      </details>

      <div className="adm-box adm-cta">
        <div>
          <h2>API prices</h2>
          <p>{modelInfo?.count ? `${modelInfo.count} models, last updated ${new Date(modelInfo.updated).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}. They refresh every day by themselves.` : 'No prices yet. Refresh to load them now.'}</p>
        </div>
        <button className="btn" onClick={refreshModels} disabled={busy}>{busy ? 'Working' : 'Refresh now'}</button>
      </div>

      {reports?.length > 0 && (
        <details className="adm-box adm-add adm-help" open>
          <summary>Reports from visitors ({reports.length})</summary>
          <ul>
            {reports.map((r) => (
              <li key={r.id} className="adm-report">
                <div>
                  <strong>{r.tools?.slug ? <Link href={`/tools/${r.tools.slug}`}>{r.tools.name}</Link> : r.tools?.name}</strong>
                  <p>{r.message}</p>
                </div>
                <button className="btn ghost sm" onClick={() => markDone(r.id)} disabled={busy}>Done</button>
              </li>
            ))}
          </ul>
        </details>
      )}

      {needsHelp.length > 0 && (
        <details className="adm-box adm-add adm-help">
          <summary>Couldn’t be read automatically ({needsHelp.length})</summary>
          <p>The robot tried these and couldn’t read their pricing page, usually because the site blocks automated visitors. Open the page yourself, then use a screenshot or paste the text.</p>
          <ul>
            {needsHelp.slice(0, 60).map((t) => (
              <li key={t.id}>
                <span>{t.name}</span>
                <a href={t.pricing_url || t.signup_url} target="_blank" rel="noopener noreferrer">Open page</a>
                <button className="btn ghost sm" onClick={() => fillIn(t.id)}>Fill in</button>
              </li>
            ))}
          </ul>
        </details>
      )}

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
