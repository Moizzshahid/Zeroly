'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { post } from '@/lib/adminPost';
import ToolLogo from '@/components/ToolLogo';

function useSave() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const save = async (key, value, ok) => {
    setBusy(true); setMsg(null);
    const r = await post('/api/admin/settings', { key, value });
    setBusy(false);
    setMsg(r.ok ? { good: true, text: ok } : { good: false, text: r.error });
    if (r.ok) router.refresh();
  };
  return { busy, msg, save };
}
const Msg = ({ msg }) => (msg ? <p className={msg.good ? 'adm-msg good' : 'adm-msg bad'} role="status">{msg.text}</p> : null);

function Banner({ initial }) {
  const [b, setB] = useState(initial);
  const { busy, msg, save } = useSave();
  const set = (k) => (e) => setB((x) => ({ ...x, [k]: k === 'on' ? e.target.checked : e.target.value }));
  return (
    <div className="adm-box">
      <h3>Announcement banner</h3>
      <p>A thin message at the top of every page. Visitors can close it.</p>
      <label className="adm-check"><input type="checkbox" checked={b.on} onChange={set('on')} /> Show the banner</label>
      <label className="oi-f"><span>Message ({b.text.length}/160)</span><input value={b.text} onChange={set('text')} maxLength={160} placeholder="For example: New: compare any three tools side by side" /></label>
      <div className="adm-row">
        <label className="oi-f"><span>Link (optional)</span><input value={b.link} onChange={set('link')} placeholder="https://" inputMode="url" /></label>
        <label className="oi-f"><span>Style</span><select value={b.tone} onChange={set('tone')}><option value="info">Neutral</option><option value="good">Good news (lime)</option><option value="warn">Heads up (amber)</option></select></label>
      </div>
      {b.text && <div className={`banner preview ${b.tone}`}><span>{b.text}</span>{b.link && <span className="banner-link">Learn more →</span>}</div>}
      <div className="adm-actions"><button className="btn sm" disabled={busy} onClick={() => save('banner', b, b.on ? 'Banner saved. It’s showing on the site.' : 'Banner saved (switched off).')}>Save banner</button></div>
      <Msg msg={msg} />
    </div>
  );
}

function Featured({ initial, tools }) {
  const [list, setList] = useState(initial);
  const [q, setQ] = useState('');
  const { busy, msg, save } = useSave();
  const bySlug = Object.fromEntries(tools.map((t) => [t.slug, t]));
  const hits = q.trim() ? tools.filter((t) => t.status !== 'dead' && !list.includes(t.slug) && t.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6) : [];
  const move = (i, d) => setList((l) => { const n = [...l]; const j = i + d; if (j < 0 || j >= n.length) return l; [n[i], n[j]] = [n[j], n[i]]; return n; });
  return (
    <div className="adm-box">
      <h3>Featured tools on the home page</h3>
      <p>Hand-pick up to 6 tools for the “Hand-picked this week” row. Leave it empty to hide the row.</p>
      <ul className="ad-feat">
        {list.map((s, i) => (
          <li key={s}>
            {bySlug[s] && <ToolLogo tool={bySlug[s]} size={30} />}
            <strong>{bySlug[s]?.name ?? s}</strong>
            <span className="ad-feat-btns">
              <button className="btn ghost sm" onClick={() => move(i, -1)} aria-label="Move up" disabled={i === 0}>↑</button>
              <button className="btn ghost sm" onClick={() => move(i, 1)} aria-label="Move down" disabled={i === list.length - 1}>↓</button>
              <button className="btn ghost sm" onClick={() => setList((l) => l.filter((x) => x !== s))}>Remove</button>
            </span>
          </li>
        ))}
        {list.length === 0 && <li className="ad-faint">Nothing featured yet.</li>}
      </ul>
      {list.length < 6 && (
        <>
          <input className="ad-search" type="search" placeholder="Search a tool to add" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search a tool to feature" />
          {hits.length > 0 && <ul className="ad-hits">{hits.map((t) => <li key={t.slug}><button onClick={() => { setList((l) => [...l, t.slug]); setQ(''); }}>{t.name}<span>{t.verified ? 'Confirmed' : 'Not confirmed'}</span></button></li>)}</ul>}
        </>
      )}
      <div className="adm-actions"><button className="btn sm" disabled={busy} onClick={() => save('featured', list, 'Saved. The home page is updated.')}>Save featured tools</button></div>
      <Msg msg={msg} />
    </div>
  );
}

function Categories({ cats, base }) {
  const [v, setV] = useState(() => Object.fromEntries(cats.map((c) => [c.id, { label: c.label, line: c.line }])));
  const { busy, msg, save } = useSave();
  return (
    <div className="adm-box">
      <h3>Category names and descriptions</h3>
      <p>Rename a category or change the line under it. It updates the home page, the tools filter and tool pages.</p>
      <div className="ad-cats">
        {cats.map((c) => (
          <div key={c.id} className="ad-cat">
            <input aria-label={`${base[c.id].label} name`} value={v[c.id].label} onChange={(e) => setV({ ...v, [c.id]: { ...v[c.id], label: e.target.value } })} maxLength={40} />
            <input aria-label={`${base[c.id].label} description`} value={v[c.id].line} onChange={(e) => setV({ ...v, [c.id]: { ...v[c.id], line: e.target.value } })} maxLength={90} />
            <button className="btn ghost sm" onClick={() => setV({ ...v, [c.id]: { label: base[c.id].label, line: base[c.id].line } })}>Reset</button>
          </div>
        ))}
      </div>
      <div className="adm-actions"><button className="btn sm" disabled={busy} onClick={() => save('categories', v, 'Saved. The new names are live.')}>Save categories</button></div>
      <Msg msg={msg} />
    </div>
  );
}

export default function AdminSite({ settings, tools, cats, baseCats, ready }) {
  return (
    <div className="ad-stack">
      <header className="ad-title"><h2>Site</h2><p>Things visitors see on every page.</p></header>
      {!ready && <div className="adm-box oi-setup"><h3>One setup step</h3><p>Open Supabase, go to SQL Editor, paste <code>supabase/round2b2.sql</code> and press Run. Then refresh this page.</p></div>}
      <Banner initial={settings.banner} />
      <Featured initial={settings.featured} tools={tools} />
      <Categories cats={cats} base={Object.fromEntries(baseCats.map((c) => [c.id, c]))} />
    </div>
  );
}
