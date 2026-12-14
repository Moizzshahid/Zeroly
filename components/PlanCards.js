'use client';

import { useState } from 'react';
// Same on server and browser, so the page never flickers: $1,000 not $1000.
const money = (n) => `$${Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

const Check = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

const saving = (p) => (p.monthly > 0 && p.yearly != null && p.yearly < p.monthly * 12 ? Math.round((1 - p.yearly / (p.monthly * 12)) * 100) : 0);

function price(p, mode) {
  if (p.isFree) return { big: 'Free', unit: '', sub: 'No payment needed', text: true };
  const yearly = mode === 'yearly' && p.yearly != null;
  if (yearly) {
    const s = saving(p);
    return { big: money(p.yearly), unit: '/yr', sub: `${money(Math.round((p.yearly / 12) * 100) / 100)} a month${s ? `, ${s}% less` : ''}`, good: s > 0 };
  }
  if (p.monthly != null) {
    return {
      big: money(p.monthly),
      unit: '/mo',
      sub: mode === 'yearly' ? 'No yearly price listed' : p.yearly != null ? `or ${money(p.yearly)} a year` : '',
    };
  }
  if (p.yearly != null) return { big: money(p.yearly), unit: '/yr', sub: 'No monthly price listed' };
  return { big: p.priceText, unit: '', sub: '', text: true };
}

export default function PlanCards({ plans }) {
  const [mode, setMode] = useState('monthly');
  const hasYearly = plans.some((p) => p.yearly != null);
  const best = Math.max(0, ...plans.map(saving));

  return (
    <div className="pc">
      {hasYearly && (
        <div className="pc-bar">
          <div className="seg" role="group" aria-label="Billing period">
            <button type="button" aria-pressed={mode === 'monthly'} onClick={() => setMode('monthly')}>Monthly</button>
            <button type="button" aria-pressed={mode === 'yearly'} onClick={() => setMode('yearly')}>
              Yearly {best > 0 && <em>Save up to {best}%</em>}
            </button>
          </div>
          <p className="pc-hint">Plans with no yearly price on the official page stay monthly.</p>
        </div>
      )}

      <ul className="pc-grid">
        {plans.map((p) => {
          const v = price(p, mode);
          return (
            <li key={p.id} className={p.isFree ? 'pc-card is-free' : 'pc-card'}>
              <h3 className="pc-name">{p.name}</h3>
              <p className="pc-price">
                <span className={v.text ? 'pc-amount txt' : 'pc-amount'}>{v.big}</span>
                {v.unit && <span className="pc-unit">{v.unit}</span>}
              </p>
              <p className={v.good ? 'pc-sub pc-save' : 'pc-sub'}>{v.sub}</p>

              {p.features.length > 0 ? (
                <ul className="pc-list">
                  {p.features.map((f) => (
                    <li key={f}><Check /><span>{f}</span></li>
                  ))}
                </ul>
              ) : (
                <p className="pc-empty">No details listed. The official page has the full breakdown.</p>
              )}

              {p.evidence && (
                <details className="pc-src">
                  <summary>Quoted from the pricing page</summary>
                  <blockquote>“{p.evidence}”</blockquote>
                </details>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
