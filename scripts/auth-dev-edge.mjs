#!/usr/bin/env node
/**
 * Local-only same-origin entrypoint for Tia + Go BFF + Keycloak.
 * Start Go on 127.0.0.1:18080, Vite on 127.0.0.1:5173, then open
 * http://app.localhost:8080 (NOT Vite's direct :5173 URL).
 * Never use this development proxy as a production edge.
 */
import http from 'node:http';
import { pathToFileURL } from 'node:url';

function loopbackUpstream(input, label) {
  const url = new URL(input);
  if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(url.hostname)
    || !url.port || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error(`${label} must be an exact loopback HTTP origin with a port`);
  }
  return url;
}

export function createAuthDevEdge({
  apiTarget = 'http://127.0.0.1:18080',
  viteTarget = 'http://127.0.0.1:5173',
  publicHost = 'app.localhost:8080',
} = {}) {
  const api = loopbackUpstream(apiTarget, 'Go target');
  const vite = loopbackUpstream(viteTarget, 'Vite target');
  const callbackPath = '/payments/zarinpal/callback';
  const isPaymentCallback = (url) => url.split('?', 1)[0] === callbackPath;
  const choose = (url) => url.startsWith('/auth/user/') || url.startsWith('/api/v1/') || isPaymentCallback(url) ? api : vite;
  const blocked = (url) => url.startsWith('/api/v1/dev/') ||
    (url.startsWith('/auth/') && !url.startsWith('/auth/user/'));

  function headersFor(req, target) {
    const headers = { ...req.headers };
    for (const key of Object.keys(headers)) if (key.startsWith('x-forwarded-')) delete headers[key];
    if (target === api) {
      if (isPaymentCallback(req.url || '/')) delete headers.cookie;
      headers.host = publicHost;
      headers['x-forwarded-host'] = publicHost;
      headers['x-forwarded-proto'] = 'http';
      headers['x-forwarded-for'] = '127.0.0.1';
    } else {
      headers.host = `${target.hostname}:${target.port}`;
      // Static assets and HMR must never receive private BFF cookies/CSRF.
      delete headers.cookie;
      delete headers.authorization;
      delete headers['x-csrf-token'];
    }
    return headers;
  }

  function allowed(req) {
    // Keep auth cookies confined to the exact local BFF host.
    return req.headers.host === publicHost && !blocked(req.url || '/');
  }

  const server = http.createServer((req, res) => {
    if (!allowed(req)) { res.writeHead(421); res.end('Unknown local host or route'); return; }
    const target = choose(req.url || '/');
    const upstream = http.request({
      hostname: target.hostname, port: target.port,
      path: req.url, method: req.method, headers: headersFor(req, target),
    }, upstreamResponse => {
      res.writeHead(upstreamResponse.statusCode || 502, upstreamResponse.headers);
      upstreamResponse.pipe(res);
    });
    upstream.on('error', () => {
      if (!res.headersSent) res.writeHead(502);
      res.end('Local upstream unavailable');
    });
    req.pipe(upstream);
  });

  // Vite HMR uses a WebSocket on the same browser origin.
  server.on('upgrade', (req, socket, head) => {
    if (!allowed(req) || choose(req.url || '/') !== vite) { socket.destroy(); return; }
    const upgrade = http.request({
      hostname: vite.hostname, port: vite.port, path: req.url,
      headers: { ...headersFor(req, vite), connection: 'Upgrade', upgrade: 'websocket' },
    });
    upgrade.on('upgrade', (response, upstreamSocket, upstreamHead) => {
      const rawHeaders = response.rawHeaders;
      socket.write(`HTTP/1.1 101 Switching Protocols\r\n${rawHeaders.reduce((lines, value, index) =>
        index % 2 === 0 ? lines + `${value}: ${rawHeaders[index + 1]}\r\n` : lines, '')}\r\n`);
      if (head.length) upstreamSocket.write(head);
      if (upstreamHead.length) socket.write(upstreamHead);
      socket.pipe(upstreamSocket).pipe(socket);
    });
    upgrade.on('response', response => { response.resume(); socket.destroy(); });
    upgrade.on('error', () => socket.destroy());
    socket.on('error', () => upgrade.destroy());
    upgrade.end();
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createAuthDevEdge({
    apiTarget: process.env.THEIA_DEV_API_TARGET || 'http://127.0.0.1:18080',
  });
  server.listen(8080, '127.0.0.1', () => {
    process.stdout.write('Tia auth edge: http://app.localhost:8080 (Go :18080, Vite :5173)\n');
  });
}
