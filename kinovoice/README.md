# Kinovoice — Free AI voice studio

A free AI voice studio in the Kinofield family. 106 signature voices, 21 languages, real accents, emotion presets and a voice designer. No subscription, no login, no API key, no watermark. Download clean MP3 files.

Independent project. It uses the free Microsoft Edge read-aloud voice service through the open-source `edge-tts` package; it does not use ElevenLabs voices, models, logos or content.

## What it does

- **Studio** — pick a signature voice, language and accent; type up to 5,000 characters; set emotion, intensity, speed, pitch, loudness and pauses; generate speech; play it and download the MP3.
- **Voice Library** — 106 signature voices from the requested list: 29 male, 29 female, 12 age-based, 20 character and 16 creator voices. Search, category / gender / age / accent filters, favorites, recently used voices, audio previews and up to 3 voices side by side in Compare.
- **Voice Design** — describe a voice in plain language (English or German). Kinovoice reads gender, age, language, accent, pitch, pace and mood, then matches three previews with real speakers and a delivery preset. You can use any match in the Studio.
- **History** — the last 200 clips stay on the server with playback, download and delete.

## How the voices are made (and where the limits are)

The engine is Microsoft Edge Neural TTS (`edge-tts`). It has 309 real neural speakers in 75 languages.

- Each signature voice is tied to a real Edge speaker and has its own delivery preset (speed, pitch, loudness) and metadata.
- English has 44 real Edge speakers, German 6. Some of the 106 profiles therefore share a speaker and differ in delivery preset. The UI shows the real speaker of every voice for the selected language.
- Language and accent are independent. Supported accents use real speakers for that locale. Accents the engine does not have (Berlin, Bavarian, Northern, Rhineland, Saxon, Scottish, New York, Southern US) are shown as unavailable.
- **Emotions**: Edge TTS has no native emotion styles. The 30 emotion presets change real speed, pitch, loudness and pause length. They do not create real laughing, crying or whispering.
- **Style controls**: 5 work through the engine (speed, pitch, loudness, pauses, emotional intensity) plus the voice preset. 11 controls (stability, clarity, similarity, expressiveness, voice depth, breathiness, roughness, warmth, resonance, articulation, whisper intensity) are shown as locked with a reason; they are not faked.
- **Voice design** never clones a voice. It matches real speakers. If an accent has fewer than 3 matching speakers, the extra previews reuse the speaker with a different delivery, and the UI says so.
- Child voices: Edge has one English child voice (Ana). Other accents and languages use an adult speaker with a higher pitch preset, and the UI says so.

## Browser edition (Kinovoice Web)

The [`web/`](web/README.md) folder holds **Kinovoice Web**: the same studio as a website that
runs in the browser, hosted free on Freebuff Sites. It has the same 106 voices, 21 languages,
30 emotions, style controls, Voice Library, Compare, Voice Design and History. Speech comes
from the same Edge voices in the same format (MP3, 24 kHz, 48 kbps, mono, no re-encode) and
clips are stored in the browser (IndexedDB). A small Cloudflare Worker serves the site and
relays the Edge audio, because the Edge service only answers requests with the Edge browser
signature. Live preview: https://kinovoice-l8au6f-preview.freebuff.site

## Run locally (dev)

```bash
npm install
pip install edge-tts            # or: EDGE_TTS_BIN=/path/to/edge-tts
npm run build
EDGE_TTS_BIN=$(which edge-tts) PORT=3004 node server/index.mjs
# open http://localhost:3004
```

Pauses need `ffmpeg` on the PATH (`FFMPEG_BIN` can point to it). Without extra pauses, ffmpeg is not used.

For hot reload: `npm run dev` (Vite on port 5174, proxies `/api` and `/audio` to port 3004).

Rebuild the voice library after editing `scripts/build-library.mjs`:

```bash
node scripts/build-library.mjs
```

## Environment

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `3005` | HTTP port |
| `HOST` | `0.0.0.0` | Bind address |
| `DATA_DIR` | `./data` | Audio files, history and temp files |
| `EDGE_TTS_BIN` | — | Path to the `edge-tts` executable (optional) |
| `EDGE_TTS_PYTHON` | `python3` | Python used for `python3 -m edge_tts` when no binary is set |
| `FFMPEG_BIN` | `ffmpeg` | ffmpeg binary used for extra pauses |

## Host with Docker

```bash
docker compose up -d --build
```

The image installs Node 24, Python 3, `edge-tts` and `ffmpeg`, builds the frontend and serves it on port 3004 with a volume at `/var/lib/kinovoice`. The server needs outgoing HTTPS (443) to reach the voice service. The Docker build was not run in the build environment (no Docker available there).

## API

- `GET /api/health` — status, signature voice count and engine voice count
- `GET /api/meta` — languages, accents, emotions, samples, limits, defaults
- `GET /api/voices?locale=de-DE` — all signature voices with the real speaker for that accent
- `POST /api/tts` — body `{ text, voice?, accent?, spec?, rate?, pitch?, volume?, pauses?, emotion?, intensity?, preview? }` → clip record, or raw MP3 when `preview: true`
  - `voice` is a signature voice ID; `spec` is `{ engineVoice, rate, pitch, volume, name }` for custom design voices.
  - `rate` −40..40 (%), `pitch` −25..25 (Hz), `volume` −30..30 (%), `pauses` 0..100, `intensity` 0..100.
- `POST /api/design` — body `{ description, lang?, locale? }` → parsed description, limits and 3 candidate voices
- `GET /api/history` — saved clips
- `DELETE /api/history/:id` — remove one clip
- `GET /audio/:id.mp3` — generated audio

## Notes

- Clip speed and pitch in the history are the final values after voice preset, emotion and sliders.
- Clips are stored as 24 kHz mono MP3.
- The footer credits the Microsoft Edge read-aloud service. Review its terms before heavy public use.
