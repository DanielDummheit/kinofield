import { FFmpeg } from '@ffmpeg/ffmpeg';
import { asset, pickBySeed } from './util';
import type { Keyframe } from './keyframes';

export const FPS = 30;
// The server build encoded with libx264 at CRF 22 (veryfast). The browser build uses
// CRF 19 so clips keep more detail in gradients and fast camera moves.
export const CRF = 19;

const DIMS: Record<string, Record<string, [number, number]>> = {
  '16:9': { '720p': [1280, 720], '1080p': [1920, 1080] },
  '9:16': { '720p': [720, 1280], '1080p': [1080, 1920] },
  '1:1': { '720p': [720, 720], '1080p': [1080, 1080] },
  '4:3': { '720p': [960, 720], '1080p': [1440, 1080] },
};

export function dimsFor(aspect: string, resolution: string): [number, number] {
  const table = DIMS[aspect] || DIMS['16:9'];
  return table[resolution === '720p' ? '720p' : '1080p'];
}

/* Film look chains (post-motion grade) — identical to the server engine. */
const FILM_CHAINS: Record<string, string> = {
  digital: `eq=contrast=1.04:saturation=1.06,unsharp=5:5:0.4`,
  cine: `eq=contrast=1.08:saturation=1.14,colorbalance=rs=-0.04:bs=0.06:rh=0.07:bh=-0.05,curves=all='0/0 0.25/0.23 0.75/0.79 1/1'`,
  '35mm': `eq=contrast=1.07:saturation=1.04:gamma=0.98,colorbalance=rh=0.05:bh=-0.03,noise=alls=6:allf=t+u,vignette=angle=0.69`,
  golden: `colortemperature=temperature=4800:mix=0.6,eq=contrast=1.05:saturation=1.12,colorbalance=rh=0.08:bh=-0.06`,
  cold: `colortemperature=temperature=8200:mix=0.6,eq=contrast=1.07:saturation=0.95:brightness=-0.01,colorbalance=rs=-0.05:bs=0.09`,
  noir: `hue=s=0,eq=contrast=1.28:brightness=-0.03,curves=all='0/0 0.5/0.56 1/1',noise=alls=7:allf=t,vignette=angle=0.69`,
  vhs: `eq=contrast=1.06:saturation=1.22:brightness=0.01,noise=alls=14:allf=t,rgbashift=rh=2:bh=-2,vignette=angle=0.75`,
  anime: `eq=contrast=1.09:saturation=1.32:brightness=0.02,unsharp=5:5:0.8`,
  dream: `gblur=sigma=1.4,eq=contrast=0.98:saturation=1.2:brightness=0.03,colorbalance=rs=0.04:bs=0.05`,
};

const AUTO_FILMS = ['cine', '35mm', 'golden', 'cold', 'digital'];
const AUTO_CAMERAS = ['dolly-in', 'pan-right', 'crane-up', 'orbit', 'bullet-time', 'crash-zoom'];
const CAMERA_IDS = new Set([
  'crash-zoom', 'dolly-in', 'dolly-out', 'pan-right', 'pan-left', 'crane-up', 'orbit',
  'handheld', 'whip-pan', 'bullet-time', 'zoom-pulse', 'fpv', 'static',
]);

function resolveFilm(film: string, seed: number, palette: string): string {
  if (film && film !== 'auto' && FILM_CHAINS[film]) return film;
  if (palette === 'noir') return 'noir';
  if (palette === 'anime') return 'anime';
  if (palette === 'neon' || palette === 'cyber') return 'cine';
  if (palette === 'cosmic' || palette === 'sakura') return 'dream';
  if (palette === 'arctic' || palette === 'ocean') return 'cold';
  return pickBySeed(AUTO_FILMS, seed, 'film');
}

interface CameraPlan {
  type: 'zoompan' | 'loop';
  overscan: number;
  motion: string | null;
}

