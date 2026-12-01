import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ApiError } from '../src/core/api/http.js';
import { browserAuthContext, clearUserBffSession } from '../src/core/api/browserAuthState.js';
import { createUserAuthStore } from '../src/features/auth/sessionStore.js';

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const clockStart = Date.parse('2026-11-21T12:00:00Z');
const session = (principalId = A, expiry = new Date(clockStart + 60_000).toISOString(), csrfToken = 'secret') => ({
  principalType: 'user', principalId, expiresAt: expiry, csrfToken,
});
const profile = (userId = A) => ({ userId, displayName: 'آزمایش', conversationStyle: 'balanced', onboardingCompletedAt: null });

function harness(source, { onInvalidate = () => {}, profileApi = { me: async () => profile() } } = {}) {
  let time = clockStart;
  const jobs = new Map();
  let nextJob = 0;
  const store = createUserAuthStore(source, {
    profileApi,
    now: () => time,
    schedule: (fn, delay) => { const id = ++nextJob; jobs.set(id, { fn, delay }); return id; },
    unschedule: id => jobs.delete(id),
    onInvalidate,
  });
  return { store, jobs, advance: ms => { time += ms; } };
}

test('expired BFF session fails closed before profile or data becomes visible', async () => {
  let reads = 0;
  const fixture = harness({ session: async () => session(A, new Date(clockStart - 1).toISOString()) }, {
    profileApi: { me: async () => { reads++; return profile(); } },
  });
  await fixture.store.bootstrap();
  assert.equal(fixture.store.getState().phase, 'anonymous');
  assert.equal(fixture.store.getState().profile, null);
  assert.equal(browserAuthContext().csrfToken, null);
  assert.equal(fixture.jobs.size, 0);
  assert.equal(reads, 0);
  fixture.store.cancel();
});

test('foreground revalidation discovers a remotely revoked BFF cookie and clears the user', async () => {
  let current = session();
  let invalidations = 0;
  const fixture = harness({ session: async () => current }, { onInvalidate: () => invalidations++ });
  await fixture.store.bootstrap();
  assert.equal(fixture.store.getState().phase, 'authenticated');
  assert.equal(fixture.jobs.size, 1);
  current = null; // Go now returns 401 for this revoked account session.
  await fixture.store.revalidateOnResume();
  assert.equal(fixture.store.getState().phase, 'anonymous');
  assert.equal(fixture.store.getState().profile, null);
  assert.equal(invalidations, 1);
  assert.equal(browserAuthContext().csrfToken, null);
  assert.equal(fixture.jobs.size, 0);
  fixture.store.cancel();
});

test('resume refresh rotates CSRF and expiry without changing identity or exposing secrets in state', async () => {
  let current = session(A, new Date(clockStart + 10_000).toISOString(), 'csrf-old');
  let invalidations = 0;
  const fixture = harness({ session: async () => current }, { onInvalidate: () => invalidations++ });
  await fixture.store.bootstrap();
  current = session(A, new Date(clockStart + 40_000).toISOString(), 'csrf-new');
  await fixture.store.revalidateOnResume();
  assert.equal(fixture.store.getState().principalId, A);
  assert.equal(fixture.store.getState().phase, 'authenticated');
  assert.equal(browserAuthContext().csrfToken, 'csrf-new');
  assert.doesNotMatch(JSON.stringify(fixture.store.getState()), /csrf-new|csrf-old/);
  assert.equal(invalidations, 0);
  assert.equal(fixture.jobs.size, 1, 'old expiry timer must be cancelled');
  assert.deepEqual([...fixture.jobs.values()].map(job => job.delay), [40_001]);
  fixture.store.cancel();
  assert.equal(fixture.jobs.size, 0);
  clearUserBffSession();
});

