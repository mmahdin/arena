/**
 * Mock content and mock "server" decisions for the interactive demo.
 * Nothing here is imported by the production-style modules in `features/conversation`.
 */
import type { Alternative, Comparison } from '../../src/features/chat-engagement/types';

export type Scenario = 'normal' | 'short' | 'long' | 'mixed';

export const OPENING_PROMPT = 'امروز خیلی استرس دارم و نمی‌دونم از کجا شروع کنم.';

export const USER_PROMPTS: Record<Scenario, string> = {
  normal: 'امروز کلی کار ریخته سرم و نمی‌دونم از کجا شروع کنم.',
  short: 'حس می‌کنم همه‌چیز داره روی سرم خراب می‌شه.',
  long: 'چند شبه خوابم نمی‌بره و ذهنم آروم نمی‌شه.',
  mixed: 'نمی‌دونم باید به این موضوع فکر کنم یا ولش کنم.',
};

/** Normal replies. They stream in exactly like a regular Theia response. */
export const NORMAL_REPLIES: string[] = [
  'شنیدنش سخته. وقتی همه‌چیز با هم می‌ریزه روی سرت، طبیعیه که ذهن نتونه یک‌جا همه‌شون رو نگه داره.\n\nاگه دوست داری، فقط از یکی‌شون شروع کنیم؛ همونی که الان بیشتر از بقیه سنگینی می‌کنه. کدومه؟',
  'خوشحالم که اینو گفتی. گاهی فقط گفتنِ چیزی که توی سرمونه، بار رو سبک‌تر می‌کنه.\n\nچند نفس آهسته بکش و بعد بهم بگو: الان بدنت کجاش بیشتر فشار رو حس می‌کنه؟',
  'می‌تونیم این رو قدم‌به‌قدم جلو ببریم، بدون عجله:\n\n- اول، همه‌چیزی که ذهنت رو درگیر کرده بنویس؛ مرتب بودنش مهم نیست.\n- بعد، فقط یکی‌ش رو انتخاب کن؛ همونی که امروز ممکنه.\n- بقیه می‌تونن تا فردا صبر کنن.\n\nدوست داری با اولین مورد شروع کنیم؟',
];

const SHORT_A = 'به نظر می‌رسه امروز خیلی چیز روی دوشت بوده. لازم نیست همه‌ش رو یک‌جا حل کنی؛ می‌خوای از اون چیزی شروع کنیم که الان بیشتر اذیتت می‌کنه؟';
const SHORT_B = 'یه نفس عمیق بکش. این‌که این‌قدر خسته‌ای نشون می‌ده مدت‌هاست داری تحمل می‌کنی. بگو ببینم، کدوم قسمتِ امروز از همه سخت‌تر بود؟';

const LONG_A = `ممنون که این‌قدر صریح گفتی. خوابِ خراب و فکرهای شبانه معمولاً یه چرخه‌ان: هرچی بیشتر نگران خوابیدن می‌شی، بدن بیشتر هوشیار می‌مونه.

چند چیز کوچیک هست که می‌تونه کمک کنه، بدون این‌که بخوای همه‌شون رو امتحان کنی:

- یه ساعت ثابت برای رفتن به رخت‌خواب انتخاب کن، حتی آخر هفته‌ها.
- یک ساعت قبل از خواب، گوشی رو کنار بذار یا دست‌کم نور صفحه رو کم کن.
- اگه بعد از ۲۰ دقیقه خوابت نبرد، از تخت بلند شو و یه کار آروم انجام بده؛ مثلاً چند صفحه کتاب.
- فکرهای مزاحم رو روی یه کاغذ بنویس تا ذهنت مجبور نباشه شب‌ها نگه‌شون داره.

قرار نیست همه‌ی این‌ها کامل اجرا بشن. فقط یکی‌شون رو برای امشب انتخاب کن.

و اگه دوست داری، بگو این روزها قبل از خواب بیشتر به چی فکر می‌کنی. شاید بتونیم با هم نگاهی بهش بندازیم.`;

const LONG_B = `چه شب‌های طولانی‌ای… وقتی خواب نمیاد و ذهن هم ساکت نمی‌شه، آدم حس می‌کنه تنهاست؛ ولی این تجربه خیلی رایج‌تر از اونیه که فکر می‌کنی.

معمولاً ذهنِ شبانه همه‌ی چیزهایی رو که روز فرصت نکردیم بهشون برسیم، یک‌جا می‌آره جلوی چشممون. برای همین بعضی وقت‌ها مشکل خودِ خواب نیست؛ مشکل اینه که روزمون جایی برای مرور حرف‌های دلمون نداشته.

می‌تونی امشب یه کار خیلی ساده امتحان کنی: ده دقیقه قبل از خواب، هرچی توی سرته رو بدون سانسور بنویس. لازم نیست مرتب یا منطقی باشه. بعدش کاغذ رو کنار بذار و به خودت بگو «فردا بهش می‌رسم».

اگه چند شب این کار رو کردی و فرقی نکرد، اشکالی نداره. اون‌وقت با هم راه‌های دیگه‌ای رو بررسی می‌کنیم.

راستی، این روزها چه چیزی بیشتر از همه ذهنت رو درگیر کرده؟`;

const PAIRS: Record<Exclude<Scenario, 'normal'>, [string, string]> = {
  short: [SHORT_A, SHORT_B],
  long: [LONG_A, LONG_B],
  mixed: [SHORT_A, LONG_B],
};

/** Alternatives come back in their intended display order; the UI must not reorder them. */
export function buildAlternatives(comparisonId: string, scenario: Exclude<Scenario, 'normal'>): Comparison['alternatives'] {
  const [a, b] = PAIRS[scenario];
  const first: Alternative = { id: `${comparisonId}-1`, content: a };
  const second: Alternative = { id: `${comparisonId}-2`, content: b };
  return [first, second];
}

/**
 * Stand-in for the decision a backend would make when a comparison is left unresolved.
 * The UI only needs to be told which response to keep; no preference is recorded for it.
 */
export function mockServerKeeps(comparison: Comparison): string {
  let hash = 0;
  for (const ch of comparison.id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return comparison.alternatives[hash % 2].id;
}
