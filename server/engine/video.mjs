import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { pickBySeed } from './util.mjs';

const execFileAsync = promisify(execFile);
const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';
const FPS = 30;

const DIMS = {
  '16:9': { '720p': [1280, 720], '1080p': [1920, 1080] },
  '9:16': { '720p': [720, 1280], '1080p': [1080, 1920] },
  '1:1': { '720p': [720, 720], '1080p': [1080, 1080] },
  '4:3': { '720p': [960, 720], '1080p': [1440, 1080] },
};

export function dimsFor(aspect, resolution, override) {
  if (override && override.w && override.h) return [override.w, override.h];
  const table = DIMS[aspect] || DIMS['16:9'];
  return table[resolution === '720p' ? '720p' : '1080p'];
}

/* Film look chains (post-motion grade). */
const FILM_CHAINS = {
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

function resolveFilm(film, seed, palette) {
  if (film && film !== 'auto' && FILM_CHAINS[film]) return film;
  if (palette === 'noir') return 'noir';
  if (palette === 'anime') return 'anime';
  if (palette === 'neon' || palette === 'cyber') return 'cine';
  if (palette === 'cosmic' || palette === 'sakura') return 'dream';
  if (palette === 'arctic' || palette === 'ocean') return 'cold';
  return pickBySeed(AUTO_FILMS, seed, 'film');
}

function buildCamera(camera, { W, H, N, fps, dur }) {
  const E = Math.max(1, N - 1);
  const cx = 'iw/2-(iw/zoom/2)';
  const cy = 'ih/2-(ih/zoom/2)';
  const zp = (z, x = cx, y = cy) => ({
    type: 'zoompan',
    overscan: 2,
    motion: `zoompan=z='${z}':x='${x}':y='${y}':d=${N}:s=${W}x${H}:fps=${fps}`,
  });

  switch (camera) {
    case 'dolly-in':
      return zp(`1+0.24*on/${E}`);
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
    default:
      return zp(`1+0.24*on/${E}`);
  }
}

function audioSrc(dur) {
  const fadeOut = Math.max(0, dur - 0.9).toFixed(2);
  return `aevalsrc='0.085*sin(2*PI*55*t)+0.05*sin(2*PI*82.4*t)*(0.6+0.4*sin(2*PI*0.18*t))+0.03*sin(2*PI*164.8*t)*pow(sin(PI*mod(t\,2.5)/2.5)\,2)':s=48000:d=${dur},lowpass=f=1400,aecho=0.8:0.7:120|240:0.25|0.12,afade=t=in:d=0.6,afade=t=out:st=${fadeOut}:d=0.9`;
}

export async function renderVideo({
  keyframe, out, poster, aspect, resolution, duration, camera, film, seed, sound = true,
  watermark = false, prompt = '', dims = null, crf = 22,
}) {
  const [W, H] = dimsFor(aspect, resolution, dims);
  const fps = FPS;
  const dur = Math.max(1, Number(duration) || 5);
  const N = Math.round(dur * fps);

  const camId = camera && camera !== 'auto' && CAMERA_IDS.has(camera) ? camera : pickBySeed(AUTO_CAMERAS, seed, prompt);
  const cam = buildCamera(camId, { W, H, N, fps, dur });
  const filmId = resolveFilm(film, seed, prompt);
  const chain = FILM_CHAINS[filmId] || FILM_CHAINS.cine;

  const SW = Math.round((W * cam.overscan) / 2) * 2;
  const SH = Math.round((H * cam.overscan) / 2) * 2;
  let pre = watermark ? 'crop=iw:ih*0.94:0:0,' : '';
  pre += `scale=${SW}:${SH}:force_original_aspect_ratio=increase:flags=lanczos,crop=${SW}:${SH}`;

  const filter = `[0:v]${pre}${cam.motion ? ',' + cam.motion : ''},${chain},format=yuv420p[v]`;
  const inputArgs = cam.type === 'zoompan'
    ? ['-i', keyframe]
    : ['-loop', '1', '-framerate', String(fps), '-t', String(dur), '-i', keyframe];

  const args = ['-v', 'error', '-y', ...inputArgs];
  if (sound) args.push('-f', 'lavfi', '-i', audioSrc(dur));
  args.push('-filter_complex', filter, '-map', '[v]');
  if (sound) args.push('-map', '1:a', '-c:a', 'aac', '-b:a', '128k');
  else args.push('-an');
  args.push(
    '-frames:v', String(N), '-t', String(dur),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(crf), '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', out,
  );

  await execFileAsync(FFMPEG, args, { timeout: 240000, maxBuffer: 8 * 1024 * 1024 });

  await execFileAsync(
    FFMPEG,
    ['-v', 'error', '-y', '-ss', '0.3', '-i', out, '-frames:v', '1', '-q:v', '3', poster],
    { timeout: 60000 },
  );

  return { width: W, height: H, camera: camId, film: filmId, duration: dur };
}

export async function renderStill({ input, out, aspect, resolution, watermark = false, dims = null }) {
  const [W, H] = dimsFor(aspect, resolution, dims);
  let vf = watermark ? 'crop=iw:ih*0.94:0:0,' : '';
  vf += `scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H}`;
  await execFileAsync(
    FFMPEG,
    ['-v', 'error', '-y', '-i', input, '-vf', vf, '-frames:v', '1', '-q:v', '2', out],
    { timeout: 60000 },
  );
  return { width: W, height: H };
}
