'use client';

import { useSaved } from '@/lib/useSaved';

function Icon({ on }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M6 3.5h12a.5.5 0 0 1 .5.5v17l-6.5-4.2L5.5 21V4a.5.5 0 0 1 .5-.5Z" />
    </svg>
  );
}

// Controlled version: used in long lists so one hook serves every row.
export function SaveButton({ on, onToggle, name }) {
  return (
    <button type="button" className={on ? 'save on' : 'save'} aria-pressed={on} aria-label={on ? `Remove ${name} from saved` : `Save ${name}`} onClick={onToggle}>
      <Icon on={on} />
    </button>
  );
}

// Connected version: used on its own, like on a tool page.
export function SaveToggle({ slug, name }) {
  const { saved, toggle } = useSaved();
  const on = saved.includes(slug);
  return (
    <button type="button" className={on ? 'btn ghost wide save-wide on' : 'btn ghost wide save-wide'} aria-pressed={on} onClick={() => toggle(slug)}>
      <Icon on={on} /> {on ? 'Saved to your list' : `Save ${name}`}
    </button>
  );
}
