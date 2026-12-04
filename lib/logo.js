// Logo order: a logo you uploaded, then a product logo bundled with the site, then the tool's own website icon.
// Bundled logos come from the open-source Simple Icons set (public/logos).
const LOCAL = new Set(["google-drive", "gemini-app", "google-ai-studio", "firebase", "google-cloud-free", "google-scholar", "google-search-console", "gemini-cli", "google-cloud-tts", "github", "github-copilot", "github-pages", "cloudflare", "cloudflare-pages", "cloudflare-workers", "cloudflare-r2", "cloudflare-workers-ai", "hugging-face", "huggingchat", "hugging-face-spaces", "hugging-face-learn", "le-chat", "mistral", "uptime-kuma"]);

const OVERRIDE = {
  'llama-cpp': 'ggml.ai',
  'openai-whisper': 'openai.com',
  autogen: 'microsoft.com',
};

export function logoUrl(t) {
  if (t.logo_url) return t.logo_url;
  if (LOCAL.has(t.slug)) return `/logos/${t.slug}.svg`;
  let host = OVERRIDE[t.slug];
  if (!host) {
    try { host = new URL(t.signup_url).hostname.replace(/^www\./, ''); } catch { return null; }
    if (host === 'github.com' && t.slug !== 'github') return null; // would show GitHub's logo for someone else's project
  }
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;
}
