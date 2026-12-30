import type { Generation } from '../lib/types';
import {
  ASPECTS, CAMERAS, DURATIONS, FILMS, LIGHTING, MODELS, PALETTES, RESOLUTIONS, getModel,
} from './presets';
import { dimsFor, renderStill, renderVideo } from './render';
import { getKeyframe } from './keyframes';

/* ------------------------------------------------------------------ */
/* Local database (IndexedDB): gallery metadata + media blobs          */
/* ------------------------------------------------------------------ */

const DB_NAME = 'kinofield-web';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('generations')) db.createObjectStore('generations', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('files')) db.createObjectStore('files', { keyPath: 'key' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Local storage is not available.'));
    });
  }
  return dbPromise;
}

function idbRequest<T>(store: string, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const req = run(tx.objectStore(store));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('Local storage error.'));
      }),
  );
}

const idbAllGenerations = () => idbRequest<Generation[]>('generations', 'readonly', (s) => s.getAll());
const idbPutGeneration = (g: Generation) => idbRequest('generations', 'readwrite', (s) => s.put(g));
const idbDeleteGeneration = (id: string) => idbRequest('generations', 'readwrite', (s) => s.delete(id));
const idbPutFile = (key: string, blob: Blob) => idbRequest('files', 'readwrite', (s) => s.put({ key, blob }));
const idbGetFile = (key: string) =>
  idbRequest<{ key: string; blob: Blob } | undefined>('files', 'readonly', (s) => s.get(key)).then((r) => r?.blob || null);
const idbDeleteFile = (key: string) => idbRequest('files', 'readwrite', (s) => s.delete(key));

/* ------------------------------------------------------------------ */
/* In-memory state shared by every page                                 */
/* ------------------------------------------------------------------ */

const gens = new Map<string, Generation>();
const blobUrls = new Map<string, string>();
const refs = new Map<string, { dataUrl: string; refName: string }>();
let initPromise: Promise<void> | null = null;

export function initStore(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      try {
        const all = await idbAllGenerations();
        for (const g of all) {
          if (g.status === 'queued' || g.status === 'processing') {
            const fixed: Generation = {
              ...g,
              status: 'error',
              stage: 'Interrupted',
              progress: 0,
              error: 'This render stopped when the page was closed. Press Generate for a new take.',
            };
            gens.set(fixed.id, fixed);
            void persist(fixed);
          } else {
            gens.set(g.id, g);
          }
        }
      } catch (e) {
        console.warn('[kinofield] local storage unavailable, gallery stays in memory only', e);
      }
    })();
  }
  return initPromise;
}

function stored(g: Generation): Generation {
  const copy: Generation = { ...g };
  delete copy.videoUrl;
  delete copy.imageUrl;
  delete copy.posterUrl;
  return copy;
}

function persist(g: Generation): Promise<unknown> {
  return idbPutGeneration(stored(g)).catch((e) => console.warn('[kinofield] could not save to local storage', e));
}

function urlFor(key: string, blob: Blob): string {
  let url = blobUrls.get(key);
  if (!url) {
    url = URL.createObjectURL(blob);
    blobUrls.set(key, url);
  }
  return url;
}

async function materialize(g: Generation): Promise<Generation> {
  if (g.status !== 'done') return { ...g };
  try {
    if (g.mode === 'image') {
      let url = blobUrls.get(`${g.id}:image`);
      if (!url) {
        const blob = await idbGetFile(`${g.id}:image`);
        if (!blob) return { ...g };
        url = urlFor(`${g.id}:image`, blob);
      }
      return { ...g, imageUrl: url, posterUrl: url };
    }
    let videoUrl = blobUrls.get(`${g.id}:video`);
    if (!videoUrl) {
      const blob = await idbGetFile(`${g.id}:video`);
      if (!blob) return { ...g };
      videoUrl = urlFor(`${g.id}:video`, blob);
    }
    let posterUrl = blobUrls.get(`${g.id}:poster`);
    if (!posterUrl) {
      const blob = await idbGetFile(`${g.id}:poster`);
      if (blob) posterUrl = urlFor(`${g.id}:poster`, blob);
    }
    return { ...g, videoUrl, posterUrl };
  } catch {
    return { ...g };
  }
}

