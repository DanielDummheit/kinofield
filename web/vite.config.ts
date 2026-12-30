import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// KF_BASE='./' builds a relocatable site for GitHub Pages (e.g. /kinofield/).
// KF_ALLOWED_HOST allows the chat preview hostname for dev/preview servers.
const allowedHost = process.env.KF_ALLOWED_HOST;
const allowedHosts = allowedHost ? [allowedHost] : undefined;

export default defineConfig({
  base: process.env.KF_BASE || '/',
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts,
  },
  preview: {
    host: '0.0.0.0',
    port: 3004,
    strictPort: true,
    allowedHosts,
  },
  build: { chunkSizeWarningLimit: 1500 },
});
