import './globals.css';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import CommandPalette, { PaletteButton } from '@/components/CommandPalette';
import SavedLink from '@/components/SavedLink';
import Logo from '@/components/Logo';
import Footer from '@/components/Footer';
import MobileTabs from '@/components/MobileTabs';
import NavLinks from '@/components/NavLinks';
import Notifications from '@/components/Notifications';
import './round2b.css';
import './round2b2.css';
import SiteBanner from '@/components/SiteBanner';
import { getSettings } from '@/lib/settings';
import './refresh.css';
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
  const settings = await getSettings();
  const [{ data }, { data: latest }] = await Promise.all([
    supabase.from('tools').select('slug,name,category,description,signup_url,logo_url').neq('status', 'dead'),
    supabase.from('tools').select('last_checked_at').not('last_checked_at', 'is', null).order('last_checked_at', { ascending: false }).limit(1),
  ]);

  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <link rel="alternate" type="application/rss+xml" title="Zeroly: changes and offers" href="/feed.xml" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap" />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <SiteBanner banner={settings.banner} />
        <header className="nav">
          <div className="nav-in">
            <Link href="/" className="brand" aria-label="Zeroly home"><Logo /></Link>
            <nav aria-label="Main">
              <NavLinks />
              <SavedLink />
              <Link href="/#stack">Plan a stack</Link>
              <Notifications />
              <PaletteButton />
            </nav>
          </div>
        </header>
        <main id="main">{children}</main>
        <Footer checkedAt={latest?.[0]?.last_checked_at ?? null} />
        <MobileTabs />
        <CommandPalette tools={data ?? []} />
      </body>
    </html>
  );
}
