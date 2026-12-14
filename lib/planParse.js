// Turns the plan rows from the database into something the plan cards can show.
// Nothing here invents data: yearly prices and feature lines are only read
// from text that is already stored for the plan.

const YEARLY = /\$\s?([0-9][0-9,]*(?:\.[0-9]+)?)\s*(?:\/|per\s+|a\s+)\s*(?:yr|year)\b/i;

// Fixes stray spaces such as "models , Privacy" or "$ 25".
export const tidy = (s) =>
  String(s ?? '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,;.)])/g, '$1')
    .replace(/\(\s+/g, '(')
    .replace(/\$\s+(?=\d)/g, '$')
    .trim();

// Split on commas and semicolons, but not inside brackets and not inside numbers like 1,000.
function splitTop(text) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '(') depth++;
    if (c === ')') depth = Math.max(0, depth - 1);
    const inNumber = c === ',' && /\d/.test(text[i - 1] ?? '') && /\d/.test(text[i + 1] ?? '');
    if (depth === 0 && !inNumber && (c === ',' || c === ';')) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out;
}

const sentence = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export function featureList(details) {
  const clean = tidy(
    String(details ?? '')
      .replace(YEARLY, '')
      .replace(/\(\s*[;,]\s*/g, '(')
      .replace(/\(\s*\)/g, '')
      .replace(/[;,]\s*\)/g, ')')
  );
  const seen = new Set();
  const items = [];
  for (const raw of splitTop(clean)) {
    const item = sentence(tidy(raw).replace(/[.\s]+$/, ''));
    const key = item.toLowerCase();
    if (item.length > 1 && !seen.has(key)) {
      seen.add(key);
      items.push(item);
    }
  }
  return items.slice(0, 12);
}

export function yearlyPrice(p) {
  const m = YEARLY.exec(`${p.price ?? ''} ${p.billing ?? ''} ${p.details ?? ''}`);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

// Free first, then cheapest to dearest, then plans with no number (Enterprise, Custom) last.
export function preparePlans(rows) {
  const list = (rows ?? []).map((p, i) => {
    const monthly = p.is_free ? 0 : p.price_monthly != null ? Number(p.price_monthly) : null;
    const yearly = p.is_free ? null : yearlyPrice(p);
    const text = tidy(p.price);
    return {
      id: p.id,
      i,
      name: tidy(p.name),
      isFree: Boolean(p.is_free),
      monthly,
      yearly,
      priceText: p.is_free ? 'Free' : text && !/^\$?\s?\d/.test(text) ? text : text || 'See pricing page',
      features: featureList(p.details),
      evidence: p.evidence ? tidy(p.evidence) : null,
    };
  });
  const rank = (p) => (p.isFree ? -1 : p.monthly != null ? p.monthly : p.yearly != null ? p.yearly / 12 : Infinity);
  return list.sort((a, b) => rank(a) - rank(b) || a.i - b.i);
}
