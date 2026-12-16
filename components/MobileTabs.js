'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const I = (d) => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
);

const TABS = [
  { href: '/tools', label: 'Tools', icon: I(<><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></>) },
  { href: '/#stack', label: 'Stack', icon: I(<><path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" /><path d="m3 12 9 4.5 9-4.5" /><path d="m3 16.5 9 4.5 9-4.5" /></>), match: false },
  { href: '/models', label: 'API', icon: I(<><path d="M4 18V9" /><path d="M10 18V5" /><path d="M16 18v-7" /><path d="M21 18H3" /></>) },
  { href: '/offers', label: 'Offers', icon: I(<><path d="M20 12.5 12.5 20a2 2 0 0 1-2.8 0L3 13.3V4h9.3L20 11.7a1 1 0 0 1 0 .8Z" /><circle cx="8" cy="8" r="1.3" /></>) },
  { href: '/changes', label: 'Changes', icon: I(<><path d="M4 12a8 8 0 0 1 14-5.3L20 9" /><path d="M20 4v5h-5" /><path d="M20 12a8 8 0 0 1-14 5.3L4 15" /><path d="M4 20v-5h5" /></>) },
  { href: '/saved', label: 'Saved', icon: I(<path d="M7 4h10a1 1 0 0 1 1 1v15l-6-3.8L6 20V5a1 1 0 0 1 1-1Z" />) },
];

export default function MobileTabs() {
  const path = usePathname() ?? '/';
  return (
    <nav className="tabs" aria-label="Quick navigation">
      {TABS.map((t) => {
        const on = t.match !== false && path.startsWith(t.href);
        return (
          <Link key={t.label} href={t.href} aria-current={on ? 'page' : undefined}>
            {t.icon}
            <span>{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
