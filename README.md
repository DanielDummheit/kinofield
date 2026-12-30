# Kinofield — free AI video studio

Kinofield is a self-hosted, clean-room AI video studio: write a prompt or upload an image, pick a model, camera
move, film look, palette and lighting, and get a real Full HD MP4 clip. No subscription, no credits, no login,
no watermark.

> Clean-room rebuild: own brand, own copy, own generated assets. Not affiliated with any other AI video service.

## Browser edition (no server)

The [`web/`](web/README.md) folder holds **Kinofield Web**: the same studio as a static site. First
frames, camera moves, grading and MP4 encoding run in the browser (ffmpeg.wasm + canvas), and the
gallery is stored in the browser (IndexedDB). It keeps Full HD 30 fps H.264/AAC and encodes at
CRF 19 for better quality than the server build. Live on Freebuff Sites:
https://kinofield-75zs2k-preview.freebuff.site — the static build for GitHub Pages is in the
`gh-pages` branch.

The Kinovoice voice studio also has a browser edition in
[`kinovoice/web/`](kinovoice/web/README.md): the same 106 voices, 30 emotions, Voice Design
and History on the same Edge voices with the same MP3 quality (24 kHz, 48 kbps, mono, no
re-encode). Live preview: https://kinovoice-l8au6f-preview.freebuff.site

## Features

- **Text to video** and **image to video** (uploaded photo becomes the animated first frame)
- **Image mode** for stills in 1080p
- **4 models:** Cine 2.5, Anime 3, Dream 1 (AI first frame via the free a0.dev service) and Motion 2 (local engine, instant)
- **13 camera moves, 9 film looks, 12 color palettes, 8 lighting setups**
- **4 aspect ratios** (16:9, 9:16, 1:1, 4:3), 3–10 seconds, 720p/1080p
- **16 effect presets** with example clips, loaded into the studio in one click
- **Gallery** with download, reuse settings and delete
- Real MP4 (H.264 + AAC), built with ffmpeg

## Tech stack

- Frontend: Vite 8, React 19, TypeScript, Tailwind CSS v4 (`src/`)
- Backend: Express 5 (`server/index.mjs`) serving the built `dist/` folder, the API and media files
- Rendering: AI keyframe (a0.dev, fallback Pollinations, fallback local `@napi-rs/canvas` painter) + ffmpeg camera moves and grading
- Storage: local folder (`data/`, or `DATA_DIR` env)

## Run locally

Requirements: Node.js 24+, ffmpeg in PATH (`FFMPEG_PATH` overrides the binary).

```bash
npm ci
npm run fonts    # downloads the open-source UI fonts (not stored in git)
npm run build
npm run seed     # once: renders the 16 showcase clips into data/showcase (about 2 minutes)
npm start        # http://localhost:3004
```

Development with hot reload:

```bash
npm start        # API on port 3004
npm run dev      # Vite on port 5173, proxies /api, /media, /showcase to 3004
```

Checks:

```bash
npm run typecheck
npm run build
```

## Configuration

| Variable      | Default     | Meaning                                        |
| ------------- | ----------- | ---------------------------------------------- |
| `PORT`        | `3004`      | HTTP port                                      |
| `HOST`        | `0.0.0.0`   | Bind address                                   |
| `DATA_DIR`    | `./data`    | Folder for media, uploads, showcase and gallery |
| `FFMPEG_PATH` | `ffmpeg`    | Path to the ffmpeg binary                      |

## Project layout

```
server/
  index.mjs            Express API + static files
  engine/
    presets.mjs        models, cameras, films, palettes, lighting, effects
    keyframes.mjs      AI keyframe providers + local procedural painter
    video.mjs          ffmpeg camera moves, grading, audio, poster
    jobs.mjs           in-memory render queue with stages
    store.mjs          data folder + generations.json
  scripts/
    seed.mjs           renders the showcase clips
    fetch-fonts.mjs    downloads the UI fonts
src/
  pages/               Home, Studio, Explore, Generations, Pricing, VideoLanding
  components/          cards, nav, footer, modal, lightbox, ...
  lib/                 api client, types, helpers
Dockerfile             production image (Node 24 + ffmpeg)
docker-compose.yml     one-command start with a persistent volume
```

## Deploy

See [DEPLOY.md](DEPLOY.md) (German). Short version: on a VPS with Docker:

```bash
docker compose up -d --build
```

Or with a hosted platform (Dockerfile + persistent volume are included):

- **Render:** `render.yaml` blueprint at https://dashboard.render.com/blueprints (paid plan needed for a disk)
- **Railway:** deploy from GitHub, add a volume at `/var/lib/kinofield`
- **Fly.io:** `fly.toml` + `fly volumes create kinofield_data --region fra --size 5`

## Notes

- There is no login. All visitors share one gallery and can view and delete renders.
- AI keyframes come from free keyless services. If they are rate-limited, the local engine paints the scene.
- Sound is synthesized ambient audio, not speech.
