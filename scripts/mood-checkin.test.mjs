import { activateTestBffSession } from './test-auth-fixture.mjs';
activateTestBffSession();
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createMoodStore } from '../src/features/mood/store.js';
import { moodApi } from '../src/features/mood/api.js';
import { MOODS, checkInFor, isMoodLevel, localDateKey, normalizeCheckIn } from '../src/features/mood/model.js';
import { ACTIVE_ONBOARDING_ROUTES } from '../src/features/profile/navigation.js';

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const tick = () => new Promise((resolve) => setImmediate(resolve));
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('mood keeps the five-step scale and uses the local calendar day', () => {
  assert.equal(MOODS.length, 5);
  assert.equal(MOODS[0].label, 'این روزها سخت می‌گذره');
  assert.equal(MOODS[4].label, 'در کل حالم خوبه');
  assert.equal(localDateKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(localDateKey(new Date(2026, 11, 31, 0, 1)), '2026-12-31');
  for (const level of [0, 4]) assert.ok(isMoodLevel(level));
  for (const level of [-1, 5, 1.5, '2', null]) assert.equal(isMoodLevel(level), false);
  assert.throws(() => normalizeCheckIn({ date: '2026-1-5', level: 2 }));
  assert.throws(() => normalizeCheckIn({ date: '2026-01-05', level: 7 }));
  assert.equal(checkInFor([{ date: '2026-01-05', level: 1 }], '2026-01-05').level, 1);
  assert.equal(checkInFor([{ date: '2026-01-04', level: 1 }], '2026-01-05'), null);
});

test('the mood step left onboarding and lives at the centre of Home', () => {
  assert.equal(ACTIVE_ONBOARDING_ROUTES.includes('mood'), false);
  const onboarding = read('../src/screens/Onboarding.jsx');
  assert.doesNotMatch(onboarding, /MoodScreen|MoodSelector|MoodSprout/);
  const main = read('../src/screens/Main.jsx');
  const home = main.slice(main.indexOf('function Home('), main.indexOf('function Survey('));
  // The tracker replaces the old illustration inside the central invitation,
  // directly above «بیا حرف بزنیم».
  assert.match(home, /<div className="home-invitation">\s*<HomeMoodTracker\b[^>]*\/>\s*<button[^>]*className="home-start-conversation"/);
  assert.doesNotMatch(main, /DailyMoodCheckIn|MoodSelector|home-mood-pill|mood-sheet|TheiaHomeArt/);
  const tracker = main.slice(main.indexOf('function HomeMoodTracker('), main.indexOf('function Home('));
  assert.doesNotMatch(tracker, /<h[1-6]\b|PrimaryButton|BottomSheet/);
  assert.match(tracker, /<MoodSprout\b/);
  assert.match(tracker, /type="range"/);
  assert.match(tracker, /onRecordMood\(today, level, confirmation\.id\)/);
  assert.match(tracker, /}, MOOD_DEBOUNCE_MS\)/);
  assert.doesNotMatch(tracker, /home-mood-confirm/);
  // Starting a conversation never depends on the check-in.
  const startConversation = main.slice(main.indexOf('const startConversation'), main.indexOf('return (', main.indexOf('const startConversation')));
  assert.doesNotMatch(startConversation, /mood/i);
  const app = read('../src/App.jsx');
  assert.match(app, /createMoodStore\(moodApi/);
  assert.match(app, /moodStore\.reset\(\)/);
});

test('transport uses the owner session and date-keyed paths only', async () => {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url, method: options.method ?? 'GET', body: options.body, credentials: options.credentials });
    if (options.method === 'DELETE') return new Response(null, { status: 204 });
    if (options.method === 'PUT') return new Response(JSON.stringify({ date: '2026-12-02', level: 3, recordedAt: '2026-12-02T08:00:00Z' }), { status: 200 });
    return new Response(JSON.stringify({ items: [{ date: '2026-12-02', level: 3, recordedAt: '2026-12-02T08:00:00Z' }] }), { status: 200 });
  };
  try {
    assert.deepEqual(await moodApi.list(), [{ date: '2026-12-02', level: 3, recordedAt: '2026-12-02T08:00:00Z' }]);
    const clientCheckInId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    assert.equal((await moodApi.record('2026-12-02', 3, { clientCheckInId })).level, 3);
    await moodApi.clear('2026-12-02');
    assert.deepEqual(calls.map((call) => `${call.method} ${call.url}`), [
      'GET /api/v1/me/mood-checkins',
      'PUT /api/v1/me/mood-checkins/2026-12-02',
      'DELETE /api/v1/me/mood-checkins/2026-12-02',
    ]);
    assert.deepEqual(JSON.parse(calls[1].body), { level: 3, clientCheckInId });
    assert.ok(calls.every((call) => call.credentials === 'same-origin'));
    await assert.rejects(() => moodApi.record('../me', 1));
  } finally { globalThis.fetch = original; }
});

