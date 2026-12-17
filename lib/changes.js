// Decides what counts as a REAL change to a plan, and describes it in small structured lines.
// The checker re-reads pages and sometimes words things differently or loses a number, so we only
// keep changes a person would care about: a different price, a different limit, a plan that
// really appeared or disappeared. Rewording, spacing and placeholders are ignored.
const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const NOISE = /(details? (are |is )?not verified|not verified|unknown|not stated|not specified|n\/a)/i;
const GENERIC = /^(plan|plans|api|free|free plan|free tier|paid|paid plan|pricing|custom plan)$/i;
const alnum = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '');

const clean = (s) => {
  const t = norm(s);
  return !t || (NOISE.test(t) && t.length < 90) ? null : t;
};

// Reads a price into { kind: 'free' | 'amount' | 'text', ... }, or null when it is junk such as "per month".
function priceInfo(raw) {
  const t = clean(raw);
  if (!t) return null;
  const tidy = t.replace(/\s*\/\s*/g, '/').replace(/\$\s+/g, '$').replace(/\s+/g, ' ');
  if (/^(free|zero[- ]?cost|no cost|no charge)\b/i.test(tidy) || /^\$?0+(\.0+)?(\/\w+|\s*(per|a)\s*\w+)?$/i.test(tidy)) return { kind: 'free', text: 'Free' };
  const m = tidy.match(/(\d[\d,]*(?:\.\d+)?)/);
  if (m) {
    const n = parseFloat(m[1].replace(/,/g, ''));
    if (n === 0) return { kind: 'free', text: 'Free' };
    const period = /\b(yr|year|yearly|annual|annually)\b/i.test(tidy) ? 'yr' : /\b(mo|month|monthly)\b/i.test(tidy) ? 'mo' : null;
    return { kind: 'amount', n, period, text: tidy };
  }
  if (/^(per|a|\/)?\s*(month|mo|year|yr|monthly|annual|annually)\.?$/i.test(tidy) || tidy.length < 3) return null;
  return { kind: 'text', key: alnum(tidy), text: tidy };
}

function samePrice(a, b) {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'free') return true;
  if (a.kind === 'amount') return Math.abs(a.n - b.n) < 0.005 && !(a.period && b.period && a.period !== b.period);
  return a.key === b.key || a.key.includes(b.key) || b.key.includes(a.key);
}

const numbers = (s) => [...new Set((String(s).match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((x) => x.replace(/,/g, '')))].sort().join('|');
const words = (s) => new Set(String(s).toLowerCase().match(/[a-z]{4,}/g) ?? []);

// True only if the free-plan wording changed in substance (a different limit, or a very different description).
function freeTextChanged(a, b) {
  const na = numbers(a);
  const nb = numbers(b);
  if (na || nb) return na !== nb;
  const wa = words(a);
  const wb = words(b);
  const shared = [...wa].filter((w) => wb.has(w)).length;
  return shared / Math.max(1, Math.min(wa.size, wb.size)) < 0.35;
}

export function describeChange(c) {
  const out = [];

  const before = clean(c.old_free);
  const after = clean(c.new_free);
  if (before && after && freeTextChanged(before, after)) {
    out.push({ type: 'free', before, after, long: Math.max(before.length, after.length) > 110 });
  }

  const read = (list) => (list ?? []).map((p) => ({ name: norm(p.name), key: norm(p.name).toLowerCase(), price: priceInfo(p.price) }));
  const oldPlans = read(c.old_plans);
  const newPlans = read(c.new_plans);
  const oldByKey = new Map(oldPlans.map((p) => [p.key, p]));
  const newByKey = new Map(newPlans.map((p) => [p.key, p]));

  for (const p of newPlans) {
    const old = oldByKey.get(p.key);
    if (old && old.price && p.price && !samePrice(old.price, p.price)) {
      out.push({ type: 'price', name: p.name, before: old.price.text, after: p.price.text });
    }
  }

  const added = newPlans.filter((p) => !oldByKey.has(p.key) && !GENERIC.test(p.name));
  const removed = oldPlans.filter((p) => !newByKey.has(p.key) && !GENERIC.test(p.name));
  // A plan that only changed its name keeps its price, so it is not a real addition or removal.
  for (const a of [...added]) {
    const i = removed.findIndex((r) => a.price && r.price && samePrice(a.price, r.price));
    if (i >= 0) {
      removed.splice(i, 1);
      added.splice(added.indexOf(a), 1);
    }
  }
  for (const p of added) out.push({ type: 'added', name: p.name, price: p.price?.text ?? null });
  for (const p of removed) out.push({ type: 'removed', name: p.name });
  return out;
}

const clip = (s, n = 70) => (s.length > n ? `${s.slice(0, n - 1).trim()}…` : s);

// One short sentence per change, used by notifications and the RSS feed.
export function summarize(lines, max = 2) {
  return lines
    .slice(0, max)
    .map((l) => {
      if (l.type === 'price') return `${l.name}: ${l.before} → ${l.after}`;
      if (l.type === 'added') return `New plan: ${l.name}${l.price ? ` (${l.price})` : ''}`;
      if (l.type === 'removed') return `Removed: ${l.name}`;
      return l.long ? 'Free plan details updated' : `Free plan: ${clip(l.after)}`;
    })
    .join('. ');
}
