// Pulls model prices from OpenRouter's public Models API and keeps our table in step with it.
// OpenRouter lists prices in US dollars per token, so we convert them to dollars per million tokens.
export const OPENROUTER_URL = 'https://openrouter.ai/api/v1/models';

const perMillion = (v) => {
  if (v == null || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return null; // a negative price means "varies", so we leave it empty
  return Number((n * 1e6).toFixed(6));
};

const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 10) : []);

export function parseModels(json) {
  const rows = [];
  for (const m of json?.data ?? []) {
    if (!m || typeof m.id !== 'string' || typeof m.name !== 'string') continue;
    const input = perMillion(m.pricing?.prompt);
    const output = perMillion(m.pricing?.completion);
    const ctx = Number(m.context_length);
    const made = Number(m.created);
    rows.push({
      id: m.id,
      name: m.name.slice(0, 160),
      provider: m.id.split('/')[0],
      description: typeof m.description === 'string' ? m.description.slice(0, 600) : null,
      context_length: Number.isFinite(ctx) && ctx > 0 ? Math.round(ctx) : null,
      input_per_m: input,
      output_per_m: output,
      is_free: input === 0 && output === 0,
      input_modalities: list(m.architecture?.input_modalities),
      output_modalities: list(m.architecture?.output_modalities),
      released_at: Number.isFinite(made) && made > 0 ? new Date(made * 1000).toISOString() : null,
    });
  }
  return rows;
}

const num = (v) => (v == null ? null : Number(v));
const same = (a, b) => (a == null || b == null ? a === b : Math.abs(a - b) < 1e-9);

export async function syncModels(db) {
  const res = await fetch(OPENROUTER_URL, { headers: { 'User-Agent': 'ZerolyBot/0.2', Accept: 'application/json' }, signal: AbortSignal.timeout(25000) });
  if (!res.ok) throw new Error(`OpenRouter answered with status ${res.status}.`);
  const rows = parseModels(await res.json());
  // Safety: a broken answer must never wipe the table.
  if (rows.length < 20) throw new Error('OpenRouter sent far fewer models than expected, so nothing was changed.');

  const { data: existing } = await db.from('llm_models').select('id,input_per_m,output_per_m,active');
  const old = new Map((existing ?? []).map((r) => [r.id, r]));

  const changes = [];
  for (const r of rows) {
    const o = old.get(r.id);
    if (o && o.active && (!same(num(o.input_per_m), r.input_per_m) || !same(num(o.output_per_m), r.output_per_m))) {
      changes.push({ model_id: r.id, old_input: o.input_per_m, old_output: o.output_per_m, new_input: r.input_per_m, new_output: r.output_per_m });
    }
  }

  const now = new Date().toISOString();
  for (let i = 0; i < rows.length; i += 150) {
    const chunk = rows.slice(i, i + 150).map((r) => ({ ...r, active: true, updated_at: now }));
    const { error } = await db.from('llm_models').upsert(chunk, { onConflict: 'id' });
    if (error) throw new Error(`Could not save models: ${error.message}`);
  }

  const seen = new Set(rows.map((r) => r.id));
  const gone = [...old.values()].filter((o) => o.active && !seen.has(o.id)).map((o) => o.id);
  for (let i = 0; i < gone.length; i += 100) await db.from('llm_models').update({ active: false, updated_at: now }).in('id', gone.slice(i, i + 100));

  if (changes.length) await db.from('llm_price_changes').insert(changes);
  return { models: rows.length, changed: changes.length, retired: gone.length };
}
