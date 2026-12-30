// Copies the small ffmpeg.wasm worker files into public/ffmpeg. The 35 MB
// core (ffmpeg-core.js + .wasm) is loaded from the jsDelivr CDN at runtime,
// so the built site stays around 4 MB and fits any static host.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nm = path.join(root, 'node_modules');
const out = path.join(root, 'public', 'ffmpeg');
fs.mkdirSync(out, { recursive: true });

// Drop stale core files from older builds so they are not copied into dist/.
for (const old of ['ffmpeg-core.js', 'ffmpeg-core.wasm']) {
  try {
    fs.unlinkSync(path.join(out, old));
  } catch {
    /* not there */
  }
}

const files = [
  ['@ffmpeg/ffmpeg/dist/esm/worker.js', 'worker.js'],
  ['@ffmpeg/ffmpeg/dist/esm/const.js', 'const.js'],
  ['@ffmpeg/ffmpeg/dist/esm/utils.js', 'utils.js'],
  ['@ffmpeg/ffmpeg/dist/esm/errors.js', 'errors.js'],
];

for (const [srcRel, dest] of files) {
  const src = path.join(nm, srcRel);
  const dst = path.join(out, dest);
  if (!fs.existsSync(src)) {
    console.error(`[kinofield-web] missing ${srcRel}. Run npm install first.`);
    process.exit(1);
  }
  if (!fs.existsSync(dst) || fs.statSync(src).size !== fs.statSync(dst).size) {
    fs.copyFileSync(src, dst);
  }
}

console.log('[kinofield-web] ffmpeg core ready in public/ffmpeg');
