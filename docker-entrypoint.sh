#!/bin/sh
# First start on a fresh volume: render the showcase clips once (about 2 minutes).
# Later starts skip this step because the clips already exist in the data folder.
set -e
DATA_DIR="${DATA_DIR:-/var/lib/kinofield}"
export DATA_DIR
mkdir -p "$DATA_DIR"

if [ ! -f "$DATA_DIR/showcase/effect-neon-rain.mp4" ]; then
  echo "[kinofield] seeding showcase clips (first start, about 2 minutes)..."
  node server/scripts/seed.mjs || echo "[kinofield] seed had failures; the studio still works, only some previews stay empty"
fi

exec node server/index.mjs
