import Link from 'next/link';
import Logo from '@/components/Logo';
import { formatDate } from '@/lib/format';

export default function Footer({ checkedAt }) {
  const checked = formatDate(checkedAt);
  return (
    <footer className="site-foot">
      <div className="sf-top">
        <div className="sf-brand">
          <Link href="/" className="brand" aria-label="Zeroly home"><Logo size={20} /></Link>
          <p>Free plans and prices for AI and developer tools, read from each tool’s own pricing page.</p>
        </div>

        <nav className="sf-col" aria-label="Explore">
          <p className="sf-title">Explore</p>
          <ul>
            <li><Link href="/tools">All tools</Link></li>
            <li><Link href="/models">API prices</Link></li>
            <li><Link href="/changes">What changed</Link></li>
            <li><Link href="/offers">News and offers</Link></li>
            <li><Link href="/#stack">Plan a stack</Link></li>
            <li><Link href="/saved">Saved</Link></li>
          </ul>
        </nav>

        <nav className="sf-col" aria-label="Project">
          <p className="sf-title">Project</p>
          <ul>
            <li>
              <a href="https://github.com/Moizzshahid/Zeroly" target="_blank" rel="noopener noreferrer">
                <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="m12 3.2 2.7 5.5 6 .9-4.4 4.2 1 6-5.3-2.8-5.4 2.8 1-6-4.3-4.2 6-.9L12 3.2Z" /></svg>
                Star on GitHub
              </a>
            </li>
            <li><Link href="/suggest">Suggest a tool</Link></li>
            <li><a href="/feed.xml">RSS feed</a></li>
            <li><a href="https://moizzshahid.github.io/portfolio" target="_blank" rel="noopener noreferrer">Moiz’s portfolio ↗</a></li>
          </ul>
        </nav>
      </div>

      <div className="sf-bottom">
        <p>Made by Moiz Shahid. Zeroly isn’t affiliated with any tool listed here.</p>
        <p>{checked ? `Prices last checked ${checked}. ` : ''}Confirm on the official page before you pay.</p>
      </div>
    </footer>
  );
}
