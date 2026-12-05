import { activateTestBffSession } from './test-auth-fixture.mjs';
activateTestBffSession();
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FLOW, ONBOARDING_CURSOR_ROUTES, QUESTIONS, LEGACY_INFO_ROUTES } from '../src/data.js';
import { ONBOARDING_ROUTES, ACTIVE_ONBOARDING_ROUTES, EXCLUDED_ONBOARDING_ROUTES, onboardingMove, previousOnboardingRoute, canVisitOnboarding, visibleOnboardingRoute } from '../src/features/profile/navigation.js';

test('visible onboarding has 8 screens while preserving all 26 server cursor ordinals', () => {
  assert.deepEqual(ONBOARDING_ROUTES, ONBOARDING_CURSOR_ROUTES);
  assert.equal(ONBOARDING_ROUTES.length, 26);
  assert.equal(ACTIVE_ONBOARDING_ROUTES.length, 8);
  // `mood` is now the optional daily check-in on Home; its ordinal stays reserved.
  assert.deepEqual(EXCLUDED_ONBOARDING_ROUTES, ['privacy', 'identity', 'deeper-intro', 'mood', 'concerns', 'focus', 'feelings', 'know-intro', 'faith', 'neurodivergent', 'relationships', 'interests', 'strengths', 'barriers', 'recharge', 'almost-intro', 'voice', 'checkins']);
  assert.equal(ONBOARDING_ROUTES.indexOf('checkins'), 23);
  assert.equal(FLOW.at(-1), 'home');
  assert.equal(previousOnboardingRoute('ready'), 'referral');
  for (const oldPage of LEGACY_INFO_ROUTES) assert.ok(!ONBOARDING_ROUTES.includes(oldPage));
});

test('unneeded sensitive questions are removed; therapy history is optional', () => {
  for (const removed of ['identity', 'faith', 'neurodivergent']) assert.equal(Object.hasOwn(QUESTIONS, removed), false);
  assert.equal(QUESTIONS.therapist.skip, true);
  assert.ok(QUESTIONS.therapist.description.includes('اختیاری'));
  assert.equal(QUESTIONS.therapist.options.includes('ترجیح می‌دم نگم'), false);
  for (const key of ['concerns', 'focus', 'feelings', 'relationships', 'interests', 'strengths', 'barriers', 'recharge']) assert.equal(Object.hasOwn(QUESTIONS, key), false);
  assert.deepEqual(QUESTIONS.referral.options, ['اینستاگرام', 'چت‌بات هوش مصنوعی', 'تلگرام', 'بله', 'معرفی دوستان']);
});

test('hidden cursor positions are skipped in the UI but advanced sequentially on the server', () => {
  assert.equal(visibleOnboardingRoute('privacy'), 'simple-intro');
  assert.equal(visibleOnboardingRoute('identity'), 'therapist');
  assert.equal(visibleOnboardingRoute('faith'), 'approach');
  assert.equal(visibleOnboardingRoute('voice'), 'referral');
  assert.equal(visibleOnboardingRoute('checkins'), 'referral');
  assert.equal(previousOnboardingRoute('referral'), 'approach');
  assert.equal(onboardingMove('welcome', 'simple-intro', 0), 2);
  assert.equal(onboardingMove('age', 'therapist', 4), 6);
  assert.equal(onboardingMove('therapist', 'approach', 6), 21);
  assert.equal(previousOnboardingRoute('approach'), 'therapist');
  for (const route of ONBOARDING_ROUTES.slice(7, 21)) {
    assert.equal(visibleOnboardingRoute(route), 'approach');
    assert.equal(canVisitOnboarding(route, 25), false);
  }
  assert.equal(onboardingMove('approach', 'referral', 21), 24);
  assert.equal(onboardingMove('welcome', 'name', 0), null, 'active pages cannot be skipped');
  assert.equal(canVisitOnboarding('simple-intro', 1), false);
  assert.equal(canVisitOnboarding('simple-intro', 2), true);
  assert.equal(onboardingMove('ready', 'home', 25), null);
});

test('name is persisted on its own onboarding step, not requested again on ready', async () => {
  const { readFile } = await import('node:fs/promises');
  const app = await readFile(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const screens = await readFile(new URL('../src/screens/Onboarding.jsx', import.meta.url), 'utf8');
  assert.match(app, /userProfileApi\.saveOnboardingName\(displayName\)/);
  assert.match(screens, /onSaveOnboardingName/);
  assert.doesNotMatch(app, /recoveringAtReady/);
  assert.doesNotMatch(app, /replaceRoute\('name'\);[\s\S]{0,80}setRoute\('name'\);/);
});

test('name-only API saves the selected name without completing onboarding', async () => {
  const { userProfileApi } = await import('../src/features/profile/api.js');
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return new Response(JSON.stringify({
      userId: 'synthetic-user', displayName: 'مهسا', conversationStyle: 'balanced', onboardingCompletedAt: null,
    }), { status: 200 });
  };
  try {
    const p = await userProfileApi.saveOnboardingName('مهسا');
    assert.equal(p.displayName, 'مهسا');
    assert.equal(p.onboardingCompletedAt, null);
    assert.equal(calls[0].url, '/api/v1/me/onboarding-name');
    assert.equal(calls[0].options.method, 'PATCH');
    assert.deepEqual(JSON.parse(calls[0].options.body), { displayName: 'مهسا' });
    assert.equal(calls[0].options.credentials, 'same-origin');
  } finally {
    globalThis.fetch = original;
  }
});
