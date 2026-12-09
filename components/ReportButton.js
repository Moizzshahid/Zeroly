'use client';

import { useState } from 'react';

export default function ReportButton({ slug, name }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [trap, setTrap] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);

  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch('/api/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, message: text, website: trap }) });
      const json = await res.json().catch(() => ({}));
      if (res.ok) { setNote({ kind: 'good', text: 'Thanks. We’ll take a look.' }); setText(''); setOpen(false); }
      else setNote({ kind: 'bad', text: json.error || 'Something went wrong. Please try again.' });
    } catch {
      setNote({ kind: 'bad', text: 'We couldn’t send that. Check your connection and try again.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="report">
      {!open && <button type="button" className="linkbtn" onClick={() => { setOpen(true); setNote(null); }}>Something wrong on this page?</button>}
      {open && (
        <form onSubmit={send}>
          <label htmlFor="report-text">What looks wrong about {name}?</label>
          <textarea id="report-text" className="field" rows={4} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} placeholder="For example: the Pro plan is now $25" />
          <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} />
          <div className="report-actions">
            <button className="btn sm" disabled={busy || text.trim().length < 5}>{busy ? 'Sending' : 'Send'}</button>
            <button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </form>
      )}
      {note && <p className={`report-note ${note.kind}`} role="status">{note.text}</p>}
    </div>
  );
}
