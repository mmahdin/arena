import { activateTestBffSession } from './test-auth-fixture.mjs';
activateTestBffSession();
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createConversationStore } from '../src/features/conversation/store.js';
import { conversationApi } from '../src/features/conversation/api.js';
import { ApiError } from '../src/core/api/http.js';

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const deferred = () => { let resolve; return { promise: new Promise(r => { resolve = r; }), resolve: value => resolve(value) }; };

test('opening is a real model response; duplicate effects are deduped without creating a turn', async () => {
  const pending = deferred(); let calls = 0;
  const store = createConversationStore({ async onboardingGreeting() { calls++; return pending.promise; } });
  store.activate(A); store.startNew();
  const first = store.loadOnboardingGreeting();
  assert.equal(await store.loadOnboardingGreeting(), false);
  assert.equal(store.getState().greetingPhase, 'loading');
  assert.equal(await store.send('سلام'), false);
  pending.resolve('سلام! دوست داری از دغدغهٔ امروزت بگی؟');
  assert.equal(await first, true);
  assert.equal(calls, 1);
  assert.equal(store.getState().greeting, 'سلام! دوست داری از دغدغهٔ امروزت بگی؟');
  assert.equal(store.getState().conversationId, null);
  assert.deepEqual(store.getState().messages, []);
});

test('failure is retryable without a canned fallback', async () => {
  let fail = true;
  const store = createConversationStore({ async onboardingGreeting() {
    if (fail) throw new ApiError(503, 'AI_CORE_UNAVAILABLE');
    return 'پیام تولیدشدهٔ تازه';
  } });
  store.activate(A); store.startNew();
  assert.equal(await store.loadOnboardingGreeting(), false);
  assert.equal(store.getState().greeting, '');
  assert.equal(store.getState().greetingPhase, 'error');
  fail = false;
  assert.equal(await store.loadOnboardingGreeting(), true);
  assert.equal(store.getState().greeting, 'پیام تولیدشدهٔ تازه');
});

for (const action of ['switch', 'newChat', 'logout']) test(`late opening is ignored after ${action}`, async () => {
  const pending = deferred();
  const store = createConversationStore({ async onboardingGreeting() { return pending.promise; } });
  store.activate(A); store.startNew();
  const load = store.loadOnboardingGreeting();
  if (action === 'switch') store.activate(B);
  else if (action === 'newChat') store.startNew();
  else store.reset();
  pending.resolve('پاسخ حساب قبلی');
  assert.equal(await load, false);
  assert.equal(store.getState().greeting, '');
});

test('opening API posts no profile or fabricated user message and validates model text', async () => {
  const original = globalThis.fetch; const seen = [];
  globalThis.fetch = async (path, options) => { seen.push({ path, options }); return new Response(JSON.stringify({ text: 'سلام ساختگی' })); };
  try {
    assert.equal(await conversationApi.onboardingGreeting(), 'سلام ساختگی');
    assert.equal(seen[0].path, '/api/v1/me/onboarding-greeting');
    assert.equal(seen[0].options.method, 'POST');
    assert.equal(seen[0].options.body, undefined);
    globalThis.fetch = async () => new Response(JSON.stringify({ text: ' ' }));
    await assert.rejects(conversationApi.onboardingGreeting(), /Invalid onboarding greeting/);
  } finally { globalThis.fetch = original; }
});
