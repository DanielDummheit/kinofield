// Copies the ffmpeg.wasm core + worker files into public/ffmpeg so the app
// serves them from its own origin (works offline from any static host).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nm = path.join(root, 'node_modules');
const out = path.join(root, 'public', 'ffmpeg');
fs.mkdirSync(out, { recursive: true });

const files = [
  ['@ffmpeg/core/dist/esm/ffmpeg-core.js', 'ffmpeg-core.js'],
  ['@ffmpeg/core/dist/esm/ffmpeg-core.wasm', 'ffmpeg-core.wasm'],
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
