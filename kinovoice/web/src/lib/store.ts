import type { Clip } from './types';

// Clips live in IndexedDB so they stay in this browser between visits.
// Nothing is uploaded or stored on a server. Each clip keeps its MP3 blob.
type StoredClip = Clip & { blob: Blob };

const DB_NAME = 'kinovoice-web';
const STORE = 'clips';
const MAX_CLIPS = 200;

let dbPromise: Promise<IDBDatabase | null> | null = null;
const urls = new Map<string, string>();
const memory = new Map<string, StoredClip>();

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function getAll(db: IDBDatabase): Promise<StoredClip[]> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => resolve((req.result as StoredClip[]) || []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

function urlFor(id: string, blob: Blob): string {
  let url = urls.get(id);
  if (!url) {
    url = URL.createObjectURL(blob);
    urls.set(id, url);
  }
  return url;
}

function toClip(rec: StoredClip): Clip | null {
  if (!rec || !rec.id || !(rec.blob instanceof Blob)) return null;
  const { blob, ...clip } = rec;
  return { ...clip, bytes: clip.bytes || blob.size, url: urlFor(clip.id, blob) };
}

async function prune(db: IDBDatabase | null): Promise<void> {
  if (!db) {
    while (memory.size > MAX_CLIPS) {
      const oldest = [...memory.values()].sort((a, b) => a.createdAt - b.createdAt)[0];
      memory.delete(oldest.id);
    }
    return;
  }
  try {
    const recs = await getAll(db);
    if (recs.length <= MAX_CLIPS) return;
    const extra = recs.sort((a, b) => a.createdAt - b.createdAt).slice(0, recs.length - MAX_CLIPS);
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE, 'readwrite');
      for (const rec of extra) tx.objectStore(STORE).delete(rec.id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    });
    for (const rec of extra) {
      const url = urls.get(rec.id);
      if (url) {
        URL.revokeObjectURL(url);
        urls.delete(rec.id);
      }
    }
  } catch {
    /* storage is best effort */
  }
}

export async function loadClips(): Promise<Clip[]> {
  const db = await openDb();
  if (!db) {
    return [...memory.values()]
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(toClip)
      .filter((c): c is Clip => Boolean(c));
  }
  const recs = await getAll(db);
  return recs
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(toClip)
    .filter((c): c is Clip => Boolean(c));
}

export async function saveClip(clip: Clip, blob: Blob): Promise<Clip> {
  const rec: StoredClip = { ...clip, url: '', blob };
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(rec);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  } else {
    memory.set(clip.id, rec);
  }
  const stored = toClip(rec);
  await prune(db);
  return stored || { ...clip, bytes: blob.size, url: urlFor(clip.id, blob) };
}

export async function removeClipRecord(id: string): Promise<void> {
  const db = await openDb();
  memory.delete(id);
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  const url = urls.get(id);
  if (url) {
    URL.revokeObjectURL(url);
    urls.delete(id);
  }
}
