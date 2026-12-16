'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/tools', label: 'Tools' },
  { href: '/models', label: 'API prices' },
  { href: '/changes', label: 'Changes' },
  { href: '/offers', label: 'Offers' },
];

// Marks the page you are on, so the header always tells you where you are.
export default function NavLinks() {
  const path = usePathname() ?? '/';
  return LINKS.map((l) => (
    <Link key={l.href} href={l.href} aria-current={path.startsWith(l.href) ? 'page' : undefined}>{l.label}</Link>
  ));
}
