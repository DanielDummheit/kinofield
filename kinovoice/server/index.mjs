import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  ENGINE_MAP,
  EMOTION_MAP,
  LANGUAGES_PUBLIC,
  LIMITS,
  PERSONAS,
  PERSONA_MAP,
  SAMPLES,
  composeProsody,
  designVoices,
  isLocale,
  listVoices,
  localeLabel,
  parseSettings,
  resolveVoice,
  speakerOf,
  baseLang,
} from './catalog.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, 'data');
const AUDIO_DIR = path.join(DATA_DIR, 'audio');
const TMP_DIR = path.join(DATA_DIR, 'tmp');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');
const DIST = path.join(ROOT, 'dist');
const MAX_TEXT = 5000;
const MAX_HISTORY = 200;

fs.mkdirSync(AUDIO_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

function loadHistory() {
  try {
    const parsed = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory(list) {
  try {
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(list.slice(0, MAX_HISTORY)));
  } catch (err) {
    console.error('[kinovoice] history save failed', err?.message || err);
  }
}

let history = loadHistory();

function ttsRunner() {
  const bin = process.env.EDGE_TTS_BIN;
  if (bin) return { cmd: bin, prefix: [] };
  return { cmd: process.env.EDGE_TTS_PYTHON || 'python3', prefix: ['-m', 'edge_tts'] };
}

const sign = (n) => `${n >= 0 ? '+' : ''}${n}`;

function edgeTtsOnce({ text, voice, rate, pitch, volume, outFile }) {
  return new Promise((resolve, reject) => {
    const runner = ttsRunner();
    const inputFile = path.join(TMP_DIR, `${crypto.randomBytes(6).toString('hex')}.txt`);
    fs.writeFileSync(inputFile, text, 'utf8');
    const args = [
      ...runner.prefix,
      '--voice', voice,
      '--file', inputFile,
      `--rate=${sign(rate)}%`,
      `--pitch=${sign(pitch)}Hz`,
      `--volume=${sign(volume)}%`,
      '--write-media', outFile,
      '--no-progress',
    ];
    const child = spawn(runner.cmd, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    let settled = false;
    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { fs.unlinkSync(inputFile); } catch { /* gone */ }
      fn(value);
    };
    const fail = (message, retryable) => {
      const err = new Error(message);
      err.retryable = retryable;
      finish(reject, err);
    };
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL'); } catch { /* gone */ }
      fail('The voice service took too long. Try again.', false);
    }, 60000);
    child.stderr.on('data', (d) => { stderr += String(d).slice(0, 2000); });
    child.on('error', (err) => fail(`Could not start the voice engine: ${err.message}`, false));
    child.on('close', (code) => {
      if (code !== 0) {
        console.error('[kinovoice] edge-tts failed', code, stderr.slice(-600));
        return fail('The voice service did not answer. Try again in a moment.', true);
      }
      try {
        const stat = fs.statSync(outFile);
        if (stat.size < 500) return fail('No audio was returned. Try again.', true);
      } catch {
        return fail('No audio was returned. Try again.', true);
      }
      finish(resolve);
    });
  });
}

// The free Edge service sometimes drops a request under load. Retry twice.
async function edgeTts(opts) {
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await edgeTtsOnce(opts);
      return;
    } catch (err) {
      lastErr = err;
      if (err.retryable === false) throw err;
      console.warn(`[kinovoice] edge-tts attempt ${attempt + 1} failed: ${err.message}`);
      if (attempt < 2) await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  throw lastErr;
}

function ffmpeg(args, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const bin = process.env.FFMPEG_BIN || 'ffmpeg';
    const child = spawn(bin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    let settled = false;
    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn(value);
    };
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL'); } catch { /* gone */ }
      finish(reject, new Error('Pause rendering took too long.'));
    }, timeoutMs);
    child.stderr.on('data', (d) => { stderr += String(d).slice(0, 2000); });
    child.on('error', (err) => finish(reject, new Error(`Pauses need ffmpeg, but it could not start: ${err.message}`)));
    child.on('close', (code) => {
      if (code !== 0) {
        console.error('[kinovoice] ffmpeg failed', code, stderr.slice(0, 500));
        return finish(reject, new Error('Pauses could not be added. Check that ffmpeg is installed, or set pauses to 0.'));
      }
      finish(resolve);
    });
  });
}

