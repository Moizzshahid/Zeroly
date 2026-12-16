'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSaved } from '@/lib/useSaved';

const SEEN = 'zeroly:seen';
const ago = (iso) => {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.round(h / 24);
  return d < 30 ? `${d} day${d === 1 ? '' : 's'} ago` : 'Over a month ago';
};

// A bell for the tools you saved: plan changes and offers from the last 30 days.
export default function Notifications() {
  const { saved } = useSaved();
  const [items, setItems] = useState(null);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(0);
  const box = useRef(null);

  useEffect(() => {
    try { setSeen(Number(localStorage.getItem(SEEN)) || 0); } catch {}
  }, []);

  useEffect(() => {
    if (!saved.length) { setItems([]); return; }
    let live = true;
    fetch(`/api/notifications?slugs=${encodeURIComponent(saved.join(','))}`)
      .then((r) => r.json())
      .then((j) => live && setItems(j.items ?? []))
      .catch(() => live && setItems([]));
    return () => { live = false; };
  }, [saved.join(',')]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const list = items ?? [];
  const unread = list.filter((i) => new Date(i.at).getTime() > seen).length;
  const markRead = () => {
    const now = Date.now();
    setSeen(now);
    try { localStorage.setItem(SEEN, String(now)); } catch {}
  };

  return (
    <div className="bell" ref={box}>
      <button type="button" className="bell-btn" aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'} aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7Z" /><path d="M10 19.5a2 2 0 0 0 4 0" /></svg>
        {unread > 0 && <span className="bell-dot">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && (
        <div className="bell-panel" role="dialog" aria-label="Notifications">
          <div className="bell-head">
            <strong>Notifications</strong>
            {unread > 0 && <button type="button" className="linkbtn" onClick={markRead}>Mark all as read</button>}
          </div>
          {items === null ? (
            <p className="bell-empty">Loading…</p>
          ) : !saved.length ? (
            <p className="bell-empty">Save a tool with the bookmark icon and we’ll tell you here when its plan changes or it gets an offer.</p>
          ) : list.length === 0 ? (
            <p className="bell-empty">Nothing new in the last 30 days for the {saved.length} {saved.length === 1 ? 'tool' : 'tools'} you saved.</p>
          ) : (
            <ul>
              {list.map((i) => (
                <li key={i.id} className={new Date(i.at).getTime() > seen ? 'new' : undefined}>
                  <Link href={i.type === 'offer' ? '/offers' : `/tools/${i.slug}`} onClick={() => setOpen(false)}>
                    <span className="bell-kind">{i.type === 'offer' ? 'Offer' : 'Plan changed'}</span>
                    <strong>{i.name}</strong>
                    <span className="bell-text">{i.text}</span>
                    <time dateTime={i.at}>{ago(i.at)}</time>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/saved" className="bell-foot" onClick={() => setOpen(false)}>Manage saved tools</Link>
        </div>
      )}
    </div>
  );
}
