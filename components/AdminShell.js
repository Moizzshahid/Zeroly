'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { post, ago } from '@/lib/adminPost';
import { CATS } from '@/lib/meta';
import AdminPanel from '@/components/AdminPanel';
import OffersInbox from '@/components/OffersInbox';
import AdminTools from '@/components/AdminTools';
import AdminChanges from '@/components/AdminChanges';
import AdminAutomation from '@/components/AdminAutomation';
import AdminSite from '@/components/AdminSite';
import { useRuns, RunChip } from '@/components/RunsStatus';

const Icon = ({ d }) => <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
const SECTIONS = [
  { id: 'dashboard', label: 'Dashboard', icon: <><rect x="3.5" y="3.5" width="7" height="8" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="5" rx="1.5" /><rect x="13.5" y="11.5" width="7" height="9" rx="1.5" /><rect x="3.5" y="14.5" width="7" height="6" rx="1.5" /></> },
  { id: 'inbox', label: 'Inbox', icon: <><path d="M4 13.5 6.5 5h11L20 13.5" /><path d="M4 13.5V19h16v-5.5h-5l-1 2h-4l-1-2H4Z" /></> },
  { id: 'review', label: 'Review & fill', icon: <><path d="m5 12.5 4.5 4.5L19 7.5" /></> },
  { id: 'tools', label: 'Tools', icon: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></> },
  { id: 'offers', label: 'Offers', icon: <><path d="M20 12.5 12.5 20a2 2 0 0 1-2.8 0L3 13.3V4h9.3L20 11.7a1 1 0 0 1 0 .8Z" /><circle cx="8" cy="8" r="1.3" /></> },
  { id: 'changes', label: 'Changes', icon: <><path d="M4 12a8 8 0 0 1 14-5.3L20 9" /><path d="M20 4v5h-5" /><path d="M20 12a8 8 0 0 1-14 5.3L4 15" /><path d="M4 20v-5h5" /></> },
  { id: 'automation', label: 'Automation', icon: <><path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" /></> },
  { id: 'site', label: 'Site', icon: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></> },
  { id: 'activity', label: 'Activity', icon: <><path d="M3 12h4l2.5-7 5 14L17 12h4" /></> },
];

function Stat({ n, label, hint, go, to, warn }) {
  return (
    <button className={warn && n > 0 ? 'ad-stat warn' : 'ad-stat'} onClick={() => go(to)}>
      <b>{n}</b><span>{label}</span>{hint && <small>{hint}</small>}
    </button>
  );
}

function Dashboard({ d, go }) {
  const { state } = useRuns();
  const liveCount = d.tools.filter((t) => t.status !== 'dead').length;
  const pct = liveCount ? Math.round((d.confirmed / liveCount) * 100) : 0;
  const s = (n, one, many) => (n === 1 ? one : many);
  const todo = [
    [d.suggestions.length, s(d.suggestions.length, 'plan change is waiting for your approval', 'plan changes are waiting for your approval'), 'review', 'Review'],
    [d.inbox.pending.length, s(d.inbox.pending.length, 'offer drafted by the AI', 'offers drafted by the AI'), 'inbox', 'Open inbox'],
    [d.inbox.suggestions.length, s(d.inbox.suggestions.length, 'suggestion from a visitor', 'suggestions from visitors'), 'inbox', 'Open inbox'],
    [d.reports.length, s(d.reports.length, 'report of wrong information', 'reports of wrong information'), 'review', 'Review'],
    [d.junk, s(d.junk, 'change that isn’t real', 'changes that aren’t real'), 'changes', 'Clean up'],
  ].filter(([n]) => n > 0);
  return (
    <div className="ad-stack">
      <header className="ad-title"><h2>Dashboard</h2><p>{liveCount} tools, {pct}% confirmed against the official pages.</p></header>
      {(!d.ready.offers || !d.ready.settings) && (
        <div className="adm-box oi-setup"><h3>Finish setup</h3><p>Open Supabase, go to SQL Editor, and run {!d.ready.offers && <code>supabase/round2b.sql</code>}{!d.ready.offers && !d.ready.settings && ' and '}{!d.ready.settings && <code>supabase/round2b2.sql</code>}. Then refresh this page.</p></div>
      )}
      <div className="ad-stats">
        <Stat n={liveCount} label="Tools listed" go={go} to="tools" />
        <Stat n={d.confirmed} label="Confirmed" hint={`${pct}% of all tools`} go={go} to="tools" />
        <Stat n={d.suggestions.length} label="Waiting for review" go={go} to="review" warn />
        <Stat n={d.inbox.pending.length} label="Offers to approve" go={go} to="inbox" warn />
        <Stat n={d.inbox.suggestions.length} label="Visitor suggestions" go={go} to="inbox" warn />
        <Stat n={d.inbox.live.length} label="Offers live" go={go} to="offers" />
      </div>
      <div className="ad-two">
        <div className="adm-box">
          <h3>Needs your attention</h3>
          {todo.length === 0 ? <p className="ad-faint">All clear. Nothing is waiting for you.</p> : (
            <ul className="ad-todo">{todo.map(([n, text, to, cta]) => <li key={text}><span><b>{n}</b> {text}</span><button className="btn ghost sm" onClick={() => go(to)}>{cta}</button></li>)}</ul>
          )}
        </div>
        <div className="adm-box">
          <h3>Automatic checks</h3>
          <ul className="ad-todo">
            <li><span>Price check <RunChip run={state?.['check-tools']?.runs?.[0]} /></span><span className="ad-faint">{state?.['check-tools']?.runs?.[0] ? ago(state['check-tools'].runs[0].at) : ''}</span></li>
            <li><span>Offers check <RunChip run={state?.['find-offers']?.runs?.[0]} /></span><span className="ad-faint">{state?.['find-offers']?.runs?.[0] ? ago(state['find-offers'].runs[0].at) : ''}</span></li>
          </ul>
          <button className="btn sm" onClick={() => go('automation')}>Run a check now</button>
        </div>
      </div>
      <div className="adm-box">
        <h3>Recent activity</h3>
        {d.log.length === 0 ? <p className="ad-faint">Nothing yet. Your changes will be listed here.</p> : (
          <ul className="ad-todo">{d.log.slice(0, 5).map((l) => <li key={l.id}><span>{l.action} <span className="ad-faint">{l.detail}</span></span><span className="ad-faint">{ago(l.created_at)}</span></li>)}</ul>
        )}
      </div>
    </div>
  );
}

function Activity({ log, ready }) {
  return (
    <div className="ad-stack">
      <header className="ad-title"><h2>Activity</h2><p>The last things you changed in the admin.</p></header>
      {!ready && <div className="adm-box oi-setup"><h3>One setup step</h3><p>Run <code>supabase/round2b2.sql</code> in the Supabase SQL Editor to start keeping this log.</p></div>}
      <div className="adm-box">
        {log.length === 0 ? <p className="ad-faint">No activity recorded yet.</p> : (
          <ul className="ad-log">{log.map((l) => <li key={l.id}><time dateTime={l.created_at}>{new Date(l.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time><b>{l.action}</b><span>{l.detail}</span></li>)}</ul>
        )}
      </div>
    </div>
  );
}

export default function AdminShell({ data: d }) {
  const router = useRouter();
  const [section, setSection] = useState('dashboard');
  useEffect(() => {
    const read = () => { const h = window.location.hash.slice(1); if (SECTIONS.some((s) => s.id === h)) setSection(h); };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const go = (id) => { setSection(id); window.history.replaceState(null, '', `#${id}`); window.scrollTo({ top: 0 }); };
  const logout = async () => { await post('/api/admin/logout', {}); router.refresh(); };
  const badge = { inbox: d.inbox.pending.length + d.inbox.suggestions.length, review: d.suggestions.length + d.reports.length, changes: d.junk };

  return (
    <div className="ad">
      <aside className="ad-side">
        <p className="ad-brand">Admin</p>
        <nav aria-label="Admin sections">
          {SECTIONS.map((s) => (
            <button key={s.id} className={section === s.id ? 'on' : undefined} aria-current={section === s.id ? 'page' : undefined} onClick={() => go(s.id)}>
              <Icon d={s.icon} /><span>{s.label}</span>{badge[s.id] > 0 && <em>{badge[s.id]}</em>}
            </button>
          ))}
        </nav>
        <div className="ad-side-foot">
          <Link href="/" target="_blank">View the site ↗</Link>
          <button onClick={logout}>Log out</button>
        </div>
      </aside>

      <div className="ad-main">
        {section === 'dashboard' && <Dashboard d={d} go={go} />}
        {section === 'inbox' && (
          <div className="ad-stack">
            <header className="ad-title"><h2>Inbox</h2><p>Everything that needs a yes or a no from you.</p></header>
            <OffersInbox {...d.inbox} part="inbox" />
            {d.inbox.pending.length === 0 && d.inbox.suggestions.length === 0 && d.inbox.ready && <div className="adm-box"><p className="ad-faint">Inbox zero. Nothing is waiting for you here.</p></div>}
            {(d.suggestions.length > 0 || d.reports.length > 0) && (
              <div className="adm-box ad-cta">
                <div><h3>{d.suggestions.length} plan changes and {d.reports.length} reports are waiting</h3><p>They live in Review & fill, with the guided mode.</p></div>
                <button className="btn" onClick={() => go('review')}>Open Review & fill</button>
              </div>
            )}
          </div>
        )}
        {section === 'review' && <AdminPanel embedded tools={d.tools} suggestions={d.suggestions} allPlans={d.plans} modelInfo={d.modelInfo} reports={d.reports} />}
        {section === 'tools' && <AdminTools tools={d.tools} plans={d.plans} cats={d.cats} />}
        {section === 'offers' && (
          <div className="ad-stack">
            <header className="ad-title"><h2>Offers</h2><p>Add offers by hand or from a link, and manage the ones that are live.</p></header>
            <div className="adm-box ad-cta"><div><h3>Want the AI to look for offers itself?</h3><p>One click, no links or screenshots needed.</p></div><button className="btn" onClick={() => go('automation')}>Check offers</button></div>
            <OffersInbox {...d.inbox} part="offers" />
          </div>
        )}
        {section === 'changes' && <AdminChanges changes={d.changes} />}
        {section === 'automation' && <AdminAutomation />}
        {section === 'site' && <AdminSite settings={d.settings} tools={d.tools} cats={d.cats} baseCats={CATS} ready={d.ready.settings} />}
        {section === 'activity' && <Activity log={d.log} ready={d.ready.log} />}
      </div>
    </div>
  );
}
