// The five-step scale shared with the backend (`0` = struggling … `4` = generally
// good). Left is struggling and right is generally good, regardless of page RTL.
// Copy and order are carried over unchanged from the former onboarding mood step.
export const MOODS = Object.freeze([
  { label: 'این روزها سخت می‌گذره', note: 'می‌تونیم آروم و قدم‌به‌قدم پیش بریم.' },
  { label: 'انرژی زیادی ندارم', note: 'اگه بخوای، از چیزهای ساده شروع می‌کنیم.' },
  { label: 'یه روز خوب، یه روز سخت', note: 'لازم نیست هر روز حالت یکسان باشه.' },
  { label: 'دارم می‌گذرونم', note: 'اگه دوست داشتی، می‌تونیم درباره‌ش حرف بزنیم.' },
  { label: 'در کل حالم خوبه', note: 'چه خوب؛ می‌تونیم دربارهٔ چیزهایی که بهت کمک می‌کنن هم حرف بزنیم.' },
]);
export const DEFAULT_MOOD = 2;

// What Home shows above the slider as the user moves it. Same weather metaphor
// as the sprout above: rain at the left, open sky at the right.
export const MOOD_CAPTIONS = Object.freeze([
  { title: 'هوای دلم بارونیه' },
  { title: 'کمی ابری و خسته‌م' },
  { title: 'نه خوبِ خوب، نه بد' },
  { title: 'نور داره برمی‌گرده' },
  { title: 'حالم خوب و روشنه' },
]);

export const isMoodLevel = (value) => Number.isInteger(value) && value >= 0 && value < MOODS.length;

const pad = (value) => String(value).padStart(2, '0');

/** The user's own local calendar day (YYYY-MM-DD); never a UTC conversion. */
export function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

export function normalizeCheckIn(value) {
  if (!value || typeof value !== 'object' || !DATE_KEY.test(value.date) || !isMoodLevel(value.level)) {
    throw new Error('Invalid mood check-in');
  }
  return { date: value.date, level: value.level, recordedAt: typeof value.recordedAt === 'string' ? value.recordedAt : null };
}

export function checkInFor(entries, dateKey) {
  return entries.find((entry) => entry.date === dateKey) ?? null;
}
