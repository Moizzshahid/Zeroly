'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import ToolLogo from '@/components/ToolLogo';
import { search } from '@/lib/search';
import { money } from '@/lib/meta';

const GOALS = [
  { name: 'A web app with a backend', slots: [
    ['Hosting', ['vercel', 'netlify', 'cloudflare-pages']],
    ['Database', ['supabase', 'neon', 'turso']],
    ['Sign-in', ['clerk', 'appwrite', 'firebase']],
    ['AI model', ['google-ai-studio', 'groq', 'openrouter']],
  ] },
  { name: 'A paid SaaS product', slots: [
    ['Payments', ['stripe', 'lemon-squeezy', 'polar', 'paddle']],
    ['Sign-in', ['clerk', 'auth0', 'better-auth', 'kinde']],
    ['Hosting', ['vercel', 'railway', 'netlify']],
    ['Database', ['supabase', 'neon', 'turso']],
    ['Email', ['resend', 'brevo', 'mailerlite']],
  ] },
  { name: 'An AI chatbot', slots: [
    ['Model API', ['google-ai-studio', 'groq', 'openrouter', 'cerebras']],
    ['Memory', ['chroma', 'qdrant-cloud', 'pinecone']],
    ['Hosting', ['vercel', 'render', 'hugging-face-spaces']],
  ] },
  { name: 'A voice assistant', slots: [
    ['Hearing', ['openai-whisper', 'deepgram', 'assemblyai']],
    ['Thinking', ['groq', 'google-ai-studio', 'mistral']],
    ['Speaking', ['elevenlabs', 'kokoro-tts', 'google-cloud-tts']],
    ['Phone calls', ['vapi']],
  ] },
  { name: 'Image and video content', slots: [
    ['Images', ['ideogram', 'leonardo-ai', 'krea', 'bing-image-creator']],
    ['Video', ['runway', 'pika', 'kling-ai', 'dreamina']],
    ['Voiceover', ['elevenlabs', 'murf']],
    ['Editing', ['capcut', 'clipchamp', 'canva']],
  ] },
  { name: 'AI on my own computer', slots: [
    ['Chat models', ['ollama', 'lm-studio', 'jan', 'gpt4all']],
    ['Engine', ['llama-cpp']],
    ['Images', ['comfyui']],
    ['Speech', ['faster-whisper', 'kokoro-tts']],
  ] },
  { name: 'An AI agent or automation', slots: [
    ['Workflow tool', ['n8n', 'activepieces', 'dify', 'flowise']],
    ['Model', ['groq', 'google-ai-studio', 'openrouter']],
    ['Web access', ['tavily', 'exa', 'firecrawl', 'apify']],
    ['Hosting', ['render', 'vercel', 'modal']],
  ] },
  { name: 'Coding faster with AI', slots: [
    ['Editor', ['cursor', 'windsurf', 'trae', 'zed']],
    ['Terminal agent', ['gemini-cli', 'opencode', 'aider', 'cline']],
    ['App builder', ['bolt-new', 'lovable', 'v0', 'replit']],
  ] },
];

// The plans we can choose between for one tool. Price is per month in US dollars (null = not listed).
const encode = (obj) => btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const decode = (s) => {
  try { return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))); } catch { return null; }
};

function planOptions(plans) {
  if (!plans?.length) return [{ key: '_free', label: 'Free tier (plan details not read yet)', price: 0, confirmed: false }];
  return plans.map((p) => ({
    key: p.name,
    label: p.is_free ? `${p.name} (free)` : `${p.name}${p.price ? `, ${p.price}` : ''}`,
    price: p.is_free ? 0 : p.price_monthly != null ? Number(p.price_monthly) : null,
    confirmed: true,
  }));
}

const defaultPlan = (opts) => opts.find((o) => o.price === 0) ?? [...opts].sort((a, b) => (a.price ?? 1e9) - (b.price ?? 1e9))[0];

