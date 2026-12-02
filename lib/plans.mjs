export const slugify = (s) =>
  String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

// One plan per line: Name | price | what you get
export function parsePlanLines(text) {
  const plans = [];
  const problems = [];
  for (const raw of String(text ?? '').split('\n').slice(0, 30)) {
    const line = raw.trim();
    if (!line) continue;
    const [name, price = '', ...rest] = line.split('|').map((x) => x.trim());
    if (!name) { problems.push(`Each line needs a plan name first: “${line}”`); continue; }
    const details = rest.join(' | ') || null;
    const flat = price.toLowerCase().replace(/usd|\$|\s/g, '');
    const free = /^(free|freetouse|0([.,]0+)?)(\/.*|per.*)?$/.test(flat) || (!price && /^free\b/i.test(name));
    let monthly = null;
    if (free) monthly = 0;
    else if (/(\/\s?mo\b|per\s+month|\/\s?month|monthly|a month)/i.test(price) && !/[€£₹]/.test(price)) {
      const num = price.replace(/,/g, '').match(/([0-9]+(\.[0-9]+)?)/);
      if (num) monthly = Number(num[1]);
    }
    plans.push({ name, price: price || (free ? 'Free' : null), price_monthly_usd: monthly, is_free: free, billing: null, details, evidence: null });
  }
  return { plans, problems };
}
