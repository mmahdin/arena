/** Real local BFF -> Go -> SQL -> configured providers. Never intercept product APIs.
 * Requires separate authenticated User/Staff Playwright storageState files and
 * an explicitly disposable environment. No credentials or response text logged.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

if (process.env.THEIA_E2E_DISPOSABLE_ACK !== 'YES_DISPOSABLE_ONLY') {
  throw new Error('Set THEIA_E2E_DISPOSABLE_ACK=YES_DISPOSABLE_ONLY for an isolated local synthetic environment.');
}
for (const key of ['THEIA_E2E_USER_STATE', 'THEIA_E2E_STAFF_STATE', 'THEIA_E2E_EXPERIMENT_GROUPS']) {
  assert.ok(process.env[key], `Missing ${key}; see docs/integration/MODEL_EXPERIMENTATION.md.`);
}
function localOrigin(raw) {
  const u = new URL(raw);
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname) && !u.hostname.endsWith('.localhost')) {
    throw new Error('Only a local disposable environment is allowed.');
  }
  return u.origin;
}
const base = localOrigin(process.env.THEIA_E2E_USER_ORIGIN || 'http://app.localhost:8080');
const staffBase = localOrigin(process.env.THEIA_E2E_STAFF_ORIGIN || 'http://admin.localhost:8080');
const groups = JSON.parse(await readFile(process.env.THEIA_E2E_EXPERIMENT_GROUPS, 'utf8'));
assert.equal(groups.length, 2, 'Provide two real backend model configurations, with capacities, in a private JSON file.');
const browser = await chromium.launch({ headless: true,
  ...(process.env.BROWSER_BIN ? { executablePath: process.env.BROWSER_BIN } : {}) });
let staff;
const experiments = [];
async function json(response) {
  assert.ok(response.ok(), `HTTP ${response.status()} on a test operation`);
  return response.status() === 204 ? null : response.json();
}
try {
  staff = await browser.newContext({ baseURL: staffBase, storageState: process.env.THEIA_E2E_STAFF_STATE });
  const staffSession = await json(await staff.request.get('/auth/staff/session'));
  assert.ok(staffSession.csrfToken, 'A real authenticated Staff BFF session is required.');
  const staffHeaders = { 'X-CSRF-Token': staffSession.csrfToken, Origin: staffBase };
  const manage = async (path, data) => json(await staff.request.put('/api/v1/admin/experiments/' + path, { data, headers: staffHeaders }));
  const existing = await json(await staff.request.get('/api/v1/admin/experiments'));
  assert.ok(existing.items.every(e => e.state !== 'active'), 'Use a disposable environment without an active experiment.');
  const create = async percent => {
    const e = await json(await staff.request.post('/api/v1/admin/experiments', { headers: staffHeaders,
      data: { name: `Synthetic integration ${Date.now()}`, groups, comparisonPercent: percent } }));
    experiments.push(e.id);await manage(`${e.id}/state`, { state: 'active' });return e;
  };
  for (const [width, theme] of [[390, 'light'], [390, 'dark'], [1280, 'light'], [1280, 'dark']]) {
    const context = await browser.newContext({ baseURL: base, storageState: process.env.THEIA_E2E_USER_STATE,
      viewport: { width, height: 900 }, locale: 'fa-IR', reducedMotion: 'no-preference', hasTouch: width < 600 });
    try {
      await context.addInitScript(theme => localStorage.setItem('theia-theme', theme), theme);
      const session = await json(await context.request.get('/auth/user/session'));
      assert.ok(session.csrfToken, 'A real authenticated User BFF session is required.');
      const headers = { 'X-CSRF-Token': session.csrfToken, Origin: base };
      // A new conversation becomes the latest server-owned conversation on reload.
      const conversation = await json(await context.request.post('/api/v1/conversations', { headers }));
      const page = await context.newPage();page.setDefaultTimeout(150000);
      const errors = [];page.on('pageerror', e => errors.push(e.name));
      await page.goto('/#/chat');
      const assistants = page.locator('.message-assistant[data-message-id]');
      const pair = page.locator('.duo');
      const send = async text => {
        await page.getByRole('textbox', { name: 'متن پیام' }).fill(text);
        await page.getByRole('button', { name: 'فرستادن پیام' }).click();
      };
      const history = () => context.request.get(`/api/v1/conversations/${conversation.id}/messages`).then(json).then(v => v.items);
      const pendingView = async () => {
        const messages = await history();
        const user = [...messages].reverse().find(m => m.role === 'user');
        assert.equal(user.turnStatus, 'awaiting_selection');
        const path = `/api/v1/turns/${user.clientTurnId}/comparison`;
        return { path, view: await json(await context.request.get(path)) };
      };
      await send('این یک پیام ساختگی برای آزمون اتصال است.');
      await assistants.first().waitFor();assert.equal(await pair.count(), 0);
      let id = (await history()).find(m => m.role === 'assistant').id;
      const row = () => page.locator(`[data-message-id="${id}"]`);
      const readFeedback = () => context.request.get(`/api/v1/messages/${id}/feedback`).then(json);
      const saved = page.waitForResponse(r => r.url().endsWith(`/messages/${id}/feedback`) && r.request().method() === 'PUT');
      await row().getByRole('button', { name: 'این پاسخ خوب بود' }).click();assert.ok((await saved).ok());
      await page.reload();await row().locator('.fb-btn--up[aria-pressed="true"]').waitFor();
      assert.equal((await readFeedback()).value, 'like');
      await row().getByRole('button', { name: 'این پاسخ خوب نبود' }).click();
      await row().locator('.fb-reasons.is-open').waitFor();
      const reasonSaved = page.waitForResponse(r => r.url().endsWith(`/messages/${id}/feedback`) && r.request().postDataJSON()?.reason === 'tone');
      await row().getByRole('button', { name: 'لحنش جور نبود' }).click();assert.ok((await reasonSaved).ok());
      await page.reload();await row().locator('.fb-btn--down[aria-pressed="true"]').waitFor();
      assert.equal((await readFeedback()).reason, 'tone');
      const removed = page.waitForResponse(r => r.url().endsWith(`/messages/${id}/feedback`) && r.request().method() === 'DELETE');
      await row().getByRole('button', { name: 'این پاسخ خوب نبود' }).click();assert.ok((await removed).ok());
      assert.deepEqual(await readFeedback(), { messageId: id, value: null, reason: null });
      const ordinary = await create(0);
      await send('پیام ساختگی دوم برای آزمون جریان عادی.');
      await assistants.nth(1).waitFor();assert.equal(await pair.count(), 0);
      await manage(`${ordinary.id}/state`, { state: 'completed' });
      const comparison = await create(100);
      await send('پیام ساختگی برای آزمون دو پاسخ.');await pair.waitFor();
      const firstPending = await pendingView();
      await pair.getByRole('tab', { name: 'دوم' }).click();
      assert.equal((await json(await context.request.get(firstPending.path))).status, 'pending');
      // Native RTL swipe must change the pager only, never choose an option.
      await pair.locator('.duo-track').evaluate(el => el.scrollTo({ left: 0, behavior: 'instant' }));
      assert.equal((await json(await context.request.get(firstPending.path))).status, 'pending');
      await pair.getByRole('tab', { name: 'دوم' }).click();
      const choiceRequest = page.waitForRequest(r => r.method() === 'PUT' && r.url().endsWith('/comparison'));
      await pair.locator('.duo-pane[data-i="1"] .duo-pick').click();
      assert.equal((await choiceRequest).postDataJSON().optionId, firstPending.view.options[1].optionId);
      await pair.waitFor({ state: 'detached' });
      const chosen = await json(await context.request.get(firstPending.path));
      assert.equal(chosen.selectedOptionId, firstPending.view.options[1].optionId);assert.equal(chosen.userSelected, true);
      const duplicate = await json(await context.request.put(firstPending.path, { headers, data: { optionId: chosen.selectedOptionId } }));
      assert.equal(duplicate.assistantMessageId, chosen.assistantMessageId);
      assert.equal((await context.request.put(firstPending.path, { headers, data: { optionId: firstPending.view.options[0].optionId } })).status(), 409);
      await send('پیام ساختگی برای بازگشت به پاسخ‌های باز.');await pair.waitFor();
      const secondPending = await pendingView();await page.reload();await pair.waitFor();
      assert.deepEqual((await pendingView()).view.options, secondPending.view.options);
      await manage(`${comparison.id}/state`, { state: 'paused' });
      // Pending pairs remain valid through a pause. Exercise the other visual choice.
      await pair.locator('.duo-pane[data-i="0"] .duo-pick').click();await pair.waitFor({ state: 'detached' });
      assert.equal((await json(await context.request.get(secondPending.path))).selectedOptionId, secondPending.view.options[0].optionId);
      await manage(`${comparison.id}/state`, { state: 'active' });
      await send('پیام ساختگی برای ادامه بدون انتخاب.');await pair.waitFor();const automatic = await pendingView();
      // Pause future comparisons while leaving this one pending, then continue.
      await manage(`${comparison.id}/state`, { state: 'paused' });
      await send('بدون انتخاب پاسخ قبلی ادامه می‌دهم؛ این هم ساختگی است.');await pair.waitFor({ state: 'detached' });
      await assistants.nth(5).waitFor();
      const auto = await json(await context.request.get(automatic.path));assert.equal(auto.status, 'resolved');assert.equal(auto.userSelected, false);
      // Lose the terminal acknowledgement after a real provider request completes.
      await page.route('**/turns/stream', async route => {
        const response = await route.fetch({ timeout: 150000 });assert.ok(response.ok());
        const body = await response.text();assert.ok(body.includes('event: done'));
        await route.fulfill({ response, body: body.slice(0, body.lastIndexOf('event: done')) });
        await page.unroute('**/turns/stream');
      }, { times: 1 });
      await send('پیام ساختگی برای آزمون قطع جریان.');await assistants.nth(6).waitFor();
      assert.equal(await page.locator('.connected-pending').count(), 0);
      const metrics = await json(await staff.request.get(`/api/v1/admin/experiments/${comparison.id}/results`));
      const all = metrics.groups.filter(g => g.segment === 'all');
      assert.equal(all.reduce((n,g) => n + g.userSelections, 0), 2);
      assert.equal(all.reduce((n,g) => n + g.automaticResolutions, 0), 1);
      const messages = await history();assert.equal(messages.filter(m => m.id === chosen.assistantMessageId).length, 1);
      assert.equal(messages.filter(m => m.id === auto.assistantMessageId).length, 1);
      assert.ok(metrics.actualModels.length >= 2);
      assert.equal(await page.locator('.duo-skip, .duo-skip-row').count(), 0);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      assert.deepEqual(errors, []);
      await page.screenshot({ path: `/tmp/theia-engagement-live-${width}-${theme}.png`, fullPage: true });
      await manage(`${comparison.id}/state`, { state: 'completed' });
      console.log(`PASS real backend ${width}px ${theme}: normal/assigned streaming, feedback, reasons, both selections, refresh, automatic resolution, duplicate/conflict, lost terminal, analytics`);
    } finally { await context.close(); }
  }
} finally {
  if (staff) {
    const session = await staff.request.get('/auth/staff/session').then(json).catch(() => null);
    if (session?.csrfToken) for (const id of experiments) {
      const response = await staff.request.put(`/api/v1/admin/experiments/${id}/state`, { headers: { 'X-CSRF-Token': session.csrfToken, Origin: staffBase }, data: { state: 'completed' } });
      if (!response.ok()) console.error('Test experiment cleanup requires inspection; HTTP', response.status());
    }
    await staff.close();
  }
  await browser.close();
}