test('store records, changes and clears one entry per day, scoped to the user', async () => {
  const saved = new Map();
  const source = {
    list: async () => [...saved.values()],
    record: async (date, level) => { const entry = { date, level, recordedAt: 'x' }; saved.set(date, entry); return entry; },
    clear: async (date) => { saved.delete(date); return null; },
  };
  const store = createMoodStore(source);
  store.activate(A);
  await tick();
  assert.equal(store.getState().phase, 'ready');
  assert.deepEqual(store.getState().entries, []);
  assert.equal(await store.record('2026-12-02', 1), true);
  assert.equal(await store.record('2026-12-02', 4), true);
  assert.equal(await store.record('2026-12-01', 0), true);
  assert.deepEqual(store.getState().entries.map((entry) => `${entry.date}:${entry.level}`), ['2026-12-02:4', '2026-12-01:0']);
  assert.equal(await store.record('2026-12-02', 9), false, 'out-of-scale levels never reach the server');
  assert.equal(await store.clear('2026-12-02'), true);
  assert.deepEqual(store.getState().entries.map((entry) => entry.date), ['2026-12-01']);
  store.activate(B);
  assert.equal(store.getState().userId, B);
  assert.deepEqual(store.getState().entries.filter((entry) => entry.date === 'stale'), []);
  store.reset();
  assert.equal(store.getState().userId, null);
  assert.deepEqual(store.getState().entries, []);
});

test('several changes in one day are all sent, in order, and the latest wins', async () => {
  const sent = [];
  const gates = [];
  const source = {
    list: async () => [],
    record: (date, level) => new Promise((resolve) => {
      sent.push(level);
      gates.push(() => resolve({ date, level, recordedAt: `t${sent.length}` }));
    }),
    clear: async () => null,
  };
  const store = createMoodStore(source);
  store.activate(A);
  await tick();
  const first = store.record('2026-12-02', 1);
  await tick();
  assert.equal(store.getState().saving, true);
  // Two more changes while the first save is in flight: the middle one is
  // superseded before it is sent, the latest one follows the first save.
  const superseded = store.record('2026-12-02', 2);
  const latest = store.record('2026-12-02', 4);
  assert.equal(await superseded, false);
  gates.shift()();
  assert.equal(await first, true);
  await tick();
  assert.deepEqual(sent, [1, 4]);
  gates.shift()();
  assert.equal(await latest, true);
  assert.equal(store.getState().entries[0].level, 4);
  assert.equal(store.getState().saving, false);
  // A later change the same day is a new save (the server keeps each with its own timestamp).
  const again = store.record('2026-12-02', 0);
  await tick();
  gates.shift()();
  assert.equal(await again, true);
  assert.deepEqual(sent, [1, 4, 0]);
});

test('a queued change is dropped when the user signs out', async () => {
  let release;
  const sent = [];
  const source = {
    list: async () => [],
    record: (date, level) => { sent.push(level); return new Promise((resolve) => { release = () => resolve({ date, level, recordedAt: 'x' }); }); },
    clear: async () => null,
  };
  const store = createMoodStore(source);
  store.activate(A);
  await tick();
  void store.record('2026-12-02', 1);
  await tick();
  const queued = store.record('2026-12-02', 3);
  store.reset();
  assert.equal(await queued, false);
  release();
  await tick();
  assert.deepEqual(sent, [1]);
});

test('a stale response for a previous user never reaches the next user', async () => {
  const pending = [];
  const source = {
    list: () => new Promise((resolve) => { pending.push(resolve); }),
    record: async () => { throw new Error('unused'); },
    clear: async () => null,
  };
  const store = createMoodStore(source);
  store.activate(A);
  store.activate(B);
  pending[0]([{ date: '2026-12-02', level: 0, recordedAt: 'x' }]); // A's late answer
  await tick();
  assert.equal(store.getState().userId, B);
  assert.deepEqual(store.getState().entries, []);
});

test('failed saves keep the entry unchanged; 401 resets and re-checks the session', async () => {
  let unauthorized = 0;
  const failure = (status, code) => Object.assign(new Error(code), { status, code });
  let next = failure(503, 'DB_UNAVAILABLE');
  const source = {
    list: async () => [{ date: '2026-12-02', level: 2, recordedAt: 'x' }],
    record: async () => { throw next; },
    clear: async () => null,
  };
  const store = createMoodStore(source, { onUnauthorized: () => { unauthorized++; } });
  store.activate(A);
  await tick();
  assert.equal(await store.record('2026-12-02', 4), false);
  assert.equal(store.getState().saveError, 'DB_UNAVAILABLE');
  assert.equal(store.getState().saving, false);
  assert.equal(store.getState().entries[0].level, 2);
  next = failure(401, 'UNAUTHENTICATED');
  assert.equal(await store.record('2026-12-02', 4), false);
  assert.equal(unauthorized, 1);
  assert.equal(store.getState().userId, null);
});
