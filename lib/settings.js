import { supabase } from '@/lib/supabase';
import { CATS } from '@/lib/meta';

export const DEFAULT_SETTINGS = { banner: { on: false, text: '', link: '', tone: 'info' }, featured: [], categories: {} };

// Site-wide settings you edit in the admin: the announcement banner, featured tools and category names.
export async function getSettings() {
  try {
    const { data, error } = await supabase.from('site_settings').select('key,value');
    if (error || !data) return DEFAULT_SETTINGS;
    const map = Object.fromEntries(data.map((r) => [r.key, r.value]));
    return {
      banner: { ...DEFAULT_SETTINGS.banner, ...(map.banner ?? {}) },
      featured: Array.isArray(map.featured) ? map.featured : [],
      categories: map.categories && typeof map.categories === 'object' ? map.categories : {},
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

// The category list with any names or descriptions you changed in the admin.
export function catView(settings) {
  const o = settings?.categories ?? {};
  const cats = CATS.map((c) => ({ ...c, label: o[c.id]?.label || c.label, line: o[c.id]?.line || c.line }));
  return { CATS: cats, CAT: Object.fromEntries(cats.map((c) => [c.id, c])) };
}
