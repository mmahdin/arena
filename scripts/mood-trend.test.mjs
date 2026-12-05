import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TREND_DAYS, buildTrendDays, dateFromKey, moodTitle, recordedDayCount } from '../src/features/mood/trend.js';
import { MOOD_CAPTIONS } from '../src/features/mood/model.js';
import { MAIN_ROUTES, VALID_ROUTES } from '../src/features/profile/navigation.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const entry = (date, level) => ({ date, level, recordedAt: `${date}T08:00:00Z` });

test('the trend covers the last fourteen local calendar days, oldest first', () => {
  assert.equal(TREND_DAYS, 14);
  const series = buildTrendDays([], { today: '2026-12-03' });
  assert.equal(series.length, 14);
  assert.equal(series[0].date, '2026-11-20');
  assert.equal(series[13].date, '2026-12-03');
  assert.equal(series[13].isToday, true);
  assert.equal(series.filter((day) => day.isToday).length, 1);
  // Date keys are read as the user's own day, never shifted through UTC.
  const parsed = dateFromKey('2026-12-03');
  assert.deepEqual([parsed.getFullYear(), parsed.getMonth(), parsed.getDate()], [2026, 11, 3]);
});

test('a day without a check-in stays empty instead of reading as a low mood', () => {
  const series = buildTrendDays([entry('2026-12-03', 4), entry('2026-12-01', 0)], { today: '2026-12-03' });
  const byDate = new Map(series.map((day) => [day.date, day.level]));
  assert.equal(byDate.get('2026-12-03'), 4);
  assert.equal(byDate.get('2026-12-01'), 0);
  // The gap is null, which the screen draws as nothing — not as level 0.
  assert.equal(byDate.get('2026-12-02'), null);
  assert.equal(recordedDayCount(series), 2);
  assert.equal(recordedDayCount(buildTrendDays([], { today: '2026-12-03' })), 0);
});

test('entries outside the window and duplicate days never distort the series', () => {
  const series = buildTrendDays(
    [entry('2026-10-01', 0), entry('2026-12-03', 1), entry('2026-12-03', 3), null],
    { today: '2026-12-03' },
  );
  assert.equal(series.length, 14);
  assert.equal(recordedDayCount(series), 1);
  // Newest-first from the server, so the first match for a day wins, like `checkInFor`.
  assert.equal(series[13].level, 1);
});

test('a month boundary keeps real calendar days', () => {
  const series = buildTrendDays([], { today: '2026-03-02' });
  assert.equal(series[0].date, '2026-02-17');
  assert.equal(series[13].date, '2026-03-02');
});

test('the trend names a mood with the same Persian titles as Home', () => {
  assert.equal(moodTitle(0), MOOD_CAPTIONS[0].title);
  assert.equal(moodTitle(4), MOOD_CAPTIONS[4].title);
  assert.equal(moodTitle(9), '');
});

test('the trend is its own route reached from the menu, leaving Home untouched', () => {
  assert.ok(MAIN_ROUTES.includes('mood-trend'));
  assert.ok(VALID_ROUTES.has('mood-trend'));
  const main = read('../src/screens/Main.jsx');
  assert.match(main, /route === 'mood-trend'\) return <MoodTrend/);
  assert.match(main, /route: 'mood-trend'/);
  // Home stays minimal: no chart or trend copy moved into it.
  const home = main.slice(main.indexOf('function Home('), main.indexOf('function Survey('));
  assert.doesNotMatch(home, /MoodTrend|mt-plot|روند/);
  const app = read('../src/App.jsx');
  assert.match(app, /route === 'mood-trend'\) void moodStore\.load\(\)/);
  assert.match(app, /'mood-trend': 'menu'/);
});

test('every recorded value is readable without the chart, and the plot is one series', () => {
  const screen = read('../src/features/mood/MoodTrend.jsx');
  // The dots are decorative; the listed days carry the values.
  assert.match(screen, /function TrendList/);
  assert.match(screen, /role="img"/);
  assert.match(screen, /aria-hidden="true"/);
  const css = read('../src/features/mood/mood-trend.css');
  // One series color per theme, and a recessive hairline grid.
  assert.match(css, /--mt-series: #575fae/);
  assert.match(css, /--mt-series: #7b86e0/);
  assert.match(css, /stroke: var\(--theme-border\)/);
  assert.doesNotMatch(css, /stroke-dasharray/);
  assert.match(css, /forced-colors: active/);
});
