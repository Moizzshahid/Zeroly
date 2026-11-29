'use client';

import { useCallback, useEffect, useState } from 'react';

const KEY = 'zeroly:saved';
const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
};

// Saved tools live in this browser only (no account needed).
export function useSaved() {
  const [saved, setSaved] = useState([]);

  useEffect(() => {
    const load = () => setSaved(read());
    load();
    window.addEventListener('zeroly:saved', load);
    window.addEventListener('storage', load);
    return () => { window.removeEventListener('zeroly:saved', load); window.removeEventListener('storage', load); };
  }, []);

  const toggle = useCallback((slug) => {
    const cur = read();
    const next = cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug];
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    window.dispatchEvent(new Event('zeroly:saved'));
  }, []);

  return { saved, toggle };
}
