// Turns one stored plan change into small, structured lines that the pages can style.
// It also drops noise: formatting-only differences ("pay-as-you-go" vs "Pay-as-you-go"),
// "0" versus "zero-cost", and placeholder text such as "details not verified".
const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const NOISE = /(details? (are |is )?not verified|not verified|unknown|not stated|not specified|n\/a)/i;
const key = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9$]+/g, '')
    .replace(/^(zerocost|free|0|\$0|nocost|nocharge)$/, 'free');
const clean = (s) => {
  const t = norm(s);
  return !t || (NOISE.test(t) && t.length < 90) ? null : t;
};
const price = (s) => {
  const t = clean(s);
  return t && key(t) === 'free' ? 'Free' : t;
};

export function describeChange(c) {
  const out = [];
  const before = clean(c.old_free);
  const after = clean(c.new_free);
  if (key(before) !== key(after) && (before || after)) {
    out.push({ type: 'free', before, after, long: Math.max(before?.length ?? 0, after?.length ?? 0) > 110 });
  }
  const oldMap = new Map((c.old_plans ?? []).map((p) => [norm(p.name).toLowerCase(), p]));
  const newMap = new Map((c.new_plans ?? []).map((p) => [norm(p.name).toLowerCase(), p]));
  for (const [k, p] of newMap) {
    const old = oldMap.get(k);
    if (!old) out.push({ type: 'added', name: norm(p.name), price: price(p.price) });
    else if (key(price(old.price)) !== key(price(p.price))) out.push({ type: 'price', name: norm(p.name), before: price(old.price), after: price(p.price) });
  }
  for (const [k, p] of oldMap) if (!newMap.has(k)) out.push({ type: 'removed', name: norm(p.name) });
  return out;
}

const clip = (s, n = 70) => (s.length > n ? `${s.slice(0, n - 1).trim()}…` : s);

// One short sentence per change, used by notifications and the RSS feed.
export function summarize(lines, max = 2) {
  return lines
    .slice(0, max)
    .map((l) => {
      if (l.type === 'price') return `${l.name}: ${l.before ?? 'no price'} → ${l.after ?? 'no price'}`;
      if (l.type === 'added') return `New plan: ${l.name}${l.price ? ` (${l.price})` : ''}`;
      if (l.type === 'removed') return `Removed: ${l.name}`;
      if (l.long) return l.after ? 'Free plan details updated' : 'Free plan no longer described';
      return l.after ? `Free plan: ${clip(l.after)}` : 'Free plan no longer described';
    })
    .join('. ');
}
