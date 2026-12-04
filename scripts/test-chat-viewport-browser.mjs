/** Synthetic BFF and viewport fixtures; not a real-device keyboard test. */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { fakeSession, TEST_USER_ID } from './test-auth-fixture.mjs';

const output = '/tmp/theia-chat-viewport-browser';
await mkdir(output, { recursive: true });
const server = await createServer({ server: { host: '127.0.0.1', port: 5194, strictPort: false, open: false } });
const measurements = [];
let browser;

async function fixture(route) {
  const path = new URL(route.request().url()).pathname;
  const timestamp = '2026-12-03T08:00:00Z';
  let body;
  if (path === '/auth/user/session') body = fakeSession();
  else if (path === '/auth/user/methods') body = { methods: ['sms'] };
  else if (path === '/api/v1/me') body = { userId: TEST_USER_ID, displayName: 'آوا',
    conversationStyle: 'balanced', onboardingCompletedAt: timestamp };
  else if (path === '/api/v1/me/onboarding-progress') body = { flowVersion: 'hamrah-v2', furthestStep: 25 };
  else if (path === '/api/v1/me/letters') body = { items: [], unreadCount: 0 };
  else if (path === '/api/v1/me/ai/controls') body = { allowedConsentKeys: ['personalized_letters'], consent: { personalized_letters: false } };
  else if (['/api/v1/conversations', '/api/v1/me/bookmarks', '/api/v1/me/mood-checkins'].includes(path)) body = { items: [] };
  else throw new Error(`Unexpected fixture request: ${route.request().method()} ${path}`);
  await route.fulfill({ json: body });
}

// Override measurements only: retain native VisualViewport event dispatch and
// actual browser layout. Native scaling/focus is exercised separately below.
function installViewportFixture() {
  const viewport = window.visualViewport;
  const overrides = {};
  for (const property of ['height', 'offsetTop', 'pageTop']) {
    const getter = Object.getOwnPropertyDescriptor(VisualViewport.prototype, property).get;
    Object.defineProperty(viewport, property, { configurable: true,
      get: () => overrides[property] ?? getter.call(viewport) });
  }
  window.setTestViewport = (height, top, event = 'resize') => {
    Object.assign(overrides, { height, offsetTop: top, pageTop: top });
    viewport.dispatchEvent(new Event(event));
  };
}

async function geometry(page, label) {
  const result = await page.evaluate(() => {
    const rect = selector => {
      const { top, bottom, height, width } = document.querySelector(selector).getBoundingClientRect();
      return { top, bottom, height, width };
    };
    const viewport = window.visualViewport;
    return { viewport: { top: viewport?.pageTop ?? scrollY, height: viewport?.height ?? innerHeight, scale: viewport?.scale ?? 1 },
      scrollY, shell: rect('.app-shell'), header: rect('.chat-header'), composer: rect('.composer-wrap'),
      input: rect('textarea'), horizontalOverflow: document.documentElement.scrollWidth > innerWidth };
  });
  measurements.push({ label, ...result });
  const cap = await page.evaluate(() => matchMedia('(min-width: 700px)').matches ? 900 : Infinity);
  const expectedHeight = Math.min(result.viewport.height, cap);
  // getBoundingClientRect is relative to the layout viewport, while pageTop
  // is relative to the document. Account for document scrolling explicitly.
  const visibleTop = result.viewport.top - result.scrollY;
  assert.ok(Math.abs(result.shell.top - visibleTop) <= 1, `${label}: shell starts outside visible viewport: ${JSON.stringify(result)}`);
  assert.ok(Math.abs(result.shell.height - expectedHeight) <= 1, `${label}: incorrect shell height`);
  assert.ok(Math.abs(result.composer.bottom - (visibleTop + expectedHeight)) <= 1, `${label}: blank gap under composer`);
  assert.ok(result.header.top >= visibleTop - 1, `${label}: header clipped above viewport`);
  assert.ok(result.input.bottom <= visibleTop + result.viewport.height + 1, `${label}: input obscured`);
  assert.equal(result.horizontalOverflow, false, `${label}: horizontal overflow`);
  return result;
}

