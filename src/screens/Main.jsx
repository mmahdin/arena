import { MAX_MESSAGE_CHARACTERS } from '../features/conversation/limits.js';
import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Copy,
  CreditCard,
  History as HistoryIcon,
  Info,
  LineChart,
  LogOut,
  Mail,
  Menu as MenuIcon,
  Pencil,
  Plus,
  Settings2,
  Volume2,
  X,
} from 'lucide-react';
import {
  TheiaMark,
  TheiaSealIcon,
} from '../components/TheiaBrand';
import {
  BackButton,
  BottomSheet,
  MiniEnvelope,
  PrimaryButton,
  StatusBar,
} from '../components/UI';
import MoodSprout from '../components/illustrations/MoodSprout';
import ThemeSwitch from '../components/ThemeSwitch';
import { DEFAULT_MOOD, MOODS, MOOD_CAPTIONS, checkInFor, localDateKey } from '../features/mood/model';
import MoodChatPreference from '../features/mood/MoodChatPreference';
import MoodTrend from '../features/mood/MoodTrend';
import Payments, { usePaymentAvailability } from '../features/payment/Payments';
import Letters from './Letters';
import { parseLetterReplyMessage } from '../features/letters/discuss';
import ChatMarkdown from '../components/ChatMarkdown';
import MessageFeedback from '../features/chat-engagement/MessageFeedback';
import ResponseComparison from '../features/chat-engagement/comparison/ResponseComparison';
import { nextCueLevel } from '../features/chat-engagement/cuePolicy';
import { approachForStyle, validateDisplayName } from '../features/profile/preferences';
import { APPROACHES } from '../data';

const THINKING_PHRASES = [
  'دارم فکر می‌کنم…',
  'دارم به حرف‌هات فکر می‌کنم…',
  'بذار یکم بیشتر فکر کنم…',
  'دارم موضوع رو مرور می‌کنم…',
  'در حال تأمل…',
  'دارم پاسخم رو آماده می‌کنم…',
];

function ThinkingIndicator({ seed = '' }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 2600);
    return () => clearInterval(id);
  }, []);
  const phrase = THINKING_PHRASES[(tick + seed.length) % THINKING_PHRASES.length];
  return (
    <div className="thinking-indicator" role="status" aria-label="دارم جواب می‌دم…">
      <span className="thinking-orb" aria-hidden="true" />
      <span key={tick} className="thinking-phrase" aria-hidden="true">{phrase}</span>
    </div>
  );
}


const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'تاریخ نامشخص' : new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric' }).format(date);
};

const MOOD_DEBOUNCE_MS = 1500;

