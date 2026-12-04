// The cursor route list preserves the existing hamrah-v2 server ordinals.
// Hidden pages keep their cursor positions so in-progress users can resume safely.
export const ONBOARDING_CURSOR_ROUTES = Object.freeze([
  'welcome', 'privacy', 'simple-intro', 'name', 'age', 'identity',
  'therapist', 'deeper-intro', 'mood', 'concerns', 'focus', 'feelings',
  'know-intro', 'faith', 'neurodivergent', 'relationships', 'interests',
  'strengths', 'barriers', 'recharge', 'almost-intro', 'approach',
  'voice', 'checkins', 'referral', 'ready',
]);

// Only routes users can currently see. The final `home` route is outside the cursor.
// `mood` moved to Home as an optional daily check-in; it stays above only as a
// hidden cursor tombstone.
export const FLOW = Object.freeze([
  'welcome', 'simple-intro', 'name', 'age', 'therapist',
  'approach', 'referral', 'ready', 'home',
]);

export const LEGACY_INFO_ROUTES = Object.freeze(['testimonials', 'research', 'experts']);

export const AGE_RANGES = ['۵۵–۶۴', '۴۵–۵۴', '۳۵–۴۴', '۳۰–۳۴', '۲۵–۲۹', '۱۸–۲۴', 'کمتر از ۱۸'];

export const QUESTIONS = {
  referral: {
    title: 'از کجا با تیا آشنا شدی؟',
    description: '',
    type: 'single',
    options: ['اینستاگرام', 'چت‌بات هوش مصنوعی', 'تلگرام', 'بله', 'معرفی دوستان'],
  },
  therapist: {
    title: 'تا حالا تجربهٔ گفت‌وگو با روان‌شناس یا مشاور رو داشتی؟',
    description: 'پاسخ به این سؤال اختیاریه. اگه جواب بدی، تیا پاسخت رو ذخیره می‌کنه و می‌تونه برای شخصی‌سازی گفت‌وگو در اختیار سرویس هوش مصنوعی بذاره.',
    type: 'single',
    skip: true,
    options: [
      'الان با روان‌شناس یا مشاور در ارتباطم',
      'قبلاً مراجعه کردم',
      'تجربه‌ام برام مناسب نبود',
      'نه، ولی بهش فکر کردم',
      'نه، تا حالا بهش فکر نکردم',
    ],
  },

};

export const REVIEWS = [
  {
    initial: 'س',
    name: 'سارا',
    text: 'بعد از گفت‌وگو آروم‌تر بودم.',
  },
  {
    initial: 'ر',
    name: 'راحله',
    text: 'کمکم کرد جور دیگه‌ای نگاه کنم.',
  },
  {
    initial: 'ت',
    name: 'ترانه',
    text: 'کمکم می‌کنه احساساتم رو بیان کنم.',
  },
];


// The style preview is illustrative only. It never sends a message or calls the
// conversation API; the same user prompt is paired with five authored examples.
export const APPROACH_EXAMPLE_USER = 'کار نمی‌ذاره استراحت کنم.';

export const APPROACHES = [
  {
    name: 'گفت‌وگوی آزاد',
    response: 'هر چی توی ذهنته بگو. من گوش می‌دم.',
    exampleResponse: 'دوست داری از چی شروع کنی؟ من اینجام و گوش می‌دم.',
  },
  {
    name: 'همدلی و شنیدن', label: 'همدلی و گوش دادن',
    response: 'می‌فهمم برات سخته. می‌خوای بیشتر بگی؟',
    exampleResponse: 'حتی وقت استراحت هم ذهنت درگیر کاره؛ لابد خیلی خسته‌ای. می‌خوای بیشتر از این حس بگی؟',
  },
  {
    name: 'به من یاد بده', label: 'توضیح با مثال',
    response: 'می‌خوای با یه مثال برات توضیح بدم؟',
    exampleResponse: 'ذهن گاهی بعد از کار هم روشن می‌مونه. مثلاً بستن لپ‌تاپ می‌تونه نشانهٔ پایان کار باشه. امتحانش می‌کنی؟',
  },
  {
    name: 'راهنمایی آرام', label: 'قدم‌به‌قدم',
    response: 'از یه قدم کوچیک شروع کن. الان چی از دستت برمیاد؟',
    exampleResponse: 'لازم نیست همه‌چیز رو یک‌باره حل کنیم. برای این آخر هفته، کدوم قدم کوچیک برات شدنی‌تره؟',
  },
  {
    name: 'حل مسئله با هم', label: 'حل مسئله',
    response: 'بگو چی دست خودته. کمکت می‌کنم یه راه پیدا کنی.',
    exampleResponse: 'دو تا گزینه داریم: یا یک برنامهٔ کوتاه برای استراحت بچینیم، یا بین کارها چند توقف کوتاه بسازیم. کدوم برات شدنی‌تره؟',
  },
];

