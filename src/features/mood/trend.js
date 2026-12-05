import { MOOD_CAPTIONS, localDateKey } from './model.js';

/** How many recent local calendar days the trend covers. */
export const TREND_DAYS = 14;

const dayFormat = new Intl.DateTimeFormat('fa-IR', { day: 'numeric', month: 'long' });

/** A check-in date key (`YYYY-MM-DD`) as its own local day, never a UTC shift. */
export function dateFromKey(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export const formatTrendDate = (key) => dayFormat.format(dateFromKey(key));

/** The Persian title Home shows for a level, so both screens name a mood alike. */
export const moodTitle = (level) => MOOD_CAPTIONS[level]?.title ?? '';

/**
 * The last `days` local calendar days, oldest first, each carrying its recorded
 * level or `null`. A day without a check-in stays empty: it is missing data, not
 * a low mood, so nothing is drawn or interpolated for it.
 */
export function buildTrendDays(entries = [], { days = TREND_DAYS, today = localDateKey() } = {}) {
  const recorded = new Map();
  for (const entry of entries) {
    // The list arrives newest-first and holds one active row per day, so the
    // first match for a date wins — the same rule as `checkInFor`.
    if (entry && typeof entry.date === 'string' && !recorded.has(entry.date)) {
      recorded.set(entry.date, entry);
    }
  }
  const end = dateFromKey(today);
  const series = [];
  for (let offset = days - 1; offset >= 0; offset--) {
    const date = new Date(end.getFullYear(), end.getMonth(), end.getDate() - offset);
    const key = localDateKey(date);
    const entry = recorded.get(key);
    series.push({ date: key, level: entry ? entry.level : null, isToday: offset === 0 });
  }
  return series;
}

/** How many of the shown days carry a check-in. No average: the scale is an
 * ordinal self-report, so a mean of its steps would not mean anything. */
export const recordedDayCount = (series = []) => series.filter((day) => day.level !== null).length;
