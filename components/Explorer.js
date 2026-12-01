'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { search } from '@/lib/search';
import { CATS, CAT, freePlan, paidFrom } from '@/lib/meta';
import Status from '@/components/Status';
import ToolLogo from '@/components/ToolLogo';
import { SaveButton } from '@/components/SaveButton';
import { useSaved } from '@/lib/useSaved';

export default function Explorer({ tools, initial = {} }) {
  const [q, setQ] = useState(initial.q ?? '');
  const [cat, setCat] = useState(initial.cat ?? 'all');
  const [onlyFree, setOnlyFree] = useState(!!initial.free);
  const [confirmed, setConfirmed] = useState(!!initial.ok);
  const [sort, setSort] = useState(initial.sort ?? 'match');
  const [picked, setPicked] = useState([]);
  const [showCompare, setShowCompare] = useState(false);
  const [copied, setCopied] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const { saved, toggle: toggleSaved } = useSaved();

  useEffect(() => { setFiltersOpen(window.matchMedia('(min-width: 900px)').matches); }, []);

  // Keep the address bar in sync so any view can be shared as a link.
  useEffect(() => {
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    if (cat !== 'all') p.set('cat', cat);
    if (onlyFree) p.set('free', '1');
    if (confirmed) p.set('ok', '1');
    if (sort !== 'match') p.set('sort', sort);
    const s = p.toString();
    window.history.replaceState(null, '', s ? `?${s}` : window.location.pathname);
  }, [q, cat, onlyFree, confirmed, sort]);

  const counts = useMemo(() => tools.reduce((a, t) => ((a[t.category] = (a[t.category] || 0) + 1), a), {}), [tools]);

  const results = useMemo(() => {
    let list = search(tools, q).filter(
      (t) => (cat === 'all' || t.category === cat) && !(onlyFree && t.has_free_plan !== true) && !(confirmed && !t.verified)
    );
    if (sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'verified') list = [...list].sort((a, b) => Number(b.verified) - Number(a.verified) || a.name.localeCompare(b.name));
    if (sort === 'category') list = [...list].sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
    if (sort === 'price') list = [...list].sort((a, b) => (a.min_paid_monthly ?? 1e9) - (b.min_paid_monthly ?? 1e9) || a.name.localeCompare(b.name));
    return list;
  }, [tools, q, cat, onlyFree, confirmed, sort]);

  const active = [q && `“${q}”`, cat !== 'all' && CAT[cat]?.label, onlyFree && 'Has a free plan', confirmed && 'Confirmed only'].filter(Boolean);
  const clearAll = () => { setQ(''); setCat('all'); setOnlyFree(false); setConfirmed(false); setSort('match'); };

  const compared = picked.map((id) => tools.find((t) => t.id === id)).filter(Boolean);
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 3 ? [...p, id] : p));
  const copy = async () => {
    const text = compared.map((t) => `- ${t.name}: ${t.signup_url}`).join('\n');
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  };

  return (
    <div className="ex">
      <aside className="side">
        <input className="field" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tools" aria-label="Search tools" />
        <details open={filtersOpen} onToggle={(e) => setFiltersOpen(e.currentTarget.open)}>
          <summary>Filters</summary>
          <div className="grp" role="radiogroup" aria-label="Category">
            <button className={cat === 'all' ? 'cat on' : 'cat'} onClick={() => setCat('all')}><span>All tools</span><em>{tools.length}</em></button>
            {CATS.map((c) => (
              <button key={c.id} className={cat === c.id ? 'cat on' : 'cat'} onClick={() => setCat(c.id)}><span>{c.label}</span><em>{counts[c.id] ?? 0}</em></button>
            ))}
          </div>
          <div className="grp">
            <label className="sw"><input type="checkbox" checked={onlyFree} onChange={(e) => setOnlyFree(e.target.checked)} />Has a free plan</label>
            <label className="sw"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />Confirmed by us only</label>
            <p className="hint">“Unchecked” means we haven’t read that tool’s plans yet. Plans are read from each tool’s official pricing page.</p>
          </div>
        </details>
      </aside>

      <section className="ex-main" aria-live="polite">
        <div className="ex-bar">
          <p><b>{results.length}</b> {results.length === 1 ? 'tool' : 'tools'}</p>
          <label>Sort
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="match">Best match</option>
              <option value="name">Name</option>
              <option value="price">Cheapest paid plan</option>
              <option value="verified">Confirmed first</option>
              <option value="category">Category</option>
            </select>
          </label>
        </div>
        {active.length > 0 && (
          <div className="active">
            {active.map((a) => <span key={a}>{a}</span>)}
            <button onClick={clearAll}>Clear all</button>
          </div>
        )}

        {results.length === 0 ? (
          <div className="none">
            <p>Nothing matches yet.</p>
            <p>{active.length ? 'Try removing a filter. Many tools haven’t had their plans read yet, so strict filters hide a lot.' : 'No tools have been added yet.'}</p>
            {active.length > 0 && <button className="btn" onClick={clearAll}>Clear all filters</button>}
          </div>
        ) : (
          <div className="tbl">
            <div className="tr th"><span></span><span>Tool</span><span>Category</span><span>Free plan</span><span>Paid from</span><span>Checked</span><span></span></div>
            <ul>
              {results.map((t) => (
                <li key={t.id} className={picked.includes(t.id) ? 'row sel' : 'row'}>
                  <label className="tick" title="Add to comparison">
                    <input type="checkbox" checked={picked.includes(t.id)} onChange={() => toggle(t.id)} disabled={!picked.includes(t.id) && picked.length >= 3} aria-label={`Compare ${t.name}`} />
                  </label>
                  <Link href={`/tools/${t.slug}`} className="tr">
                    <span className="nm"><ToolLogo tool={t} /><span className="nm-text"><strong>{t.name}</strong><small>{t.description}</small></span></span>
                    <span className="cl">{CAT[t.category]?.label}</span>
                    <Status s={freePlan(t)} />
                    <span className="cl">{paidFrom(t)}</span>
                    <span className={t.verified ? 'cl ok' : 'cl'}>{t.verified ? 'Confirmed' : 'Not yet'}</span>
                  </Link>
                  <SaveButton on={saved.includes(t.slug)} onToggle={() => toggleSaved(t.slug)} name={t.name} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {picked.length > 0 && (
        <div className="tray">
          <div className="tray-bar">
            <p>{compared.map((t) => t.name).join(', ')}</p>
            <div>
              <button className="btn sm" disabled={compared.length < 2} onClick={() => setShowCompare(!showCompare)}>{showCompare ? 'Hide table' : compared.length < 2 ? 'Pick one more' : 'Compare'}</button>
              <button className="btn ghost sm" onClick={copy}>{copied ? 'Copied' : 'Copy list'}</button>
              <button className="btn ghost sm" onClick={() => { setPicked([]); setShowCompare(false); }}>Clear</button>
            </div>
          </div>
          {showCompare && compared.length >= 2 && (
            <div className="cmp">
              <table>
                <thead><tr><th></th>{compared.map((t) => <th key={t.id}>{t.name}</th>)}</tr></thead>
                <tbody>
                  <tr><th>Free plan</th>{compared.map((t) => <td key={t.id}>{freePlan(t)[1]}</td>)}</tr>
                  <tr><th>Paid from</th>{compared.map((t) => <td key={t.id}>{paidFrom(t)}</td>)}</tr>
                  <tr><th>Plans</th>{compared.map((t) => <td key={t.id}>{t.plans?.length ? t.plans.map((p) => `${p.name}${p.is_free ? ' (free)' : p.price ? ` ${p.price}` : ''}`).join(', ') : 'Not read yet'}</td>)}</tr>
                  <tr><th>Checked by us</th>{compared.map((t) => <td key={t.id}>{t.verified ? 'Yes' : 'Not yet'}</td>)}</tr>
                  <tr><th>Official page</th>{compared.map((t) => <td key={t.id}><a href={t.signup_url} target="_blank" rel="noopener noreferrer">Open</a></td>)}</tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
