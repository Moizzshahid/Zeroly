import { supabase } from '@/lib/supabase';
import ModelExplorer from '@/components/ModelExplorer';

export const revalidate = 600;
export const metadata = {
  title: 'API prices for AI models | Zeroly',
  description: 'What it costs to call each AI model, per million tokens, with a cost calculator.',
  alternates: { canonical: '/models' },
};

export default async function ModelsPage() {
  const [{ data: models, error }, { data: changes }] = await Promise.all([
    supabase
      .from('llm_models')
      .select('id,name,provider,context_length,input_per_m,output_per_m,is_free,input_modalities,released_at,updated_at')
      .eq('active', true)
      .order('name'),
    supabase
      .from('llm_price_changes')
      .select('model_id,old_input,old_output,new_input,new_output,changed_at,llm_models(name)')
      .order('changed_at', { ascending: false })
      .limit(12),
  ]);
  const rows = models ?? [];
  const updated = rows.reduce((latest, r) => (r.updated_at > latest ? r.updated_at : latest), '');

  return (
    <>
      <section className="page-head">
        <h1>What the <em>API</em> really costs</h1>
        <p>Every model’s price per million tokens, input and output, from OpenRouter and refreshed daily. Add your own usage to see the monthly bill.</p>
      </section>
      {error ? (
        <p className="none">We couldn’t load the prices right now. Refresh the page in a minute.</p>
      ) : (
        <ModelExplorer models={rows} changes={changes ?? []} updated={updated} />
      )}
    </>
  );
}
