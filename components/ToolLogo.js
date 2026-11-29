'use client';

import { useState } from 'react';
import { logoUrl } from '@/lib/logo';

export default function ToolLogo({ tool, size = 36 }) {
  const [bad, setBad] = useState(false);
  const url = logoUrl(tool);
  return (
    <span className="logo" style={{ width: size, height: size }} aria-hidden="true">
      {url && !bad ? <img src={url} alt="" loading="lazy" onError={() => setBad(true)} /> : <b style={{ fontSize: size * 0.46 }}>{tool.name[0]}</b>}
    </span>
  );
}
