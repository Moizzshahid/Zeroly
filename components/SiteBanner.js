'use client';

import { useEffect, useState } from 'react';

const KEY = 'zeroly:banner';

// The announcement you write in the admin. A visitor can close it, and it stays closed until the message changes.
export default function SiteBanner({ banner }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    try { if (localStorage.getItem(KEY) === banner.text) setHidden(true); } catch {}
  }, [banner.text]);
  if (!banner.on || !banner.text || hidden) return null;
  const close = () => { setHidden(true); try { localStorage.setItem(KEY, banner.text); } catch {} };
  const Inner = <span className="banner-text">{banner.text}{banner.link && <span className="banner-link">Learn more →</span>}</span>;
  return (
    <div className={`banner ${banner.tone}`} role="status">
      {banner.link ? <a href={banner.link} target={banner.link.startsWith('/') ? undefined : '_blank'} rel="noopener noreferrer">{Inner}</a> : Inner}
      <button type="button" aria-label="Close the announcement" onClick={close}>×</button>
    </div>
  );
}