// Split text into sentence groups for extra pauses. Keeps punctuation and
// joins very short fragments (for example "Dr.") with the next sentence.
function splitForPauses(text, maxChunks = 8) {
  const norm = String(text).replace(/\r/g, '').trim();
  const parts = norm
    .split(/(?<=[.!?…;:])\s+|\n+/u)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length <= 1) return [norm];
  const merged = [];
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].length < 14 && i + 1 < parts.length) {
      parts[i + 1] = `${parts[i]} ${parts[i + 1]}`;
    } else {
      merged.push(parts[i]);
    }
  }
  while (merged.length > maxChunks) {
    let idx = 0;
    let best = Infinity;
    for (let i = 0; i < merged.length - 1; i++) {
      const len = merged[i].length + merged[i + 1].length;
      if (len < best) {
        best = len;
        idx = i;
      }
    }
    merged.splice(idx, 2, `${merged[idx]} ${merged[idx + 1]}`);
  }
  return merged;
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    for (;;) {
      const i = next++;
      if (i >= items.length) return;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

async function synthesize({ text, engineVoice, rate, pitch, volume, pauseMs, outFile }) {
  const chunks = pauseMs >= 40 ? splitForPauses(text) : [text];
  if (chunks.length <= 1) {
    await edgeTts({ text: chunks[0] || text, voice: engineVoice, rate, pitch, volume, outFile });
    return;
  }
  const work = fs.mkdtempSync(path.join(TMP_DIR, 'p-'));
  try {
    const files = await mapLimit(chunks, 3, async (chunk, i) => {
      const file = path.join(work, `c${String(i).padStart(2, '0')}.mp3`);
      await edgeTts({ text: chunk, voice: engineVoice, rate, pitch, volume, outFile: file });
      return file;
    });
    const silence = path.join(work, 'silence.mp3');
    const secs = Math.max(0.04, pauseMs / 1000).toFixed(2);
    await ffmpeg([
      '-y', '-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-t', secs,
      '-c:a', 'libmp3lame', '-b:a', '48k', '-ar', '24000', '-ac', '1', silence, '-loglevel', 'error',
    ]);
    const lines = [];
    files.forEach((file, i) => {
      lines.push(`file '${file.replace(/'/g, "'\\''")}'`);
      if (i < files.length - 1) lines.push(`file '${silence.replace(/'/g, "'\\''")}'`);
    });
    const list = path.join(work, 'list.txt');
    fs.writeFileSync(list, lines.join('\n') + '\n');
    await ffmpeg(['-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', outFile, '-loglevel', 'error']);
    try {
      if (fs.statSync(outFile).size < 500) throw new Error('empty');
    } catch {
      throw new Error('Pauses could not be added. Try again.');
    }
  } finally {
    try { fs.rmSync(work, { recursive: true, force: true }); } catch { /* gone */ }
  }
}

function sampleForLocale(locale) {
  return SAMPLES[baseLang(locale)] || SAMPLES.en;
}

function cleanName(value) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, name: 'kinovoice', voices: PERSONAS.length, engineVoices: LIMITS.engineVoices });
});

app.get('/api/meta', (req, res) => {
  res.json({
    name: 'kinovoice',
    voices: PERSONAS.length,
    engineVoices: LIMITS.engineVoices,
    languages: LANGUAGES_PUBLIC,
    emotions: [...EMOTION_MAP.values()],
    samples: SAMPLES,
    limits: LIMITS,
    defaults: { voice: 'young-natural-female', lang: 'de', locale: 'de-DE' },
    sliderLimits: {
      rate: [-40, 40],
      pitch: [-25, 25],
      volume: [-30, 30],
      pauses: [0, 100],
      intensity: [0, 100],
    },
  });
});

app.get('/api/voices', (req, res) => {
  const locale = isLocale(req.query.locale) ? String(req.query.locale) : 'en-US';
  res.json({ locale, localeLabel: localeLabel(locale), voices: listVoices(locale) });
});

app.get('/api/history', (req, res) => {
  res.json({ clips: history });
});

