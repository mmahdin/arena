/** Illustrative example conversations (not real user transcripts). */

export type Turn = { who: "you" | "theia"; text: string };
export type Conversation = { id: string; title: string; topic: string; turns: Turn[] };

export const CONVERSATIONS: Conversation[] = [
  {
    id: "self",
    title: "خودشناسی",
    topic: "۰۱",
    turns: [
      {
        who: "you",
        text: "حس می‌کنم هر کاری می‌کنم، آخرش منتظرم یکی ببینه و تأییدم کنه.",
      },
      {
        who: "theia",
        text: "وقتی کاری رو خوب انجام می‌دی ولی کسی متوجهش نمی‌شه، باز هم از انجامش لذت می‌بری؟",
      },
      {
        who: "you",
        text: "نه خیلی. انگار اگه کسی نبینه، اون کار دیگه ارزشی نداره.",
      },
      {
        who: "theia",
        text: "به نظرت بیشتر دنبال اینی که دیگران کارت رو ارزشمند بدونن، یا اینکه خودت رو ارزشمند بدونی؟",
      },
    ],
  },
  {
    id: "relations",
    title: "روابط",
    topic: "۰۲",
    turns: [
      { who: "you", text: "حس می‌کنم همیشه منم که باید برای رابطه‌هام تلاش کنم." },
      { who: "theia", text: "اگه یه مدت تو پیش‌قدم نشی، فکر می‌کنی چه اتفاقی می‌افته؟" },
      { who: "you", text: "می‌ترسم دیگه کسی سراغم نیاد." },
      {
        who: "theia",
        text: "تا حالا پیش اومده کسی بدون اینکه تو پیش‌قدم بشی، خودش بخواد کنارت باشه؟",
      },
    ],
  },
  {
    id: "work",
    title: "کار و مقایسه",
    topic: "۰۳",
    turns: [
      {
        who: "you",
        text: "یکی از همکارام ارتقا گرفت. از اون موقع مدام دارم خودمو باهاش مقایسه می‌کنم.",
      },
      {
        who: "theia",
        text: "بیشتر از اینکه اون ارتقا گرفته ناراحتی، یا از اینکه احساس می‌کنی تلاش خودت دیده نشده؟",
      },
      { who: "you", text: "فکر کنم بیشتر از دیده نشدن خودمه." },
      {
        who: "theia",
        text: "تا حالا درباره انتظارت برای پیشرفت شغلی با مدیرت صحبت کردی؟",
      },
    ],
  },
];