function HomeMoodTracker({ mood, onRecordMood, moodFollowUp, onMoodFollowUpShown, underlay = false }) {
  const controlsId = useId();
  const captionId = `${controlsId}-caption`;
  const [today, setToday] = useState(localDateKey);
  const [editor, setEditor] = useState(() => moodFollowUp ? { date: today, open: true, afterChat: true } : null);
  const [draft, setDraft] = useState(null);
  const [gesture, setGesture] = useState(null);
  const [failed, setFailed] = useState(false);
  const todayEntry = checkInFor(mood?.entries ?? [], today);
  const latest = todayEntry ?? mood?.entries?.[0];
  const baseline = latest?.level ?? DEFAULT_MOOD;
  // Hidden (space reserved) until the first read settles, so a recorded mood
  // never flashes as the default. A failed read still allows choosing a mood.
  const settled = Boolean(mood?.userId) && ['ready', 'error'].includes(mood.phase);
  const currentEditor = editor?.date === today ? editor : null;
  const sliderVisible = currentEditor?.open ?? !todayEntry;
  const interactive = settled && !underlay && sliderVisible;
  const saving = Boolean(mood?.saving);
  const level = draft?.date === today ? draft.level : baseline;
  const canSave = draft?.date === today && (!todayEntry || level !== todayEntry.level || currentEditor?.afterChat);
  const sliderRef = useRef(null);
  const sproutTriggerRef = useRef(null);
  const confirmationRef = useRef(null);
  const submitting = useRef(false);

  useEffect(() => {
    let midnightTimer;
    const updateDay = () => {
      window.clearTimeout(midnightTimer);
      const now = new Date();
      setToday(localDateKey(now));
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      midnightTimer = window.setTimeout(updateDay, midnight.getTime() - now.getTime());
    };
    const onVisibilityChange = () => {
      if (document.hidden && !submitting.current) {
        setGesture(null);
        setDraft(null);
        setFailed(false);
      }
      updateDay();
    };
    updateDay();
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pageshow', updateDay);
    return () => {
      window.clearTimeout(midnightTimer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pageshow', updateDay);
    };
  }, []);

  useEffect(() => {
    if (settled && moodFollowUp && !underlay) onMoodFollowUpShown?.();
  }, [settled, moodFollowUp, underlay, onMoodFollowUpShown]);

  useLayoutEffect(() => {
    if (interactive && document.activeElement === sproutTriggerRef.current) sliderRef.current?.focus({ preventScroll: true });
  }, [interactive]);

  useLayoutEffect(() => {
    if (!gesture) return;
    const finish = (event) => {
      if (event.pointerId !== gesture.pointerId) return;
      if (event.type === 'pointercancel') setDraft(document.hidden ? null : gesture.draft);
      setGesture(null);
    };
    const cancel = () => {
      setDraft(null);
      setGesture(null);
    };
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    window.addEventListener('blur', cancel);
    return () => {
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      window.removeEventListener('blur', cancel);
    };
  }, [gesture]);

  useLayoutEffect(() => {
    if (!interactive || !canSave || gesture || saving || failed) return;
    const timer = window.setTimeout(async () => {
      if (document.hidden || localDateKey() !== today || submitting.current) return;
      const previous = confirmationRef.current;
      const confirmation = previous?.date === today && previous.level === level
        ? previous : { date: today, level, id: crypto.randomUUID() };
      confirmationRef.current = confirmation;
      submitting.current = true;
      const sliderHadFocus = document.activeElement === sliderRef.current;
      try {
        const saved = await onRecordMood(today, level, confirmation.id);
        if (!saved) {
          setFailed(true);
          return;
        }
        if (sliderHadFocus && [document.body, sliderRef.current].includes(document.activeElement)) {
          sproutTriggerRef.current?.focus({ preventScroll: true });
        }
        confirmationRef.current = null;
        setDraft(null);
        setEditor(null);
      } finally {
        submitting.current = false;
      }
    }, MOOD_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [canSave, draft, failed, gesture, interactive, level, onRecordMood, saving, today]);

  const toggleEditing = () => {
    if (saving || submitting.current) return;
    setEditor({ date: today, open: !sliderVisible, afterChat: currentEditor?.afterChat });
    setGesture(null);
    setDraft(null);
    setFailed(false);
  };

  const selectLevel = (value) => {
    if (!interactive || saving || submitting.current) return;
    setDraft({ date: today, level: Number(value) });
    setFailed(false);
  };

  const { title } = MOOD_CAPTIONS[level];
  const hasCaption = sliderVisible || Boolean(latest);

  return (
    <div className={`home-mood${settled ? ' is-settled' : ''}`} data-mood={level} aria-hidden={underlay || undefined}>
      <div className="home-mood-scene">
        <MoodSprout level={level} flip={false} paused={underlay} className="home-mood-sprout" />
        {settled && (
          <button
            ref={sproutTriggerRef}
            type="button"
            className="home-mood-sprout-trigger"
            disabled={underlay}
            aria-disabled={saving || undefined}
            onClick={toggleEditing}
            aria-label="تغییر حال"
            aria-describedby={hasCaption ? captionId : undefined}
            aria-expanded={sliderVisible}
            aria-controls={controlsId}
          >
            <span className="home-mood-sprout-cue" aria-hidden="true">
              {sliderVisible ? <ChevronUp size={17} strokeWidth={1.7} /> : <Pencil size={14} strokeWidth={1.7} />}
            </span>
          </button>
        )}
      </div>
      {hasCaption && (
        <p id={captionId} key={level} className={sliderVisible ? 'home-mood-caption-title' : 'sr-only'}>
          {sliderVisible ? title : `آخرین حال ثبت‌شده، ${title}`}
        </p>
      )}
      <div
        id={controlsId}
        className={`home-mood-controls${sliderVisible ? '' : ' is-collapsed'}`}
        dir="ltr"
        inert={!interactive}
      >
        <div className="home-mood-slider-wrap" style={{ '--mood-pos': level / (MOODS.length - 1) }}>
          <span className="home-mood-track" aria-hidden="true"><span className="home-mood-fill" /></span>
          <div className="home-mood-ticks" aria-hidden="true">
            {MOODS.map((item, index) => (
              <i key={item.label} style={{ '--tick-index': index }} className={index < level ? 'is-passed' : index === level ? 'is-active' : ''} />
            ))}
          </div>
          <input
            ref={sliderRef}
            className="home-mood-slider"
            type="range"
            min="0"
            max="4"
            step="1"
            value={level}
            disabled={!interactive || saving}
            onPointerDown={(event) => {
              if (event.isPrimary && event.button === 0) setGesture({ pointerId: event.pointerId, draft });
            }}
            onChange={(event) => selectLevel(event.currentTarget.value)}
            onClick={(event) => selectLevel(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.repeat) selectLevel(event.currentTarget.value);
            }}
            aria-label="حال من"
            aria-valuetext={title}
          />
        </div>
      </div>
      <p className="home-mood-status" role="status">
        {failed ? 'ثبت نشد. دوباره حالت رو انتخاب کن.' : ''}
      </p>
    </div>
  );
}

function Home({ navigate, name, underlay = false, onNewConversation, letterPhase = 'idle', letterUnreadCount = 0, mood, onRecordMood, moodFollowUp, onMoodFollowUpShown }) {
  const hasUnreadLetter = letterPhase === 'ready' && letterUnreadCount > 0;
  const startConversation = () => {
    // Do not leave an in-flight turn behind if the user declines the store's guard.
    if (onNewConversation?.()) navigate('chat');
  };

  return (
    <section className={`app-screen theme-dark home-screen ${underlay ? 'is-underlay' : ''}`} dir="rtl">
      <StatusBar dark />
      <button type="button" className="home-menu-button" onClick={() => navigate('menu')} aria-label="بازکردن منو">
        <MenuIcon size={23} strokeWidth={1.8} aria-hidden="true" />
      </button>

      <div className="home-invitation">
        <HomeMoodTracker mood={mood} onRecordMood={onRecordMood} moodFollowUp={moodFollowUp} onMoodFollowUpShown={onMoodFollowUpShown} underlay={underlay} />
        <button type="button" className="home-start-conversation" onClick={startConversation} aria-label="شروع گفت‌وگوی تازه">
          <span className="home-start-label">بیا حرف بزنیم</span>
        </button>
      </div>

      <button
        type="button"
        className={`home-letter-link ${hasUnreadLetter ? 'is-unread' : ''}`}
        onClick={() => navigate('letter')}
        aria-label={hasUnreadLetter ? 'خواندن نامهٔ تازهٔ تیا' : 'بازکردن نامه‌های تیا'}
        title={hasUnreadLetter ? 'نامهٔ تازه' : 'نامه‌های تیا'}
      >
        <span className="home-letter-symbol" aria-hidden="true">
          <MiniEnvelope />
          {hasUnreadLetter && <span className="home-letter-seal"><TheiaSealIcon size={10} /></span>}
        </span>
      </button>

      <nav className="home-navigation" aria-label="گفت‌وگوها">
        <button type="button" className="home-history-link" onClick={() => navigate('history')} aria-label="نمایش گفت‌وگوهای قبلی">
          <span className="home-history-stack" aria-hidden="true">
            <span className="home-history-sheet home-history-sheet--back" />
            <span className="home-history-sheet home-history-sheet--front">
              <span className="home-history-stroke" />
              <span className="home-history-stroke home-history-stroke--short" />
            </span>
          </span>
          <span className="home-history-caption">
            <span>گفت‌وگوهای قبلی</span>
            <ChevronLeft size={15} strokeWidth={1.6} aria-hidden="true" />
          </span>
        </button>
      </nav>
    </section>
  );
}

function Survey({ back, answers, setAnswer, navigate, notify }) {
  const options = ['اصلاً', 'چند روز', 'بیشتر از نصف روزها', 'تقریباً هر روز'];
  const advanceTimer = useRef(null);
  useEffect(() => () => window.clearTimeout(advanceTimer.current), []);
  const choose = (option) => {
    setAnswer('healthSurvey', option);
    notify('انتخاب شد.');
    window.clearTimeout(advanceTimer.current);
    advanceTimer.current = window.setTimeout(() => navigate('home'), 350);
  };
  return (
    <section className="app-screen theme-dark survey-screen">
      <StatusBar dark />
      <BackButton dark onClick={back} />
      <div className="survey-copy">
        <p className="survey-context" id="survey-context">توی دو هفتهٔ گذشته، چند وقت یه بار این حس رو داشتی؟</p>
        <h1 id="survey-question">کم شدن علاقه یا لذتت از کارهایی که قبلاً دوست داشتی</h1>
        <p className="survey-support">پاسخ درست یا غلط وجود نداره؛ نزدیک‌ترین گزینه رو انتخاب کن.</p>
      </div>
      <fieldset className="survey-options" aria-labelledby="survey-question" aria-describedby="survey-context">
        <legend className="sr-only">گزینه‌های پاسخ</legend>
        {options.map((option) => {
          const selected = answers.healthSurvey === option;
          return (
            <label key={option} className={`survey-option ${selected ? 'is-selected' : ''}`}>
              <input
                type="radio"
                name="healthSurvey"
                value={option}
                checked={selected}
                onChange={() => choose(option)}
              />
              <span>{option}</span>
              <Check size={18} className="survey-check" aria-hidden="true" />
            </label>
          );
        })}
      </fieldset>
    </section>
  );
}

function History({ back, navigate, conversations = [], conversationId, historyPhase, historyError, onReloadHistory, onOpenConversation, onDeleteConversation, onRenameConversation, onNewConversation, deletingId, renamingId }) {
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [renameError, setRenameError] = useState(false);
  const beginRename = (item) => { setEditingId(item.id); setDraftTitle(item.title); setRenameError(false); };
  const finishRename = async (event, id) => {
    event.preventDefault();
    if (!draftTitle.trim() || [...draftTitle.trim()].length > 60) { setRenameError(true); return; }
    const success = await onRenameConversation(id, draftTitle);
    if (success) { setEditingId(null); setRenameError(false); }
    else setRenameError(true);
  };
  const startNew = () => {
    if (onNewConversation?.()) navigate('chat');
  };
  return (
    <section className="app-screen theme-dark history-screen">
      <StatusBar dark />
      <BackButton dark onClick={back} />
      <h1 className="history-title">گفت‌وگوهای قبلی</h1>
      <button type="button" className="history-new" onClick={startNew} aria-label="گفت‌وگوی جدید">
        <Plus size={20} aria-hidden="true" />
      </button>
      <div className="history-content" aria-live="polite">
        {historyPhase === 'loading' && <p className="connected-status">در حال بارگذاری گفت‌وگوها…</p>}
        {historyError && <div className="connected-notice" role="alert">
          <p>گفت‌وگو بارگذاری یا حذف نشد. دوباره تلاش کن.</p>
          <button type="button" onClick={onReloadHistory}>تلاش دوباره</button>
        </div>}
        {historyPhase === 'ready' && conversations.length === 0 && <p className="connected-status">هنوز گفت‌وگویی نداری.</p>}
        {conversations.map((item) => (
          <div className={`connected-history-entry ${item.id === conversationId ? 'is-active' : ''}`} key={item.id}>
            {editingId === item.id ? (
              <form className="conversation-title-editor" onSubmit={(event) => finishRename(event, item.id)}>
                <label htmlFor={`rename-${item.id}`}>تغییر نام گفت‌وگو</label>
                <input id={`rename-${item.id}`} autoFocus value={draftTitle} maxLength={60} onChange={event => { setDraftTitle(event.target.value); setRenameError(false); }} disabled={renamingId === item.id} />
                {renameError && <small role="alert">نام تغییر نکرد. دوباره امتحان کن.</small>}
                <div className="conversation-title-editor-actions">
                  <button type="submit" disabled={renamingId === item.id}>{renamingId === item.id ? 'در حال ذخیره…' : 'ذخیره نام'}</button>
                  <button type="button" disabled={renamingId === item.id} onClick={() => { setEditingId(null); setRenameError(false); }}>انصراف</button>
                </div>
              </form>
            ) : (
              <>
                <button type="button" className="history-row" onClick={() => onOpenConversation(item.id)} aria-current={item.id === conversationId ? 'true' : undefined}>
                  <span className="history-date"><strong>{item.title || 'گفت‌وگوی بدون عنوان'}</strong><small>{formatDate(item.updatedAt)}</small></span>
                </button>
                <button type="button" className="connected-rename" disabled={Boolean(renamingId) || deletingId === item.id} onClick={() => beginRename(item)} aria-label={`تغییر نام ${item.title || 'گفت‌وگو'}`}>
                  <Pencil size={17} aria-hidden="true" />
                </button>
                <button type="button" className="connected-delete" disabled={deletingId === item.id || Boolean(renamingId)} onClick={() => onDeleteConversation(item.id)} aria-label={`حذف ${item.title || 'گفت‌وگو'}`}>
                  {deletingId === item.id ? 'در حال حذف…' : 'حذف'}
                </button>
              </>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function SavedMessages({ back, bookmarks = [], bookmarkPhase, bookmarkError, onReloadBookmarks, onOpenSavedMessage }) {
  return (
    <section className="app-screen theme-dark history-screen saved-messages-screen" dir="rtl">
      <StatusBar dark />
      <BackButton dark onClick={back} />
      <h1 className="history-title">پیام‌های ذخیره‌شده</h1>
      <div className="history-content saved-messages-list" aria-live="polite">
        {bookmarkPhase === 'loading' && <p className="connected-status">در حال بارگذاری پیام‌ها…</p>}
        {bookmarkPhase === 'error' && <div className="connected-notice" role="alert">
          <p>پیام‌های ذخیره‌شده بارگذاری نشدن.</p>
          <button type="button" onClick={onReloadBookmarks}>تلاش دوباره</button>
        </div>}
        {bookmarkPhase === 'ready' && bookmarks.length === 0 && <p className="connected-status">هنوز پیامی ذخیره نکردی.</p>}
        {bookmarks.map(item => (
          <button type="button" key={item.id} className="saved-history-entry" onClick={() => onOpenSavedMessage(item)}>
            <Bookmark size={18} fill="currentColor" aria-hidden="true" />
            <span>{item.content.length > 125 ? `${item.content.slice(0, 125)}…` : item.content}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

const MENU_ITEMS = [
  { label: 'گفت‌وگوهای قبلی', icon: HistoryIcon, route: 'history' },
  { label: 'پیام‌های ذخیره‌شده', icon: Bookmark, route: 'saved' },
  { label: 'نامه‌های تیا', icon: Mail, route: 'letter' },
  { label: 'روند حالِ من', icon: LineChart, route: 'mood-trend' },
  { label: 'طرح‌ها و پرداخت‌ها', icon: CreditCard, route: 'payment' },
  { label: 'تنظیمات', icon: Settings2, route: 'settings' },
  { label: 'درباره', icon: Info, route: 'research' },
];

function Drawer({ navigate, name, onLogout, mood, theme, onThemeChange, onSessionUnauthorized }) {
  const paymentsAvailable = usePaymentAvailability(onSessionUnauthorized);
  const menuItems = MENU_ITEMS.filter(({ route }) => route !== 'payment' || paymentsAvailable);
  return (
    <div className="drawer-screen">
      <Home navigate={() => {}} name={name} mood={mood} underlay />
      <button type="button" className="drawer-backdrop" onClick={() => navigate('home')} aria-label="بستن منو" />
      <aside className="drawer-panel" aria-label="منوی اصلی">
        <div className="drawer-brand">
          <TheiaMark size={64} luminous className="drawer-brand-mark" />
          <span>تیا</span>
          <ThemeSwitch theme={theme} onThemeChange={onThemeChange} className="drawer-theme-switch" />
        </div>
        <nav className="drawer-nav">
          {menuItems.map(({ label, icon: Icon, route }) => (
            <button type="button" key={route} onClick={() => navigate(route)}>
              <Icon size={24} strokeWidth={1.65} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="drawer-footer">
          <button type="button" onClick={() => onLogout?.()}><LogOut size={23} /><span>خروج از حساب</span></button>
        </div>
      </aside>
    </div>
  );
}

/** Edit profile details; the example-rich style selector is reused standalone. */
function Settings({ back, profileName = '', conversationStyle = 'balanced', savingProfile = false,
  onSaveSettings, onOpenStyle, onSessionUnauthorized, onDeleteAccount,
  loginMethod, loginContact, contactRefreshPhase = 'idle', onRefreshLoginContact }) {
  const [draftName, setDraftName] = useState(profileName);
  const [eraseOpen, setEraseOpen] = useState(false);
  const [erasing, setErasing] = useState(false);
  const [eraseError, setEraseError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const cleanName = validateDisplayName(draftName);
  const changed = draftName.trim() !== profileName;
  const invalidName = changed && !cleanName;
  const approach = approachForStyle(conversationStyle);
  const styleLabel = APPROACHES.find(({ name }) => name === approach)?.label ?? approach;

  const submit = async (event) => {
    event.preventDefault();
    if (!cleanName || !changed || savingProfile) return;
    setFeedback(null);
    const saved = await onSaveSettings?.(cleanName, conversationStyle);
    setFeedback(saved
      ? { text: 'اسم ذخیره شد.' }
      : { text: 'اسم ذخیره نشد. دوباره تلاش کن.', error: true });
  };
  return (
    <section className="app-screen settings-screen" aria-labelledby="settings-title">
      <header className="settings-header">
        <BackButton onClick={back} />
        <h1 id="settings-title">تنظیمات</h1>
      </header>
      <div className="settings-scroll">
        <section className="settings-section" aria-labelledby="settings-profile-title">
          <h2 id="settings-profile-title">پروفایل</h2>
          <form id="settings-profile-form" className="settings-profile-form" onSubmit={submit}>
            <label className="settings-label" htmlFor="settings-name">اسم نمایشی</label>
            <div className="settings-name-row">
              <input
                id="settings-name" className="settings-name-input" type="text" dir="auto"
                autoComplete="nickname" value={draftName}
                disabled={savingProfile}
                onChange={(event) => { setDraftName(event.target.value); setFeedback(null); }}
                aria-invalid={invalidName}
                aria-describedby={invalidName ? 'settings-name-error' : undefined}
              />
              <PrimaryButton type="submit" className="settings-save" disabled={!changed || !cleanName || savingProfile}
                ariaLabel="ذخیرهٔ اسم">
                ذخیره
              </PrimaryButton>
            </div>
            {invalidName && <p className="settings-error" id="settings-name-error">اسمت باید بین ۱ تا ۶۰ کاراکتر باشه.</p>}
            <p className={feedback?.error ? 'settings-error' : 'settings-feedback'} role="status">
              {savingProfile ? 'در حال ذخیرهٔ اسم…' : feedback?.text}
            </p>
          </form>
          {loginContact ? (
            <dl className="settings-login-row">
              <dt>{loginMethod === 'google' ? 'ایمیل' : 'شماره موبایل'}</dt>
              <dd><bdi dir="ltr">{loginContact}</bdi></dd>
            </dl>
          ) : (
            <div className="settings-login-unavailable" aria-busy={contactRefreshPhase === 'loading'}>
              <p role="status">{contactRefreshPhase === 'loading' ? 'در حال دریافت اطلاعات تماس…'
                : contactRefreshPhase === 'error' ? 'اطلاعات تماس دریافت نشد. دوباره تلاش کن.'
                : contactRefreshPhase === 'missing' ? 'اطلاعات تماس در نشست فعلی ثبت نشده. برای دیدنش می‌تونی از حسابت خارج بشی و با همون روش قبلی دوباره وارد شی.'
                : 'اطلاعات تماس حساب فعلاً در دسترس نیست.'}</p>
              <button type="button" className="settings-mood-retry" onClick={onRefreshLoginContact}
                disabled={savingProfile || contactRefreshPhase === 'loading'}>تلاش دوباره</button>
            </div>
          )}
          <button type="button" className="settings-style-link" onClick={onOpenStyle} disabled={savingProfile}
            aria-labelledby="settings-style-title" aria-describedby="settings-style-current">
            <span className="settings-style-copy">
              <span id="settings-style-title">سبک گفت‌وگو</span>
              <span id="settings-style-current">{styleLabel}</span>
            </span>
            <ChevronLeft size={19} strokeWidth={1.7} aria-hidden="true" />
          </button>
        </section>
        <MoodChatPreference onUnauthorized={onSessionUnauthorized} />
        <section className="settings-section" aria-labelledby="settings-erasure-title">
          <h2 id="settings-erasure-title">حریم خصوصی و حساب</h2>
          <a className="settings-style-link settings-privacy-link" href="/privacy.html">
            سیاست حریم خصوصی تیا
            <ChevronLeft size={19} strokeWidth={1.7} aria-hidden="true" />
          </a>
          <button type="button" className="settings-style-link account-erasure-button"
            disabled={savingProfile || erasing} onClick={() => { setEraseError(''); setEraseOpen(true); }}>
            حذف دائمی حساب
          </button>
        </section>
        <BottomSheet open={eraseOpen} title="حسابت برای همیشه حذف بشه؟"
          onClose={() => { if (!erasing) setEraseOpen(false); }} className="account-erasure-sheet">
          <p>با حذف حساب، همه داده‌هات برای همیشه پاک می‌شن و امکان برگردوندن‌شون وجود نداره.</p>
          <div className="account-erasure-actions" aria-busy={erasing}>
            <PrimaryButton disabled={erasing} onClick={() => setEraseOpen(false)}>انصراف</PrimaryButton>
            <button type="button" className="account-erasure-confirm" disabled={erasing}
              onClick={async () => {
                if (erasing) return;
                setErasing(true); setEraseError('');
                try {
                  if (!await onDeleteAccount?.()) setEraseError('نتیجهٔ حذف مشخص نشد. اتصالت رو بررسی کن و دوباره تلاش کن.');
                } finally { setErasing(false); }
              }}>{erasing ? 'در حال حذف حساب…' : 'حذف دائمی حساب'}</button>
          </div>
          {eraseError && <p className="settings-error" role="alert">{eraseError}</p>}
        </BottomSheet>
      </div>
    </section>
  );
}

function MessageTools({ message, open, saved, saving, bookmarkReady, onToggleBookmark, engagement, cue, onCueConsumed }) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [flash, setFlash] = useState('');
  const copyTimer = useRef(0);
  const flashTimer = useRef(0);
  const utterance = useRef(null);

  const say = (text) => {
    window.clearTimeout(flashTimer.current);
    setFlash(text);
    flashTimer.current = window.setTimeout(() => setFlash(''), 2200);
  };
  useEffect(() => () => {
    window.clearTimeout(copyTimer.current);
    window.clearTimeout(flashTimer.current);
    if (utterance.current) window.speechSynthesis?.cancel();
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      say('کپی نشد');
    }
  };
  const speak = () => {
    const synth = window.speechSynthesis;
    if (!synth || !('SpeechSynthesisUtterance' in window)) { say('پخش صدا ممکن نیست'); return; }
    if (speaking) { utterance.current = null; setSpeaking(false); synth.cancel(); return; }
    synth.cancel();
    const next = new SpeechSynthesisUtterance(message.content);
    next.lang = 'fa-IR';
    const finish = () => { if (utterance.current === next) { utterance.current = null; setSpeaking(false); } };
    next.onend = finish;
    next.onerror = finish;
    utterance.current = next;
    setSpeaking(true);
    synth.speak(next);
  };
  const toggleSave = async () => {
    const wasSaved = saved;
    const ok = await onToggleBookmark(message);
    if (!ok) say(wasSaved ? 'حذف نشد' : 'ذخیره نشد');
  };

  const tools = (
      <div className="message-tools-inner" role="group" aria-label="گزینه‌های پیام">
        <button type="button" className={`message-tool ${copied ? 'is-done' : ''}`} onClick={copy} aria-label="کپی پیام" title="کپی پیام">
          {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
        </button>
        <button type="button" className={`message-tool message-tool--save ${saved ? 'is-saved' : ''} ${saving ? 'is-busy' : ''}`}
          onClick={toggleSave} disabled={!bookmarkReady || saving}
          aria-label={saved ? 'حذف از ذخیره‌شده‌ها' : 'ذخیره پیام'} title={saved ? 'حذف از ذخیره‌شده‌ها' : 'ذخیره پیام'}>
          <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
        <button type="button" className={`message-tool ${speaking ? 'is-speaking' : ''}`} onClick={speak}
          aria-label={speaking ? 'توقف خواندن' : 'خواندن با صدای دستگاه'} title={speaking ? 'توقف خواندن' : 'خواندن با صدای دستگاه'}>
          <Volume2 size={17} aria-hidden="true" />
        </button>
        {flash && <span className="message-flash" role="status">{flash}</span>}
      </div>
  );
  if (engagement) {
    const feedback = engagement.feedbackById?.[message.id];
    return <MessageFeedback messageId={message.id} open={open} value={feedback?.value ?? null}
      busy={Boolean(feedback?.busy)}
      reasons={feedback?.reasons ?? []} cue={cue} onCueConsumed={onCueConsumed}
      onChange={(next) => engagement.onFeedbackChange(message.id, next)}>{tools}</MessageFeedback>;
  }
  return <div className={`message-tools ${open ? 'is-open' : ''}`}>{tools}</div>;
}

function ConversationSheet({ open, onClose, conversations = [], conversationId, historyPhase, historyError, onReloadHistory, onOpenConversation, onNewConversation, navigate, sending }) {
  const startNew = () => {
    if (onNewConversation?.()) {
      onClose();
      navigate('chat');
    }
  };
  const openItem = (id) => {
    if (onOpenConversation(id)) onClose();
  };
  return (
    <BottomSheet open={open} onClose={onClose} title="گفت‌وگوها" className="conversation-sheet">
      <button type="button" className="conversation-new" onClick={startNew} disabled={sending}>
        <span className="conversation-new-icon"><Plus size={18} aria-hidden="true" /></span>
        <strong>گفت‌وگوی جدید</strong>
      </button>
      <div className="conversation-list" aria-live="polite">
        {historyPhase === 'loading' && <p className="connected-status">در حال بارگذاری گفت‌وگوها…</p>}
        {historyError && <div className="connected-notice" role="alert">
          <p>گفت‌وگوها بارگذاری نشدن.</p>
          <button type="button" onClick={onReloadHistory}>تلاش دوباره</button>
        </div>}
        {historyPhase === 'ready' && conversations.length === 0 && <p className="connected-status">هنوز گفت‌وگویی نداری.</p>}
        {conversations.map((item) => (
          <button type="button" key={item.id} className={`conversation-item ${item.id === conversationId ? 'is-active' : ''}`} onClick={() => openItem(item.id)} aria-current={item.id === conversationId ? 'true' : undefined}>
            <span className="conversation-item-copy">
              <strong>{item.title || 'گفت‌وگوی بدون عنوان'}</strong>
              <small>{formatDate(item.updatedAt)}</small>
            </span>
            {item.id === conversationId && <i className="conversation-item-dot" aria-hidden="true" />}
          </button>
        ))}
      </div>
      <button type="button" className="conversation-manage" onClick={() => { onClose(); navigate('history'); }}>
        مدیریت گفت‌وگوها
      </button>
    </BottomSheet>
  );
}

function ChatSkeleton() {
  return (
    <div className="chat-loading" role="status" aria-label="در حال بارگذاری پیام‌ها">
      <span className="sr-only">در حال بارگذاری پیام‌ها…</span>
      <div className="chat-skeleton chat-skeleton--user" aria-hidden="true"><i /><i /></div>
      <div className="chat-skeleton chat-skeleton--assistant" aria-hidden="true"><i /><i /><i /></div>
      <div className="chat-skeleton chat-skeleton--assistant" aria-hidden="true"><i /><i /><i /><i /></div>
    </div>
  );
}

function LetterReference({ title, dismiss }) {
  return (
    <div className={`chat-letter-reference ${dismiss ? 'is-composer-reference' : 'is-message-reference'}`} role="note" aria-label={`ارجاع به نامهٔ ${title}`}>
      <Mail size={15} strokeWidth={1.7} aria-hidden="true" />
      <span className="chat-letter-reference-title" dir="auto">{title}</span>
      {dismiss && <button type="button" className="chat-letter-reference-close" onClick={dismiss} aria-label="حذف ارجاع به نامه">
        <X size={15} strokeWidth={1.7} aria-hidden="true" />
      </button>}
    </div>
  );
}

function Chat({
  navigate, onboardingGreeting = '', messages = [], pendingTurn, streamText = '', sending, chatLoading, chatError,
  onSendMessage, onRetryMessage, onRetryChatLoad, onNewConversation, notify,
  bookmarks = [], bookmarkPhase, bookmarkError, bookmarkBusyId, onToggleBookmark, onReloadBookmarks,
  conversations = [], conversationId, activeConversation, historyPhase, historyError, onReloadHistory,
  onOpenConversation, savedMessageTarget, onSavedMessageTargetDone, chatDraft = '', onDraftChange,
  letterReply, onDismissLetterReply, engagement,
}) {
  // undefined → tools follow the latest assistant message; null → all closed; id → that message.
  const [toolsFor, setToolsFor] = useState(undefined);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [showJump, setShowJump] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const composerRef = useRef(null);
  const stickToBottom = useRef(true);
  const knownIds = useRef(null);
  const freshIds = useRef(new Set());
  const cueLevels = useRef(new Map());
  const cueAssigned = useRef(new Set());
  const comparison = engagement?.comparison;
  const consumeCue = (id) => cueLevels.current.delete(id);
  const draft = chatDraft;
  const setDraft = (value) => onDraftChange?.(value);

  const resizeInput = () => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = '0px';
    input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
    input.style.overflowY = input.scrollHeight > 140 ? 'auto' : 'hidden';
  };
  const scrollToBottom = (behavior = 'smooth') => {
    const node = scrollRef.current;
    if (!node) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    node.scrollTo({ top: node.scrollHeight, behavior: reduce ? 'auto' : behavior });
  };
  useLayoutEffect(resizeInput, [draft]);
  useLayoutEffect(() => {
    const composer = composerRef.current;
    if (!composer) return undefined;
    const observer = new ResizeObserver(() => {
      composer.closest('.chat-screen')?.style.setProperty('--composer-height', `${composer.offsetHeight}px`);
    });
    observer.observe(composer);
    window.addEventListener('resize', resizeInput);
    return () => { observer.disconnect(); window.removeEventListener('resize', resizeInput); };
  }, []);
  useEffect(() => {
    // A bookmark jump must win over the usual scroll-to-latest behavior.
    stickToBottom.current = savedMessageTarget?.conversationId !== conversationId;
    setShowJump(false);
    setToolsFor(undefined);
    knownIds.current = null;
    freshIds.current = new Set();
    cueLevels.current.clear();
    cueAssigned.current.clear();
  }, [conversationId]);
  useEffect(() => {
    if (savedMessageTarget?.conversationId === conversationId) return;
    if (!chatLoading && stickToBottom.current) scrollToBottom(sending || !messages.length ? 'auto' : 'smooth');
  }, [messages, pendingTurn, streamText, sending, chatLoading, comparison?.id]);
  useLayoutEffect(() => {
    if (!savedMessageTarget || savedMessageTarget.conversationId !== conversationId || chatLoading || chatError) return undefined;
    const scroller = scrollRef.current;
    const message = scroller?.querySelector(`[data-message-id="${savedMessageTarget.messageId}"]`);
    if (!message) {
      onSavedMessageTargetDone?.(savedMessageTarget);
      notify('این پیام در گفت‌وگو پیدا نشد.');
      return undefined;
    }

    // Scroll the chat container itself, never the entire screen; center the
    // message when it fits, and start at its top for very long messages.
    stickToBottom.current = false;
    const containerRect = scroller.getBoundingClientRect();
    const messageRect = message.getBoundingClientRect();
    const offset = Math.max(0, (scroller.clientHeight - messageRect.height) / 2);
    const top = scroller.scrollTop + messageRect.top - containerRect.top - offset;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    scroller.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
    message.focus({ preventScroll: true });
    const timer = window.setTimeout(() => onSavedMessageTargetDone?.(savedMessageTarget), 2800);
    return () => window.clearTimeout(timer);
  }, [savedMessageTarget, conversationId, chatLoading, chatError, messages, onSavedMessageTargetDone, notify]);
  useEffect(() => { setToolsFor(undefined); }, [messages.length]);
  // Only messages that arrive after the thread is on screen get the entrance motion.
  useEffect(() => {
    knownIds.current = chatLoading ? null : new Set(messages.map((message) => message.id));
  }, [messages, chatLoading]);

  const onScroll = () => {
    const node = scrollRef.current;
    if (!node) return;
    const distance = node.scrollHeight - node.scrollTop - node.clientHeight;
    stickToBottom.current = distance < 120;
    setShowJump(distance > 220);
  };
  const send = (text) => {
    const clean = text.trim();
    if (!clean || sending || pendingTurn || chatLoading || engagement?.busy) return;
    if ([...clean].length > MAX_MESSAGE_CHARACTERS) { notify('پیام می‌تونه تا ۱۶۰۰۰ کاراکتر باشه.'); return; }
    // Chat store clears the draft only after accepting the turn; retain it on validation errors.
    void onSendMessage(clean);
  };
  const lastAssistantId = [...messages].reverse().find((message) => message.role === 'assistant')?.id ?? null;
  const openToolsId = toolsFor === undefined ? lastAssistantId : toolsFor;
  const toggleTools = (id) => {
    if (window.getSelection?.()?.toString()) return; // selecting text must not toggle anything
    setToolsFor(openToolsId === id ? null : id);
  };
  const title = activeConversation?.title || (conversationId ? 'گفت‌وگو' : 'گفت‌وگوی تازه');
  const sendDisabled = !draft.trim() || sending || Boolean(pendingTurn) || chatLoading || engagement?.busy;

  return (
    <section className="app-screen theme-dark chat-screen">
      <StatusBar dark />
      <header className="chat-header">
        <BackButton dark onClick={() => navigate('home')} />
        <button type="button" className="chat-title-button" onClick={() => setSheetOpen(true)} aria-haspopup="dialog" aria-expanded={sheetOpen} aria-label={`${title}، گفت‌وگوها`}>
          <span className="chat-title">{title}</span>
          <ChevronDown size={16} aria-hidden="true" />
        </button>
      </header>
      <div className="messages-scroll" ref={scrollRef} onScroll={onScroll} role="log" aria-live="polite" aria-busy={chatLoading}>
        <div className="messages-list">
          {bookmarkPhase === 'error' && <div className="connected-notice" role="alert">
            <p>وضعیت پیام‌های ذخیره‌شده در دسترس نیست.</p>
            <button type="button" onClick={onReloadBookmarks}>تلاش دوباره</button>
          </div>}
          {chatLoading && <ChatSkeleton />}
          {!chatLoading && messages.length === 0 && !pendingTurn && !comparison && !chatError && (onboardingGreeting ? (
            <div className="message-block message-assistant onboarding-welcome">
              <div className="message-text">
                <ChatMarkdown text={onboardingGreeting} />
              </div>
            </div>
          ) : (
            <div className="chat-empty">
              <h2>اینجا می‌تونی راحت حرف بزنی.</h2>
            </div>
          ))}
          {messages.map((message) => {
            const assistant = message.role === 'assistant';
            const shown = assistant ? { text: message.content, reference: null } : message.letterReference ? { text: message.content, reference: message.letterReference } : parseLetterReplyMessage(message.content);
            if (assistant && knownIds.current && !knownIds.current.has(message.id)) freshIds.current.add(message.id);
            const open = openToolsId === message.id;
            const saved = bookmarks.some((item) => item.id === message.id);
            if (engagement && assistant && freshIds.current.has(message.id) && !cueAssigned.current.has(message.id)) {
              cueAssigned.current.add(message.id);
              cueLevels.current.set(message.id, nextCueLevel());
            }
            return (
              <div key={message.id} data-message-id={message.id}
                tabIndex={savedMessageTarget?.conversationId === conversationId && savedMessageTarget?.messageId === message.id ? -1 : undefined}
                className={`message-block message-${message.role} ${assistant && freshIds.current.has(message.id) ? 'is-fresh' : ''} ${open ? 'is-open' : ''} ${savedMessageTarget?.conversationId === conversationId && savedMessageTarget?.messageId === message.id ? 'is-targeted' : ''}`}>
                <div className="message-text"
                  onClick={assistant ? () => toggleTools(message.id) : undefined}>
                  {shown.reference && <LetterReference title={shown.reference.title} />}
                  <ChatMarkdown text={shown.text} />
                </div>
                {assistant && <MessageTools message={message} open={open} saved={saved}
                  saving={bookmarkBusyId === message.id} bookmarkReady={bookmarkPhase === 'ready'} onToggleBookmark={onToggleBookmark}
                  engagement={engagement} cue={cueLevels.current.get(message.id) ?? null} onCueConsumed={consumeCue} />}
              </div>
            );
          })}
          {comparison && <div className="message-block message-assistant engagement-comparison" key={comparison.id}>
            <ResponseComparison comparison={comparison} busy={sending || comparison.selecting} intro={engagement.comparisonIntro}
              onSelect={engagement.onSelect} onResolved={engagement.onResolved} />
          </div>}
          {pendingTurn && !messages.some(m => m.clientTurnId === pendingTurn.clientTurnId) && <div className={`message-block message-user connected-pending ${sending ? 'is-sending' : ''}`}>
            <div className="message-text">
              {pendingTurn.letterReference && <LetterReference title={pendingTurn.letterReference.title} />}
              <ChatMarkdown text={pendingTurn.text} />
            </div>
            {!sending && <small>پاسخ هنوز کامل نشده.</small>}
          </div>}
          {(sending || (pendingTurn && streamText && chatError === 'TURN_TIMEOUT')) && (streamText ? (
            <div className="message-block message-assistant" data-streaming-reply={sending ? "true" : undefined} data-incomplete-reply={!sending ? "true" : undefined}>
              {!sending && <small role="status">این پاسخ ناقصه؛ تولیدش کامل نشده.</small>}
              <div className="message-text" aria-live="off">
                <ChatMarkdown text={streamText} />
              </div>
              {sending && <span className="sr-only" role="status">دارم جواب می‌دم…</span>}
            </div>
          ) : (
            <div className="message-block message-assistant">
              <ThinkingIndicator seed={pendingTurn?.text || ''} />
            </div>
          ))}
          {chatError && <div className="connected-notice" role="alert">
            <p>{chatError === 'PLAN_QUOTA_EXHAUSTED' ? 'سهمیهٔ پیام فعالی نداری. برای ادامه می‌تونی طرح یا پیام اضافه دریافت کنی.' : chatError === 'GREETING_UNAVAILABLE' ? 'پیام شروع آماده نشد. می‌تونی دوباره تلاش کنی یا خودت گفت‌وگو رو شروع کنی.' : chatError === 'TURN_TIMEOUT' ? 'تولید پاسخ بیش از حد طول کشید. می‌تونی دوباره تلاش کنی.' : chatError === 'TURN_ALREADY_PROCESSING' ? 'پاسخ قبلیت هنوز آماده نشده. دوباره تلاش کن.' : chatError === 'RESOURCE_NOT_FOUND' ? 'این گفت‌وگو در دسترس نیست.' : 'پاسخ نیومد. دوباره تلاش کن.'}</p>
            {chatError === 'PLAN_QUOTA_EXHAUSTED' ? (
              <><button type="button" onClick={() => navigate('payment')}>مشاهدهٔ طرح‌ها</button>
                <button type="button" disabled={sending} onClick={onRetryMessage}>ارسال دوباره</button></>
            ) : chatError === 'RESOURCE_NOT_FOUND' ? (
              <button type="button" onClick={() => { if (onNewConversation()) setDraft(''); }}>گفت‌وگوی جدید</button>
            ) : pendingTurn ? (
              <button type="button" disabled={sending} onClick={onRetryMessage}>تلاش دوباره</button>
            ) : (
              <button type="button" onClick={onRetryChatLoad}>تلاش دوباره</button>
            )}
          </div>}
        </div>
      </div>
      <button type="button" className={`jump-to-latest ${showJump ? 'is-visible' : ''}`} tabIndex={showJump ? 0 : -1} aria-hidden={!showJump} aria-label="آخرین پیام"
        onClick={() => { stickToBottom.current = true; setShowJump(false); scrollToBottom(); }}>
        <ArrowDown size={18} aria-hidden="true" />
      </button>
      <form className="composer-wrap" ref={composerRef} onSubmit={(event) => { event.preventDefault(); send(draft); }}>
        {letterReply && <LetterReference title={letterReply.title} dismiss={onDismissLetterReply} />}
        <div className="composer">
          <textarea ref={inputRef} rows={1} wrap="soft" value={draft} onChange={(event) => setDraft([...event.target.value].slice(0, MAX_MESSAGE_CHARACTERS).join(''))}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey
                || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229
                || !window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return;
              event.preventDefault();
              if (!event.repeat && !sendDisabled) send(draft);
            }}
            disabled={Boolean(pendingTurn) || chatLoading} enterKeyHint="enter"
            placeholder="پیامت رو بنویس…" aria-label="متن پیام" />
          <button type="submit" className={`send-button ${sendDisabled ? '' : 'is-ready'}`} disabled={sendDisabled} aria-label="فرستادن پیام">
            <ArrowUp size={20} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </form>
      <ConversationSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        conversations={conversations}
        conversationId={conversationId}
        historyPhase={historyPhase}
        historyError={historyError}
        onReloadHistory={onReloadHistory}
        onOpenConversation={onOpenConversation}
        onNewConversation={onNewConversation}
        navigate={navigate}
        sending={sending}
      />
    </section>
  );
}

export default function MainScreen(props) {
  const { route } = props;
  if (route === 'home') return <Home {...props} />;
  if (route === 'survey') return <Survey {...props} />;
  if (['letter', 'day', 'insight'].includes(route)) return <Letters {...props} />;
  if (route === 'history') return <History {...props} />;
  if (route === 'saved') return <SavedMessages {...props} />;
  if (route === 'settings') return <Settings {...props} />;
  if (route === 'payment') return <Payments {...props} />;
  if (route === 'mood-trend') return <MoodTrend {...props} />;
  if (route === 'menu') return <Drawer {...props} />;
  if (route === 'chat') return <Chat {...props} />;
  return null;
}
