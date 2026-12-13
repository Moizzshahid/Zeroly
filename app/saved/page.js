import { supabase } from '@/lib/supabase';
import SavedList from '@/components/SavedList';

export const revalidate = 300;
export const metadata = { title: 'Your saved tools | Zeroly', robots: { index: false, follow: false } };

export default async function SavedPage() {
  const { data } = await supabase.from('tools').select('slug,name,category,signup_url,logo_url,has_free_plan,min_paid_monthly').neq('status', 'dead');
  return (
    <>
      <section className="page-head">
        <h1>Saved</h1>
        <p>Your shortlist, kept in this browser.</p>
      </section>
      <div className="saved-wrap"><SavedList tools={data ?? []} /></div>
    </>
  );
}
