import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="page-head">
      <h1>That page isn’t here</h1>
      <p>The tool may have been renamed or removed. Press Ctrl K to search, or browse the full list.</p>
      <p><Link href="/tools" className="btn">Browse all tools</Link></p>
    </section>
  );
}
