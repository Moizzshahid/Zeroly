import { ImageResponse } from 'next/og';
import { supabase } from '@/lib/supabase';
import { CAT } from '@/lib/meta';

export const runtime = 'edge';
export const alt = 'Free plan and pricing on Zeroly';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const money = (n) => `$${Number.isInteger(Number(n)) ? Number(n) : Number(n).toFixed(2)}`;

export default async function Image({ params }) {
  const { data: t } = await supabase
    .from('tools')
    .select('name,category,has_free_plan,min_paid_monthly')
    .eq('slug', params.slug)
    .maybeSingle();

  const name = t?.name ?? 'Zeroly';
  const cat = (t && CAT[t.category]?.label) || 'AI and developer tools';
  const free = t?.has_free_plan === true ? 'Has a free plan' : t?.has_free_plan === false ? 'No free plan' : 'Plans not checked yet';
  const paid = t?.min_paid_monthly != null ? `Paid from ${money(t.min_paid_monthly)}/mo` : null;
  const fontSize = name.length > 22 ? 84 : name.length > 14 ? 104 : 128;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#0d0e10', color: '#ececee', padding: '72px 80px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <svg width="44" height="44" viewBox="0 0 32 32">
              <path d="M9 9h14L9 23h14" fill="none" stroke="#ececee" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="21" y="6.5" width="5.5" height="5.5" rx="1.2" fill="#b8f03a" />
              <circle cx="8.6" cy="23.4" r="3.1" fill="#b8f03a" />
            </svg>
            <div style={{ display: 'flex', fontSize: 34, letterSpacing: -1 }}>zeroly</div>
          </div>
          <div style={{ display: 'flex', fontSize: 28, color: '#8c9099' }}>{cat}</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize, lineHeight: 1.02, letterSpacing: -4 }}>{name}</div>
          <div style={{ display: 'flex', fontSize: 40, marginTop: 20, color: '#8c9099' }}>free plan and pricing</div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ display: 'flex', fontSize: 30, padding: '12px 24px', borderRadius: 999, border: '2px solid #32353c', color: t?.has_free_plan === true ? '#b8f03a' : '#ececee' }}>{free}</div>
          {paid && <div style={{ display: 'flex', fontSize: 30, padding: '12px 24px', borderRadius: 999, border: '2px solid #32353c' }}>{paid}</div>}
        </div>
      </div>
    ),
    size
  );
}