test('slow foreground checks keep the same authenticated view and deduplicate resume events', async () => {
  let release;
  let checks = 0;
  let profileReads = 0;
  const delayed = new Promise(resolve => { release = resolve; });
  const fixture = harness({ session: async () => ++checks === 1 ? session() : delayed }, {
    profileApi: { me: async () => { profileReads++; return profile(); } },
  });
  await fixture.store.bootstrap();
  const previousProfile = fixture.store.getState().profile;
  const phases = [];
  fixture.store.subscribe(state => phases.push(state.phase));
  const resume = fixture.store.revalidateOnResume();
  assert.equal(fixture.store.getState().phase, 'authenticated');
  assert.equal(fixture.store.getState().profile, previousProfile);
  assert.equal(fixture.jobs.size, 1, 'expiry fence remains armed during a slow check');
  await fixture.store.revalidateOnResume();
  await fixture.store.revalidateOnResume();
  assert.equal(checks, 2, 'one session request for co-firing resume events');
  release(session());
  await resume;
  assert.equal(profileReads, 2);
  assert.ok(phases.every(phase => phase === 'authenticated'), 'no screen unmount/remount');
  await fixture.store.revalidateOnResume();
  assert.equal(checks, 3, 'later resumes still verify the cookie');
  fixture.store.cancel();
});

test('background account changes clear the old owner before the new profile resolves', async () => {
  let current = session();
  let release;
  let invalidations = 0;
  const delayed = new Promise(resolve => { release = resolve; });
  const fixture = harness({ session: async () => current }, {
    profileApi: { me: async () => current.principalId === A ? profile() : delayed },
    onInvalidate: () => invalidations++,
  });
  await fixture.store.bootstrap();
  current = session(B);
  const resume = fixture.store.revalidateOnResume();
  await Promise.resolve();
  assert.equal(fixture.store.getState().phase, 'loading');
  assert.equal(fixture.store.getState().profile, null);
  assert.equal(fixture.store.getState().principalId, null);
  assert.equal(invalidations, 1);
  release(profile(B));
  await resume;
  assert.equal(fixture.store.getState().profile.userId, B);
  assert.equal(invalidations, 1);
  fixture.store.cancel();
});

test('expiry interrupts a hung background check and fences its late successful response', async () => {
  let release;
  let checks = 0;
  const delayed = new Promise(resolve => { release = resolve; });
  const fixture = harness({ session: async () => {
    checks++;
    if (checks === 1) return session(A, new Date(clockStart + 1000).toISOString());
    if (checks === 2) return delayed;
    return null;
  } });
  await fixture.store.bootstrap();
  const resume = fixture.store.revalidateOnResume();
  fixture.advance(1001);
  [...fixture.jobs.values()][0].fn();
  assert.equal(fixture.store.getState().phase, 'loading');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(fixture.store.getState().phase, 'anonymous');
  release(session());
  await resume;
  assert.equal(fixture.store.getState().phase, 'anonymous');
  assert.equal(browserAuthContext().csrfToken, null);
  fixture.store.cancel();
});

test('resume after expiry blocks the old view even if the browser suspended its timer', async () => {
  let release;
  let checks = 0;
  const delayed = new Promise(resolve => { release = resolve; });
  const fixture = harness({ session: async () => ++checks === 1 ? session() : delayed });
  await fixture.store.bootstrap();
  fixture.advance(60_001);
  const resume = fixture.store.revalidateOnResume();
  assert.equal(fixture.store.getState().phase, 'loading');
  release(null);
  await resume;
  assert.equal(fixture.store.getState().phase, 'anonymous');
  fixture.store.cancel();
});

test('profile save supersedes a slow background read without accepting its stale profile', async () => {
  let release;
  let reads = 0;
  const delayed = new Promise(resolve => { release = resolve; });
  const fixture = harness({ session: async () => session() }, {
    profileApi: {
      me: async () => ++reads === 1 ? profile() : delayed,
      profile: async () => ({ ...profile(), displayName: 'بهار' }),
    },
  });
  await fixture.store.bootstrap();
  const resume = fixture.store.revalidateOnResume();
  await Promise.resolve();
  assert.equal(await fixture.store.saveProfile('بهار', 'balanced'), true);
  release(profile());
  await resume;
  assert.equal(fixture.store.getState().profile.displayName, 'بهار');
  fixture.store.cancel();
});

test('logout supersedes a pending background response and prevents reopening private UI', async () => {
  let release;
  let checks = 0;
  const delayed = new Promise(resolve => { release = resolve; });
  const fixture = harness({
    session: async () => ++checks === 1 ? session() : delayed,
    logoutSSO: async () => ({ logoutUrl: 'https://auth.example.test/logout' }),
  });
  await fixture.store.bootstrap();
  const resume = fixture.store.revalidateOnResume();
  await fixture.store.logout();
  release(session());
  await resume;
  assert.equal(fixture.store.getState().phase, 'anonymous');
  assert.equal(browserAuthContext().csrfToken, null);
  fixture.store.cancel();
});

