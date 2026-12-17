'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { post, ago } from '@/lib/adminPost';
import ToolLogo from '@/components/ToolLogo';

const FILTERS = [
  ['all', 'All'],
  ['confirmed', 'Confirmed'],
  ['unconfirmed', 'Not confirmed'],
  ['noplans', 'No plans yet'],
  ['archived', 'Archived'],
];
const planText = (rows) => rows.filter((p) => p.name.trim()).map((p) => [p.name.trim(), p.price.trim(), p.details.trim()].join(' | ').replace(/( \| )+$/, '')).join('\n');

function Editor({ tool, plans, cats, onDone }) {
  const router = useRouter();
  const [f, setF] = useState({ name: tool.name ?? '', description: tool.description ?? '', category: tool.category, signup_url: tool.signup_url ?? '', pricing_url: tool.pricing_url ?? '' });
  const [rows, setRows] = useState(plans.map((p) => ({ name: p.name ?? '', price: p.is_free ? 'Free' : [p.price, p.billing].filter(Boolean).join(' '), details: p.details ?? '' })));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const setRow = (i, k) => (e) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)));

  async function run(fn, ok) {
    setBusy(true); setMsg(null);
    const r = await fn();
    setBusy(false);
    if (!r.ok) return setMsg({ good: false, text: r.error });
    setMsg({ good: true, text: ok });
    router.refresh();
    return r;
  }
  const saveTool = () => run(() => post('/api/admin/toolmgr', { action: 'update', id: tool.id, fields: f }), 'Saved. It’s live on the site now.');
  const savePlans = () => {
    if (!rows.some((p) => p.name.trim())) return setMsg({ good: false, text: 'Add at least one plan first.' });
    return run(() => post('/api/admin/manual', { toolId: tool.id, planText: planText(rows) }), 'Plans saved and the totals were recalculated.');
  };
  const archive = () => run(() => post('/api/admin/toolmgr', { action: 'bulk', op: tool.status === 'dead' ? 'restore' : 'archive', ids: [tool.id] }), tool.status === 'dead' ? 'Restored.' : 'Archived. It’s hidden from the site.');
  const remove = async () => {
    if (!window.confirm(`Delete ${tool.name} for good, with its plans? This can’t be undone. Archiving is safer.`)) return;
    const r = await run(() => post('/api/admin/toolmgr', { action: 'delete', id: tool.id }), 'Deleted.');
    if (r?.ok) onDone();
  };

  return (
    <div className="ad-edit">
      <div className="ad-edit-grid">
        <label className="oi-f"><span>Name</span><input value={f.name} onChange={set('name')} maxLength={80} /></label>
        <label className="oi-f"><span>Category</span>
          <select value={f.category} onChange={set('category')}>{cats.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
        </label>
        <label className="oi-f"><span>Website</span><input value={f.signup_url} onChange={set('signup_url')} inputMode="url" /></label>
        <label className="oi-f"><span>Pricing page (optional)</span><input value={f.pricing_url} onChange={set('pricing_url')} inputMode="url" /></label>
      </div>
      <label className="oi-f"><span>Short description</span><textarea rows={2} value={f.description} onChange={set('description')} maxLength={300} /></label>
      <div className="adm-actions"><button className="btn sm" disabled={busy} onClick={saveTool}>Save details</button></div>

      <h4 className="ad-sub">Plans</h4>
      <p className="ad-faint">Changes you make here replace what was read from the official page. Check the pricing page first. Write the price the way the page does, for example “$20/mo”, or “Free”.</p>
      <div className="ad-plans">
        {rows.map((p, i) => (
          <div key={i} className="ad-plan">
            <input aria-label="Plan name" placeholder="Plan name" value={p.name} onChange={setRow(i, 'name')} />
            <input aria-label="Price" placeholder="Price, like $20/mo" value={p.price} onChange={setRow(i, 'price')} />
            <input aria-label="What it includes" placeholder="What it includes" value={p.details} onChange={setRow(i, 'details')} />
            <button className="btn ghost sm" aria-label="Remove plan" onClick={() => setRows((r) => r.filter((_, j) => j !== i))}>Remove</button>
          </div>
        ))}
      </div>
      <div className="adm-actions">
        <button className="btn ghost sm" onClick={() => setRows((r) => [...r, { name: '', price: '', details: '' }])}>Add a plan</button>
        <button className="btn sm" disabled={busy} onClick={savePlans}>Save plans</button>
      </div>

      {msg && <p className={msg.good ? 'adm-msg good' : 'adm-msg bad'} role="status">{msg.text}</p>}
      <div className="ad-danger">
        <Link href={`/tools/${tool.slug}`} target="_blank" className="oi-link">View on the site ↗</Link>
        <button className="btn ghost sm" disabled={busy} onClick={archive}>{tool.status === 'dead' ? 'Restore' : 'Archive'}</button>
        <button className="btn ghost sm" disabled={busy} onClick={remove}>Delete for good</button>
      </div>
    </div>
  );
}

