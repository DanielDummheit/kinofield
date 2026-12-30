FROM node:24-bookworm-slim

# ffmpeg renders the clips; ca-certificates is needed to download fonts at build time.
RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN node server/scripts/fetch-fonts.mjs \
  && npm run build \
  && npm prune --omit=dev

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3004
ENV DATA_DIR=/var/lib/kinofield

RUN mkdir -p /var/lib/kinofield && chown -R node:node /var/lib/kinofield
USER node

EXPOSE 3004
ENTRYPOINT ["sh", "/app/docker-entrypoint.sh"]
