'use client';

import { useCallback, useEffect, useState } from 'react';
import { post, ago } from '@/lib/adminPost';

// Reads the latest GitHub runs of the price check and the offers check, and keeps refreshing while one is running.
export function useRuns() {
  const [state, setState] = useState(null);
  const load = useCallback(async () => setState(await post('/api/admin/automation', { action: 'status' })), []);
  useEffect(() => { load(); }, [load]);
  const running = ['check-tools', 'find-offers'].some((k) => state?.[k]?.runs?.some((r) => r.status !== 'completed'));
  useEffect(() => {
    if (!running) return;
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [running, load]);
  return { state, reload: load, running };
}

export function RunChip({ run }) {
  if (!run) return <span className="ad-chip">Never run</span>;
  if (run.status !== 'completed') return <span className="ad-chip run">Running</span>;
  return <span className={run.conclusion === 'success' ? 'ad-chip ok' : 'ad-chip bad'}>{run.conclusion === 'success' ? 'Finished' : run.conclusion === 'cancelled' ? 'Cancelled' : 'Failed'}</span>;
}

export function RunList({ runs }) {
  if (!runs?.length) return <p className="ad-faint">No runs yet.</p>;
  return (
    <ul className="ad-runs">
      {runs.map((r) => (
        <li key={r.id}>
          <RunChip run={r} />
          <span>Run #{r.number}, {ago(r.at)}{r.by === 'schedule' ? ' (automatic)' : ''}</span>
          <a href={r.url} target="_blank" rel="noopener noreferrer">Open on GitHub ↗</a>
        </li>
      ))}
    </ul>
  );
}
