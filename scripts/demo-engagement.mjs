import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const port = Number(process.env.PORT || 5191);
const theme = process.env.THEME === 'dark' ? 'dark' : 'light';
const width = Number(process.env.WIDTH || 430);
const server = await createServer({ root, server: { host: '127.0.0.1', port, strictPort: false, open: false, proxy: {} } });
await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}/scripts/engagement-demo/index.html?theme=${theme}`;
console.log(`\nTheia offline frontend demo: ${url}\nOpen the URL in any browser. Ctrl+C stops the server. No Playwright browser download is required.\n`);
const candidates = [process.env.BROWSER_BIN, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/google/chrome/chrome'].filter(Boolean);
const browser = candidates.find(p => existsSync(p));
if (process.env.NO_OPEN !== '1' && (process.env.DISPLAY || process.env.WAYLAND_DISPLAY || process.platform !== 'linux')) {
  const child = browser ? spawn(browser, [`--window-size=${width + 20},900`, '--new-window', url], { detached: true, stdio: 'ignore' })
    : spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { detached: true, stdio: 'ignore' });
  child.on('error', () => console.log('Open the printed URL manually.'));
  child.unref();
}
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => { await server.close(); process.exit(0); });
