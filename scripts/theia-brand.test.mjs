import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

test('Theia logo, app icon and manifest exist', () => {
  const assets = [
    'public/favicon.svg',
    'public/brand/theia-logo-cream.png',
    'public/brand/theia-icon-180.png',
    'public/brand/theia-icon-192.png',
    'public/brand/theia-icon-512.png',
    'public/manifest.webmanifest',
  ];
  for (const file of assets) {
    const url = new URL(file, root);
    assert.ok(existsSync(url), `Missing brand asset: ${file}`);
    assert.ok(statSync(url).size > 200, `Empty or invalid brand asset: ${file}`);
  }
});

test('HTML head, manifest and UI screens reflect the Persian RTL Theia (تیا) brand', () => {
  const html = read('index.html');
  assert.match(html, /lang="fa" dir="rtl"/);
  assert.match(html, /<title>تیا<\/title>/);
  assert.match(html, /href="\/favicon\.svg\?v=20261130"/);
  assert.match(html, /href="\/brand\/theia-icon-180\.png"/);
  assert.match(html, /href="\/manifest\.webmanifest"/);

  const manifest = JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(manifest.short_name, 'تیا');
  assert.equal(manifest.dir, 'rtl');
  assert.equal(manifest.lang, 'fa');

  const onboarding = read('src/screens/Onboarding.jsx');
  const main = read('src/screens/Main.jsx');
  const letters = read('src/screens/Letters.jsx');
  const userLogin = read('src/features/auth/UserLogin.jsx');
  const data = read('src/data.js');

  assert.match(onboarding, /به «تیا» خوش اومدی :\)/);
  assert.match(main, /نامه‌های تیا/);
  assert.match(letters, /نامه‌های تیا/);
  assert.match(userLogin, /به تیا خوش اومدی!/);
  assert.match(data, /از کجا با تیا آشنا شدی؟/);

  assert.match(onboarding, /<TheiaLightMark\b[^>]*\bstage=\{stage\}/);
  assert.match(onboarding, /stage="spark"/);
  for (const stage of ['halo', 'orbit', 'orbits', 'complete']) {
    assert.ok(onboarding.includes(`stage: '${stage}'`), `Onboarding missing light stage: ${stage}`);
  }
});

test('active UI replaces all flower/Ash icons and illustrations with Theia visuals', () => {
  const activeSource = [
    read('src/components/UI.jsx'),
    read('src/components/TheiaBrand.jsx'),
    read('src/screens/Onboarding.jsx'),
    read('src/screens/Main.jsx'),
    read('src/screens/Letters.jsx'),
    read('src/features/auth/UserLogin.jsx'),
  ].join('\n');

  for (const legacy of ['Flower2', 'flower-person-', 'welcome-figures.png', 'ready-daisy.png', 'privacy-flower.png', 'checkins-handdrawn.svg']) {
    assert.ok(!activeSource.includes(legacy), `Legacy floral reference still active: ${legacy}`);
  }
  assert.ok(activeSource.includes('TheiaHomeArt'));
  assert.ok(activeSource.includes('TheiaLightMark'));
  assert.ok(activeSource.includes('TheiaMark'));
  assert.ok(activeSource.includes('TheiaSealIcon'));
  assert.ok(activeSource.includes('TheiaLetterEmpty'));
});
