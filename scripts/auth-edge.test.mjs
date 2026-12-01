import assert from 'node:assert/strict';
import { test } from 'node:test';
import http from 'node:http';
import { createAuthDevEdge } from './auth-dev-edge.mjs';

async function listen(server) {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return server.address().port;
}
async function close(server) { await new Promise(resolve => server.close(resolve)); }
function call(port, path, headers = {}) {
  return new Promise((resolve, reject) => {
    const request = http.request({ hostname:'127.0.0.1', port, path, headers: {
      host: 'app.localhost:8080', ...headers,
    } }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({ status: response.statusCode, headers: response.headers,
        body: Buffer.concat(chunks).toString() }));
    });
    request.on('error', reject);
    request.end();
  });
}

test('local auth edge retains exact browser origin and never leaks session cookie to Vite', async () => {
  const api = http.createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Set-Cookie', 'theia_user_session_local=opaque; HttpOnly; Path=/');
    res.end(JSON.stringify({ path:req.url, host:req.headers.host,
      forwardedHost:req.headers['x-forwarded-host'],
      forwardedProto:req.headers['x-forwarded-proto'],
      forwardedFor:req.headers['x-forwarded-for'],
      cookie:req.headers.cookie }));
  });
  const vite = http.createServer((req, res) => {
    res.end(JSON.stringify({ path:req.url, host:req.headers.host, cookie:req.headers.cookie,
      authorization:req.headers.authorization, csrf:req.headers['x-csrf-token'] }));
  });
  await listen(api);
  await listen(vite);
  const edge = createAuthDevEdge({
    apiTarget:`http://127.0.0.1:${api.address().port}`,
    viteTarget:`http://127.0.0.1:${vite.address().port}`,
  });
  await listen(edge);
  try {
    const port = edge.address().port;
    const auth = await call(port, '/auth/user/session', {
      Cookie:'theia_user_session_local=secret', 'X-Forwarded-Host':'spoof.example',
      'X-Forwarded-For':'1.2.3.4', 'X-Forwarded-Proto':'https',
    });
    assert.equal(auth.status, 200);
    assert.match(auth.headers['set-cookie'][0], /HttpOnly/);
    assert.equal(auth.headers['cache-control'], 'no-store');
    const apiPayload = JSON.parse(auth.body);
    assert.equal(apiPayload.host, 'app.localhost:8080');
    assert.equal(apiPayload.forwardedHost, 'app.localhost:8080');
    assert.equal(apiPayload.forwardedProto, 'http');
    assert.equal(apiPayload.forwardedFor, '127.0.0.1');
    assert.equal(apiPayload.cookie, 'theia_user_session_local=secret');

    const staticResponse = await call(port, '/@vite/client', {
      Cookie: 'theia_user_session_local=secret', Authorization: 'Bearer secret',
      'X-CSRF-Token': 'private-csrf',
    });
    assert.equal(staticResponse.status, 200);
    const staticPayload = JSON.parse(staticResponse.body);
    assert.equal(staticPayload.cookie, undefined);
    assert.equal(staticPayload.authorization, undefined);
    assert.equal(staticPayload.csrf, undefined);
    assert.equal(staticPayload.host, `127.0.0.1:${vite.address().port}`);

    assert.equal((await call(port, '/api/v1/dev/identity-session')).status, 421);
    assert.equal((await call(port, '/auth/staff/session')).status, 421);
    assert.equal((await call(port, '/auth/user/session', { Host:'evil.example' })).status, 421);
  } finally {
    await close(edge); await close(api); await close(vite);
  }
});

test('local edge rejects external upstream URLs rather than becoming an open proxy', () => {
  for (const url of ['https://127.0.0.1:18080', 'http://api.example.com:8080',
    'http://127.0.0.1:18080/path', 'http://user:secret@127.0.0.1:18080']) {
    assert.throws(() => createAuthDevEdge({ apiTarget:url }));
  }
});
