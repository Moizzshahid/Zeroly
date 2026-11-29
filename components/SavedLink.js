'use client';

import Link from 'next/link';
import { useSaved } from '@/lib/useSaved';

export default function SavedLink() {
  const { saved } = useSaved();
  return <Link href="/saved">Saved{saved.length > 0 && <span className="badge">{saved.length}</span>}</Link>;
}