test('unavailable foreground verification still fails closed with a recoverable error', async () => {
  let offline = false;
  const fixture = harness({ session: async () => {
    if (offline) throw new ApiError(503, 'AUTH_UNAVAILABLE');
    return session();
  } });
  await fixture.store.bootstrap();
  offline = true;
  await fixture.store.revalidateOnResume();
  assert.equal(fixture.store.getState().phase, 'unavailable');
  assert.equal(fixture.store.getState().profile, null);
  assert.equal(browserAuthContext().csrfToken, null);
  fixture.store.cancel();
});

test('expiry timer hides private UI and rechecks the server rather than trusting a stale memory session', async () => {
  let checks = 0;
  let invalidations = 0;
  const fixture = harness({ session: async () => ++checks === 1 ? session(A, new Date(clockStart + 900).toISOString()) : null }, {
    onInvalidate: () => invalidations++,
  });
  await fixture.store.bootstrap();
  assert.equal(fixture.jobs.size, 1);
  fixture.advance(901);
  const timer = [...fixture.jobs.values()][0];
  timer.fn();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(checks, 2);
  assert.equal(fixture.store.getState().phase, 'anonymous');
  assert.equal(invalidations, 1);
  assert.equal(browserAuthContext().csrfToken, null);
  fixture.store.cancel();
});

test('unexpected logout transport failure is not presented as a successful logout or authorization', async () => {
  let offline = false;
  const fixture = harness({
    session: async () => offline ? null : session(),
    logoutSSO: async () => { offline = true; throw new ApiError(503, 'UPSTREAM_UNAVAILABLE'); },
  });
  await fixture.store.bootstrap();
  assert.equal(await fixture.store.logout(), null);
  assert.equal(fixture.store.getState().phase, 'unavailable');
  assert.equal(fixture.store.getState().error.action, 'logout');
  assert.equal(fixture.store.getState().profile, null);
  assert.equal(browserAuthContext().csrfToken, null);
  await fixture.store.bootstrap();
  assert.equal(fixture.store.getState().phase, 'anonymous');
  fixture.store.cancel();
});

test('revalidation never interrupts an in-flight authenticated profile save', async () => {
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  let checks = 0;
  const fixture = harness({ session: async () => { checks++; return session(); } });
  await fixture.store.bootstrap();
  const withPendingProfile = createUserAuthStore({ session: async () => { checks++; return session(); } }, {
    profileApi: { me: async () => profile(), profile: async () => pending },
    now: () => clockStart,
    schedule: () => 1,
    unschedule: () => {},
  });
  await withPendingProfile.bootstrap();
  const saving = withPendingProfile.saveProfile('بهار', 'balanced');
  await withPendingProfile.revalidateOnResume();
  assert.equal(checks, 2, 'no extra session request while save is pending');
  release({ ...profile(), displayName: 'بهار', onboardingCompletedAt: '2026-11-21T12:01:00Z' });
  assert.equal(await saving, true);
  withPendingProfile.cancel();
  fixture.store.cancel();
});

test('session expiry interrupts a hung profile write and prevents late mutation from reopening the UI', async () => {
  let time = clockStart;
  let release;
  let checks = 0;
  const pending = new Promise(resolve => { release = resolve; });
  const jobs = new Map();
  let nextJob = 0;
  const store = createUserAuthStore({ session: async () => ++checks === 1
    ? session(A, new Date(clockStart + 1000).toISOString()) : null }, {
    profileApi: { me: async () => profile(), profile: async () => pending },
    now: () => time,
    schedule: fn => { jobs.set(++nextJob, fn); return nextJob; },
    unschedule: id => jobs.delete(id),
  });
  await store.bootstrap();
  assert.equal(jobs.size, 1);
  const saving = store.saveProfile('بهار', 'balanced');
  assert.equal(store.getState().phase, 'saving-profile');
  assert.equal(jobs.size, 1, 'expiry fence remains active during profile writes');
  time += 1001;
  const expire = [...jobs.values()][0];
  expire();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(store.getState().phase, 'anonymous');
  release({ ...profile(), displayName: 'بهار' });
  assert.equal(await saving, false);
  assert.equal(store.getState().phase, 'anonymous');
  assert.equal(browserAuthContext().csrfToken, null);
  store.cancel();
});
