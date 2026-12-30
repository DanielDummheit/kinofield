import type { CSSProperties } from 'react';
import type { Aspect, CommunityItem, EffectDef, Generation, Meta, ModelDef, ReusePayload } from './types';
import {
  ASPECTS, CAMERAS, CATEGORIES, COMMUNITY, DURATIONS, EFFECTS, FILMS, LIGHTING, MODELS, PALETTES, RESOLUTIONS,
} from '../engine/presets';
import { asset } from '../engine/util';
import { createGeneration as localCreate, deleteGeneration as localDelete, listGenerations } from '../engine/store';

/* The browser build has no server: every call below talks to the local engine. */

let metaPromise: Promise<Meta> | null = null;

function buildMeta(): Meta {
  const effects: EffectDef[] = EFFECTS.map((e) => ({
    ...e,
    aspect: e.aspect as Aspect,
    hasPreview: true,
    preview: asset(`showcase/effect-${e.id}.mp4`),
    poster: asset(`showcase/effect-${e.id}.jpg`),
  }));
  const community: CommunityItem[] = COMMUNITY.map((c) => ({
    ...c,
    aspect: (EFFECTS.find((e) => e.id === c.effect)?.aspect || '16:9') as Aspect,
    video: asset(`showcase/effect-${c.effect}.mp4`),
    poster: asset(`showcase/effect-${c.effect}.jpg`),
  }));
  return {
    models: MODELS as ModelDef[],
    cameras: CAMERAS,
    films: FILMS,
    palettes: PALETTES,
    lighting: LIGHTING,
    effects,
    community,
    categories: CATEGORIES,
    aspects: ASPECTS as Aspect[],
    resolutions: RESOLUTIONS as Meta['resolutions'],
    durations: DURATIONS as number[],
  };
}

export function fetchMeta(): Promise<Meta> {
  if (!metaPromise) {
    try {
      metaPromise = Promise.resolve(buildMeta());
    } catch (e) {
      metaPromise = null;
      return Promise.reject(e);
    }
  }
  return metaPromise;
}

export function isActive(g: Generation) {
  return g.status === 'queued' || g.status === 'processing';
}

export function fetchGenerations(limit = 60) {
  return listGenerations(limit);
}

export function createGeneration(body: Record<string, unknown>) {
  return localCreate(body);
}

export function deleteGeneration(id: string) {
  return localDelete(id);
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
