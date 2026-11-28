import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="page-head">
      <h1>Page not found</h1>
      <p>The tool may have been removed or renamed.</p>
      <p><Link href="/tools" className="btn">Browse all tools</Link></p>
    </section>
  );
}
