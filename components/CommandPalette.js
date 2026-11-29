'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { search } from '@/lib/search';
import { CAT } from '@/lib/meta';
import ToolLogo from '@/components/ToolLogo';

export function PaletteButton() {
  return (
    <button className="pal-btn" onClick={() => window.dispatchEvent(new Event('zeroly:palette'))}>
      Search <kbd>Ctrl K</kbd>
    </button>
  );
}

export default function CommandPalette({ tools }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const router = useRouter();
  const input = useRef(null);
  const results = useMemo(() => search(tools, q).slice(0, 8), [tools, q]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o); }
      if (e.key === 'Escape') setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('zeroly:palette', onOpen);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('zeroly:palette', onOpen); };
  }, []);

  useEffect(() => { if (open) { setQ(''); setI(0); setTimeout(() => input.current?.focus(), 0); } }, [open]);
  useEffect(() => setI(0), [q]);

  const go = (t) => { setOpen(false); router.push(`/tools/${t.slug}`); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(x + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(x - 1, 0)); }
    else if (e.key === 'Enter') {
      if (results[i]) go(results[i]);
      else if (q.trim()) { setOpen(false); router.push(`/tools?q=${encodeURIComponent(q.trim())}`); }
    }
  };

  if (!open) return null;
  return (
    <div className="pal-back" onMouseDown={() => setOpen(false)}>
      <div className="pal" role="dialog" aria-modal="true" aria-label="Search tools" onMouseDown={(e) => e.stopPropagation()}>
        <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Search any tool or what you need" aria-label="Search tools" />
        <ul>
          {results.map((t, n) => (
            <li key={t.slug}>
              <button className={n === i ? 'on' : ''} onMouseEnter={() => setI(n)} onClick={() => go(t)}>
                <ToolLogo tool={t} size={28} />
                <strong>{t.name}</strong>
                <span>{CAT[t.category]?.label}</span>
              </button>
            </li>
          ))}
          {results.length === 0 && <li className="none">Nothing matches. Try a broader word, like “image” or “chat”.</li>}
        </ul>
        <p className="pal-foot">Up and down to move, Enter to open, Esc to close</p>
      </div>
    </div>
  );
}
