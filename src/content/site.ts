/**
 * Central, editable content for the Theia landing page.
 * All Persian copy that is not an FAQ or example conversation lives here.
 */

export const LINKS = {
  site: "https://theia.chat/",
  app: "https://app.theia.chat/",
  instagram: "https://www.instagram.com/talk.totheia/",
} as const;

export const SITE = {
  name: "تیا",
  latin: "Theia",
  title: "تیا — همراه هوشمند تو برای گفت‌وگو و شناخت بهتر خودت",
  description:
    "تیا یک همراه هوشمند برای گفت‌وگو درباره احساسات، افکار، روابط و چالش‌های زندگیه. بهت کمک می‌کنه خودت رو بهتر بشناسی و افکارت رو مرتب کنی. مستقیم در مرورگر، بدون نیاز به نصب.",
} as const;

export const HERO = {
  lines: ["گفت‌وگویی برای", "نزدیک‌تر شدن به خودت"],
  sub: "تیا، همراه هوشمند تو برای گفت‌وگو و شناخت بهتر خودت.",
  cta: "شروع گفت‌وگو",
  cue: "ادامه",
} as const;

/** Chapter 2 — each statement is split into [plain..., emphasised] */
export const WHY = [
  { text: "وقتی ذهنت از فکرهای مختلف", em: "پر شده..." },
  { text: "وقتی نمی‌دونی دقیقاً", em: "چه حسی داری..." },
  { text: "وقتی از تکرار بعضی اتفاق‌ها", em: "خسته شدی..." },
  { text: "وقتی حرف‌هایی داری که نمی‌دونی", em: "به کی بگی..." },
] as const;

export const WHY_RESOLVE = {
  lead: "می‌تونی با",
  em: "تیا",
  tail: "حرف بزنی.",
} as const;

export const WHAT = {
  marker: "تیا چیه؟",
  text: "تیا یک همراه هوشمند برای گفت‌وگو درباره احساسات، افکار، روابط و چالش‌های زندگیه. بهت کمک می‌کنه خودت رو بهتر بشناسی، افکارت رو مرتب کنی و مسائل رو از زاویه‌های تازه‌ای ببینی.",
  // words rendered with accent color and emphasis weight
  emphasis: ["احساسات،", "افکار،", "روابط", "خودت", "مرتب", "تازه‌ای"],
} as const;

export type TopicKey =
  | "thoughts"
  | "relations"
  | "self"
  | "decisions"
  | "work"
  | "daily";

export const TOPICS: ReadonlyArray<{
  key: TopicKey;
  title: string;
  /** manual line breaks keep the animated headline from re-wrapping */
  lines: ReadonlyArray<string>;
  text: string;
}> = [
  {
    key: "thoughts",
    title: "افکار و نگرانی‌ها",
    lines: ["افکار و", "نگرانی‌ها"],
    text: "فکرهای تکراری، اضطراب و دغدغه‌های روزمره.",
  },
  {
    key: "relations",
    title: "روابط عاطفی",
    lines: ["روابط", "عاطفی"],
    text: "عشق، جدایی، وابستگی و ارتباط با دیگران.",
  },
  {
    key: "self",
    title: "خودشناسی",
    lines: ["خودشناسی"],
    text: "شناخت احساسات، نیازها و الگوهای رفتاری.",
  },
  {
    key: "decisions",
    title: "تصمیم‌های زندگی",
    lines: ["تصمیم‌های", "زندگی"],
    text: "دوراهی‌ها، تردیدها و انتخاب‌های دشوار.",
  },
  {
    key: "work",
    title: "کار و زندگی",
    lines: ["کار و", "زندگی"],
    text: "فشار کاری، مقایسه، انگیزه و فرسودگی.",
  },
  {
    key: "daily",
    title: "حرف‌های روزمره",
    lines: ["حرف‌های", "روزمره"],
    text: "حتی وقتی مسئله خاصی نداری و فقط دلت می‌خواد حرف بزنی.",
  },
];

export const TOPICS_INTRO = {
  title: "درباره‌ی چی می‌تونی حرف بزنی؟",
  hint: "ادامه بده",
} as const;

export const CONVERSATION_META = {
  label: "نمونه گفت‌وگو",
  note: "این‌ها مثال‌هایی برای نمایش حال‌وهوای گفت‌وگو هستن، نه گفت‌وگوی واقعی کاربران.",
  you: "تو",
  theia: "تیا",
} as const;

export const DIFFERENT = {
  items: [
    {
      title: "گفت‌وگو، نه فقط سؤال و جواب",
      text: "تیا تلاش می‌کنه حرف‌هات رو در بستر زندگی و تجربه‌هات بفهمه.",
    },
    {
      title: "با گذشت زمان بهتر می‌شناسدت",
      text: "لازم نیست همیشه همه‌چیز رو از اول تعریف کنی.",
    },
    {
      title: "متناسب با تو",
      text: "گفت‌وگوها با توجه به شرایط، تجربه‌ها و نیازهای خودت شکل می‌گیرن.",
    },
    {
      title: "هر وقت نیاز داشتی",
      text: "برای شروع یک گفت‌وگو نیازی به گرفتن وقت قبلی نداری.",
    },
  ],
  times: ["صبح", "ظهر", "عصر", "شب"],
} as const;

export const FAQ_HEAD = {
  title: "پرسش‌های پرتکرار",
  note: "جواب سؤالت این‌جا نیست؟ از داخل برنامه یا اینستاگرام برامون بنویس.",
} as const;

export const FINALE = {
  lines: ["از هر جایی که هستی،", "شروع کن."],
  sub: "لازم نیست بدونی دقیقاً چی می‌خوای بگی.",
  cta: "با تیا حرف بزن",
  disclaimer:
    "تیا یک همراه مبتنی بر هوش مصنوعیه و جایگزین روان‌شناس، روان‌پزشک یا خدمات اورژانسی نیست.",
  links: [
    { label: "ورود به برنامه", href: LINKS.app },
    { label: "اینستاگرام", href: LINKS.instagram },
    { label: "theia.chat", href: LINKS.site },
  ],
} as const;

export const NAV = {
  cta: "شروع گفت‌وگو",
  themeToLight: "تغییر به حالت روشن",
  themeToDark: "تغییر به حالت تاریک",
} as const;
