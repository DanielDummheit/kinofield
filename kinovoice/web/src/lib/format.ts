export function hueFor(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return h;
}

export function initialsFor(name: string): string {
  const clean = name.replace(/[^A-Za-zÄÖÜäöüß]/g, '');
  if (!clean) return 'K';
  return clean.slice(0, 2).toUpperCase();
}

export function timeAgo(ts: number): string {
  const diff = Math.max(0, Date.now() - ts);
  const s = Math.floor(diff / 1000);
  if (s < 45) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} d ago`;
  return new Date(ts).toLocaleDateString();
}

export function genderLabel(gender: string): string {
  const g = gender.toLowerCase();
  if (g === 'female') return 'Female';
  if (g === 'male') return 'Male';
  return gender || 'Neutral';
}

export function genderColor(gender: string): string {
  const g = gender.toLowerCase();
  if (g === 'female') return 'text-pink';
  if (g === 'male') return 'text-sky-300';
  return 'text-mut';
}

export function formatBytes(bytes: number): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function fileNameFor(text: string, name: string): string {
  const slug = text.trim().toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28) || 'speech';
  const cleanName = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'voice';
  return `kinovoice-${slug.replace(/[^a-z0-9-]/g, '') || 'speech'}-${cleanName}.mp3`;
}

export const CATEGORIES: { id: 'all' | 'male' | 'female' | 'age' | 'character' | 'creator'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'male', label: 'Male' },
  { id: 'female', label: 'Female' },
  { id: 'age', label: 'Age' },
  { id: 'character', label: 'Character' },
  { id: 'creator', label: 'Creator' },
];

export const AGE_GROUPS: { id: string; label: string }[] = [
  { id: 'child', label: 'Child' },
  { id: 'teen', label: 'Teen' },
  { id: 'young', label: 'Young adult' },
  { id: 'adult', label: 'Adult' },
  { id: 'mature', label: 'Mature' },
  { id: 'senior', label: 'Senior' },
  { id: 'ageless', label: 'Ageless' },
];

export function signed(n: number, unit = ''): string {
  return `${n > 0 ? '+' : ''}${n}${unit}`;
}
