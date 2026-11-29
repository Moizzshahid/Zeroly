// Logos come from each tool's own website icon. A few tools live on GitHub or a docs site, so they get a hand-picked domain.
const OVERRIDE = {
  'gemini-cli': 'gemini.google.com',
  'llama-cpp': 'ggml.ai',
  'openai-whisper': 'openai.com',
  autogen: 'microsoft.com',
};

export function logoUrl(t) {
  let host = OVERRIDE[t.slug];
  if (!host) {
    try { host = new URL(t.signup_url).hostname.replace(/^www\./, ''); } catch { return null; }
    if (host === 'github.com' && t.slug !== 'github') return null; // would show GitHub's logo for someone else's project
  }
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;
}
