'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import ToolLogo from '@/components/ToolLogo';

const GOALS = [
  { name: 'A web app with a backend', slots: [
    ['Hosting', ['vercel', 'netlify', 'cloudflare-pages']],
    ['Database', ['supabase', 'neon', 'turso']],
    ['Sign-in', ['clerk', 'appwrite', 'firebase']],
    ['AI model', ['google-ai-studio', 'groq', 'openrouter']],
  ] },
  { name: 'An AI chatbot', slots: [
    ['Model API', ['google-ai-studio', 'groq', 'openrouter', 'cerebras']],
    ['Memory', ['chroma', 'qdrant-cloud', 'pinecone']],
    ['Hosting', ['vercel', 'render', 'hugging-face-spaces']],
  ] },
  { name: 'A voice assistant', slots: [
    ['Hearing', ['openai-whisper', 'deepgram', 'assemblyai']],
    ['Thinking', ['groq', 'google-ai-studio', 'mistral']],
    ['Speaking', ['elevenlabs', 'kokoro-tts', 'google-cloud-tts']],
    ['Phone calls', ['vapi']],
  ] },
  { name: 'Image and video content', slots: [
    ['Images', ['ideogram', 'leonardo-ai', 'krea', 'bing-image-creator']],
    ['Video', ['runway', 'pika', 'kling-ai', 'dreamina']],
    ['Voiceover', ['elevenlabs', 'murf']],
    ['Editing', ['capcut', 'clipchamp', 'canva']],
  ] },
  { name: 'AI on my own computer', slots: [
    ['Chat models', ['ollama', 'lm-studio', 'jan', 'gpt4all']],
    ['Engine', ['llama-cpp']],
    ['Images', ['comfyui']],
    ['Speech', ['faster-whisper', 'kokoro-tts']],
  ] },
  { name: 'An AI agent or automation', slots: [
    ['Workflow tool', ['n8n', 'activepieces', 'dify', 'flowise']],
    ['Model', ['groq', 'google-ai-studio', 'openrouter']],
    ['Web access', ['tavily', 'exa', 'firecrawl', 'apify']],
    ['Hosting', ['render', 'vercel', 'modal']],
  ] },
  { name: 'Coding faster with AI', slots: [
    ['Editor', ['cursor', 'windsurf', 'trae', 'zed']],
    ['Terminal agent', ['gemini-cli', 'opencode', 'aider', 'cline']],
    ['App builder', ['bolt-new', 'lovable', 'v0', 'replit']],
  ] },
];

export default function StackBuilder({ tools }) {
  const bySlug = useMemo(() => Object.fromEntries(tools.map((t) => [t.slug, t])), [tools]);
  const [g, setG] = useState(0);
  const [picks, setPicks] = useState({});
  const [copied, setCopied] = useState(false);

  const goal = GOALS[g];
  const slots = goal.slots
    .map(([label, slugs]) => {
      const options = slugs.map((s) => bySlug[s]).filter(Boolean);
      const wanted = bySlug[picks[`${g}:${label}`]];
      return { label, options, chosen: wanted && options.includes(wanted) ? wanted : options[0] };
    })
    .filter((s) => s.options.length);

  const copy = async () => {
    const text = `My free stack: ${goal.name}\n` + slots.map((s) => `- ${s.label}: ${s.chosen.name} (${s.chosen.signup_url})`).join('\n');
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  };

  return (
    <div className="stack">
      <div className="goals" role="tablist" aria-label="What are you building?">
        {GOALS.map((x, n) => (
          <button key={x.name} role="tab" aria-selected={n === g} onClick={() => setG(n)}>{x.name}</button>
        ))}
      </div>

      <div className="slots">
        {slots.map((s) => (
          <fieldset key={s.label}>
            <legend>{s.label}</legend>
            <div className="opts">
              {s.options.map((t) => (
                <label key={t.slug} className={t.slug === s.chosen.slug ? 'on' : ''}>
                  <input type="radio" name={`${g}-${s.label}`} checked={t.slug === s.chosen.slug} onChange={() => setPicks((p) => ({ ...p, [`${g}:${s.label}`]: t.slug }))} />
                  {t.name}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <aside className="summary" aria-label="Your stack">
        <h3>Your stack</h3>
        <ul>
          {slots.map((s) => (
            <li key={s.label}>
              <span className="sum-name"><ToolLogo tool={s.chosen} size={32} /><span><small>{s.label}</small><Link href={`/tools/${s.chosen.slug}`}>{s.chosen.name}</Link></span></span>
              <b>$0</b>
            </li>
          ))}
        </ul>
        <p className="sum-total"><span>Total on free plans</span><b>$0</b></p>
        <p className="sum-note">Limits apply and change. Open each tool to check the current free plan.</p>
        <button className="btn" onClick={copy}>{copied ? 'Copied' : 'Copy this list'}</button>
      </aside>
    </div>
  );
}
