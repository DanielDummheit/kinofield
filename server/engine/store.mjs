import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..', '..');
// DATA_DIR lets a host (Docker volume, Railway, Render, VPS) keep media and the gallery
// outside the app folder. Local runs use <project>/data as before.
const envData = process.env.DATA_DIR && process.env.DATA_DIR.trim();
export const DATA_DIR = envData ? path.resolve(envData) : path.join(ROOT, 'data');
export const MEDIA_DIR = path.join(DATA_DIR, 'media');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
export const SHOWCASE_DIR = path.join(DATA_DIR, 'showcase');
export const DB_FILE = path.join(DATA_DIR, 'generations.json');

for (const d of [DATA_DIR, MEDIA_DIR, UPLOAD_DIR, SHOWCASE_DIR]) fs.mkdirSync(d, { recursive: true });

let db = [];
try {
  const raw = fs.readFileSync(DB_FILE, 'utf8');
  db = JSON.parse(raw);
  if (!Array.isArray(db)) db = [];
} catch {
  db = [];
}

// Renders that were running when the server stopped can never finish.
let interrupted = false;
for (const g of db) {
  if (g && (g.status === 'queued' || g.status === 'processing')) {
    g.status = 'error';
    g.stage = 'Interrupted';
    g.error = 'The server restarted before this render finished. Load the settings and generate again.';
    interrupted = true;
  }
}
if (interrupted) saveDb();

export function saveDb() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  } catch (e) {
    console.error('[store] could not save db:', e?.message || e);
  }
}

export function listGenerations() {
  return [...db].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export function getGeneration(id) {
  return db.find((g) => g.id === id) || null;
}

export function addGeneration(g) {
  db.push(g);
  saveDb();
  return g;
}

export function updateGeneration(id, patch) {
  const g = getGeneration(id);
  if (!g) return null;
  Object.assign(g, patch);
  saveDb();
  return g;
}

export function removeGeneration(id) {
  const i = db.findIndex((g) => g.id === id);
  if (i >= 0) {
    db.splice(i, 1);
    saveDb();
    return true;
  }
  return false;
}
