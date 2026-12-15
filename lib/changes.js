// Turns one stored plan change into small, structured lines that the pages can style.
const norm = (s) => String(s ?? '').trim();

export function describeChange(c) {
  const out = [];
  if (norm(c.old_free) !== norm(c.new_free)) {
    out.push({ type: 'free', before: norm(c.old_free) || null, after: norm(c.new_free) || null });
  }
  const before = new Map((c.old_plans ?? []).map((p) => [p.name, p]));
  const after = new Map((c.new_plans ?? []).map((p) => [p.name, p]));
  for (const [name, p] of after) {
    const old = before.get(name);
    if (!old) out.push({ type: 'added', name, price: norm(p.price) || null });
    else if (norm(old.price) !== norm(p.price)) out.push({ type: 'price', name, before: norm(old.price) || null, after: norm(p.price) || null });
  }
  for (const name of before.keys()) if (!after.has(name)) out.push({ type: 'removed', name });
  return out;
}
