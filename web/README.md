# Kinofield Web — the browser edition

Kinofield as a static website. No server, no account, no upload: the first frame is built in your
browser, ffmpeg (WebAssembly) renders the MP4 on your device, and the gallery is stored in your
browser (IndexedDB). You can put it on any static host, for example GitHub Pages.

## Same features, no backend

- Studio (text to video, image to video, image mode), 4 models, 13 camera moves, 9 film looks,
  12 palettes, 8 lighting setups, 4 aspect ratios, 720p/1080p, 3–10 seconds
- Effects library with 16 presets and showcase clips, gallery with download, reuse and delete
- Real MP4 (H.264 + AAC), no watermark, no credits

## Quality: never below the server build

- **Video:** the same encode as the server build — H.264 (`libx264`, `yuv420p`, 30 fps, Full HD)
  plus AAC 128k, fast-start MP4 — but at **CRF 19 instead of CRF 22**, so clips keep more detail.
- **First frame:** the server build asked a0.dev first, which returns a 672 px image. The browser
  build asks the larger free AI source first (up to 1024 px), then a0.dev, then paints the frame
  natively at the full output size (1920×1080 or larger). Uploaded reference images are used at
  their native resolution.
- The camera moves and film looks are the same ffmpeg filter chains as the server engine.

Things that are different:

- **Speed:** ffmpeg runs in a single WebAssembly thread, so a 1080p clip takes tens of seconds
  instead of a few seconds (phones are slower than a PC).
- **First start:** the browser downloads the 35 MB ffmpeg core from the jsDelivr CDN once, then
  keeps it in the browser cache. The built site itself is only about 4 MB.
- **AI first frames are still images with camera motion.** Free keyless AI image services have
  limits (about one image per 45 seconds per network on Pollinations). When the free slot is
  busy, the app uses a0.dev or the local painter. Real free AI *video* models are not available
  here — no service offers that without an account or key.
- **Storage:** clips live in this browser only. Clearing site data removes them. Download clips
  you want to keep.

## Run locally

```bash
npm install
npm run build      # copies the ffmpeg worker files, typechecks, builds dist/
npm run preview    # http://localhost:3004
```

Development server: `npm run dev` (Vite on port 5173).

## Deploy to GitHub Pages

```bash
KF_BASE=./ npm run build
```

Upload the contents of `dist/` to the `gh-pages` branch (or any static host). The build with
`KF_BASE=./` uses relative paths, so it works under `https://<user>.github.io/<repo>/`.

The ffmpeg worker files (`public/ffmpeg`) are copied from `@ffmpeg/ffmpeg` by
`scripts/prepare-ffmpeg.mjs`; they are not stored in git. To self-host the 35 MB core instead of
using the CDN, build with `VITE_FFMPEG_CORE_BASE=./ffmpeg` and place `ffmpeg-core.js` and
`ffmpeg-core.wasm` from `@ffmpeg/core` in `public/ffmpeg/`.
