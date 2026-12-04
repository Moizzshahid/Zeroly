import './globals.css';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import CommandPalette, { PaletteButton } from '@/components/CommandPalette';
import SavedLink from '@/components/SavedLink';

export const revalidate = 300;

export const metadata = {
  title: 'Zeroly: every free plan, in one place',
  description: 'Free tiers, limits and plans for AI and developer tools, with a clear flag on what has been checked and what hasn’t.',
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
            <Link href="/" className="brand">Zeroly</Link>
            <nav aria-label="Main">
              <Link href="/tools">Tools</Link>
              <Link href="/changes">Changes</Link>
              <SavedLink />
              <Link href="/#stack">Plan a stack</Link>
              <PaletteButton />
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="foot">
          <p>Zeroly</p>
          <p>Free tiers change often. Confirm on the tool’s own pricing page before you rely on one.</p>
        </footer>
        <CommandPalette tools={data ?? []} />
      </body>
    </html>
  );
}
