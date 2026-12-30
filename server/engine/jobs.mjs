import fs from 'node:fs';
import path from 'node:path';
import * as store from './store.mjs';
import { getModel } from './presets.mjs';
import { getKeyframe } from './keyframes.mjs';
import { renderVideo, renderStill, dimsFor } from './video.mjs';

const queue = [];
let active = false;

export function queueInfo() {
  return { active, queued: queue.length };
}

export function enqueueJob(id) {
  queue.push(id);
  pump();
}

async function pump() {
  if (active) return;
  active = true;
  try {
    while (queue.length) {
      const id = queue.shift();
      try {
        await processJob(id);
      } catch (e) {
        console.error('[job] crashed:', id, e?.message || e);
      }
    }
  } finally {
    active = false;
    // A job added in the tiny window before `active = false` is picked up here.
    if (queue.length) pump();
  }
}

async function processJob(id) {
  const g = store.getGeneration(id);
  if (!g) return;
  const upd = (patch) => store.updateGeneration(id, patch);
  const t0 = Date.now();

  try {
    upd({ status: 'processing', stage: 'Reading your prompt', progress: 6, startedAt: t0 });
    const model = getModel(g.model);
    const dims = dimsFor(g.aspect, g.resolution);

    let keyPath = null;
    let provider = 'procedural';
    let watermark = false;
    let engine = 'local';

    if (g.source === 'image' && g.refFile) {
      keyPath = path.join(store.UPLOAD_DIR, g.refFile);
      provider = 'reference';
      engine = 'reference';
      upd({ stage: 'Studying your reference', progress: 30, engine, provider });
    } else if (model.ai) {
      upd({ stage: 'Dreaming the first frame', progress: 16 });
      const r = await getKeyframe({
        prompt: g.prompt, aspect: g.aspect, seed: g.seed, model,
        palette: g.palette, lighting: g.lighting, film: g.film,
        width: dims[0], height: dims[1],
      });
      provider = r.provider;
      watermark = !!r.watermark;
      engine = provider === 'a0' || provider === 'pollinations' ? 'ai' : 'local';
      keyPath = path.join(store.MEDIA_DIR, `${id}-key.${r.ext}`);
      fs.writeFileSync(keyPath, r.buffer);
      upd({
        progress: 44, engine, provider,
        stage: engine === 'ai' ? 'First frame ready' : 'Painted on the local engine',
      });
    } else {
      upd({ stage: 'Painting the scene locally', progress: 22 });
      const r = await getKeyframe({
        prompt: g.prompt, aspect: g.aspect, seed: g.seed, model,
        palette: g.palette, lighting: g.lighting, film: g.film,
        width: dims[0], height: dims[1], forceLocal: true,
      });
      provider = 'procedural';
      engine = 'local';
      keyPath = path.join(store.MEDIA_DIR, `${id}-key.${r.ext}`);
      fs.writeFileSync(keyPath, r.buffer);
      upd({ progress: 44, engine, provider });
    }

    if (g.mode === 'image') {
      upd({ stage: 'Framing the still', progress: 72, engine, provider });
      const out = path.join(store.MEDIA_DIR, `${id}.jpg`);
      const res = await renderStill({
        input: keyPath, out, aspect: g.aspect, resolution: g.resolution, watermark,
      });
      upd({
        status: 'done', progress: 100, stage: 'Done',
        imageUrl: `/media/${id}.jpg`, posterUrl: `/media/${id}.jpg`,
        width: res.width, height: res.height,
        renderMs: Date.now() - t0, completedAt: Date.now(),
      });
      return;
    }

    upd({ stage: 'Directing the camera', progress: 56, engine, provider });
    const out = path.join(store.MEDIA_DIR, `${id}.mp4`);
    const poster = path.join(store.MEDIA_DIR, `${id}.jpg`);
    const res = await renderVideo({
      keyframe: keyPath, out, poster,
      aspect: g.aspect, resolution: g.resolution, duration: g.duration,
      camera: g.camera, film: g.film, seed: g.seed, sound: g.sound,
      watermark, prompt: g.prompt,
    });
    upd({ stage: 'Final cut', progress: 94 });
    upd({
      status: 'done', progress: 100, stage: 'Done',
      videoUrl: `/media/${id}.mp4`, posterUrl: `/media/${id}.jpg`,
      width: res.width, height: res.height,
      cameraUsed: res.camera, filmUsed: res.film,
      renderMs: Date.now() - t0, completedAt: Date.now(),
    });
  } catch (err) {
    console.error('[job] failed:', id, String(err?.stderr || err?.message || err).slice(0, 600));
    upd({
      status: 'error', stage: 'Failed',
      error: String(err?.stderr || err?.message || err).slice(0, 600),
      completedAt: Date.now(),
    });
  }
}
