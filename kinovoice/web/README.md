# Kinovoice Web — browser edition

The Kinovoice studio as a static website, hosted for free on Freebuff Sites (Cloudflare).
It keeps **everything** from the server edition: 106 signature voices, 309 real Edge speakers,
21 languages with real accents, 30 emotion presets, 5 active style controls + 11 locked
controls with reasons, Voice Library with filters, favorites, recents, previews and Compare
(up to 3 voices), Voice Design with three matched previews, and History.

Live preview: https://kinovoice-l8au6f-preview.freebuff.site

## Quality — one to one with the server edition

- **Same voices, same engine.** Speech comes from the free Microsoft Edge read-aloud service
  through the same WebSocket protocol as `edge-tts` 7.4.3, with the same `Sec-MS-GEC` token,
  the same SSML prosody format (`rate`, `pitch`, `volume`) and the same output format:
  **MP3, 24 kHz, 48 kbps, mono** (`audio-24khz-48kbitrate-mono-mp3`).
- **No re-encoding.** Extra pauses are inserted as silence frames in that same MP3 format
  (144-byte MPEG-2 Layer III frames, 24 ms each) between sentence chunks — identical to the
  server's `ffmpeg -c copy` concat, but without ffmpeg. The voice audio itself is passed
  through byte for byte.
- **Same resolve logic.** The catalog (`src/lib/catalog.ts`), persona prosody presets, accent
  resolution, emotion math (`composeProsody`), the text splitter for pauses and the Voice
  Design matcher are copies of `server/catalog.mjs` and `server/index.mjs`.
- Checked: the same text, voice and prosody produced **81,216 bytes / 13.536 s** in both the
  server engine (`edge-tts` CLI) and this edition.
- The only reason a relay exists: the Edge service rejects every browser request that does
  not carry the Edge browser signature (User-Agent), and web pages cannot set that header.
  The worker in `deploy/worker.mjs` adds the signature and relays the MP3. It stores nothing.
- Clips (metadata + MP3 blob) stay in the browser in IndexedDB (`kinovoice-web`), up to 200
  clips, with playback, download and delete. Settings, custom voice, favorites and recents
  use `localStorage` as before.

## How it works

| Part | Where |
| --- | --- |
| UI (React 19, Vite, Tailwind 4) | `src/` (copied from the server edition) |
| Catalog + Voice Design | `src/lib/catalog.ts` + `src/data/voices.json`, `library.json` |
| API layer (no server) | `src/lib/api.ts`, `src/lib/tts.ts`, `src/lib/store.ts` |
| Edge TTS relay + static hosting | `deploy/worker.mjs` (single Cloudflare Worker) |
| Sites manifest | `deploy.json` (assets: `dist/`, module: `deploy/worker.mjs`) |

The worker serves `dist/` through `env.ASSETS` and handles two routes:

- `GET /api/health` → `{ ok: true }`
- `POST /api/tts` → `{ engineVoice, rate, pitch, volume, pauseMs, text }` → `audio/mpeg`
  (or `{ error }` with status 400/502). CORS is open, so the static build can also call a
  relay on another origin.

`POST /api/tts` splits long text at sentence/word boundaries, splits at sentence ends for
pauses when `pauseMs >= 40`, synthesizes up to 3 chunks in parallel over separate Edge
WebSocket sessions (3 retries each), inserts silence frames between pause groups and returns
one MP3.

## Run and build

```bash
cd kinovoice/web
npm install
npm run dev        # Vite on port 5175 (UI only; /api needs the worker or VITE_KV_API_BASE)
npm run build      # tsc --noEmit + vite build -> dist/ (about 2.1 MB)
npm run preview    # serves dist/ on port 3005 (static only)
```

To try the full app locally, deploy the preview or point the UI at a relay:

```bash
VITE_KV_API_BASE=https://kinovoice-l8au6f-preview.freebuff.site npm run build
```

Build variables: `KV_BASE='./'` makes asset paths relative (for a subpath), `KV_ALLOWED_HOST`
allows the chat preview hostname, `VITE_KV_API_BASE` sets the relay origin (default: same
origin, i.e. the Freebuff Sites worker).

## Deploy (Freebuff Sites)

The site `kinovoice` (ID in `.site-id`) is deployed from `kinovoice/web/deploy.json`:

```json
{
  "entrypoint": "worker.mjs",
  "compatibilityDate": "2026-12-30",
  "modules": [{ "name": "worker.mjs", "type": "esm", "path": "deploy/worker.mjs" }],
  "assetsDirectory": "dist",
  "spa": true
}
```

Deploy the built `dist/` and worker with the Sites tool (`manifestPath:
"kinovoice/web/deploy.json"`). Preview URL: https://kinovoice-l8au6f-preview.freebuff.site.
Production URL after publishing: https://kinovoice-l8au6f.freebuff.site.

## Limits (honest)

- Speech needs an internet connection: the Edge service is online and free, not local.
- The Edge service can be slow or briefly refuse requests; the worker retries three times and
  then shows "The voice service did not answer. Try again in a moment."
- Text limit: 5,000 characters per clip, like the server edition.
- Clips live only in this browser (IndexedDB). Clearing site data removes them — download
  the MP3 files you want to keep. The preview worker stores nothing.
- Voices are rendered by the Microsoft Edge read-aloud service and follow its usage terms.
  This is an independent project, not affiliated with ElevenLabs.
