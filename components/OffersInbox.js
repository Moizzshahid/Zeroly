'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { KINDS, KIND_IDS, endLabel } from '@/lib/offerKinds';

async function post(url, body) {
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    return { ...json, ok: res.ok, error: json.error || (res.ok ? undefined : `The server stopped (status ${res.status}). It may have timed out.`) };
  } catch {
    return { ok: false, error: 'We couldn’t reach the server. Check your connection and try again.' };
  }
}

// Shrinks a screenshot so it uploads quickly.
async function toJpeg(file) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * scale));
  c.height = Math.max(1, Math.round(bmp.height * scale));
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}

const EMPTY = { id: '', tool_slug: '', title: '', summary: '', kind: 'other', value_text: '', starts_on: '', ends_on: '', source_url: '', evidence: '', verified: false, origin: 'manual' };

export default function OffersInbox({ ready, pending, live, suggestions, tools, part = 'all' }) {
  const router = useRouter();
  const [mode, setMode] = useState('link');
  const [toolSlug, setToolSlug] = useState('');
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [image, setImage] = useState(null);
  const [drafts, setDrafts] = useState([]);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const fileRef = useRef(null);
  const toolName = tools.find((t) => t.slug === toolSlug)?.name ?? '';
  const say = (text, good = false) => setMsg({ text, good });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const nameOf = (slug) => tools.find((t) => t.slug === slug)?.name ?? slug;

  async function draft() {
    setBusy(true); setMsg(null); setDrafts([]);
    const body = { action: 'draft', toolName };
    if (mode === 'link') body.url = url.trim();
    if (mode === 'text') body.text = text;
    if (mode === 'image') { if (!image) { setBusy(false); return say('Choose a screenshot first.'); } body.image = image; body.mime = 'image/jpeg'; }
    const r = await post('/api/admin/offers', body);
    setBusy(false);
    if (!r.ok) return say(r.error);
    if (!r.drafts.length) return say('The AI found no offer it could back up with a quote. You can still add one by hand.');
    setDrafts(r.drafts.map((d) => ({ ...d, tool_slug: toolSlug, source_url: r.source ?? '', origin: mode === 'image' ? 'image' : 'link' })));
    say(`${r.drafts.length} draft${r.drafts.length === 1 ? '' : 's'} ready. Check each one before publishing.`, true);
  }

  async function save(offer, status) {
    setBusy(true); setMsg(null);
    const r = await post('/api/admin/offers', { action: 'save', offer, status });
    setBusy(false);
    if (!r.ok) return say(r.error);
    say(status === 'published' ? 'Published. It’s live now.' : 'Saved for later.', true);
    setForm(null);
    setDrafts((d) => d.filter((x) => x !== offer));
    router.refresh();
  }

  async function act(id, action, status) {
    setBusy(true); setMsg(null);
    const r = await post('/api/admin/offers', { action, id, status });
    setBusy(false);
    if (!r.ok) return say(r.error);
    router.refresh();
  }

  async function suggest(id, status) {
    setBusy(true);
    const r = await post('/api/admin/suggestions', { id, status });
    setBusy(false);
    if (!r.ok) return say(r.error);
    router.refresh();
  }

  const Editor = ({ value, onChange, onSave, onCancel }) => (
    <div className="oi-edit">
      <div className="adm-row">
        <label className="oi-f"><span>Tool (optional)</span>
          <select value={value.tool_slug} onChange={onChange('tool_slug')}>
            <option value="">No tool, general news</option>
            {tools.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
          </select>
        </label>
        <label className="oi-f"><span>Type</span>
          <select value={value.kind} onChange={onChange('kind')}>{KIND_IDS.map((k) => <option key={k} value={k}>{KINDS[k]}</option>)}</select>
        </label>
      </div>
      <label className="oi-f"><span>Headline</span><input value={value.title} onChange={onChange('title')} maxLength={120} /></label>
      <label className="oi-f"><span>Headline benefit (optional, like “50% off for 3 months”)</span><input value={value.value_text ?? ''} onChange={onChange('value_text')} maxLength={100} /></label>
      <label className="oi-f"><span>Short description</span><textarea rows={2} value={value.summary ?? ''} onChange={onChange('summary')} maxLength={400} /></label>
      <div className="adm-row">
        <label className="oi-f"><span>Starts</span><input type="date" value={value.starts_on ?? ''} onChange={onChange('starts_on')} /></label>
        <label className="oi-f"><span>Ends</span><input type="date" value={value.ends_on ?? ''} onChange={onChange('ends_on')} /></label>
      </div>
      <label className="oi-f"><span>Link to the offer</span><input value={value.source_url ?? ''} onChange={onChange('source_url')} placeholder="https://" /></label>
      <label className="oi-f"><span>Exact quote from the page</span><textarea rows={2} value={value.evidence ?? ''} onChange={onChange('evidence')} maxLength={240} /></label>
      <p className={value.verified ? 'oi-ok' : 'oi-warn'}>
        {value.verified ? 'The quote was found on the page word for word.' : 'Not checked against a page. Make sure the offer is real before you publish.'}
      </p>
      <div className="adm-actions">
        <button className="btn sm" disabled={busy} onClick={() => onSave('published')}>Publish now</button>
        <button className="btn ghost sm" disabled={busy} onClick={() => onSave('pending')}>Save for later</button>
        {onCancel && <button className="btn ghost sm" disabled={busy} onClick={onCancel}>Cancel</button>}
      </div>
    </div>
  );

  return (
    <div className="oi">
      {!ready && (
        <div className="adm-box oi-setup">
          <h2>One setup step for News and Offers</h2>
          <p>Open Supabase, go to SQL Editor, paste the contents of <code>supabase/round2b.sql</code> and press Run. Then refresh this page.</p>
        </div>
      )}

      {ready && (
        <>
          {part !== 'inbox' && <div className="adm-box">
            <h2>Add an offer</h2>
            <p>Paste a link, some text or a screenshot. The AI drafts it, and you check it before it goes live.</p>
            <div className="adm-modes" role="tablist">
              {[['link', 'From a link'], ['text', 'From text'], ['image', 'From a screenshot'], ['hand', 'By hand']].map(([id, label]) => (
                <button key={id} role="tab" aria-selected={mode === id} onClick={() => { setMode(id); setMsg(null); setDrafts([]); if (id === 'hand') setForm({ ...EMPTY }); else setForm(null); }}>{label}</button>
              ))}
            </div>

            {mode !== 'hand' && (
              <div className="oi-source">
                <label className="oi-f"><span>Which tool is it about?</span>
                  <select value={toolSlug} onChange={(e) => setToolSlug(e.target.value)}>
                    <option value="">Pick a tool (optional)</option>
                    {tools.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
                  </select>
                </label>
                {mode === 'link' && <label className="oi-f"><span>Link to the page</span><input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" inputMode="url" /></label>}
                {mode === 'text' && <label className="oi-f"><span>Paste the text</span><textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} /></label>}
                {mode === 'image' && (
                  <label className="oi-f"><span>Screenshot</span>
                    <input ref={fileRef} type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { try { setImage(await toJpeg(f)); say('Screenshot ready.', true); } catch { say('We couldn’t read that image.'); } } }} />
                  </label>
                )}
                <button className="btn sm" disabled={busy} onClick={draft}>{busy ? 'Reading…' : 'Draft with AI'}</button>
              </div>
            )}

            {msg && <p className={msg.good ? 'adm-msg good' : 'adm-msg bad'} role="status">{msg.text}</p>}

            {drafts.map((d, i) => (
              <div key={i} className="oi-draft">
                <Editor
                  value={d}
                  onChange={(k) => (e) => setDrafts((all) => all.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))}
                  onSave={(status) => save(d, status)}
                  onCancel={() => setDrafts((all) => all.filter((_, j) => j !== i))}
                />
              </div>
            ))}
            {mode === 'hand' && form && !form.id && <Editor value={form} onChange={set} onSave={(s) => save({ ...form, origin: 'manual' }, s)} />}
          </div>}

          {part !== 'offers' && pending.length > 0 && (
            <div className="adm-box">
              <h2>Offers waiting for you ({pending.length})</h2>
              <ul className="oi-list">
                {pending.map((o) => (
                  <li key={o.id}>
                    {form?.id === o.id ? (
                      <Editor value={form} onChange={set} onSave={(s) => save(form, s)} onCancel={() => setForm(null)} />
                    ) : (
                      <>
                        <div className="oi-meta"><strong>{o.tool_slug ? nameOf(o.tool_slug) : 'General'}</strong><span className="pill">{KINDS[o.kind] ?? 'Offer'}</span><span className={o.verified ? 'oi-ok' : 'oi-warn'}>{o.verified ? 'Quote verified' : 'Not verified'}</span><span className="oi-faint">{o.origin === 'ai' ? 'Found by AI' : 'Added by you'} · {endLabel(o)}</span></div>
                        <h3>{o.title}</h3>
                        {o.summary && <p>{o.summary}</p>}
                        {o.evidence && <blockquote>“{o.evidence}”</blockquote>}
                        <div className="adm-actions">
                          <button className="btn sm" disabled={busy} onClick={() => act(o.id, 'status', 'published')}>Publish</button>
                          <button className="btn ghost sm" disabled={busy} onClick={() => setForm({ ...EMPTY, ...o, starts_on: o.starts_on ?? '', ends_on: o.ends_on ?? '' })}>Edit</button>
                          <button className="btn ghost sm" disabled={busy} onClick={() => act(o.id, 'status', 'rejected')}>Reject</button>
                          {o.source_url && <a className="oi-link" href={o.source_url} target="_blank" rel="noopener noreferrer">Open source ↗</a>}
                        </div>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {part !== 'inbox' && live.length > 0 && (
            <div className="adm-box">
              <h2>Live on the site ({live.length})</h2>
              <ul className="oi-list slim">
                {live.map((o) => (
                  <li key={o.id}>
                    <div className="oi-row">
                      <div><strong>{o.title}</strong><span className="oi-faint">{o.tool_slug ? nameOf(o.tool_slug) : 'General'} · {endLabel(o)}</span></div>
                      <div className="adm-actions">
                        <button className="btn ghost sm" disabled={busy} onClick={() => act(o.id, 'status', 'pending')}>Unpublish</button>
                        <button className="btn ghost sm" disabled={busy} onClick={() => { if (window.confirm('Delete this offer for good?')) act(o.id, 'delete'); }}>Delete</button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <p><Link href="/offers" className="oi-link">See the public page ↗</Link></p>
            </div>
          )}

          {part !== 'offers' && suggestions.length > 0 && (
            <div className="adm-box">
              <h2>Suggestions from visitors ({suggestions.length})</h2>
              <ul className="oi-list slim">
                {suggestions.map((s) => (
                  <li key={s.id}>
                    <div className="oi-row">
                      <div>
                        <strong>{s.name}</strong><span className="pill">{s.kind === 'offer' ? 'Offer' : 'Tool'}</span>
                        {s.url && <a className="oi-link" href={s.url} target="_blank" rel="noopener noreferrer">{s.url.replace(/^https?:\/\//, '').slice(0, 48)} ↗</a>}
                        {s.note && <span className="oi-faint">{s.note}</span>}
                      </div>
                      <div className="adm-actions">
                        <button className="btn ghost sm" disabled={busy} onClick={() => suggest(s.id, 'added')}>Done</button>
                        <button className="btn ghost sm" disabled={busy} onClick={() => suggest(s.id, 'dismissed')}>Dismiss</button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
