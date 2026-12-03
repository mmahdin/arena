import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadEnv } from 'vite';
import configure from '../vite.config.js';

function withOrigin(origin, check) {
  const previous = process.env.VITE_KEYCLOAK_ORIGIN;
  if (origin === undefined) delete process.env.VITE_KEYCLOAK_ORIGIN;
  else process.env.VITE_KEYCLOAK_ORIGIN = origin;
  try { check(); } finally {
    if (previous === undefined) delete process.env.VITE_KEYCLOAK_ORIGIN;
    else process.env.VITE_KEYCLOAK_ORIGIN = previous;
  }
}

test('production env overrides an ignored local Keycloak origin when building a release', () => {
  const root = mkdtempSync(join(tmpdir(), 'theia-auth-build-'));
  try {
    writeFileSync(join(root, '.env.local'), 'VITE_KEYCLOAK_ORIGIN=http://auth.localhost:8180\n');
    copyFileSync(new URL('../.env.production', import.meta.url), join(root, '.env.production'));
    withOrigin(undefined, () => {
      assert.equal(loadEnv('production', root, 'VITE_').VITE_KEYCLOAK_ORIGIN, 'https://auth.theia.chat');
      assert.ok(configure({ command: 'build', mode: 'production' }).build);
    });
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('release builds reject local, missing and malformed auth origins before bundling', () => {
  for (const origin of ['', 'not-a-url', 'http://auth.localhost:8180', 'http://auth.theia.chat',
    'https://auth.localhost', 'https://localhost.', 'https://127.0.0.1', 'https://[::1]',
    'https://auth.theia.chat/realms/theia-users', 'https://auth.theia.chat?next=bad',
    'https://auth.theia.chat/#fragment', 'https://user:password@auth.theia.chat']) {
    withOrigin(origin, () => {
      assert.throws(() => configure({ command: 'build', mode: 'production' }), /public HTTPS Keycloak origin/);
    });
  }
});

test('staging can supply its exact HTTPS issuer while local development keeps its HTTP origin', () => {
  withOrigin('https://ai-therapist-auth.alibaba.stg.agidp.ir', () => {
    assert.ok(configure({ command: 'build', mode: 'production' }).build);
  });
  withOrigin('http://auth.localhost:8180', () => {
    assert.ok(configure({ command: 'serve', mode: 'development' }).server);
  });
});
