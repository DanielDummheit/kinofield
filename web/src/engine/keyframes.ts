import { buildAiPrompt } from './presets';
import type { ModelDef } from '../lib/types';
import { proceduralKeyframe } from './painter';

export type KeyframeProvider = 'a0' | 'pollinations' | 'procedural' | 'reference';

export interface Keyframe {
  blob: Blob;
  ext: 'jpg' | 'png' | 'webp';
  provider: KeyframeProvider;
  engine: 'ai' | 'local' | 'reference';
  watermark: boolean;
}

export interface KeyframeInput {
  prompt: string;
  aspect: string;
  seed: number;
  model: ModelDef;
  palette?: string;
  lighting?: string;
  film?: string;
  width: number;
  height: number;
  reference?: string | null;
  refName?: string | null;
}

async function fetchWithTimeout(url: string, ms: number): Promise<Response> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { signal: ctrl.signal, redirect: 'follow' });
  } finally {
    window.clearTimeout(timer);
  }
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(',');
  const head = dataUrl.slice(0, comma);
  const body = dataUrl.slice(comma + 1);
  const mime = /data:([^;]+)/.exec(head)?.[1] || 'image/jpeg';
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/* Free, keyless image services. Both allow browser requests from any origin. */

async function fetchPollinations(prompt: string, width: number, height: number, seed: number): Promise<Keyframe | null> {
  try {
    const w = Math.min(1920, Math.max(256, Math.round(width)));
    const h = Math.min(1920, Math.max(256, Math.round(height)));
    const u = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${w}&height=${h}&seed=${encodeURIComponent(seed)}&nologo=true&referrer=kinofield.studio`;
    const res = await fetchWithTimeout(u, 45000);
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.startsWith('image/')) return null;
    const blob = await res.blob();
    if (blob.size < 2000) return null;
    const ext = ct.includes('png') ? 'png' : 'jpg';
    return { blob, ext, provider: 'pollinations', engine: 'ai', watermark: true };
  } catch {
    return null;
  }
}

async function fetchA0(prompt: string, aspect: string, seed: number): Promise<Keyframe | null> {
  try {
    const u = `https://api.a0.dev/assets/image?text=${encodeURIComponent(prompt)}&aspect=${encodeURIComponent(aspect)}&seed=${encodeURIComponent(seed)}`;
    const res = await fetchWithTimeout(u, 35000);
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.startsWith('image/')) return null;
    const blob = await res.blob();
    if (blob.size < 2000) return null;
    const ext = ct.includes('png') ? 'png' : ct.includes('webp') ? 'webp' : 'jpg';
    return { blob, ext, provider: 'a0', engine: 'ai', watermark: false };
  } catch {
    return null;
  }
}

/**
 * Builds the first frame at the best available resolution:
 * - uploaded reference image: used as-is (native resolution)
 * - AI models: free AI image service with the largest output (1024 px), then a0.dev,
 *   then the local painter drawn natively at the full output size
 * - Motion 2: local painter at the full output size
 * The server build used the small a0.dev image first (672 px), so this path is
 * never softer than the server build and usually sharper.
 */
export async function getKeyframe(input: KeyframeInput): Promise<Keyframe> {
  if (input.reference && /^data:image\/(png|jpe?g|webp);base64,/i.test(input.reference)) {
    const m = /^data:image\/(png|jpe?g|webp);base64,/i.exec(input.reference);
    const raw = (m?.[1] || 'jpeg').toLowerCase();
    const ext: 'jpg' | 'png' | 'webp' = raw === 'png' ? 'png' : raw === 'webp' ? 'webp' : 'jpg';
    return { blob: dataUrlToBlob(input.reference), ext, provider: 'reference', engine: 'reference', watermark: false };
  }

  const aiPrompt = buildAiPrompt(input.prompt, {
    model: input.model.id,
    palette: input.palette,
    lighting: input.lighting,
    film: input.film,
  });

  if (input.model.ai) {
    const high = await fetchPollinations(aiPrompt, input.width, input.height, input.seed);
    if (high) return high;
    const fallback = await fetchA0(aiPrompt, input.aspect, input.seed);
    if (fallback) return fallback;
  }

  const blob = await proceduralKeyframe({
    prompt: input.prompt,
    palette: input.palette || 'auto',
    seed: input.seed,
    width: input.width,
    height: input.height,
  });
  return { blob, ext: 'jpg', provider: 'procedural', engine: 'local', watermark: false };
}
