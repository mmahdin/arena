/**
 * Home tour copy and sequence. Persian copy is the approved product text;
 * keep it verbatim. Data only (no JSX) so it can be unit-tested with node.
 *
 * `target` is the real Home element the tour lights.
 */
export const TOUR_LABELS = Object.freeze({
  next: 'بعدی',
  previous: 'قبلی',
  skip: 'رد کردن',
  start: 'شروع آشنایی',
  finish: 'بریم',
  replay: 'راهنمای تیا',
});

export const TOUR_STEPS = Object.freeze([
  {
    id: 'welcome',
    variant: 'hero',
    title: 'به تیا خوش اومدی',
    body: 'بیا با هم یه دور کوتاه توی تیا بزنیم.',
  },
  {
    id: 'mood',
    variant: 'card',
    title: 'امروز چه حالی داری؟',
    body: 'با حرکت دادن این نوار، حالت رو ثبت کن. هر وقت هم حالت تغییر کرد، می‌تونی دوباره ثبتش کنی.',
  },
  {
    id: 'conversation',
    variant: 'card',
    target: '.home-start-conversation',
    title: 'از هر جا که دوست داری شروع کن',
    body: 'می‌تونی دربارهٔ هر چیزی که ذهنت رو درگیر کرده، با تیا حرف بزنی.',
  },
  {
    id: 'letters',
    variant: 'card',
    target: '.home-letter-link',
    title: 'گاهی تیا برات نامه می‌نویسه',
    body: 'نامه‌هایی بر اساس حرف‌هایی که با هم زدین. می‌تونی از اینجا بخونیشون.',
  },
  {
    id: 'history',
    variant: 'card',
    target: '.home-history-link',
    title: 'از همون‌جایی که مونده بودی',
    body: 'گفت‌وگوهای قبلیت اینجان. هر وقت خواستی، می‌تونی ادامه‌شون بدی.',
  },
  {
    id: 'menu',
    variant: 'card',
    target: '.home-menu-button',
    title: 'اینجا امکانات بیشتری هست',
  },
  {
    id: 'done',
    variant: 'hero',
    title: 'خب، دیگه تیا رو می‌شناسی.',
    body: 'از اینجا به بعد، با ریتم خودت پیش برو.',
  },
]);

/** Menu rows shown in the tour's preview drawer (visual only, nothing navigates). */
export const MENU_FEATURES = Object.freeze([
  { id: 'trend', label: 'روند حالِ من', body: 'ببین حالت توی روزهای گذشته چطور تغییر کرده.' },
  { id: 'saved', label: 'پیام‌های ذخیره‌شده', body: 'پیام‌هایی که ذخیره کردی، اینجا منتظرتن.' },
  { id: 'settings', label: 'تنظیمات', body: 'سبک گفت‌وگو و تنظیمات تیا رو مطابق سلیقه‌ات تغییر بده.' },
]);

/** Demo mood sweep: rain → sun → a calm middle, so the weather story reads once. */
export const MOOD_SWEEP = Object.freeze([2, 1, 0, 0, 1, 2, 3, 4, 4, 3]);
