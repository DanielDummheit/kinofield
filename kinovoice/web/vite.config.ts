import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// KV_BASE='./' builds a relocatable site (e.g. for GitHub Pages under a subpath).
// KV_ALLOWED_HOST allows the chat preview hostname for dev/preview servers.
const allowedHost = process.env.KV_ALLOWED_HOST;
const allowedHosts = allowedHost ? [allowedHost] : undefined;

export default defineConfig({
  base: process.env.KV_BASE || '/',
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5175,
    allowedHosts,
  },
  preview: {
    host: '0.0.0.0',
    port: 3005,
    strictPort: true,
    allowedHosts,
  },
  build: { chunkSizeWarningLimit: 1500 },
});