function buildCamera(camera: string, { W, H, N, fps, dur }: { W: number; H: number; N: number; fps: number; dur: number }): CameraPlan {
  const E = Math.max(1, N - 1);
  const cx = 'iw/2-(iw/zoom/2)';
  const cy = 'ih/2-(ih/zoom/2)';
  const zp = (z: string, x = cx, y = cy): CameraPlan => ({
    type: 'zoompan',
    overscan: 2,
    motion: `zoompan=z='${z}':x='${x}':y='${y}':d=${N}:s=${W}x${H}:fps=${fps}`,
  });

  switch (camera) {
    case 'dolly-out':
      return zp(`1.24-0.24*on/${E}`);
    case 'crash-zoom': {
      const F = Math.min(20, Math.max(8, Math.round(N * 0.16)));
      const rest = Math.max(1, E - F);
      return zp(`if(lt(on,${F}),1+1.45*pow(on/${F},3),2.45+0.12*(on-${F})/${rest})`);
    }
    case 'pan-right':
      return zp('1.26', `(iw-iw/zoom)*on/${E}`, cy);
    case 'pan-left':
      return zp('1.26', `(iw-iw/zoom)*(1-on/${E})`, cy);
    case 'crane-up':
      return zp('1.24', cx, `(ih-ih/zoom)*(1-on/${E})`);
    case 'bullet-time':
      return zp(`1+0.42*(1-pow(1-on/${E},2.2))`);
    case 'zoom-pulse':
      return zp(`1.14+0.10*sin(2*PI*3*on/${N})`);
    case 'fpv':
      return zp(`1.12+0.85*pow(on/${E},2)`, `(iw-iw/zoom)*(0.15+0.65*on/${E})`, `(ih-ih/zoom)*(0.2+0.55*pow(on/${E},1.6))`);
    case 'handheld':
      return {
        type: 'loop',
        overscan: 1.14,
        motion: `crop=${W}:${H}:x='(in_w-out_w)/2+(in_w-out_w)/2*(0.45*sin(t*0.7)+0.35*sin(t*2.9)+0.2*sin(t*6.1))':y='(in_h-out_h)/2+(in_h-out_h)/2*(0.4*cos(t*0.6)+0.35*sin(t*2.3)+0.2*sin(t*5.3))'`,
      };
    case 'orbit':
      return {
        type: 'loop',
        overscan: 1.2,
        motion: `rotate=a='0.05*sin(2*PI*t/${dur}*0.8)':fillcolor=black,crop=${W}:${H}:(iw-ow)/2+(iw-ow)/2*0.25*sin(t*0.9):(ih-oh)/2`,
      };
    case 'whip-pan':
      return {
        type: 'loop',
        overscan: 1.7,
        motion: `crop=${W}:${H}:x='(in_w-out_w)*(1-pow(1-min(t/0.7,1),3))':y='(in_h-out_h)/2',tmix=frames=3:weights='1 2 1'`,
      };
    case 'static':
      return { type: 'loop', overscan: 1.0, motion: null };
    case 'dolly-in':
    default:
      return zp(`1+0.24*on/${E}`);
  }
}

function audioSrc(dur: number): string {
  const fadeOut = Math.max(0, dur - 0.9).toFixed(2);
  return `aevalsrc='0.085*sin(2*PI*55*t)+0.05*sin(2*PI*82.4*t)*(0.6+0.4*sin(2*PI*0.18*t))+0.03*sin(2*PI*164.8*t)*pow(sin(PI*mod(t\\,2.5)/2.5)\\,2)':s=48000:d=${dur},lowpass=f=1400,aecho=0.8:0.7:120|240:0.25|0.12,afade=t=in:d=0.6,afade=t=out:st=${fadeOut}:d=0.9`;
}

/* ------------------------------------------------------------------ */
/* ffmpeg.wasm (single thread, self-hosted core)                       */
/* ------------------------------------------------------------------ */

let ffmpeg: FFmpeg | null = null;
let loading: Promise<FFmpeg> | null = null;
let logs: string[] = [];
let progressCb: ((p: number) => void) | null = null;

function lastLogs(): string {
  return logs.slice(-4).join(' | ').replace(/\s+/g, ' ').trim();
}

export function resetEngine() {
  try {
    ffmpeg?.terminate();
  } catch {
    /* worker already gone */
  }
  ffmpeg = null;
  loading = null;
}

async function loadFFmpeg(): Promise<FFmpeg> {
  if (ffmpeg?.loaded) return ffmpeg;
  if (loading) return loading;
  loading = (async () => {
    const ff = new FFmpeg();
    ff.on('log', ({ message }) => {
      logs.push(message);
      if (logs.length > 60) logs.shift();
    });
    ff.on('progress', ({ progress }) => {
      if (progressCb && Number.isFinite(progress)) progressCb(Math.max(0, Math.min(1, progress)));
    });
    // The core is ~35 MB: load it from the CDN (immutable cache) so the static
    // site stays small. Set VITE_FFMPEG_CORE_BASE to self-host the core instead.
    const coreBase = (
      import.meta.env.VITE_FFMPEG_CORE_BASE || 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.13.0/dist/esm'
    ).replace(/\/$/, '');
    await ff.load({
      coreURL: `${coreBase}/ffmpeg-core.js`,
      wasmURL: `${coreBase}/ffmpeg-core.wasm`,
      classWorkerURL: asset('ffmpeg/worker.js'),
    });
    ffmpeg = ff;
    return ff;
  })().catch((e) => {
    loading = null;
    ffmpeg = null;
    throw e;
  });
  return loading;
}

async function writeBlob(ff: FFmpeg, name: string, blob: Blob) {
  await ff.writeFile(name, new Uint8Array(await blob.arrayBuffer()));
}

async function readBlob(ff: FFmpeg, name: string, type: string): Promise<Blob> {
  const data = await ff.readFile(name);
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type });
}

async function rm(ff: FFmpeg, ...names: string[]) {
  for (const n of names) {
    try {
      await ff.deleteFile(n);
    } catch {
      /* already gone */
    }
  }
}