app.delete('/api/history/:id', (req, res) => {
  const id = req.params.id;
  if (!/^[a-z0-9]+$/i.test(id)) return res.status(400).json({ error: 'Bad id' });
  const idx = history.findIndex((c) => c.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  history.splice(idx, 1);
  saveHistory(history);
  try { fs.unlinkSync(path.join(AUDIO_DIR, `${id}.mp3`)); } catch { /* gone */ }
  res.json({ ok: true });
});

app.post('/api/design', (req, res) => {
  const b = req.body || {};
  const description = String(b.description ?? '').trim();
  if (!description) return res.status(400).json({ error: 'Describe the voice you want first.' });
  if (description.length > 600) return res.status(400).json({ error: 'Keep the description under 600 characters.' });
  res.json(designVoices({ description, lang: b.lang, locale: b.locale }));
});

app.post('/api/tts', async (req, res) => {
  const b = req.body || {};
  const preview = b.preview === true;
  const settings = parseSettings(b);
  const emotion = EMOTION_MAP.get(settings.emotion) || EMOTION_MAP.get('neutral');
  let persona = null;
  let base;
  let engineVoice;
  let voiceName;
  let voiceId;
  let extraText = '';

  if (b.spec && typeof b.spec === 'object' && b.spec.engineVoice) {
    const ev = ENGINE_MAP.get(String(b.spec.engineVoice));
    if (!ev) return res.status(400).json({ error: 'Unknown engine voice.' });
    engineVoice = ev;
    base = {
      rate: Math.min(30, Math.max(-30, Math.round(Number(b.spec.rate) || 0))),
      pitch: Math.min(30, Math.max(-30, Math.round(Number(b.spec.pitch) || 0))),
      volume: Math.min(25, Math.max(-50, Math.round(Number(b.spec.volume) || 0))),
    };
    voiceName = cleanName(b.spec.name) || 'Custom Voice';
    voiceId = 'custom';
  } else {
    persona = PERSONA_MAP.get(String(b.voice ?? ''));
    if (!persona) return res.status(400).json({ error: 'Pick a voice first.' });
    const loc = isLocale(b.accent) ? String(b.accent) : persona.locale;
    engineVoice = resolveVoice(persona, loc);
    base = persona.prosody;
    voiceName = persona.name;
    voiceId = persona.id;
    extraText = '';
  }

  const prosody = composeProsody(base, settings);
  const text = String(b.text ?? '').trim();
  const finalText = preview ? (text || sampleForLocale(engineVoice.locale)) : text;

  if (!finalText) return res.status(400).json({ error: 'Write some text first.' });
  if (finalText.length > MAX_TEXT) return res.status(400).json({ error: `Text is too long. Use at most ${MAX_TEXT} characters.` });

  const id = Date.now().toString(36) + crypto.randomBytes(4).toString('hex');

  if (preview) {
    const outFile = path.join(TMP_DIR, `${id}.mp3`);
    try {
      await synthesize({
        text: finalText,
        engineVoice: engineVoice.id,
        rate: prosody.rate,
        pitch: prosody.pitch,
        volume: prosody.volume,
        pauseMs: 0,
        outFile,
      });
      const buf = fs.readFileSync(outFile);
      try { fs.unlinkSync(outFile); } catch { /* gone */ }
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'no-store');
      return res.send(buf);
    } catch (err) {
      try { fs.unlinkSync(outFile); } catch { /* gone */ }
      return res.status(502).json({ error: err?.message || 'Voice preview failed.' });
    }
  }

  const outFile = path.join(AUDIO_DIR, `${id}.mp3`);
  try {
    await synthesize({
      text: finalText,
      engineVoice: engineVoice.id,
      rate: prosody.rate,
      pitch: prosody.pitch,
      volume: prosody.volume,
      pauseMs: prosody.pauseMs,
      outFile,
    });
  } catch (err) {
    try { fs.unlinkSync(outFile); } catch { /* gone */ }
    return res.status(502).json({ error: err?.message || 'Speech failed.' });
  }

  let bytes = 0;
  try { bytes = fs.statSync(outFile).size; } catch { /* ignore */ }
  const clip = {
    id,
    createdAt: Date.now(),
    text: finalText,
    voice: voiceId,
    voiceName,
    engineVoice: engineVoice.id,
    speakerName: engineVoice.name,
    locale: engineVoice.locale,
    localeName: engineVoice.localeName,
    accentLabel: localeLabel(engineVoice.locale),
    gender: persona?.gender || engineVoice.gender,
    emotion: emotion.id,
    emotionLabel: emotion.label,
    intensity: settings.intensity,
    rate: prosody.rate,
    pitch: prosody.pitch,
    volume: prosody.volume,
    pauses: settings.pauses,
    pauseMs: prosody.pauseMs,
    bytes,
    url: `/audio/${id}.mp3`,
  };
  history = [clip, ...history].slice(0, MAX_HISTORY);
  saveHistory(history);
  res.status(201).json(clip);
});

app.use('/audio', express.static(AUDIO_DIR, { maxAge: '7d', fallthrough: true }));

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST, { index: false }));
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    if (req.path.startsWith('/api/') || req.path.startsWith('/audio/')) return next();
    const index = path.join(DIST, 'index.html');
    if (fs.existsSync(index)) return res.sendFile(index);
    return next();
  });
}

app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API route' }));

const PORT = Number(process.env.PORT || 3005);
const HOST = process.env.HOST || '0.0.0.0';
app.listen(PORT, HOST, () => {
  console.log(`[kinovoice] server ready on http://${HOST}:${PORT} (${PERSONAS.length} voices, ${LIMITS.engineVoices} engine voices)`);
});
