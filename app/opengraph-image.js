import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Zeroly: every free plan, in one place';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#0d0e10', color: '#ececee', padding: '72px 80px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <svg width="52" height="52" viewBox="0 0 32 32">
            <path d="M9 9h14L9 23h14" fill="none" stroke="#ececee" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="21" y="6.5" width="5.5" height="5.5" rx="1.2" fill="#b8f03a" />
            <circle cx="8.6" cy="23.4" r="3.1" fill="#b8f03a" />
          </svg>
          <div style={{ display: 'flex', fontSize: 40, letterSpacing: -1 }}>zeroly</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 92, lineHeight: 1.02, letterSpacing: -3 }}>Every free plan,</div>
          <div style={{ display: 'flex', fontSize: 92, lineHeight: 1.02, letterSpacing: -3, color: '#b8f03a' }}>in one place.</div>
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#8c9099' }}>Free plans and prices for AI and developer tools</div>
      </div>
    ),
    size
  );
}
