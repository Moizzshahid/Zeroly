import { supabase } from '@/lib/supabase';
import { SITE_URL } from '@/lib/site';

export const revalidate = 3600;

export default async function sitemap() {
  const { data } = await supabase.from('tools').select('slug,last_checked_at').neq('status', 'dead');

  const pages = ['', '/tools', '/models', '/changes', '/offers', '/suggest'].map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: path === '/changes' ? 'daily' : 'weekly',
    priority: path === '' ? 1 : 0.8,
  }));

  const tools = (data ?? []).map((t) => ({
    url: `${SITE_URL}/tools/${t.slug}`,
    ...(t.last_checked_at ? { lastModified: new Date(t.last_checked_at) } : {}),
    changeFrequency: 'weekly',
    priority: 0.6,
  }));

  return [...pages, ...tools];
}
