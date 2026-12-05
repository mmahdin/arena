import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createUserAuthStore } from '../src/features/auth/sessionStore.js';
import { fakeSession, TEST_USER_ID } from './test-auth-fixture.mjs';
import { clearReadLetters } from '../src/features/letters/readingState.js';

for (const result of [null, { status: 'pending' }]) {
  test(`successful erasure clears identity and owned client state (${result?.status ?? 'deleted'})`, async () => {
    let invalidations = 0, calls = 0;
    const store = createUserAuthStore({ session: async () => fakeSession() }, {
      onInvalidate: () => invalidations++, profileApi: {
        me: async () => ({ userId: TEST_USER_ID, displayName: 'ساختگی', conversationStyle: 'balanced', onboardingCompletedAt: '2026-12-03T00:00:00Z' }),
        erase: async signal => { assert.ok(signal instanceof AbortSignal); calls++; return result; },
      },
    });
    await store.bootstrap();
    const response = await store.eraseAccount();
    assert.equal(response.status, result?.status ?? 'deleted');
    assert.equal(calls, 1); assert.equal(invalidations, 1);
    assert.equal(store.getState().profile, null); assert.equal(store.getState().principalId, null);
    assert.equal(store.getState().phase, 'anonymous');
    assert.equal(await store.eraseAccount(), null); assert.equal(calls, 1);
  });
}

test('failed erasure never claims completion and stays retryable', async () => {
  const store = createUserAuthStore({ session: async () => fakeSession() }, { profileApi: {
    me: async () => ({ userId: TEST_USER_ID, displayName: 'ساختگی', conversationStyle: 'balanced' }),
    erase: async () => { throw Object.assign(new Error('unavailable'), { status: 503 }); },
  } });
  await store.bootstrap();
  assert.equal(await store.eraseAccount(), null);
  assert.equal(store.getState().phase, 'authenticated');
  assert.equal(store.getState().profile.userId, TEST_USER_ID);
  assert.equal(store.getState().error.action, 'erasure');
});

test('erasure removes only this device owner’s read receipts', () => {
  const keys = new Map([['hamrah:letter-seen:v1:a', 'one'], ['hamrah:letter-seen:v1:b', 'two'], ['theia-theme', 'dark']]);
  clearReadLetters('a', { removeItem: key => keys.delete(key) });
  assert.equal(keys.has('hamrah:letter-seen:v1:a'), false);
  assert.equal(keys.get('hamrah:letter-seen:v1:b'), 'two'); assert.equal(keys.get('theia-theme'), 'dark');
});