export const INITIAL_MESSAGES = [
  {
    id: 1,
    role: 'user',
    paragraphs: ['چند وقته منتظر جواب پیاممم. می‌بینم آنلاینه ولی جواب نمی‌ده. خیلی فکرم رو درگیر کرده.'],
  },
  {
    id: 2,
    role: 'assistant',
    paragraphs: [
      'خوبه که بهم گفتی.',
      'وقتی می‌بینی آنلاینه ولی جوابت رو نمی‌ده، طبیعیه ناراحت بشی.',
      'منتظر جواب بودن سخته، به‌خصوص از کسی که برات مهمه.',
      'وقتی جواب نمی‌ده، بیشتر چک می‌کنی یا سرت رو گرم می‌کنی؟',
    ],
  },
  {
    id: 3,
    role: 'user',
    paragraphs: ['دلم می‌خواد دوباره پیام بدم و بگم ناراحتم، ولی می‌ترسم بدتر بشه.', 'شاید بگه حواسش نبوده. می‌ترسم حرف زدن دربارش اوضاع رو بدتر کنه.'],
  },
  {
    id: 4,
    role: 'assistant',
    paragraphs: [
      'این انتظار و نگرانی از واکنشش، خسته‌کننده‌ست.',
      'شاید سکوت می‌کنی که بحث نشه؛ ولی اینم برات سخته.',
      'بیشتر از عصبانیتش می‌ترسی یا اینکه حرفت رو جدی نگیره؟',
    ],
    suggestions: ['می‌ترسم عصبانی بشه.', 'می‌ترسم حرفم رو جدی نگیره.'],
  },
  {
    id: 5,
    role: 'user',
    paragraphs: ['دلم می‌خواد همون‌قدر که برام مهمه، منم براش مهم باشم. ولی این حس رو ندارم.', 'آخرش همیشه حس می‌کنم مقصرم، حتی وقتی خودم ناراحت شدم.'],
  },
  {
    id: 6,
    role: 'assistant',
    paragraphs: [
      'آخرش هم ناراحت می‌مونی، هم نگران واکنشش.',
      'انگار به احساسات اون توجه می‌کنی، ولی نمی‌دونی اون هم به احساساتت توجه داره یا نه.',
      'بعدش عذرخواهی می‌کنی یا بحث باز می‌مونه؟',
    ],
    suggestions: ['معمولاً من عذرخواهی می‌کنم.', 'معمولاً حل نمی‌شه.'],
  },
  {
    id: 7,
    role: 'user',
    paragraphs: ['شاید گاهی تند حرف بزنم، ولی ناراحتیم واقعیه و نمی‌دونم چی کار کنم.'],
  },
  {
    id: 8,
    role: 'assistant',
    paragraphs: [
      'ممکنه احساست واقعی باشه ولی حرفت جور دیگه‌ای برداشت بشه.',
      'اگه بگی «برات مهم نیستم»، شاید طرف احساس کنه داری سرزنشش می‌کنی.',
      'خواستنِ توجه اشکالی نداره؛ گاهی شیوهٔ گفتنش مهمه.',
      'وقتی جواب می‌ده، لحنش گرمه یا سرده؟',
    ],
    insight: true,
    suggestions: ['معمولاً صمیمیه.', 'معمولاً سرده.'],
  },
  {
    id: 9,
    role: 'assistant',
    paragraphs: [
      'آها، فهمیدم.',
      'آنلاین بودنش و جواب ندادنش ناراحتت می‌کنه.',
      'آنلاین بودنش لزوماً یعنی نمی‌خواد جوابت رو بده؟',
      'بیشتر توجه می‌خوای یا می‌خوای مطمئن شی براش مهمی؟',
      'کدوم به حس تو نزدیک‌تره؟',
    ],
    suggestions: ['می‌خوام بیشتر بهم توجه کنه.', 'می‌خوام مطمئن شم براش مهمم.'],
  },
];
