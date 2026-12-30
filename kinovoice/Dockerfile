FROM node:24-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 python3-pip ffmpeg ca-certificates \
  && pip3 install --no-cache-dir --break-system-packages edge-tts==7.4.3 \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build && npm prune --omit=dev

ENV NODE_ENV=production \
    PORT=3004 \
    DATA_DIR=/var/lib/kinovoice

RUN mkdir -p /var/lib/kinovoice && chown -R node:node /var/lib/kinovoice /app
USER node

EXPOSE 3004
CMD ["node", "server/index.mjs"]
