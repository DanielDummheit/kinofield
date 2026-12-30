// Seeds the showcase clips (effect previews) with the same engine users get.
import fs from 'node:fs';
import path from 'node:path';
import * as store from '../engine/store.mjs';
import { EFFECTS, getModel } from '../engine/presets.mjs';
import { getKeyframe } from '../engine/keyframes.mjs';
import { renderVideo } from '../engine/video.mjs';

const force = process.argv.includes('--force');
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? onlyArg.split('=')[1] : null;

const PREVIEW = {
  '16:9': { w: 864, h: 486 },
  '9:16': { w: 486, h: 864 },
  '1:1': { w: 640, h: 640 },
  '4:3': { w: 640, h: 480 },
};
const KEY = {
  '16:9': { w: 1600, h: 900 },
  '9:16': { w: 900, h: 1600 },
  '1:1': { w: 1280, h: 1280 },
  '4:3': { w: 1440, h: 1080 },
};

const tmp = path.join(store.DATA_DIR, 'tmp');
fs.mkdirSync(tmp, { recursive: true });

let ok = 0;
let failed = 0;

for (let i = 0; i < EFFECTS.length; i++) {
  const e = EFFECTS[i];
  if (only && e.id !== only) continue;
  const out = path.join(store.SHOWCASE_DIR, `effect-${e.id}.mp4`);
  const poster = path.join(store.SHOWCASE_DIR, `effect-${e.id}.jpg`);
  if (!force && fs.existsSync(out) && fs.existsSync(poster)) {
    console.log(`skip ${e.id} (already seeded)`);
    ok++;
    continue;
  }
  const t0 = Date.now();
  const model = getModel(e.model);
  const kd = KEY[e.aspect];
  try {
    const r = await getKeyframe({
      prompt: e.prompt, aspect: e.aspect, seed: 1000 + i, model,
      palette: e.palette, lighting: e.lighting, film: e.film,
      width: kd.w, height: kd.h,
    });
    const keyPath = path.join(tmp, `effect-${e.id}-key.${r.ext}`);
    fs.writeFileSync(keyPath, r.buffer);
    const res = await renderVideo({
      keyframe: keyPath, out, poster,
      aspect: e.aspect, resolution: '720p', duration: 4,
      camera: e.camera, film: e.film, seed: 1000 + i, sound: false,
      watermark: !!r.watermark, prompt: e.prompt,
      dims: PREVIEW[e.aspect], crf: 26,
    });
    console.log(`ok   ${e.id.padEnd(16)} [${r.provider}] ${res.width}x${res.height} cam=${res.camera} film=${res.film} ${Date.now() - t0}ms`);
    ok++;
  } catch (err) {
    console.error(`FAIL ${e.id}:`, String(err?.stderr || err?.message || err).slice(0, 500));
    failed++;
  }
}

console.log(`done: ${ok} ok, ${failed} failed`);
process.exit(failed ? 1 : 0);
