'use client';

import { useMemo, useState } from 'react';

const prettyProvider = (p) => p.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
const shortName = (m) => m.name.replace(/^[^:]{1,40}:\s*/, '');
const price = (n) => (n == null ? 'varies' : n === 0 ? 'Free' : n >= 0.1 ? `$${n.toFixed(2)}` : `$${+n.toFixed(4)}`);
const cost = (n) => (n == null ? '' : n === 0 ? 'Free' : n >= 100 ? `$${Math.round(n).toLocaleString('en-US')}` : n >= 1 ? `$${n.toFixed(2)}` : `$${+n.toFixed(3)}`);
const ctx = (n) => (n == null ? '' : n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : `${Math.round(n / 1000)}K`);
const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const PRESETS = [
  { label: 'Side project', i: '1', o: '0.3' },
  { label: 'Small app', i: '20', o: '5' },
  { label: 'Busy product', i: '200', o: '50' },
];

export default function ModelExplorer({ models, changes, updated }) {
  const [q, setQ] = useState('');
  const [provider, setProvider] = useState('all');
  const [onlyFree, setOnlyFree] = useState(false);
  const [vision, setVision] = useState(false);
  const [sort, setSort] = useState('new');
  const [inTok, setInTok] = useState('');
  const [outTok, setOutTok] = useState('');
  const [show, setShow] = useState(100);

  const inM = Math.max(0, parseFloat(inTok) || 0);
  const outM = Math.max(0, parseFloat(outTok) || 0);
  const calcOn = inM > 0 || outM > 0;
  const est = (m) => (m.input_per_m == null || m.output_per_m == null ? null : m.input_per_m * inM + m.output_per_m * outM);

  const providers = useMemo(() => {
    const counts = {};
    for (const m of models) counts[m.provider] = (counts[m.provider] || 0) + 1;
    return Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [models]);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    let list = models.filter(
      (m) =>
        (provider === 'all' || m.provider === provider) &&
        (!onlyFree || m.is_free) &&
        (!vision || m.input_modalities?.includes('image')) &&
        (!term || `${m.name} ${m.id}`.toLowerCase().includes(term))
    );
    const nulls = (get, dir) => (a, b) => {
      const x = get(a), y = get(b);
      if (x == null && y == null) return 0;
      if (x == null) return 1;
      if (y == null) return -1;
      return dir * (x - y);
    };
    const by = sort === 'cost' && !calcOn ? 'new' : sort;
    if (by === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (by === 'new') list = [...list].sort(nulls((m) => (m.released_at ? Date.parse(m.released_at) : null), -1));
    if (by === 'input') list = [...list].sort(nulls((m) => m.input_per_m, 1));
    if (by === 'output') list = [...list].sort(nulls((m) => m.output_per_m, 1));
    if (by === 'context') list = [...list].sort(nulls((m) => m.context_length, -1));
    if (by === 'cost') list = [...list].sort(nulls(est, 1));
    return list;
  }, [models, q, provider, onlyFree, vision, sort, inM, outM, calcOn]);

  const cheapestPaid = calcOn ? results.filter((m) => !m.is_free && est(m) > 0).sort((a, b) => est(a) - est(b))[0] : null;
  const freeCount = results.filter((m) => m.is_free).length;

  const setCalc = (i, o) => { setInTok(i); setOutTok(o); setSort('cost'); };
  const typeCalc = (setter) => (e) => { setter(e.target.value); setSort((s) => (s === 'new' ? 'cost' : s)); };
  const reset = () => { setQ(''); setProvider('all'); setOnlyFree(false); setVision(false); setShow(100); };
  const filtering = q || provider !== 'all' || onlyFree || vision;

  if (models.length === 0) {
    return (
      <div className="none">
        <p>No prices yet.</p>
        <p>They appear after the first daily update.</p>
      </div>
    );
  }

  const paid = models.filter((m) => !m.is_free && m.input_per_m > 0);
  const cheapest = paid.reduce((a, m) => (!a || m.input_per_m < a.input_per_m ? m : a), null);
  const biggest = models.reduce((a, m) => ((m.context_length ?? 0) > (a?.context_length ?? 0) ? m : a), null);
  const freeAll = models.filter((m) => m.is_free).length;

  return (
    <div className="mx">
      <dl className="mstats">
        <div><dt>Cheapest paid input</dt><dd>{cheapest ? price(cheapest.input_per_m) : 'None'}<small>{cheapest ? `per 1M tokens, ${shortName(cheapest)}` : ''}</small></dd></div>
        <div><dt>Free models</dt><dd>{freeAll}<small>of {models.length} listed</small></dd></div>
        <div><dt>Longest context</dt><dd>{biggest?.context_length ? ctx(biggest.context_length) : 'None'}<small>{biggest?.context_length ? `${shortName(biggest)}, tokens in one go` : ''}</small></dd></div>
      </dl>
      <section className="calc" aria-label="Cost calculator">
        <div className="calc-head">
          <h2>What will it cost me?</h2>
          <p>Enter how many tokens you use in a month, in millions. The table adds an estimate for every model.</p>
        </div>
        <div className="calc-row">
          <label>Input tokens, millions per month
            <input className="field" type="number" min="0" step="any" inputMode="decimal" value={inTok} onChange={typeCalc(setInTok)} placeholder="like 5" />
          </label>
          <label>Output tokens, millions per month
            <input className="field" type="number" min="0" step="any" inputMode="decimal" value={outTok} onChange={typeCalc(setOutTok)} placeholder="like 1" />
          </label>
          <div className="calc-presets">
            {PRESETS.map((p) => <button key={p.label} type="button" className="chip" onClick={() => setCalc(p.i, p.o)}>{p.label}</button>)}
            {calcOn && <button type="button" className="chip" onClick={() => setCalc('', '')}>Clear</button>}
          </div>
        </div>
        {calcOn && (
          <p className="calc-out" role="status">
            {cheapestPaid ? <>Cheapest paid model for this: <b>{shortName(cheapestPaid)}</b>, about <b>{cost(est(cheapestPaid))}</b> a month. </> : null}
            {freeCount > 0 ? `${freeCount} free ${freeCount === 1 ? 'model matches' : 'models match'} your filters.` : ''}
          </p>
        )}
      </section>

      <div className="mx-filters">
        <input className="field" type="search" value={q} onChange={(e) => { setQ(e.target.value); setShow(100); }} placeholder="Search models, like “claude” or “llama”" aria-label="Search models" />
        <select className="field" value={provider} onChange={(e) => { setProvider(e.target.value); setShow(100); }} aria-label="Provider">
          <option value="all">All providers ({providers.length})</option>
          {providers.map(([p, n]) => <option key={p} value={p}>{prettyProvider(p)} ({n})</option>)}
        </select>
        <label className="sw"><input type="checkbox" checked={onlyFree} onChange={(e) => setOnlyFree(e.target.checked)} />Free only</label>
        <label className="sw"><input type="checkbox" checked={vision} onChange={(e) => setVision(e.target.checked)} />Accepts images</label>
      </div>

      <div className="ex-bar">
        <p><b>{results.length}</b> {results.length === 1 ? 'model' : 'models'}{filtering && <> <button className="linkbtn" onClick={reset}>Clear filters</button></>}</p>
        <label>Sort
          <select value={sort === 'cost' && !calcOn ? 'new' : sort} onChange={(e) => setSort(e.target.value)}>
            <option value="new">Newest</option>
            {calcOn && <option value="cost">Estimated cost</option>}
            <option value="input">Input price</option>
            <option value="output">Output price</option>
            <option value="context">Context size</option>
            <option value="name">Name</option>
          </select>
        </label>
      </div>

      <div className={calcOn ? 'mtbl calc-on' : 'mtbl'} role="table" aria-label="Model prices">
        <div className="mrow mhead" role="row">
          <span role="columnheader">Model</span>
          <span role="columnheader">Provider</span>
          <span role="columnheader">Context</span>
          <span role="columnheader">Input per 1M</span>
          <span role="columnheader">Output per 1M</span>
          {calcOn && <span role="columnheader">Per month</span>}
        </div>
        {results.slice(0, show).map((m) => (
          <div className="mrow" role="row" key={m.id}>
            <span className="mname" role="cell">
              <a href={`https://openrouter.ai/${m.id}`} target="_blank" rel="noopener noreferrer">{shortName(m)}</a>
              <small>{m.id}</small>
            </span>
            <span className="mprov" data-label="Provider" role="cell">{prettyProvider(m.provider)}</span>
            <span className="mctx" data-label="Context" role="cell">{ctx(m.context_length)}</span>
            <span className={m.is_free ? 'mp free' : 'mp'} data-label="Input per 1M" role="cell">{price(m.input_per_m)}</span>
            <span className={m.is_free ? 'mp free' : 'mp'} data-label="Output per 1M" role="cell">{price(m.output_per_m)}</span>
            {calcOn && <span className={est(m) === 0 ? 'mp free' : 'mp strong'} data-label="Per month" role="cell">{est(m) == null ? 'varies' : cost(est(m))}</span>}
          </div>
        ))}
        {results.length === 0 && <p className="none">No models match. Try removing a filter.</p>}
      </div>
      {results.length > show && <button className="btn ghost more" onClick={() => setShow((s) => s + 100)}>Show 100 more</button>}

      {changes.length > 0 && (
        <details className="mchanges">
          <summary>Recent price changes ({changes.length})</summary>
          <ul>
            {changes.map((c, i) => {
              const parts = [];
              if (c.old_input !== c.new_input) parts.push(`input went from ${price(c.old_input == null ? null : Number(c.old_input))} to ${price(c.new_input == null ? null : Number(c.new_input))}`);
              if (c.old_output !== c.new_output) parts.push(`output went from ${price(c.old_output == null ? null : Number(c.old_output))} to ${price(c.new_output == null ? null : Number(c.new_output))}`);
              return <li key={i}><b>{c.llm_models?.name ? shortName({ name: c.llm_models.name }) : c.model_id}</b> {parts.join(', ')}. <time dateTime={c.changed_at}>{day(c.changed_at)}</time></li>;
            })}
          </ul>
        </details>
      )}

      <p className="mx-note">
        These are OpenRouter’s listed prices{updated ? `, last updated ${day(updated)}` : ''}. Going straight to a provider can cost a little more or less. Free models usually have daily limits, so check OpenRouter before you build on one.
      </p>
    </div>
  );
}
