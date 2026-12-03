import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

test('Theia logo, app icon and manifest exist', () => {
  const assets = [
    'public/favicon.svg',
    'public/favicon.ico',
    'public/favicon-dark.ico',
    'public/brand/theia-logo-light.webp',
    'public/brand/theia-logo-dark.webp',
    'public/brand/theia-icon-light-180.png',
    'public/brand/theia-icon-dark-180.png',
    'public/brand/theia-icon-light-192.webp',
    'public/brand/theia-icon-dark-192.webp',
    'public/brand/theia-icon-light-512.webp',
    'public/brand/theia-icon-dark-512.webp',
    'public/manifest.webmanifest',
    'public/manifest-dark.webmanifest',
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
  assert.match(html, /href="\/favicon\.ico\?v=20261203" data-dark-favicon="\/favicon-dark\.ico\?v=20261203"/);
  assert.match(html, /href="\/brand\/theia-icon-light-180\.png" data-dark-href="\/brand\/theia-icon-dark-180\.png"/);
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

  assert.match(onboarding, /<Sprout\b[^>]*\bstage=\{stage\}/);
  assert.match(onboarding, /stage="seed"/);
  assert.match(onboarding, /stage="bloom"/);
  for (const stage of ['sprout', 'sapling', 'budding', 'lightseed']) {
    assert.ok(onboarding.includes(`stage: '${stage}'`), `Onboarding missing sprout stage: ${stage}`);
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
  // Home's former atom/orbit illustration is gone; the mood sprout replaced it.
  assert.ok(!activeSource.includes('TheiaHomeArt'));
  assert.ok(!activeSource.includes('home-conversation-art'));
  assert.ok(activeSource.includes('TheiaLightMark'));
  assert.ok(activeSource.includes('TheiaMark'));
  assert.ok(activeSource.includes('TheiaSealIcon'));
  assert.ok(activeSource.includes('TheiaLetterEmpty'));
});


test('onboarding sprout is used for story moments and the mood check-in without replacing the main brand', () => {
  const onboarding = read('src/screens/Onboarding.jsx');
  const sprout = read('src/components/illustrations/Sprout.jsx');
  const styles = read('src/components/illustrations/sprout.css');
  // The sprout is reserved for story moments and the mood step: no repeated
  // corner mark on form screens and no sprout beside sample replies.
  assert.doesNotMatch(onboarding, /SproutMark|storyStage/);
  // Home's mood tracker uses the reference mood sprout, unmirrored, driven by the slider level.
  assert.match(read('src/screens/Main.jsx'), /<MoodSprout\b[^>]*level=\{level\}[^>]*flip=\{false\}/);
  assert.match(onboarding, /profileEdit && <span className="approach-mark"[^>]*><TheiaLightMark/);
  assert.match(onboarding, /<ThemeSwitch\b[^>]*onThemeChange=\{onThemeChange\}/);
  assert.doesNotMatch(onboarding, /MoodScribble/);
  assert.match(sprout, /IntersectionObserver/);
  assert.match(styles, /prefers-reduced-motion: reduce/);
  assert.match(styles, /data-theme='dark'/);
});