export default function AdminTools({ tools, plans, cats }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const [sel, setSel] = useState([]);
  const [show, setShow] = useState(40);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const byTool = useMemo(() => plans.reduce((a, p) => ((a[p.tool_id] ||= []).push(p), a), {}), [plans]);
  const catLabel = useMemo(() => Object.fromEntries(cats.map((c) => [c.id, c.label])), [cats]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return tools.filter((t) => {
      const dead = t.status === 'dead';
      if (filter === 'archived') { if (!dead) return false; } else if (dead) return false;
      if (filter === 'confirmed' && !t.verified) return false;
      if (filter === 'unconfirmed' && t.verified) return false;
      if (filter === 'noplans' && (byTool[t.id]?.length ?? 0) > 0) return false;
      return !s || t.name.toLowerCase().includes(s) || t.slug.includes(s);
    });
  }, [tools, q, filter, byTool]);

  async function bulk(op) {
    setBusy(true); setMsg(null);
    const r = await post('/api/admin/toolmgr', { action: 'bulk', op, ids: sel });
    setBusy(false);
    if (!r.ok) return setMsg({ good: false, text: r.error });
    setMsg({ good: true, text: `${op === 'archive' ? 'Archived' : 'Restored'} ${sel.length} tool${sel.length === 1 ? '' : 's'}.` });
    setSel([]);
    router.refresh();
  }
  const toggle = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div className="ad-stack">
      <header className="ad-title"><h2>Tools</h2><p>Find any tool, fix its details or plans, or hide it from the site. Add new tools in <b>Review & fill</b>.</p></header>
      <div className="ad-bar">
        <input className="ad-search" type="search" placeholder={`Search ${tools.length} tools`} value={q} onChange={(e) => { setQ(e.target.value); setShow(40); }} aria-label="Search tools" />
        <div className="seg" role="group" aria-label="Filter">
          {FILTERS.map(([id, label]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => { setFilter(id); setShow(40); setSel([]); }}>{label}</button>)}
        </div>
      </div>

      {sel.length > 0 && (
        <div className="ad-selbar">
          <b>{sel.length} selected</b>
          {filter === 'archived'
            ? <button className="btn sm" disabled={busy} onClick={() => bulk('restore')}>Restore</button>
            : <button className="btn sm" disabled={busy} onClick={() => bulk('archive')}>Archive</button>}
          <button className="btn ghost sm" onClick={() => setSel([])}>Clear</button>
        </div>
      )}
      {msg && <p className={msg.good ? 'adm-msg good' : 'adm-msg bad'} role="status">{msg.text}</p>}

      <p className="ad-faint">{list.length} {list.length === 1 ? 'tool' : 'tools'}</p>
      <ul className="ad-tools">
        {list.slice(0, show).map((t) => (
          <li key={t.id} className={open === t.id ? 'open' : undefined}>
            <div className="ad-tool-row">
              <input type="checkbox" aria-label={`Select ${t.name}`} checked={sel.includes(t.id)} onChange={() => toggle(t.id)} />
              <ToolLogo tool={t} size={34} />
              <button className="ad-tool-name" onClick={() => setOpen(open === t.id ? null : t.id)} aria-expanded={open === t.id}>
                <strong>{t.name}</strong>
                <span>{catLabel[t.category] ?? t.category}</span>
              </button>
              <span className={t.verified ? 'ad-chip ok' : 'ad-chip'}>{t.verified ? 'Confirmed' : 'Not confirmed'}</span>
              <span className="ad-faint ad-hide-sm">{byTool[t.id]?.length ?? 0} plans{t.last_checked_at ? ` · checked ${ago(t.last_checked_at)}` : ''}</span>
              <button className="btn ghost sm" onClick={() => setOpen(open === t.id ? null : t.id)}>{open === t.id ? 'Close' : 'Edit'}</button>
            </div>
            {open === t.id && <Editor tool={t} plans={byTool[t.id] ?? []} cats={cats} onDone={() => setOpen(null)} />}
          </li>
        ))}
      </ul>
      {list.length > show && <div className="xp-more"><button className="btn ghost" onClick={() => setShow((n) => n + 40)}>Show 40 more</button></div>}
    </div>
  );
}