export interface RenderVideoInput {
  keyframe: Keyframe;
  aspect: string;
  resolution: string;
  duration: number;
  camera: string;
  film: string;
  palette?: string;
  seed: number;
  sound: boolean;
  watermark: boolean;
  prompt: string;
  onProgress?: (p: number) => void;
}

export interface RenderVideoResult {
  video: Blob;
  poster: Blob;
  width: number;
  height: number;
  camera: string;
  film: string;
  duration: number;
}

export async function renderVideo(input: RenderVideoInput): Promise<RenderVideoResult> {
  const { keyframe, aspect, resolution, duration, camera, film, palette, seed, sound, watermark, prompt, onProgress } = input;
  const [W, H] = dimsFor(aspect, resolution);
  const fps = FPS;
  const dur = Math.max(1, Number(duration) || 5);
  const N = Math.round(dur * fps);

  const camId = camera && camera !== 'auto' && CAMERA_IDS.has(camera) ? camera : pickBySeed(AUTO_CAMERAS, seed, prompt);
  const cam = buildCamera(camId, { W, H, N, fps, dur });
  const filmId = resolveFilm(film, seed, palette || '');
  const chain = FILM_CHAINS[filmId] || FILM_CHAINS.cine;

  const SW = Math.round((W * cam.overscan) / 2) * 2;
  const SH = Math.round((H * cam.overscan) / 2) * 2;
  let pre = watermark ? 'crop=iw:ih*0.94:0:0,' : '';
  pre += `scale=${SW}:${SH}:force_original_aspect_ratio=increase:flags=lanczos,crop=${SW}:${SH}`;

  const filter = `[0:v]${pre}${cam.motion ? ',' + cam.motion : ''},${chain},format=yuv420p[v]`;
  const keyName = `key.${keyframe.ext}`;
  const outName = 'out.mp4';
  const posterName = 'poster.jpg';

  const inputArgs = cam.type === 'zoompan'
    ? ['-i', keyName]
    : ['-loop', '1', '-framerate', String(fps), '-t', String(dur), '-i', keyName];

  const args = ['-v', 'error', '-y', ...inputArgs];
  if (sound) args.push('-f', 'lavfi', '-i', audioSrc(dur));
  args.push('-filter_complex', filter, '-map', '[v]');
  if (sound) args.push('-map', '1:a', '-c:a', 'aac', '-b:a', '128k');
  else args.push('-an');
  args.push(
    '-frames:v', String(N), '-t', String(dur),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(CRF), '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', outName,
  );

  const ff = await loadFFmpeg();
  await writeBlob(ff, keyName, keyframe.blob);
  progressCb = onProgress || null;
  logs = [];
  try {
    let code: number;
    try {
      code = await ff.exec(args, 900000);
    } catch (e) {
      resetEngine();
      throw e;
    }
    if (code !== 0) throw new Error(lastLogs() || `The video encoder stopped with code ${code}.`);

    const posterArgs = ['-v', 'error', '-y', '-ss', '0.3', '-i', outName, '-frames:v', '1', '-q:v', '2', posterName];
    let pcode: number;
    try {
      pcode = await ff.exec(posterArgs, 120000);
    } catch (e) {
      resetEngine();
      throw e;
    }
    if (pcode !== 0) throw new Error(lastLogs() || `Could not build the poster frame (${pcode}).`);

    const video = await readBlob(ff, outName, 'video/mp4');
    const poster = await readBlob(ff, posterName, 'image/jpeg');
    return { video, poster, width: W, height: H, camera: camId, film: filmId, duration: dur };
  } finally {
    progressCb = null;
    await rm(ff, keyName, outName, posterName);
  }
}

export async function renderStill(input: {
  keyframe: Keyframe;
  aspect: string;
  resolution: string;
  watermark: boolean;
  onProgress?: (p: number) => void;
}): Promise<{ image: Blob; width: number; height: number }> {
  const { keyframe, aspect, resolution, watermark, onProgress } = input;
  const [W, H] = dimsFor(aspect, resolution);
  let vf = watermark ? 'crop=iw:ih*0.94:0:0,' : '';
  vf += `scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H}`;

  const keyName = `key.${keyframe.ext}`;
  const outName = 'still.jpg';
  const args = ['-v', 'error', '-y', '-i', keyName, '-vf', vf, '-frames:v', '1', '-q:v', '2', outName];

  const ff = await loadFFmpeg();
  await writeBlob(ff, keyName, keyframe.blob);
  progressCb = onProgress || null;
  logs = [];
  try {
    let code: number;
    try {
      code = await ff.exec(args, 180000);
    } catch (e) {
      resetEngine();
      throw e;
    }
    if (code !== 0) throw new Error(lastLogs() || `The image encoder stopped with code ${code}.`);
    const image = await readBlob(ff, outName, 'image/jpeg');
    return { image, width: W, height: H };
  } finally {
    progressCb = null;
    await rm(ff, keyName, outName);
  }
}
