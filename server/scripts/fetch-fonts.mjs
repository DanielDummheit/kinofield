// Downloads the open-source fonts used by the UI (SIL Open Font License) from Google Fonts.
// The font files are not stored in the repository; run this once locally (`npm run fonts`)
// or let the Docker build do it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir = path.join(root, 'public', 'fonts');
fs.mkdirSync(dir, { recursive: true });

const FONTS = [
  { file: 'Archivo.ttf', url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/archivo/Archivo%5Bwdth%2Cwght%5D.ttf' },
  { file: 'ArchivoBlack.ttf', url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/archivoblack/ArchivoBlack-Regular.ttf' },
  { file: 'Inter.ttf', url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/inter/Inter%5Bopsz%2Cwght%5D.ttf' },
  { file: 'SpaceGrotesk.ttf', url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/spacegrotesk/SpaceGrotesk%5Bwght%5D.ttf' },
];

let failed = 0;
for (const f of FONTS) {
  const out = path.join(dir, f.file);
  try {
    const res = await fetch(f.url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 50_000) throw new Error('downloaded file is too small');
    fs.writeFileSync(out, buf);
    console.log(`ok   ${f.file} ${(buf.length / 1024).toFixed(0)} KB`);
  } catch (e) {
    console.error(`FAIL ${f.file}: ${e.message}`);
    failed++;
  }
}
process.exit(failed ? 1 : 0);
