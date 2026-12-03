/**
 * FAQ content configuration.
 *
 * Items with `published: false` are NOT rendered on the site.
 * Privacy, data-protection and pricing policies have not been supplied yet,
 * so those entries are intentionally left as empty drafts. Fill in `answer`
 * with the approved wording and flip `published` to `true` before launch.
 * Do not invent guarantees (encryption, retention, pricing, …) here.
 */

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
  published: boolean;
};

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "psychologist",
    question: "آیا تیا یک روان‌شناس است؟",
    answer:
      "نه. تیا یک همراه مبتنی بر هوش مصنوعیه و جایگزین روان‌شناس، روان‌پزشک یا خدمات درمانی تخصصی نیست.",
    published: true,
  },
  {
    id: "need-problem",
    question: "برای صحبت با تیا باید مشکل خاصی داشته باشم؟",
    answer:
      "نه. می‌تونی درباره اتفاقات روزمره، احساسات، تصمیم‌ها یا هر چیزی که ذهنت رو درگیر کرده صحبت کنی.",
    published: true,
  },
  {
    id: "memory",
    question: "آیا تیا گفت‌وگوهای قبلی من رو به خاطر می‌سپاره؟",
    answer:
      "تیا می‌تونه از اطلاعات مرتبط گفت‌وگوهای قبلی برای شناخت بهتر تو و حفظ پیوستگی مکالمه استفاده کنه.",
    published: true,
  },
  {
    id: "install",
    question: "برای استفاده از تیا باید برنامه‌ای نصب کنم؟",
    answer: "نه. تیا مستقیماً از طریق مرورگر گوشی یا کامپیوتر در دسترسه.",
    published: true,
  },
  {
    id: "crisis",
    question: "اگر در شرایط بحرانی باشم، تیا می‌تونه کمکم کنه؟",
    answer:
      "تیا جایگزین خدمات اورژانسی و حمایت تخصصی در شرایط بحرانی نیست.",
    published: true,
  },
  // ---- Drafts awaiting final policy text (not published) -------------------
  {
    id: "privacy",
    question: "اطلاعات و گفت‌وگوهای من چطور نگهداری می‌شن؟",
    answer: "", // TODO: add approved privacy / data-protection wording
    published: false,
  },
  {
    id: "pricing",
    question: "استفاده از تیا چقدر هزینه داره؟",
    answer: "", // TODO: add approved pricing information
    published: false,
  },
];

export const publishedFaq = () =>
  FAQ_ITEMS.filter((i) => i.published && i.answer.trim().length > 0);
