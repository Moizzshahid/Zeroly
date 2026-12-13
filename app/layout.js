import './globals.css';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import CommandPalette, { PaletteButton } from '@/components/CommandPalette';
import SavedLink from '@/components/SavedLink';
import Logo from '@/components/Logo';
import { SITE_URL, SITE_NAME, SITE_DESC } from '@/lib/site';

export const revalidate = 300;

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Zeroly: every free plan, in one place',
  description: SITE_DESC,
  applicationName: SITE_NAME,
  authors: [{ name: 'Moiz Shahid' }],
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'en_US',
    title: 'Zeroly: every free plan, in one place',
    description: SITE_DESC,
  },
  twitter: { card: 'summary_large_image' },
};

export default async function RootLayout({ children }) {
  const { data } = await supabase.from('tools').select('slug,name,category,description,signup_url,logo_url').neq('status', 'dead');

  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;600;700&display=swap" />
      </head>
      <body>
        <header className="nav">
          <div className="nav-in">
            <Link href="/" className="brand" aria-label="Zeroly home"><Logo /></Link>
            <nav aria-label="Main">
              <Link href="/tools">Tools</Link>
              <Link href="/models">API prices</Link>
              <Link href="/changes">Changes</Link>
              <SavedLink />
              <Link href="/#stack">Plan a stack</Link>
              <PaletteButton />
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="foot">
          <div className="foot-main">
            <Link href="/" className="brand" aria-label="Zeroly home"><Logo size={18} /></Link>
            <p>Free plans and prices for AI and developer tools. Built by Moiz Shahid.</p>
            <p className="foot-small">Prices change. Check the official page before you pay.</p>
          </div>
          <nav aria-label="Footer">
            <Link href="/tools">Tools</Link>
            <Link href="/models">API prices</Link>
            <Link href="/changes">Changes</Link>
            <a href="https://github.com/Moizzshahid/Zeroly" target="_blank" rel="noopener noreferrer">Star on GitHub</a>
            <a href="https://moizzshahid.github.io/portfolio" target="_blank" rel="noopener noreferrer">Portfolio</a>
          </nav>
        </footer>
        <CommandPalette tools={data ?? []} />
      </body>
    </html>
  );
}
