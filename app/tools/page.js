import { supabase } from '@/lib/supabase';
import Explorer from '@/components/Explorer';

export const metadata = { title: 'Browse free AI and developer tools | Zeroly' };

const CATS = ['all', 'text', 'code', 'image', 'video', 'voice', 'design', 'hosting', 'data', 'agents', 'nocode', 'writing', 'research', 'devtools'];
const SORTS = ['match', 'name', 'verified', 'category'];

export default async function ToolsPage({ searchParams }) {
  const { data, error } = await supabase.from('tools').select('*').neq('status', 'dead').order('name');
  const cat = String(searchParams?.cat ?? 'all');
  const sort = String(searchParams?.sort ?? 'match');
  const initial = {
    q: String(searchParams?.q ?? ''),
    cat: CATS.includes(cat) ? cat : 'all',
    sort: SORTS.includes(sort) ? sort : 'match',
    noCard: searchParams?.nocard === '1',
    pk: searchParams?.pk === '1',
    api: searchParams?.api === '1',
    ok: searchParams?.ok === '1',
  };

  return (
    <>
      <section className="page-head">
        <h1>Tools</h1>
        <p>Free tiers and plans for AI and developer tools. Filter, sort and compare up to three side by side.</p>
      </section>
      {error ? (
        <p className="none">We couldn’t load the tools right now. Refresh the page in a minute.</p>
      ) : (
        <Explorer tools={data ?? []} initial={initial} />
      )}
    </>
  );
}
