import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Legacy 127.0.0.1:5173 development stays unchanged for the first auth patch.
// The browser BFF needs the canonical app.localhost:8080 origin at cutover;
// expose Vite behind a local reverse proxy rather than using a different Host.
const apiTarget = process.env.THEIA_DEV_API_TARGET || 'http://127.0.0.1:8080';
const upstream = { target: apiTarget, changeOrigin: false };

export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    const env = loadEnv(mode, import.meta.dirname, 'VITE_');
    let origin;
    try { origin = new URL(env.VITE_KEYCLOAK_ORIGIN); } catch { /* Rejected below. */ }
    const host = origin?.hostname.replace(/\.$/, '');
    if (!origin || origin.protocol !== 'https:' || origin.username || origin.password
      || origin.pathname !== '/' || origin.search || origin.hash
      || host === 'localhost' || host.endsWith('.localhost')
      || /^127\./.test(host) || host === '[::1]' || host === '0.0.0.0') {
      throw new Error('Build requires VITE_KEYCLOAK_ORIGIN to be the public HTTPS Keycloak origin. Local development settings cannot be published.');
    }
  }
  return {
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
        input: { main: 'index.html', landing: 'landing.html', privacy: 'privacy.html' },
      },
    },
  };
});