export async function listGenerations(limit = 60): Promise<{ generations: Generation[]; total: number }> {
  await initStore();
  const all = [...gens.values()].sort((a, b) => b.createdAt - a.createdAt);
  const slice = all.slice(0, Math.max(1, Math.min(200, limit)));
  const generations = await Promise.all(slice.map((g) => materialize(g)));
  return { generations, total: all.length };
}

function updateGeneration(id: string, patch: Partial<Generation>, save = false) {
  const cur = gens.get(id);
  if (!cur) return;
  const next: Generation = { ...cur, ...patch };
  gens.set(id, next);
  if (save) void persist(next);
}

/* ------------------------------------------------------------------ */
/* Render queue (one clip at a time)                                    */
/* ------------------------------------------------------------------ */

const queue: string[] = [];
let active = false;

function enqueueJob(id: string) {
  queue.push(id);
  void pump();
}

async function pump() {
  if (active) return;
  active = true;
  try {
    while (queue.length) {
      const id = queue.shift() as string;
      try {
        await processJob(id);
      } catch (e) {
        console.error('[kinofield] job crashed', id, e);
      }
    }
  } finally {
    active = false;
    if (queue.length) void pump();
  }
}

const pause = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

async function processJob(id: string) {
  const g = gens.get(id);
  if (!g) return;
  const t0 = Date.now();
  const model = getModel(g.model);
  const [W, H] = dimsFor(g.aspect, g.resolution);
  const upd = (patch: Partial<Generation>, save = false) => updateGeneration(id, patch, save);

  try {
    upd({ status: 'processing', stage: 'Reading your prompt', progress: 6 }, true);
    const ref = refs.get(id);

    upd({
      stage: ref ? 'Studying your reference' : model.ai ? 'Dreaming the first frame' : 'Painting the scene locally',
      progress: ref ? 24 : 14,
    });

    const key = await getKeyframe({
      prompt: g.prompt,
      aspect: g.aspect,
      seed: g.seed,
      model,
      palette: g.palette,
      lighting: g.lighting,
      film: g.film,
      width: W,
      height: H,
      reference: ref?.dataUrl ?? null,
      refName: ref?.refName ?? g.refName ?? null,
    });
    refs.delete(id);

    upd(
      {
        engine: key.engine,
        provider: key.provider,
        progress: key.engine === 'ai' ? 40 : 34,
        stage:
          key.engine === 'ai'
            ? 'First frame ready'
            : key.engine === 'reference'
              ? 'Reference ready'
              : 'Painted at full resolution',
      },
      true,
    );
    // Let the status repaint before the heavy encoder starts.
    await pause(40);

    if (g.mode === 'image') {
      upd({ stage: 'Framing the still', progress: 70 });
      const res = await renderStill({
        keyframe: key,
        aspect: g.aspect,
        resolution: g.resolution,
        watermark: key.watermark,
      });
      await idbPutFile(`${id}:image`, res.image).catch((e) => console.warn('[kinofield] could not save image', e));
      const url = urlFor(`${id}:image`, res.image);
      upd(
        {
          status: 'done',
          progress: 100,
          stage: 'Done',
          imageUrl: url,
          posterUrl: url,
          width: res.width,
          height: res.height,
          renderMs: Date.now() - t0,
        },
        true,
      );
      return;
    }

    upd({ stage: 'Directing the camera', progress: 52 });
    const res = await renderVideo({
      keyframe: key,
      aspect: g.aspect,
      resolution: g.resolution,
      duration: g.duration,
      camera: g.camera,
      film: g.film,
      palette: g.palette,
      seed: g.seed,
      sound: g.sound,
      watermark: key.watermark,
      prompt: g.prompt,
      onProgress: (p) => upd({ progress: 55 + Math.round(p * 40), stage: 'Encoding the clip' }),
    });
    upd({ stage: 'Final cut', progress: 97 });

    await idbPutFile(`${id}:video`, res.video).catch((e) => console.warn('[kinofield] could not save video', e));
    await idbPutFile(`${id}:poster`, res.poster).catch((e) => console.warn('[kinofield] could not save poster', e));
    const videoUrl = urlFor(`${id}:video`, res.video);
    const posterUrl = urlFor(`${id}:poster`, res.poster);
    upd(
      {
        status: 'done',
        progress: 100,
        stage: 'Done',
        videoUrl,
        posterUrl,
        width: res.width,
        height: res.height,
        cameraUsed: res.camera,
        filmUsed: res.film,
        renderMs: Date.now() - t0,
      },
      true,
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[kinofield] render failed:', msg);
    refs.delete(id);
    upd({
      status: 'error',
      stage: 'Failed',
      error: (msg || 'Something went wrong.').slice(0, 600),
    }, true);
  }
}

/* ------------------------------------------------------------------ */
/* Public API used by the pages                                         */
/* ------------------------------------------------------------------ */

const SETS = {
  models: new Set(MODELS.map((x) => x.id)),
  cameras: new Set(CAMERAS.map((x) => x.id)),
  films: new Set(FILMS.map((x) => x.id)),
  palettes: new Set(PALETTES.map((x) => x.id)),
  lighting: new Set(LIGHTING.map((x) => x.id)),
  aspects: new Set<string>(ASPECTS as string[]),
  resolutions: new Set<string>(RESOLUTIONS as string[]),
  durations: new Set<number>(DURATIONS as number[]),
};

const clean = (s: unknown, max = 800) => String(s ?? '').slice(0, max);

export async function createGeneration(body: Record<string, unknown>): Promise<Generation> {
  await initStore();
  const b = body || {};
  const prompt = clean(b.prompt, 800).trim();
  const mode = b.mode === 'image' ? 'image' : 'video';
  const modelId = SETS.models.has(String(b.model)) ? String(b.model) : MODELS[0].id;
  const aspect = SETS.aspects.has(String(b.aspect)) ? (String(b.aspect) as Generation['aspect']) : '16:9';
  const resolution = SETS.resolutions.has(String(b.resolution))
    ? (String(b.resolution) as Generation['resolution'])
    : '1080p';
  const duration = SETS.durations.has(Number(b.duration)) ? Number(b.duration) : 5;
  const camera = SETS.cameras.has(String(b.camera)) ? String(b.camera) : 'auto';
  const film = SETS.films.has(String(b.film)) ? String(b.film) : 'auto';
  const palette = SETS.palettes.has(String(b.palette)) ? String(b.palette) : 'auto';
  const lighting = SETS.lighting.has(String(b.lighting)) ? String(b.lighting) : 'auto';
  const sound = b.sound !== false;
  const seedNum = Number(b.seed);
  const seed =
    Number.isFinite(seedNum) && seedNum > 0 ? Math.floor(seedNum) % 1000000 : Math.floor(1 + Math.random() * 999999);

  let reference: string | null = null;
  let refName: string | null = null;
  if (typeof b.reference === 'string' && b.reference.startsWith('data:image/')) {
    const m = /^data:image\/(png|jpe?g|webp);base64,(.+)$/i.exec(b.reference);
    if (m) {
      const bytes = Math.floor((m[2].length * 3) / 4);
      if (bytes > 60 && bytes <= 15 * 1024 * 1024) {
        reference = b.reference;
        refName = clean(b.refName, 80) || 'reference';
      }
    }
  }

  if (!prompt && !reference) throw new Error('Write a prompt first.');
  if (mode === 'image' && reference) throw new Error('Switch to Video mode to animate a reference image.');

  const id = Date.now().toString(36) + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');
  const rec: Generation = {
    id,
    createdAt: Date.now(),
    prompt,
    mode,
    model: modelId,
    aspect,
    resolution,
    duration,
    camera,
    film,
    palette,
    lighting,
    sound,
    seed,
    source: reference ? 'image' : 'text',
    refName,
    status: 'queued',
    progress: 0,
    stage: 'In queue',
  };

  if (reference) refs.set(id, { dataUrl: reference, refName: refName || 'reference' });
  gens.set(id, rec);
  void persist(rec);
  enqueueJob(id);
  return { ...rec };
}

export async function deleteGeneration(id: string): Promise<{ ok: boolean }> {
  await initStore();
  const g = gens.get(id);
  if (!g) throw new Error('Not found');
  if (g.status === 'processing' || g.status === 'queued') throw new Error('This render is still in progress.');
  gens.delete(id);
  refs.delete(id);
  for (const kind of ['video', 'poster', 'image']) {
    const key = `${id}:${kind}`;
    const url = blobUrls.get(key);
    if (url) {
      URL.revokeObjectURL(url);
      blobUrls.delete(key);
    }
    await idbDeleteFile(key).catch(() => {});
  }
  await idbDeleteGeneration(id).catch(() => {});
  return { ok: true };
}
