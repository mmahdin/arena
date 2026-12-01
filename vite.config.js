import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Legacy 127.0.0.1:5173 development stays unchanged for the first auth patch.
// The browser BFF needs the canonical app.localhost:8080 origin at cutover;
// expose Vite behind a local reverse proxy rather than using a different Host.
const apiTarget = process.env.THEIA_DEV_API_TARGET || 'http://127.0.0.1:8080';
const upstream = { target: apiTarget, changeOrigin: false };

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api/v1': upstream,
      '/auth/user': upstream,
    },
  },
  preview: { host: '127.0.0.1' },
  build: {
    rollupOptions: {
      // landing.html is a static marketing page, independent of the app bundle.
      input: { main: 'index.html', landing: 'landing.html' },
    },
  },
});
