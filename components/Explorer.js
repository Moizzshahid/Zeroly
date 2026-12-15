'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { search } from '@/lib/search';
import { CATS, CAT, freePlan, paidFrom } from '@/lib/meta';
import Status from '@/components/Status';
import ToolLogo from '@/components/ToolLogo';
import { SaveButton } from '@/components/SaveButton';
import { useSaved } from '@/lib/useSaved';

const PAGE = 48;

export default function Explorer({ tools, initial = {} }) {
  const [q, setQ] = useState(initial.q ?? '');
  const [cat, setCat] = useState(initial.cat ?? 'all');
  const [onlyFree, setOnlyFree] = useState(!!initial.free);
  const [confirmed, setConfirmed] = useState(!!initial.ok);
  const [sort, setSort] = useState(initial.sort ?? 'match');
  const [show, setShow] = useState(PAGE);
  const [picked, setPicked] = useState([]);
  const [showCompare, setShowCompare] = useState(false);
  const [copied, setCopied] = useState(false);
  const { saved, toggle: toggleSaved } = useSaved();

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
    setShow(PAGE);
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

  const filtering = q || cat !== 'all' || onlyFree || confirmed;
  const clearAll = () => { setQ(''); setCat('all'); setOnlyFree(false); setConfirmed(false); setSort('match'); };

  const compared = picked.map((id) => tools.find((t) => t.id === id)).filter(Boolean);
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 3 ? [...p, id] : p));
  const copy = async () => {
    const text = compared.map((t) => `- ${t.name}: ${t.signup_url}`).join('\n');
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  };

  return (
    <div className="xp">
      <div className="xp-bar">
        <div className="xp-search">
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${tools.length} tools, like “image” or “database”`} aria-label="Search tools" autoComplete="off" />
        </div>
        <label className="xp-sort">
          <span>Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="match">Best match</option>
            <option value="name">Name</option>
            <option value="price">Cheapest paid plan</option>
            <option value="verified">Confirmed first</option>
            <option value="category">Category</option>
          </select>
        </label>
      </div>

      <div className="xp-chips" role="group" aria-label="Category">
        <button type="button" className="xp-chip" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>All<em>{tools.length}</em></button>
        {CATS.filter((c) => (counts[c.id] ?? 0) > 0 || c.id === cat).map((c) => (
          <button type="button" key={c.id} className="xp-chip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label}<em>{counts[c.id] ?? 0}</em></button>
        ))}
      </div>

      <div className="xp-toggles">
        <button type="button" className="xp-chip" aria-pressed={onlyFree} onClick={() => setOnlyFree(!onlyFree)}>Has a free plan</button>
        <button type="button" className="xp-chip" aria-pressed={confirmed} onClick={() => setConfirmed(!confirmed)}>Confirmed by us</button>
        <p className="xp-count" aria-live="polite"><b>{results.length}</b> {results.length === 1 ? 'tool' : 'tools'}{filtering && <> · <button type="button" className="linkbtn" onClick={clearAll}>Clear all</button></>}</p>
      </div>

      {results.length === 0 ? (
        <div className="none">
          <p>Nothing matches yet.</p>
          <p>{filtering ? 'Try removing a filter. Many tools haven’t been read yet, so strict filters hide a lot.' : 'No tools have been added yet.'}</p>
          {filtering && <button className="btn" onClick={clearAll}>Clear all filters</button>}
        </div>
      ) : (
        <>
          <ul className="xp-grid">
            {results.slice(0, show).map((t) => (
              <li key={t.id} className={picked.includes(t.id) ? 'xp-card sel' : 'xp-card'}>
                <div className="xp-top">
                  <ToolLogo tool={t} size={44} />
                  <div className="xp-id">
                    <Link href={`/tools/${t.slug}`} className="xp-link">{t.name}</Link>
                    <span>{CAT[t.category]?.label}</span>
                  </div>
                  <span className="xp-save"><SaveButton on={saved.includes(t.slug)} onToggle={() => toggleSaved(t.slug)} name={t.name} /></span>
                </div>
                <p className="xp-desc">{t.description}</p>
                <dl className="xp-meta">
                  <div><dt>Free plan</dt><dd><Status s={freePlan(t)} /></dd></div>
                  <div><dt>Paid from</dt><dd>{paidFrom(t)}</dd></div>
                </dl>
                <div className="xp-foot">
                  <span className={t.verified ? 'xp-ok' : 'xp-no'}>{t.verified ? 'Confirmed' : 'Not checked yet'}</span>
                  <label className="xp-cmp">
                    <input type="checkbox" checked={picked.includes(t.id)} onChange={() => toggle(t.id)} disabled={!picked.includes(t.id) && picked.length >= 3} />
                    Compare
                  </label>
                </div>
              </li>
            ))}
          </ul>
          {results.length > show && (
            <div className="xp-more"><button className="btn ghost" onClick={() => setShow((n) => n + PAGE)}>Show {Math.min(PAGE, results.length - show)} more</button></div>
          )}
        </>
      )}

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
