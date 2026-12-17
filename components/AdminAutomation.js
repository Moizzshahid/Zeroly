'use client';

import { useState } from 'react';
import { post } from '@/lib/adminPost';
import { useRuns, RunChip, RunList } from '@/components/RunsStatus';

export default function AdminAutomation() {
  const { state, reload, running } = useRuns();
  const [offers, setOffers] = useState({ mode: 'both', batch: '25' });
  const [prices, setPrices] = useState({ batch: '40' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  async function run(workflow, extra) {
    setBusy(true); setMsg(null);
    const r = await post('/api/admin/automation', { action: 'run', workflow, ...extra });
    setBusy(false);
    if (!r.ok) return setMsg({ good: false, text: r.error });
    setMsg({ good: true, text: workflow === 'find-offers' ? 'Started. New offers will show up in your Inbox as drafts when it finishes.' : 'Started. Plans waiting for your review will appear in Review & fill.' });
    setTimeout(reload, 4000);
  }
  const latest = (k) => state?.[k]?.runs?.[0];

  return (
    <div className="ad-stack">
      <header className="ad-title"><h2>Automation</h2><p>One click starts the AI. It runs on GitHub, so you can close this page while it works.</p></header>

      {state && !state.connected && (
        <div className="adm-box oi-setup">
          <h3>Connect GitHub once (3 steps)</h3>
          <ol className="ad-steps">
            <li>On GitHub, open <b>Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token</b>. Choose the repository <code>{state.repo}</code> and set <b>Actions</b> to <b>Read and write</b>.</li>
            <li>Copy the token. In Vercel open your project, go to <b>Settings → Environment Variables</b>, add <code>GITHUB_TOKEN</code> with that value, then redeploy.</li>
            <li>Make sure the latest code is pushed to GitHub, then come back and refresh this page.</li>
          </ol>
        </div>
      )}

      {msg && <p className={msg.good ? 'adm-msg good' : 'adm-msg bad'} role="status">{msg.text}</p>}

      <div className="adm-box">
        <div className="ad-card-head"><h3>Check offers</h3><RunChip run={latest('find-offers')} /></div>
        <p>The AI reads each tool’s own pages and also searches the web with Gemini. Every offer it finds must be backed by a word-for-word quote on the tool’s official site, and it only ever saves a <b>draft</b> for you to approve.</p>
        <div className="ad-controls">
          <label className="oi-f"><span>Where to look</span>
            <select value={offers.mode} onChange={(e) => setOffers({ ...offers, mode: e.target.value })}>
              <option value="both">Tool pages and Google Search</option>
              <option value="pages">Only the tool’s own pages</option>
              <option value="search">Only Google Search</option>
            </select>
          </label>
          <label className="oi-f"><span>How many tools</span>
            <select value={offers.batch} onChange={(e) => setOffers({ ...offers, batch: e.target.value })}>
              <option value="25">25 tools (quick, about 10 minutes)</option>
              <option value="100">100 tools</option>
              <option value="all">All tools (can take an hour or more)</option>
            </select>
          </label>
          <button className="btn" disabled={busy || running} onClick={() => run('find-offers', offers)}>{running ? 'A check is running…' : 'Check offers now'}</button>
        </div>
        <RunList runs={state?.['find-offers']?.runs} />
        {state?.['find-offers']?.error && <p className="ad-faint">{state['find-offers'].error}</p>}
      </div>

      <div className="adm-box">
        <div className="ad-card-head"><h3>Check prices</h3><RunChip run={latest('check-tools')} /></div>
        <p>Re-reads the official pricing pages and refreshes API model prices. Anything that changed waits in <b>Review & fill</b> for your approval. This also runs by itself every night.</p>
        <div className="ad-controls">
          <label className="oi-f"><span>How many tools</span>
            <select value={prices.batch} onChange={(e) => setPrices({ batch: e.target.value })}>
              <option value="40">40 tools (the nightly size)</option>
              <option value="100">100 tools</option>
              <option value="all">As many as possible (up to 400)</option>
            </select>
          </label>
          <button className="btn" disabled={busy || running} onClick={() => run('check-tools', prices)}>Run price check now</button>
        </div>
        <RunList runs={state?.['check-tools']?.runs} />
        {state?.['check-tools']?.error && <p className="ad-faint">{state['check-tools'].error}</p>}
      </div>
    </div>
  );
}
