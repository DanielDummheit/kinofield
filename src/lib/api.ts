import type { CSSProperties } from 'react';
import type { Generation, Meta, ReusePayload } from './types';

export async function json<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    /* not JSON */
  }
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data as T;
}

let metaPromise: Promise<Meta> | null = null;

export function fetchMeta(): Promise<Meta> {
  if (!metaPromise) {
    metaPromise = json<Meta>('/api/meta').catch((e) => {
      metaPromise = null;
      throw e;
    });
  }
  return metaPromise;
}

export function isActive(g: Generation) {
  return g.status === 'queued' || g.status === 'processing';
}

export function fetchGenerations(limit = 60) {
  return json<{ generations: Generation[]; total: number }>(`/api/generations?limit=${limit}`);
}

export function createGeneration(body: Record<string, unknown>) {
  return json<Generation>('/api/generations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export function deleteGeneration(id: string) {
  return json<{ ok: boolean }>(`/api/generations/${id}`, { method: 'DELETE' });
}

export function storeReuse(g: Generation) {
  const payload: ReusePayload = {
    prompt: g.prompt,
    mode: g.mode,
    model: g.model,
    aspect: g.aspect,
    resolution: g.resolution,
    duration: g.duration,
    camera: g.camera,
    film: g.film,
    palette: g.palette,
    lighting: g.lighting,
    sound: g.sound,
  };
  try {
    sessionStorage.setItem('kf:reuse', JSON.stringify(payload));
  } catch {
    /* storage may be unavailable */
  }
}

export function takeReuse(): ReusePayload | null {
  try {
    const raw = sessionStorage.getItem('kf:reuse');
    if (!raw) return null;
    sessionStorage.removeItem('kf:reuse');
    return JSON.parse(raw) as ReusePayload;
  } catch {
    return null;
  }
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Could not read the file'));
    r.readAsDataURL(file);
  });
}

export function aspectStyle(a: string): CSSProperties {
  return { aspectRatio: a.replace(':', ' / ') };
}

export const MODEL_PREVIEW: Record<string, string> = {
  'cine-2-5': 'lunar-orbit',
  'anime-3': 'anime-dawn',
  'dream-1': 'dream-garden',
  'motion-2': 'coastal-drive',
};

export function engineLabel(g: Generation): { label: string; tone: 'ai' | 'local' | 'ref' } {
  if (g.engine === 'reference') return { label: 'Your reference', tone: 'ref' };
  if (g.engine === 'ai') return { label: 'AI first frame', tone: 'ai' };
  return { label: 'Local engine', tone: 'local' };
}

export function downloadName(g: Generation) {
  const ext = g.mode === 'image' ? 'jpg' : 'mp4';
  return `kinofield-${g.prompt.slice(0, 32).replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'clip'}-${g.id.slice(-4)}.${ext}`;
}