try {
  await server.listen();
  browser = await chromium.launch({ headless: true,
    ...(process.env.BROWSER_BIN ? { executablePath: process.env.BROWSER_BIN } : {}) });
  const base = `http://127.0.0.1:${server.httpServer.address().port}`;
  for (const scenario of [
    { width: 360, height: 640, theme: 'light', mobile: true },
    { width: 390, height: 844, theme: 'dark', mobile: true, reducedMotion: 'reduce' },
    { width: 430, height: 932, theme: 'light', mobile: true },
    { width: 844, height: 390, theme: 'dark', mobile: true },
    { width: 1280, height: 1000, theme: 'light', mobile: false },
  ]) {
    const { width, height, theme, mobile, reducedMotion = 'no-preference' } = scenario;
    const label = `${width}x${height}-${theme}`;
    const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile,
      locale: 'fa-IR', reducedMotion });
    try {
      await context.addInitScript(value => localStorage.setItem('theia-theme', value), theme);
      await context.addInitScript(installViewportFixture);
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route(/\/(auth\/user|api\/v1)\//, fixture);
      await page.goto(`${base}/#/chat`);
      const input = page.getByRole('textbox', { name: 'متن پیام' });
      await input.waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.locator('.screen-transition').evaluate(node => Promise.all(node.getAnimations().map(animation => animation.finished)));
      await geometry(page, `${label}-closed`);
      const draft = 'یک پیام آزمایشی فارسی با text انگلیسی.\n'.repeat(12);
      await input.fill(draft);
      await page.waitForFunction(() => document.querySelector('textarea').offsetHeight === 140);
      await input.evaluate(node => node.setSelectionRange(node.value.length - 8, node.value.length - 3));
      const selection = await input.evaluate(node => [node.selectionStart, node.selectionEnd]);
      await page.evaluate(() => { window.originalComposer = document.querySelector('textarea'); });
      const openHeight = Math.max(220, height - 320);
      await page.evaluate(({ openHeight }) => window.setTestViewport(openHeight, 160), { openHeight });
      await geometry(page, `${label}-keyboard-open-and-panned`);
      // Panning can change without another resize; repeated events must settle.
      for (const top of [80, 120, 160]) {
        await page.evaluate(({ openHeight, top }) => window.setTestViewport(openHeight, top, 'scroll'), { openHeight, top });
        await geometry(page, `${label}-pan-${top}`);
      }
      assert.equal(await input.inputValue(), draft);
      assert.deepEqual(await input.evaluate(node => [node.selectionStart, node.selectionEnd]), selection);
      assert.equal(await input.evaluate(node => node === window.originalComposer && document.activeElement === node), true);
      await page.screenshot({ path: `${output}/${label}-open.png` });
      await page.evaluate(() => window.setTestViewport(null, null));
      await geometry(page, `${label}-keyboard-closed`);
      await input.fill('پیام کوتاه');
      assert.equal(await input.inputValue(), 'پیام کوتاه');
      // Browsers which resize both viewports still work without compensation.
      await page.setViewportSize({ width, height: Math.max(220, height - 300) });
      await page.waitForFunction(() => Math.abs(document.querySelector('.app-shell').offsetHeight - Math.min(visualViewport.height, innerWidth >= 700 ? 900 : Infinity)) <= 1);
      await geometry(page, `${label}-both-viewports-resized`);
      await page.setViewportSize({ width, height });
      await page.waitForFunction(() => Math.abs(document.querySelector('.app-shell').offsetHeight - Math.min(visualViewport.height, innerWidth >= 700 ? 900 : Infinity)) <= 1);
      await geometry(page, `${label}-restored`);
      assert.deepEqual(errors, []);
      console.log(`PASS ${label}: viewport resize/pan/close, long draft, focus/selection, no overflow`);
    } finally { await context.close(); }
  }

  // Genuine Chromium visual viewport pan/resize. No VisualViewport overrides.
  // A controlled delay in shell sizing exercises the focus-before-resize race
  // observed during diagnosis. This is not an Android/iOS keyboard emulation.
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    locale: 'fa-IR', reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.route(/\/(auth\/user|api\/v1)\//, fixture);
    await page.goto(`${base}/#/chat`);
    const input = page.getByRole('textbox', { name: 'متن پیام' });
    await input.waitFor();
    await input.fill('پیام چندخطی برای آزمون جابه‌جایی مرورگر.\n'.repeat(12));
    await input.blur();
    const hold = await page.addStyleTag({ content: '.app-shell { height: 844px !important; }' });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1.6 });
    await input.focus();
    await page.waitForFunction(() => visualViewport.pageTop > 100);
    await hold.evaluate(node => node.remove());
    await page.waitForTimeout(100);
    await geometry(page, 'native-visual-pan-after-focus');
    await page.screenshot({ path: `${output}/native-visual-pan.png` });
    await input.pressSequentially('ادامه');
    await geometry(page, 'native-visual-pan-typing');
    await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
    await page.waitForFunction(() => {
      const shell = document.querySelector('.app-shell').getBoundingClientRect();
      return visualViewport.scale === 1 && Math.abs(shell.top + scrollY - visualViewport.pageTop) <= 1
        && Math.abs(shell.height - visualViewport.height) <= 1;
    });
    await geometry(page, 'native-visual-pan-restored');
    console.log('PASS native Chromium visual viewport: focus/pan/resize, typing and restoration');
  } finally { await context.close(); }

  const fallback = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  try {
    await fallback.addInitScript(() => Object.defineProperty(window, 'visualViewport', { value: undefined }));
    const page = await fallback.newPage();
    page.setDefaultTimeout(10000);
    await page.route(/\/(auth\/user|api\/v1)\//, fixture);
    await page.goto(`${base}/#/chat`);
    await page.getByRole('textbox', { name: 'متن پیام' }).waitFor();
    await geometry(page, 'without-visualViewport');
    await page.setViewportSize({ width: 390, height: 500 });
    await page.waitForFunction(() => document.querySelector('.app-shell').offsetHeight === innerHeight);
    await geometry(page, 'without-visualViewport-resized');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => document.querySelector('.app-shell').offsetHeight === innerHeight);
    await geometry(page, 'without-visualViewport-restored');
    console.log('PASS without VisualViewport: window resize fallback and restoration');
  } finally { await fallback.close(); }
} finally {
  await writeFile(`${output}/measurements.json`, JSON.stringify(measurements, null, 2));
  await browser?.close();
  await server.close();
}
