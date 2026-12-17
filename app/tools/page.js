import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import Explorer from '@/components/Explorer';
import { getSettings, catView } from '@/lib/settings';

export const revalidate = 300;
export const metadata = {
  title: 'Browse free AI and developer tools | Zeroly',
  description: 'Search free plans and prices for AI and developer tools, filtered by category.',
  alternates: { canonical: '/tools' },
};

const CATS = ['all', 'text', 'code', 'image', 'video', 'voice', 'design', 'hosting', 'data', 'agents', 'nocode', 'writing', 'research', 'devtools', 'creative', 'business', 'security', 'productivity'];
const SORTS = ['match', 'name', 'price', 'verified', 'category'];

export default async function ToolsPage({ searchParams }) {
  const [{ data: tools, error }, { data: planRows }, settings] = await Promise.all([
    supabase.from('tools').select('*').neq('status', 'dead').order('name'),
    supabase.from('plans').select('tool_id,name,price,is_free').order('created_at'),
    getSettings(),
  ]);
  const byTool = {};
  for (const p of planRows ?? []) (byTool[p.tool_id] ||= []).push(p);
  const data = (tools ?? []).map((t) => ({ ...t, plans: byTool[t.id] ?? [] }));

  const cat = String(searchParams?.cat ?? 'all');
  const sort = String(searchParams?.sort ?? 'match');
  const initial = {
    q: String(searchParams?.q ?? ''),
    cat: CATS.includes(cat) ? cat : 'all',
    sort: SORTS.includes(sort) ? sort : 'match',
    free: searchParams?.free === '1',
    ok: searchParams?.ok === '1',
  };

  return (
    <>
      <section className="page-head">
        <h1>Every <em>tool</em>, one honest list</h1>
        <p>Free plans and prices for AI and developer tools. Search, filter, sort by price, and tick up to three to compare. Missing one? <Link href="/suggest">Suggest a tool</Link>.</p>
      </section>
      {error ? (
        <p className="none">We couldn’t load the tools right now. Refresh the page in a minute.</p>
      ) : (
        <Explorer tools={data} initial={initial} cats={catView(settings).CATS} />
      )}
    </>
  );
}
