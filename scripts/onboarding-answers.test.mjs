import { activateTestBffSession } from './test-auth-fixture.mjs';
activateTestBffSession();
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildOnboardingAnswers } from '../src/features/profile/onboardingAnswers.js';
import { userProfileApi } from '../src/features/profile/api.js';
import { createUserAuthStore } from '../src/features/auth/sessionStore.js';
import { fakeSession, TEST_USER_ID, TEST_USER_ID_2 } from './test-auth-fixture.mjs';

test('only explicit valid selections enter onboarding context; mood is no longer an onboarding answer', () => {
  assert.deepEqual(buildOnboardingAnswers({
    age: '۲۵–۲۹', mood: 0, therapist: 'قبلاً مراجعه کردم', identity: 'زن',
    concerns: ['کار یا تحصیل', 'کار یا تحصیل', 'injected'], focus: ['بهتر بخوابم'],
    feelings: ['آرام‌تر'], relationships: ['خانواده'], interests: ['کتاب'], strengths: ['شوخ‌طبع بودن'], barriers: ['نمی‌دونم از کجا شروع کنم'], recharge: ['استراحت درست‌وحسابی'], faith: 'injected', neurodivergent: 'آره', approach: 'هرچی پیش اومد',
    voice: 'بید', checkins: true, referral: 'تلگرام', healthSurvey: 'private', userId: 'other',
  }), {
    age: '۲۵–۲۹', therapist: 'قبلاً مراجعه کردم',
  });
  assert.deepEqual(buildOnboardingAnswers({ mood: 5, therapist: 'invalid', identity: 'زن', faith: 'مهم', neurodivergent: 'آره', age: 'unknown' }), {});
  assert.deepEqual(buildOnboardingAnswers({ therapist: 'ترجیح می‌دم نگم' }), {});
});

test('final profile transport sends selected answers; settings edits omit them', async () => {
  const original = globalThis.fetch;
  const calls = [];
  const profile = { userId: TEST_USER_ID, displayName: 'Synthetic', conversationStyle: 'balanced', onboardingCompletedAt: '2026-11-11T00:00:00Z' };
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return new Response(JSON.stringify(profile), { status: 200 });
  };
  try {
    const answers = { age: '۲۵–۲۹' };
    await userProfileApi.profile('Synthetic', 'balanced', undefined, answers);
    await userProfileApi.profile('Synthetic', 'balanced');
    assert.equal(calls[0].url, '/api/v1/me/profile');
    assert.equal(calls[0].options.credentials, 'same-origin');
    assert.deepEqual(JSON.parse(calls[0].options.body).onboardingAnswers, answers);
    assert.equal(Object.hasOwn(JSON.parse(calls[1].options.body), 'onboardingAnswers'), false);
  } finally { globalThis.fetch = original; }
});

test('verified BFF identity changes clear old onboarding answers without a legacy login', async () => {
  let userId = TEST_USER_ID;
  let current = { userId, displayName: '', conversationStyle: 'balanced', onboardingCompletedAt: null };
  let submitted;
  const store = createUserAuthStore({
    async session() { return fakeSession(userId); },
  }, { profileApi: {
    async me() { return current; },
    async profile(name, style, signal, answers) {
      submitted = answers;
      assert.equal(signal instanceof AbortSignal, true);
      current = { ...current, displayName: name, conversationStyle: style, onboardingAnswers: answers,
        onboardingCompletedAt: '2026-11-11T00:00:00Z' };
      return current;
    },
  } });
  await store.bootstrap();
  const answers = { therapist: 'قبلاً مراجعه کردم' };
  assert.equal(await store.saveProfile('Synthetic', 'balanced', answers), true);
  assert.deepEqual(submitted, answers);
  assert.deepEqual(store.getState().profile.onboardingAnswers, answers);
  userId = TEST_USER_ID_2;
  current = { userId, displayName: 'B', conversationStyle: 'listening', onboardingCompletedAt: null };
  await store.bootstrap();
  assert.equal(store.getState().profile.userId, TEST_USER_ID_2);
  assert.equal(store.getState().profile.onboardingAnswers, undefined);
});
