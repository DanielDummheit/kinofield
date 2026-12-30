import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import * as store from './engine/store.mjs';
import { enqueueJob, queueInfo } from './engine/jobs.mjs';
import {
  MODELS, CAMERAS, FILMS, PALETTES, LIGHTING, EFFECTS, COMMUNITY, CATEGORIES,
  ASPECTS, RESOLUTIONS, DURATIONS,
} from './engine/presets.mjs';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '30mb' }));

const PORT = Number(process.env.PORT || 3004);
const HOST = process.env.HOST || '0.0.0.0';
const DIST = path.join(store.ROOT, 'dist');

const clean = (s, max = 800) => String(s ?? '').slice(0, max);

const sets = {
  models: new Set(MODELS.map((x) => x.id)),
  cameras: new Set(CAMERAS.map((x) => x.id)),
  films: new Set(FILMS.map((x) => x.id)),
  palettes: new Set(PALETTES.map((x) => x.id)),
  lighting: new Set(LIGHTING.map((x) => x.id)),
  aspects: new Set(ASPECTS),
  resolutions: new Set(RESOLUTIONS),
  durations: new Set(DURATIONS),
};

function showcaseExists(id) {
  try {
    return fs.existsSync(path.join(store.SHOWCASE_DIR, `effect-${id}.mp4`));
  } catch {
    return false;
  }
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, name: 'kinofield', ...queueInfo() });
});

app.get('/api/meta', (req, res) => {
  const effects = EFFECTS.map((e) => {
    const has = showcaseExists(e.id);
    return {
      ...e,
      hasPreview: has,
      preview: has ? `/showcase/effect-${e.id}.mp4` : null,
      poster: has ? `/showcase/effect-${e.id}.jpg` : null,
    };
  });
  const community = COMMUNITY.map((c) => ({
    ...c,
    video: `/showcase/effect-${c.effect}.mp4`,
    poster: `/showcase/effect-${c.effect}.jpg`,
    aspect: EFFECTS.find((e) => e.id === c.effect)?.aspect || '16:9',
  }));
  res.json({
    models: MODELS, cameras: CAMERAS, films: FILMS, palettes: PALETTES, lighting: LIGHTING,
    effects, community, categories: CATEGORIES, aspects: ASPECTS, resolutions: RESOLUTIONS, durations: DURATIONS,
  });
});

app.get('/api/generations', (req, res) => {
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 80));
  const all = store.listGenerations();
  res.json({ generations: all.slice(0, limit), total: all.length, queue: queueInfo() });
});

app.get('/api/generations/:id', (req, res) => {
  const g = store.getGeneration(req.params.id);
  if (!g) return res.status(404).json({ error: 'Not found' });
  res.json(g);
});

app.post('/api/generations', (req, res) => {
  const b = req.body || {};
  const prompt = clean(b.prompt, 800).trim();
  const mode = b.mode === 'image' ? 'image' : 'video';

  const model = sets.models.has(b.model) ? b.model : MODELS[0].id;
  const aspect = sets.aspects.has(b.aspect) ? b.aspect : '16:9';
  const resolution = sets.resolutions.has(b.resolution) ? b.resolution : '1080p';
  const duration = sets.durations.has(Number(b.duration)) ? Number(b.duration) : 5;
  const camera = sets.cameras.has(b.camera) ? b.camera : 'auto';
  const film = sets.films.has(b.film) ? b.film : 'auto';
  const palette = sets.palettes.has(b.palette) ? b.palette : 'auto';
  const lighting = sets.lighting.has(b.lighting) ? b.lighting : 'auto';
  const sound = b.sound !== false;
  const seedNum = Number(b.seed);
  const seed = Number.isFinite(seedNum) && seedNum > 0 ? Math.floor(seedNum) % 1000000 : Math.floor(1 + Math.random() * 999999);

  const id = Date.now().toString(36) + crypto.randomBytes(3).toString('hex');

  let refFile = null;
  let refName = null;
  if (typeof b.reference === 'string' && b.reference.startsWith('data:image/')) {
    const m = /^data:image\/(png|jpe?g|webp);base64,(.+)$/i.exec(b.reference);
    if (m) {
      const buf = Buffer.from(m[2], 'base64');
      if (buf.length > 60 && buf.length <= 15 * 1024 * 1024) {
        const ext = m[1].toLowerCase() === 'jpeg' ? 'jpg' : m[1].toLowerCase();
        refFile = `ref-${id}.${ext}`;
        fs.writeFileSync(path.join(store.UPLOAD_DIR, refFile), buf);
        refName = clean(b.refName, 80) || 'reference';
      }
    }
  }

  if (!prompt && !refFile) return res.status(400).json({ error: 'Write a prompt first.' });
  if (mode === 'image' && refFile) {
    // Image mode is text-to-image; an uploaded reference is a video source.
    return res.status(400).json({ error: 'Switch to Video mode to animate a reference image.' });
  }

  const rec = {
    id, createdAt: Date.now(), prompt, mode, model, aspect, resolution, duration,
    camera, film, palette, lighting, sound, seed,
    source: refFile ? 'image' : 'text', refFile, refName,
    status: 'queued', progress: 0, stage: 'In queue',
  };
  store.addGeneration(rec);
  enqueueJob(id);
  res.status(201).json(rec);
});

app.delete('/api/generations/:id', (req, res) => {
  const g = store.getGeneration(req.params.id);
  if (!g) return res.status(404).json({ error: 'Not found' });
  if (g.status === 'processing' || g.status === 'queued') {
    return res.status(409).json({ error: 'This render is still in progress.' });
  }
  const files = [`${g.id}.mp4`, `${g.id}.jpg`, `${g.id}-key.jpg`, `${g.id}-key.png`, `${g.id}-key.webp`];
  for (const f of files) {
    try { fs.unlinkSync(path.join(store.MEDIA_DIR, f)); } catch { /* already gone */ }
  }
  if (g.refFile) {
    try { fs.unlinkSync(path.join(store.UPLOAD_DIR, g.refFile)); } catch { /* already gone */ }
  }
  store.removeGeneration(g.id);
  res.json({ ok: true });
});

app.use('/media', express.static(store.MEDIA_DIR, { maxAge: '7d', fallthrough: true }));
app.use('/showcase', express.static(store.SHOWCASE_DIR, { maxAge: '7d', fallthrough: true }));

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST, { index: false }));
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    if (req.path.startsWith('/api/') || req.path.startsWith('/media/') || req.path.startsWith('/showcase/')) return next();
    const index = path.join(DIST, 'index.html');
    if (fs.existsSync(index)) return res.sendFile(index);
    return next();
  });
}

app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API route' }));

app.listen(PORT, HOST, () => {
  console.log(`[kinofield] server ready on http://${HOST}:${PORT}`);
});
