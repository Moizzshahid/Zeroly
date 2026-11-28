export const CATS = [
  { id: 'text', label: 'Text and chat', line: 'Chatbots and language-model APIs' },
  { id: 'code', label: 'Code', line: 'Editors, agents and local runners' },
  { id: 'image', label: 'Image', line: 'Generators and editors' },
  { id: 'video', label: 'Video', line: 'Generators and editors' },
  { id: 'voice', label: 'Voice and audio', line: 'Speech, music and transcription' },
  { id: 'design', label: 'Design', line: 'Interfaces, slides and brand' },
  { id: 'hosting', label: 'Hosting', line: 'Deploy sites, apps and backends' },
  { id: 'data', label: 'Databases', line: 'Postgres, vectors and caches' },
];
export const CAT = Object.fromEntries(CATS.map((c) => [c.id, c]));

// Each returns [kind, text]. "unk" means we simply haven't confirmed it yet.
export const card = (v) => (v === true ? ['bad', 'Required'] : v === false ? ['good', 'Not needed'] : ['unk', 'Unchecked']);
export const pk = (v) => (v === true ? ['good', 'Works'] : v === false ? ['bad', 'Blocked'] : ['unk', 'Unchecked']);
export const api = (v) => (v === true ? ['good', 'Yes'] : v === false ? ['unk', 'No'] : ['unk', 'Unchecked']);
