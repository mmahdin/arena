/* Lower landing chapters, imported from site4. */
export { LINKS } from "@/content/site";

export type Role = "user" | "theia";

export type ChatMessage = { role: Role; text: string };

export const CONVERSATION: {
  title: string;
  note: string;
  userLabel: string;
  theiaLabel: string;
  examples: ReadonlyArray<{
    id: string;
    label: string;
    messages: ReadonlyArray<ChatMessage>;
  }>;
} = {
  title: "حرف زدن با تیا چه حسی داره؟",
  note: "نمونه‌گفت‌وگوهای تصویری؛ نه نقل‌قول از کاربران واقعی.",
  userLabel: "تو",
  theiaLabel: "تیا",
  examples: [
    {
      id: "self",
      label: "خودشناسی",
      messages: [
        {
          role: "user",
          text: "حس می‌کنم هر کاری می‌کنم، آخرش منتظرم یکی ببینه و تأییدم کنه.",
        },
        {
          role: "theia",
          text: "وقتی کاری رو خوب انجام می‌دی ولی کسی متوجهش نمی‌شه، باز هم از انجامش لذت می‌بری؟",
        },
        {
          role: "user",
          text: "نه خیلی. انگار اگه کسی نبینه، اون کار دیگه ارزشی نداره.",
        },
        {
          role: "theia",
          text: "به نظرت بیشتر دنبال اینی که دیگران کارت رو ارزشمند بدونن، یا اینکه خودت رو ارزشمند بدونن؟",
        },
      ],
    },
    {
      id: "relations",
      label: "روابط",
      messages: [
        {
          role: "user",
          text: "حس می‌کنم همیشه منم که باید برای رابطه‌هام تلاش کنم.",
        },
        {
          role: "theia",
          text: "اگه یه مدت تو پیش‌قدم نشی، فکر می‌کنی چه اتفاقی می‌افته؟",
        },
        { role: "user", text: "می‌ترسم دیگه کسی سراغم نیاد." },
        {
          role: "theia",
          text: "تا حالا پیش اومده کسی بدون اینکه تو پیش‌قدم بشی، خودش بخواد کنارت باشه؟",
        },
      ],
    },
    {
      id: "work",
      label: "کار و مقایسه",
      messages: [
        {
          role: "user",
          text: "یکی از همکارام ارتقا گرفت. از اون موقع مدام دارم خودمو باهاش مقایسه می‌کنم.",
        },
        {
          role: "theia",
          text: "بیشتر از اینکه اون ارتقا گرفته ناراحتی، یا از اینکه احساس می‌کنی تلاش خودت دیده نشده؟",
        },
        { role: "user", text: "فکر کنم بیشتر از دیده نشدن خودمه." },
        {
          role: "theia",
          text: "تا حالا درباره انتظارت برای پیشرفت شغلی با مدیرت صحبت کردی؟",
        },
      ],
    },
  ],
};

export const DIFFERENT = {
  title: "تیا چه فرقی داره؟",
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
} as const;

export type FaqItem = { q: string; a: string };

/**
 * FAQ entries. Items with an empty `a` are NOT rendered.
 * Privacy, data-protection and pricing policies have not been supplied yet —
 * fill in the `a` fields below (with approved wording) to publish them.
 */
export const FAQ: { title: string; items: ReadonlyArray<FaqItem> } = {
  title: "سؤال‌های رایج",
  items: [
    {
      q: "آیا تیا یک روان‌شناس است؟",
      a: "نه. تیا یک همراه مبتنی بر هوش مصنوعیه و جایگزین روان‌شناس، روان‌پزشک یا خدمات درمانی تخصصی نیست.",
    },
    {
      q: "برای صحبت با تیا باید مشکل خاصی داشته باشم؟",
      a: "نه. می‌تونی درباره اتفاقات روزمره، احساسات، تصمیم‌ها یا هر چیزی که ذهنت رو درگیر کرده صحبت کنی.",
    },
    {
      q: "آیا تیا گفت‌وگوهای قبلی من رو به خاطر می‌سپاره؟",
      a: "تیا می‌تونه از اطلاعات مرتبط گفت‌وگوهای قبلی برای شناخت بهتر تو و حفظ پیوستگی مکالمه استفاده کنه.",
    },
    {
      q: "برای استفاده از تیا باید برنامه‌ای نصب کنم؟",
      a: "نه. تیا مستقیماً از طریق مرورگر گوشی یا کامپیوتر در دسترسه.",
    },
    {
      q: "اگر در شرایط بحرانی باشم، تیا می‌تونه کمکم کنه؟",
      a: "تیا جایگزین خدمات اورژانسی و حمایت تخصصی در شرایط بحرانی نیست.",
    },
    // ↓ Awaiting final policy text — hidden until `a` is filled in.
    { q: "اطلاعات و گفت‌وگوهای من چطور نگهداری و محافظت می‌شن؟", a: "" },
    { q: "استفاده از تیا چقدر هزینه داره؟", a: "" },
  ],
};

export const FINALE = {
  title: ["از هر جایی که هستی،", "شروع کن."],
  sub: "لازم نیست بدونی دقیقاً چی می‌خوای بگی.",
  cta: "با تیا حرف بزن",
  disclaimer: "تیا جایگزین روان‌شناس یا خدمات اورژانسی نیست.",
  instagram: "اینستاگرام",
  site: "theia.chat",
} as const;
