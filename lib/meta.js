export const CATS = [
  { id: 'text', label: 'Text and chat', line: 'Chatbots and language-model APIs' },
  { id: 'code', label: 'Code', line: 'Editors, agents and local runners' },
  { id: 'image', label: 'Image', line: 'Generators and editors' },
  { id: 'video', label: 'Video', line: 'Generators and editors' },
  { id: 'voice', label: 'Voice and audio', line: 'Speech, music and transcription' },
  { id: 'design', label: 'Design', line: 'Interfaces, slides and brand' },
  { id: 'hosting', label: 'Hosting', line: 'Deploy sites, apps and backends' },
  { id: 'data', label: 'Databases', line: 'Postgres, vectors and caches' },
  { id: 'agents', label: 'Agents and automation', line: 'Workflows, agent frameworks and web access' },
  { id: 'nocode', label: 'No-code and builders', line: 'Apps, sites, forms and internal tools' },
  { id: 'writing', label: 'Marketing and writing', line: 'Copy, email, social and search' },
  { id: 'research', label: 'Education and research', line: 'Papers, study tools and courses' },
  { id: 'devtools', label: 'Developer tools', line: 'Testing, monitoring, CI and APIs' },
  { id: 'creative', label: 'Creative software', line: 'Design, video, audio and 3D apps' },
  { id: 'business', label: 'Payments and business', line: 'Payments, stores and customer chat' },
  { id: 'security', label: 'Auth and security', line: 'Sign-in, secrets and passwords' },
  { id: 'productivity', label: 'Productivity and collaboration', line: 'Chat, tasks, meetings and storage' },
];
export const CAT = Object.fromEntries(CATS.map((c) => [c.id, c]));

export const money = (n) => `$${Number.isInteger(Number(n)) ? Number(n) : Number(n).toFixed(2)}`;

// [kind, text]. "unk" means we haven't read this tool's plans yet.
export const freePlan = (t) => (t.has_free_plan === true ? ['good', 'Yes'] : t.has_free_plan === false ? ['bad', 'No'] : ['unk', 'Unchecked']);
export const paidFrom = (t) =>
  t.min_paid_monthly != null ? `${money(t.min_paid_monthly)}/mo` : t.has_free_plan == null ? 'Unchecked' : 'None listed';