export default function StackBuilder({ tools, plans = {} }) {
  const bySlug = useMemo(() => Object.fromEntries(tools.map((t) => [t.slug, t])), [tools]);
  const [g, setG] = useState(0);
  const [picks, setPicks] = useState({});
  const [chosenPlan, setChosenPlan] = useState({});
  const [extras, setExtras] = useState([]);
  const [budget, setBudget] = useState('');
  const [q, setQ] = useState('');
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  // Open a stack someone shared with you.
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get('s');
    const d = raw ? decode(raw) : null;
    if (!d || typeof d !== 'object') return;
    const strings = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => typeof v === 'string' && k.length < 80 && v.length < 80).slice(0, 40));
    if (Number.isInteger(d.g) && d.g >= 0 && d.g < GOALS.length) setG(d.g);
    setPicks(strings(d.picks));
    setChosenPlan(strings(d.plans));
    if (Array.isArray(d.extras)) setExtras(d.extras.filter((x) => typeof x === 'string' && x.length < 80).slice(0, 10));
    if (typeof d.budget === 'string' && d.budget.length < 10) setBudget(d.budget);
  }, []);

  const goal = GOALS[g];
  const slots = goal.slots
    .map(([label, slugs]) => {
      const options = slugs.map((s) => bySlug[s]).filter(Boolean);
      const wanted = bySlug[picks[`${g}:${label}`]];
      return { label, options, chosen: wanted && options.includes(wanted) ? wanted : options[0] };
    })
    .filter((s) => s.options.length);

  const lines = [
    ...slots.map((s) => ({ label: s.label, tool: s.chosen, extra: false })),
    ...extras.map((slug) => bySlug[slug]).filter(Boolean).map((tool) => ({ label: 'Extra', tool, extra: true })),
  ].map((l) => {
    const opts = planOptions(plans[l.tool.slug]);
    const sel = opts.find((o) => o.key === chosenPlan[l.tool.slug]) ?? defaultPlan(opts);
    return { ...l, opts, sel };
  });

  const total = lines.reduce((sum, l) => sum + (l.sel.price ?? 0), 0);
  const unpriced = lines.filter((l) => l.sel.price == null).length;
  const unconfirmed = lines.filter((l) => !l.sel.confirmed).length;
  const cap = parseFloat(budget);
  const hasCap = Number.isFinite(cap) && cap >= 0;
  const ratio = hasCap ? (cap === 0 ? (total > 0 ? 2 : 0) : total / cap) : 0;

  const results = q.trim() ? search(tools, q).filter((t) => !lines.some((l) => l.tool.slug === t.slug)).slice(0, 5) : [];

  const copyLink = async () => {
    const url = `${window.location.origin}/?s=${encode({ g, picks, plans: chosenPlan, extras, budget })}#stack`;
    try { await navigator.clipboard.writeText(url); setLinkCopied(true); setTimeout(() => setLinkCopied(false), 1800); } catch {}
  };

  const makeFree = () => {
    const next = {};
    for (const l of lines) { const free = l.opts.find((o) => o.price === 0); if (free) next[l.tool.slug] = free.key; }
    setChosenPlan((p) => ({ ...p, ...next }));
  };

  const copy = async () => {
    const text =
      `My stack: ${goal.name}\n` +
      lines.map((l) => `- ${l.label}: ${l.tool.name}, ${l.sel.label}${l.sel.price == null ? ' (price not listed)' : ` (${money(l.sel.price)}/mo)`}`).join('\n') +
      `\nTotal: ${money(total)}/month${unpriced ? ' plus items without a listed price' : ''}`;
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  };

  return (
    <div className="stack">
      <div className="goals" role="tablist" aria-label="What are you building?">
        {GOALS.map((x, n) => (
          <button key={x.name} role="tab" aria-selected={n === g} onClick={() => { setG(n); setExtras([]); }}>{x.name}</button>
        ))}
      </div>

      <div className="slots">
        {slots.map((s) => (
          <fieldset key={s.label}>
            <legend>{s.label}</legend>
            <div className="opts">
              {s.options.map((t) => (
                <label key={t.slug} className={t.slug === s.chosen.slug ? 'on' : ''}>
                  <input type="radio" name={`${g}-${s.label}`} checked={t.slug === s.chosen.slug} onChange={() => setPicks((p) => ({ ...p, [`${g}:${s.label}`]: t.slug }))} />
                  {t.name}
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        <div className="extra">
          <label htmlFor="extra-q">Add any other tool</label>
          <input id="extra-q" className="field" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search all tools" autoComplete="off" />
          {results.length > 0 && (
            <ul className="extra-res">
              {results.map((t) => (
                <li key={t.slug}><button type="button" onClick={() => { setExtras((e) => [...e, t.slug]); setQ(''); }}><ToolLogo tool={t} size={26} />{t.name}<span>Add</span></button></li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <aside className="summary" aria-label="Your stack and budget">
        <h3>Your stack</h3>
        <ul>
          {lines.map((l) => (
            <li key={l.tool.slug}>
              <div className="sum-top">
                <span className="sum-name"><ToolLogo tool={l.tool} size={30} /><span><small>{l.label}</small><Link href={`/tools/${l.tool.slug}`}>{l.tool.name}</Link></span></span>
                <b>{l.sel.price == null ? 'n/a' : money(l.sel.price)}</b>
              </div>
              <label className="sr" htmlFor={`plan-${l.tool.slug}`}>Plan for {l.tool.name}</label>
              <select id={`plan-${l.tool.slug}`} className="plan-sel" value={l.sel.key} onChange={(e) => setChosenPlan((p) => ({ ...p, [l.tool.slug]: e.target.value }))}>
                {l.opts.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
              </select>
              {l.extra && <button className="rm" onClick={() => setExtras((e) => e.filter((s) => s !== l.tool.slug))}>Remove</button>}
            </li>
          ))}
        </ul>

        <div className="sum-total"><span>Per month</span><b>{money(total)}{unpriced ? '+' : ''}</b></div>
        <div className="budget">
          <label htmlFor="budget">My monthly budget ($)</label>
          <input id="budget" className="field" type="number" min="0" inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Optional, like 20" />
          {hasCap && (
            <>
              <div className="bar" aria-hidden="true"><span className={ratio > 1 ? 'over' : ''} style={{ width: `${Math.min(ratio, 1) * 100}%` }}></span></div>
              <p className={ratio > 1 ? 'bad' : 'good'} role="status">{ratio > 1 ? `Over budget by ${money(+(total - cap).toFixed(2))}` : `Within budget, ${money(+(cap - total).toFixed(2))} to spare`}</p>
            </>
          )}
        </div>
        <p className="sum-note">
          {unconfirmed > 0 && `${unconfirmed} of these tools haven’t had their plans read yet, so their $0 is not confirmed. `}
          {unpriced > 0 && `${unpriced} plan${unpriced > 1 ? 's have' : ' has'} no listed price and ${unpriced > 1 ? 'are' : 'is'} not in the total. `}
          Prices are per month in US dollars.
        </p>
        <div className="sum-actions">
          <button className="btn ghost sm" onClick={makeFree}>Switch to free plans</button>
          <button className="btn ghost sm" onClick={copyLink}>{linkCopied ? 'Link copied' : 'Copy share link'}</button>
          <button className="btn sm" onClick={copy}>{copied ? 'Copied' : 'Copy this list'}</button>
        </div>
      </aside>
    </div>
  );
}
