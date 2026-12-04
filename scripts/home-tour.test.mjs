import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  HOME_TOUR_PREFIX, canRememberHomeTour, clearHomeTour, hasSeenHomeTour, markHomeTourSeen, shouldAutoStartHomeTour,
} from '../src/features/home-tour/tourState.js';
import { MENU_FEATURES, TOUR_LABELS, TOUR_STEPS } from '../src/features/home-tour/steps.js';
import { HALO_PAD, haloFor, placeCard, pointInRect, stageBand } from '../src/features/home-tour/layout.js';

const memory = () => {
  const data = new Map();
  return {
    data,
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => { data.set(key, String(value)); },
    removeItem: (key) => { data.delete(key); },
  };
};
const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

test('first Home visit starts the tour once per account', () => {
  const storage = memory();
  assert.equal(shouldAutoStartHomeTour(A, storage), true);
  assert.equal(markHomeTourSeen(A, storage), true);
  assert.equal(shouldAutoStartHomeTour(A, storage), false);
  assert.equal(hasSeenHomeTour(A, storage), true);
  // Marking again keeps the original timestamp.
  const first = storage.getItem(`${HOME_TOUR_PREFIX}${A}`);
  markHomeTourSeen(A, storage, new Date('2030-01-01'));
  assert.equal(storage.getItem(`${HOME_TOUR_PREFIX}${A}`), first);
});

test('completion state is isolated between accounts in one browser', () => {
  const storage = memory();
  markHomeTourSeen(A, storage);
  assert.equal(shouldAutoStartHomeTour(B, storage), true);
  markHomeTourSeen(B, storage);
  clearHomeTour(A, storage);
  assert.equal(shouldAutoStartHomeTour(A, storage), true);
  assert.equal(shouldAutoStartHomeTour(B, storage), false);
  // Keys are namespaced per owner and carry only a timestamp.
  assert.deepEqual(Object.keys(JSON.parse(storage.getItem(`${HOME_TOUR_PREFIX}${B}`))).sort(), ['seenAt', 'version']);
});

test('no owner, no storage or unwritable storage never auto-starts', () => {
  assert.equal(shouldAutoStartHomeTour(null, memory()), false);
  assert.equal(shouldAutoStartHomeTour('', memory()), false);
  assert.equal(shouldAutoStartHomeTour(A, null), false);
  const blocked = { getItem: () => null, setItem() { throw new Error('quota'); }, removeItem() {} };
  assert.equal(canRememberHomeTour(blocked), false);
  assert.equal(shouldAutoStartHomeTour(A, blocked), false);
  const unreadable = { getItem() { throw new Error('denied'); }, setItem() {}, removeItem() {} };
  assert.equal(hasSeenHomeTour(A, unreadable), true);
  assert.equal(markHomeTourSeen(A, blocked), false);
});

test('probe leaves no residue', () => {
  const storage = memory();
  assert.equal(canRememberHomeTour(storage), true);
  assert.equal(storage.data.size, 0);
});

test('approved Persian copy is kept verbatim and in order', () => {
  assert.deepEqual(TOUR_STEPS.map((step) => step.id), ['welcome', 'mood', 'conversation', 'letters', 'history', 'menu', 'done']);
  assert.deepEqual(TOUR_STEPS.map((step) => step.title), [
    'به تیا خوش اومدی', 'امروز چه حالی داری؟', 'از هر جا که دوست داری شروع کن', 'گاهی تیا برات نامه می‌نویسه',
    'از همون‌جایی که مونده بودی', 'اینجا امکانات بیشتری هست', 'خب، دیگه تیا رو می‌شناسی.',
  ]);
  assert.equal(TOUR_STEPS[1].body, 'با حرکت دادن این نوار، حالت رو ثبت کن. هر وقت هم حالت تغییر کرد، می‌تونی دوباره ثبتش کنی.');
  assert.deepEqual(MENU_FEATURES.map((item) => item.label), ['روند حالِ من', 'پیام‌های ذخیره‌شده', 'تنظیمات']);
  assert.deepEqual(TOUR_LABELS, { next: 'بعدی', previous: 'قبلی', skip: 'رد کردن', start: 'شروع آشنایی', finish: 'بریم', replay: 'راهنمای تیا' });
});

test('every lit target is a real Home element', () => {
  const home = readFileSync(new URL('../src/screens/Main.jsx', import.meta.url), 'utf8');
  for (const step of TOUR_STEPS.filter((item) => item.target)) {
    assert.ok(home.includes(step.target.slice(1)), `${step.target} exists in Home`);
  }
});

test('the tour never reaches the data layer', () => {
  for (const file of ['HomeTour.jsx', 'tourState.js', 'layout.js', 'steps.js']) {
    const source = readFileSync(new URL(`../src/features/home-tour/${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /fetch\(|\/api\/|Api\b|crypto\.randomUUID|onRecordMood|onNewConversation|onReadLetter|onSaveSettings|onLetterConsent/, file);
  }
});

test('Home mounts the tour only for the visible copy, and the menu can replay it', () => {
  const home = readFileSync(new URL('../src/screens/Main.jsx', import.meta.url), 'utf8');
  assert.match(home, /\{!underlay && \(\s*<HomeTour/);
  assert.match(home, /route: 'home-tour'/);
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  assert.match(app, /clearHomeTour\(owner\)/);
});

test('card placement: hero centred, low targets get the card above, others dock at the bottom', () => {
  const base = { height: 844, cardHeight: 200, safeTop: 0, safeBottom: 0 };
  assert.equal(placeCard({ ...base, variant: 'hero' }).side, 'center');
  assert.equal(placeCard({ ...base }).side, 'bottom');
  const low = { x: 100, y: 560, w: 190, h: 52, radius: 26 };
  const above = placeCard({ ...base, target: low });
  assert.equal(above.side, 'above');
  assert.ok(above.y + base.cardHeight < low.y - HALO_PAD);
  const high = { x: 330, y: 56, w: 44, h: 44, radius: 22 };
  assert.equal(placeCard({ ...base, target: high }).side, 'bottom');
  // No room above: fall back to the bottom rather than leave the screen.
  assert.equal(placeCard({ height: 600, cardHeight: 420, target: { x: 0, y: 500, w: 100, h: 50, radius: 25 } }).side, 'bottom');
});

test('geometry helpers', () => {
  assert.deepEqual(haloFor({ x: 10, y: 20, w: 40, h: 40, radius: 20 }), { x: 10 - HALO_PAD, y: 20 - HALO_PAD, w: 40 + HALO_PAD * 2, h: 40 + HALO_PAD * 2, r: 20 + HALO_PAD });
  assert.deepEqual(stageBand({ top: 64, cardY: 300 }), { top: 64, height: 226 });
  assert.equal(stageBand({ top: 64, cardY: 20 }).height, 0);
  assert.equal(pointInRect(5, 5, { x: 0, y: 0, w: 10, h: 10 }), true);
  assert.equal(pointInRect(11, 5, { x: 0, y: 0, w: 10, h: 10 }), false);
});
