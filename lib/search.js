const SYN = {
  image: 'image', images: 'image', picture: 'image', photo: 'image', art: 'image', logo: 'image',
  video: 'video', film: 'video',
  voice: 'voice', speech: 'voice', audio: 'voice', music: 'voice', transcribe: 'voice', transcription: 'voice', tts: 'voice',
  code: 'code', coding: 'code', editor: 'code', local: 'code', locally: 'code', offline: 'code',
  database: 'data', db: 'data', vector: 'data', sql: 'data', postgres: 'data',
  host: 'hosting', hosting: 'hosting', deploy: 'hosting', server: 'hosting', backend: 'hosting',
  design: 'design', slides: 'design', presentation: 'design',
  chat: 'text', chatbot: 'text', llm: 'text', text: 'text', model: 'text', models: 'text',
  agent: 'agents', agents: 'agents', automation: 'agents', automate: 'agents', workflow: 'agents', workflows: 'agents', scrape: 'agents', scraping: 'agents', crawler: 'agents',
  nocode: 'nocode', website: 'nocode', forms: 'nocode', form: 'nocode', builder: 'nocode',
  writing: 'writing', marketing: 'writing', email: 'writing', newsletter: 'writing', seo: 'writing', copywriting: 'writing', social: 'writing',
  research: 'research', study: 'research', learning: 'research', learn: 'research', paper: 'research', papers: 'research', course: 'research', courses: 'research', flashcards: 'research',
  creative: 'creative', adobe: 'creative', photoshop: 'creative', illustrator: 'creative', premiere: 'creative', indesign: 'creative', lightroom: 'creative', animation: 'creative', vectors: 'creative', editing: 'creative',
  payment: 'business', payments: 'business', billing: 'business', checkout: 'business', ecommerce: 'business', store: 'business', invoice: 'business', support: 'business',
  auth: 'security', authentication: 'security', login: 'security', signin: 'security', password: 'security', passwords: 'security', secrets: 'security', sso: 'security',
  productivity: 'productivity', meeting: 'productivity', meetings: 'productivity', calendar: 'productivity', tasks: 'productivity', task: 'productivity', whiteboard: 'productivity',
  testing: 'devtools', monitoring: 'devtools', ci: 'devtools', git: 'devtools', debug: 'devtools', uptime: 'devtools', logs: 'devtools', security: 'devtools',
};
const STOP = new Set(['a', 'an', 'the', 'for', 'to', 'my', 'me', 'i', 'and', 'or', 'of', 'in', 'on', 'with', 'that', 'free', 'tool', 'tools', 'need', 'want', 'using', 'something']);

// Returns tools that match every meaningful word, best matches first.
export function search(tools, query) {
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w && !STOP.has(w));
  if (!words.length) return [...tools].sort((a, b) => a.name.localeCompare(b.name));

  const scored = [];
  for (const t of tools) {
    const name = t.name.toLowerCase();
    const hay = `${name} ${t.description ?? ''} ${t.category}`.toLowerCase();
    let total = 0;
    let ok = true;
    for (const w of words) {
      const stem = w.length >= 6 ? w.slice(0, 5) : w;
      let s = 0;
      if (name.startsWith(w)) s = 6;
      else if (name.includes(w)) s = 4;
      else if (hay.includes(w) || hay.includes(stem)) s = 2;
      else if (SYN[w] && t.category === SYN[w]) s = 2;
      if (!s) { ok = false; break; }
      total += s;
    }
    if (ok) scored.push([total, t]);
  }
  return scored.sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name)).map((x) => x[1]);
}
