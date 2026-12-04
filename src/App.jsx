import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { FLOW, LEGACY_INFO_ROUTES } from './data';
import { buildOnboardingAnswers } from './features/profile/onboardingAnswers';
import { VALID_ROUTES, ONBOARDING_ROUTES, canOpenRoute, canVisitOnboarding, onboardingMove, visibleOnboardingRoute, previousOnboardingRoute } from './features/profile/navigation';
import { approachForStyle, styleForApproach, validateDisplayName } from './features/profile/preferences';
import OnboardingScreen from './screens/Onboarding';
import MainScreen from './screens/Main';
import UserLogin from './features/auth/UserLogin';
import { navigateToUserLogin, userAuthApi } from './features/auth/api';
import { createUserAuthStore } from './features/auth/sessionStore';
import { intendedPostLoginRoute, removeReturnQuery, landingRoute } from './features/auth/returnRoute';
import { userProfileApi } from './features/profile/api';
import { onboardingProgressApi } from './features/profile/onboardingProgress';
import { screenSurfaceForRoute } from './features/appearance/screenSurface';
import { applyDocumentTheme, persistThemePreference, readThemePreference } from './features/appearance/theme';
import { conversationApi } from './features/conversation/api';
import { createConversationStore } from './features/conversation/store';
import { createLetterStore } from './features/letters/store';
import { letterApi } from './features/letters/api';
import LetterPushIntro from './features/letters/LetterPushIntro';
import { createMoodStore } from './features/mood/store';
import { moodApi } from './features/mood/api';
import { clearReadLetters } from './features/letters/readingState';
import { clearHomeTour, shouldAutoStartHomeTour } from './features/home-tour/tourState';
import { isLetterReference } from './features/letters/discuss';

const DEFAULT_BACK = { home: 'welcome', settings: 'menu', payment: 'menu', survey: 'menu', day: 'home', letter: 'home', history: 'home', saved: 'menu', 'mood-trend': 'menu', menu: 'home', chat: 'home', insight: 'home', research: 'menu' };
function routeFromHash() {
  const route = window.location.hash.replace(/^#\/?/, '').split('/')[0];
  return VALID_ROUTES.has(route) ? route : 'welcome';
}
function replaceRoute(route) {
  window.history.replaceState(null, '', `#/${route}`);
}

export default function App() {
  const [route, setRoute] = useState(routeFromHash);
  const [theme, setTheme] = useState(readThemePreference);
  const [authMethods, setAuthMethods] = useState(['sms']);
  useEffect(() => {
    const controller = new AbortController();
    userAuthApi.methods(controller.signal).then(methods => {
      if (!controller.signal.aborted) setAuthMethods(methods);
    }).catch(() => { /* Keep the established SMS entry available if capability lookup fails. */ });
    return () => controller.abort();
  }, []);
  // Keep the safe destination across the OIDC round-trip; never persist it.
  const [initialDestination] = useState(() => intendedPostLoginRoute());
  const postLoginRoute = useRef(initialDestination);
  const resolvedUserId = useRef(null);
  const [savedMessageTarget, setSavedMessageTarget] = useState(null);
  const [letterReply, setLetterReply] = useState(null);
  const [moodFollowUp, setMoodFollowUp] = useState(false);
  // Menu → «راهنمای تیا»: one pending request for the next Home visit.
  const [homeTourReplay, setHomeTourReplay] = useState(false);
  const [homeTourActive, setHomeTourActive] = useState(false);
  const consumeHomeTourReplay = useCallback(() => setHomeTourReplay(false), []);
  const clearMoodFollowUp = useCallback(() => setMoodFollowUp(false), []);
  const [name, setName] = useState('');
  const [answers, setAnswers] = useState({});
  const enteringChatAfterOnboarding = useRef(false);
  const [toast, setToast] = useState('');
  const backOverrides = useRef({});
  const identityVersion = useRef(0);
  // Server owns the route cursor. Draft answers stay in React memory until Ready.
  const onboardingProgress = useRef({ userId: null, furthest: 0 });
  const progressRequest = useRef(null);
  const progressWritePending = useRef(false);
  const [progressPhase, setProgressPhase] = useState('loading');
  const [progressRetry, setProgressRetry] = useState(0);
  const [progressSaving, setProgressSaving] = useState(false);
  const sessionStoreRef = useRef(null);
  const conversationStoreRef = useRef(null);
  const letterStoreRef = useRef(null);
  if (letterStoreRef.current === null) {
    letterStoreRef.current = createLetterStore(letterApi, {
      onUnauthorized: () => { void sessionStoreRef.current?.bootstrap(); },
    });
  }
  const letterStore = letterStoreRef.current;
  const moodStoreRef = useRef(null);
  if (moodStoreRef.current === null) {
    moodStoreRef.current = createMoodStore(moodApi, {
      onUnauthorized: () => { void sessionStoreRef.current?.bootstrap(); },
    });
  }
  const moodStore = moodStoreRef.current;
  if (conversationStoreRef.current === null) {
    conversationStoreRef.current = createConversationStore(conversationApi, { onUnauthorized: () => { void sessionStoreRef.current?.bootstrap(); } });
  }
  const chatStore = conversationStoreRef.current;
  if (sessionStoreRef.current === null) {
    sessionStoreRef.current = createUserAuthStore(undefined, {
      profileApi: userProfileApi,
      onInvalidate: () => {
        identityVersion.current += 1;
        resolvedUserId.current = null;
        postLoginRoute.current = null;
        setName('');
        setAnswers({});
        setLetterReply(null);
        setMoodFollowUp(false);
        setHomeTourReplay(false);
        enteringChatAfterOnboarding.current = false;
        progressRequest.current?.abort();
        onboardingProgress.current = { userId: null, furthest: 0 };
        progressWritePending.current = false;
        nameWritePending.current = false;
        setProgressSaving(false);
        setProgressPhase('loading');
        chatStore.reset();
        letterStore.reset();
        moodStore.reset();
        setToast('');
        setProfileSaving(false);
        backOverrides.current = {};
      },
    });
  }
  const store = sessionStoreRef.current;
  const [session, setSession] = useState(store.getState);
  const [chat, setChat] = useState(chatStore.getState);
  useEffect(() => {
    if (chat.engagementError) setToast(chat.engagementError === 'feedback'
      ? 'ذخیرهٔ نظرت تأیید نشد. دوباره امتحان کن.' : 'انتخاب پاسخ تأیید نشد. دوباره امتحان کن.');
  }, [chat.engagementError]);
  const [letterSnapshot, setLetters] = useState(letterStore.getState);
  const [mood, setMood] = useState(moodStore.getState);
  const [profileSaving, setProfileSaving] = useState(false);
  const active = session.phase === 'authenticated' || session.phase === 'saving-profile';
  const complete = Boolean(session.profile?.onboardingCompletedAt);
  const letters = complete && active && letterSnapshot.userId === session.profile?.userId ? letterSnapshot : { phase: 'idle', letters: [], unreadCount: 0, consent: null, consentPhase: 'idle' };
  // A replay request only lives until Home opens; leaving the menu any other way drops it.
  useEffect(() => { if (route !== 'home' && route !== 'menu') setHomeTourReplay(false); }, [route]);
  // Clear a composer reference on browser Back / direct hash navigation.
  useEffect(() => { if (route !== 'chat') setLetterReply(null); }, [route]);
  const onReadLetter = useCallback(id => letterStore.markRead(id), [letterStore]);

  useEffect(() => { removeReturnQuery(); }, []);

  useLayoutEffect(() => {
    applyDocumentTheme(theme);
    persistThemePreference(theme);
  }, [theme]);

  useEffect(() => {
    const unsubscribe = store.subscribe(setSession);
    store.bootstrap();
    return () => { unsubscribe(); store.cancel(); };
  }, [store]);

  // Mobile/PWA tabs can keep an old in-memory view after another device or
  // Keycloak revokes its cookie. Revalidate on foreground/bfcache return.
  useEffect(() => {
    let lastProbeAt = 0;
    const onResume = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastProbeAt < 2000) return; // focus + visibility often co-fire
      lastProbeAt = now;
      void store.revalidateOnResume();
    };
    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('focus', onResume);
    window.addEventListener('pageshow', onResume);
    return () => {
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('focus', onResume);
      window.removeEventListener('pageshow', onResume);
    };
  }, [store]);

  useEffect(() => {
    const unsubscribe = chatStore.subscribe(setChat);
    return () => { unsubscribe(); chatStore.cancel(); };
  }, [chatStore]);

  useEffect(() => {
    chatStore.activate(complete ? session.profile?.userId : null);
  }, [chatStore, complete, session.profile?.userId]);

  useEffect(() => letterStore.subscribe(setLetters), [letterStore]);

  useEffect(() => {
    letterStore.activate(complete ? session.profile?.userId : null);
  }, [letterStore, complete, session.profile?.userId]);

  // Daily mood check-ins belong to completed profiles only; Home shows today's.
  useEffect(() => moodStore.subscribe(setMood), [moodStore]);
  useEffect(() => {
    moodStore.activate(complete ? session.profile?.userId : null);
  }, [moodStore, complete, session.profile?.userId]);

  useEffect(() => {
    if (active && complete && ['home', 'letter', 'day', 'insight'].includes(route)) { void letterStore.load(); void letterStore.loadConsent(); }
  }, [letterStore, active, complete, route]);

  useEffect(() => {
    if (!active || !complete || route !== 'home') return;
    const refresh = () => { if (document.visibilityState === 'visible') { void letterStore.load(); void letterStore.loadConsent(); } };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [letterStore, active, complete, route]);


  useEffect(() => {
    if (!active || !complete) return;
    if (route === 'history') void chatStore.list();
    if (route === 'saved') void chatStore.listBookmarks();
    // The trend reads the same owner-scoped check-in list Home records into.
    if (route === 'mood-trend') void moodStore.load();
    if (route === 'chat') {
      // Opening Chat resumes the current in-memory conversation, or restores the
      // latest server-owned conversation after reload. It never auto-creates one.
      void chatStore.resumeLatest();
      void chatStore.listBookmarks();
    }
  }, [active, complete, route, chatStore, moodStore]);

  // Resolve the cursor before showing incomplete onboarding. Never trust a hash URL as progress.
  useEffect(() => {
    if (!active || !session.profile) return undefined;
    const sameResolvedUser = resolvedUserId.current === session.profile.userId;
    // Preserve a revisited route only after this user's cursor was resolved.
    // A failed initial resume must retry from the server, not the hash fallback.
    const hasResolvedCursor = onboardingProgress.current.userId === session.profile.userId;
    // A foreground recheck must not erase an unfinished local name draft.
    if (!sameResolvedUser) setName(session.profile.displayName);
    if (complete) {
      progressRequest.current?.abort();
      setProgressPhase('ready');
      const afterFinish = enteringChatAfterOnboarding.current;
      const firstResolution = resolvedUserId.current !== session.profile.userId;
      resolvedUserId.current = session.profile.userId;
      enteringChatAfterOnboarding.current = false;
      // Only choose a landing route when resolving an identity or completing
      // onboarding. Profile edits must not kick someone out of Settings/Chat.
      if (afterFinish || firstResolution) {
        const target = landingRoute({ requested: postLoginRoute.current, current: route,
          firstResolution, afterOnboarding: afterFinish });
        postLoginRoute.current = null;
        if (afterFinish && target === 'chat') {
          chatStore.startNew();
          void chatStore.loadOnboardingGreeting();
        }
        if (route !== target) { replaceRoute(target); setRoute(target); }
      }
      return undefined;
    }
    resolvedUserId.current = session.profile.userId;
    const controller = new AbortController();
    progressRequest.current = controller;
    const version = identityVersion.current;
    setProgressPhase('loading');
    void onboardingProgressApi.read(controller.signal).then(async (furthest) => {
      if (controller.signal.aborted || identityVersion.current !== version) return;
      const destination = visibleOnboardingRoute(ONBOARDING_ROUTES[furthest]);
      const targetStep = ONBOARDING_ROUTES.indexOf(destination);
      const saved = await onboardingProgressApi.advanceTo(targetStep, furthest, controller.signal);
      if (controller.signal.aborted || identityVersion.current !== version) return;
      onboardingProgress.current = { userId: session.profile.userId, furthest: saved };
      // First login/reload resumes at the server cursor. A foreground check
      // for the SAME user keeps an intentionally revisited earlier step.
      const resumed = sameResolvedUser && hasResolvedCursor && ONBOARDING_ROUTES.includes(route)
        && canVisitOnboarding(route, saved) ? route : destination;
      replaceRoute(resumed);
      setRoute(resumed);
      setProgressPhase('ready');
    }).catch((error) => {
      if (controller.signal.aborted || identityVersion.current !== version) return;
      if (error?.status === 401) { void store.bootstrap(); return; }
      setProgressPhase('error');
    });
    return () => controller.abort();
  }, [active, complete, session.profile?.userId, progressRetry]);

  // A saved-message jump is ephemeral navigation state, not a URL or persisted record.
  useEffect(() => {
    if (route !== 'chat') setSavedMessageTarget(null);
  }, [route]);
  useEffect(() => { setSavedMessageTarget(null); }, [session.profile?.userId]);

  useEffect(() => {
    const onHashChange = () => setRoute(routeFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!active || (!complete && progressPhase !== 'ready')) return;
    if (!canOpenRoute(route, complete) || (!complete && !canVisitOnboarding(route, onboardingProgress.current.furthest))) {
      const destination = complete ? 'home' : visibleOnboardingRoute(ONBOARDING_ROUTES[onboardingProgress.current.furthest]);
      replaceRoute(destination);
      setRoute(destination);
    }
  }, [active, complete, route, progressPhase]);

  useEffect(() => {
    if (!active) return;
    window.scrollTo(0, 0);
    document.documentElement.style.colorScheme = ['home', 'survey', 'day', 'letter', 'history', 'saved', 'settings', 'menu', 'chat', 'insight', 'experts', 'simple-intro'].includes(route) ? 'dark' : 'light';
  }, [active, route]);

  // Follow both the size and document origin of the visible viewport. A browser
  // can pan to the focused input before resizing; height alone then lifts the
  // composer twice and leaves a blank area above the keyboard.
  useEffect(() => {
    const root = document.documentElement;
    const viewport = window.visualViewport;
    const update = () => {
      const height = viewport?.height ?? window.innerHeight;
      const top = viewport?.pageTop ?? window.scrollY;
      root.style.setProperty('--app-height', `${Math.round(height)}px`);
      root.style.setProperty('--app-top', `${Math.round(top)}px`);
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, { passive: true });
    viewport?.addEventListener('resize', update);
    viewport?.addEventListener('scroll', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update);
      viewport?.removeEventListener('resize', update);
      viewport?.removeEventListener('scroll', update);
      root.style.removeProperty('--app-height');
      root.style.removeProperty('--app-top');
    };
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const finishProfile = useCallback(async () => {
    if (profileSaving) return;
    const displayName = validateDisplayName(name)
      || validateDisplayName(session.profile?.displayName)
      || 'دوست من';
    const version = identityVersion.current;
    enteringChatAfterOnboarding.current = true;
    setProfileSaving(true);
    try {
      const success = await store.saveProfile(displayName, styleForApproach(answers.approach), buildOnboardingAnswers(answers));
      if (version === identityVersion.current) {
        if (success) {
          setAnswers({});
        } else {
          enteringChatAfterOnboarding.current = false;
          setToast('ذخیره نشد. دوباره تلاش کن.');
        }
      }
    } finally { if (version === identityVersion.current) setProfileSaving(false); }
  }, [name, answers, profileSaving, store, session.profile?.displayName]);

  const saveExistingProfile = useCallback(async (displayName, conversationStyle) => {
    const clean = validateDisplayName(displayName);
    if (!clean) { setToast('اسمت باید بین ۱ تا ۶۰ کاراکتر باشه.'); return false; }
    if (profileSaving) return false;
    const version = identityVersion.current;
    setProfileSaving(true);
    try {
      const success = await store.saveProfile(clean, conversationStyle);
      if (version !== identityVersion.current) return false;
      if (!success) { setToast('ذخیره نشد. دوباره تلاش کن.'); return false; }
      setName(clean);
      backOverrides.current = {};
      replaceRoute('menu');
      setRoute('menu');
      setToast('تغییراتت ذخیره شد.');
      return true;
    } finally {
      if (version === identityVersion.current) setProfileSaving(false);
    }
  }, [profileSaving, store]);
  const saveName = useCallback(() => saveExistingProfile(name, session.profile?.conversationStyle || 'balanced'),
    [saveExistingProfile, name, session.profile?.conversationStyle]);
  const saveSettings = useCallback(async (displayName, conversationStyle) => {
    const clean = validateDisplayName(displayName);
    if (!clean || profileSaving) return false;
    const version = identityVersion.current;
    setProfileSaving(true);
    try {
      const success = await store.saveProfile(clean, conversationStyle);
      if (identityVersion.current !== version || !success) return false;
      setName(clean);
      // Stay in Settings; changes are persisted in the existing profile API.
      return true;
    } finally {
      if (identityVersion.current === version) setProfileSaving(false);
    }
  }, [profileSaving, store]);

  // Reuse the original example-rich onboarding screen when changing the style
  // from Settings. Save the selected style, then return to Settings directly.
  const saveApproach = useCallback(async (approach) => {
    if (backOverrides.current.approach !== 'settings') {
      return saveExistingProfile(session.profile?.displayName || name, styleForApproach(approach));
    }
    const saved = await saveSettings(session.profile?.displayName || name, styleForApproach(approach));
    if (!saved) { setToast('سبک گفت‌وگو ذخیره نشد. دوباره تلاش کن.'); return false; }
    delete backOverrides.current.approach;
    window.location.hash = '/settings';
    return true;
  }, [saveExistingProfile, saveSettings, session.profile?.displayName, name]);

  const navigate = useCallback((requestedTarget) => {
    if (!VALID_ROUTES.has(requestedTarget) || !active || (!complete && progressPhase !== 'ready')) return;
    // Legacy diary/insight hashes resolve to the letter experience, never diary UI.
    const requested = ['day', 'insight'].includes(requestedTarget) ? 'letter' : requestedTarget;
    const target = complete && route === 'menu'
      ? requested : visibleOnboardingRoute(requested) || requested;
    if (!complete) {
      if (route === 'ready' && target === 'home') { void finishProfile(); return; }
      const nextFurthest = onboardingMove(route, target, onboardingProgress.current.furthest);
      if (nextFurthest === null || progressWritePending.current) return;
      if (nextFurthest > onboardingProgress.current.furthest) {
        const version = identityVersion.current;
        const fromUser = session.profile?.userId;
        const controller = new AbortController();
        progressRequest.current = controller;
        progressWritePending.current = true;
        setProgressSaving(true);
        void onboardingProgressApi.advanceTo(nextFurthest, onboardingProgress.current.furthest, controller.signal, (saved) => {
          if (!controller.signal.aborted && identityVersion.current === version) onboardingProgress.current.furthest = saved;
        }).then((saved) => {
          if (controller.signal.aborted || identityVersion.current !== version || session.profile?.userId !== fromUser) return;
          onboardingProgress.current.furthest = saved;
          window.location.hash = `/${target}`;
        }).catch((error) => {
          if (controller.signal.aborted || identityVersion.current !== version) return;
          if (error?.status === 401) { void store.bootstrap(); return; }
          setToast('پیشرفت آنبوردینگ در سرور ذخیره نشد. اگر مشکل ادامه داشت، به پشتیبانی اطلاع بده.');
        }).finally(() => {
          if (identityVersion.current === version) { progressWritePending.current = false; setProgressSaving(false); }
        });
        return;
      }
    }
    if (route === 'menu' && ['name', 'approach', 'research', 'letter', 'settings'].includes(target)) {
      backOverrides.current[target] = 'menu';
      if (target === 'name') setName(session.profile?.displayName || '');
      if (target === 'approach') setAnswers((previous) => ({ ...previous, approach: approachForStyle(session.profile?.conversationStyle) }));
    }
    if (route === 'settings' && target === 'approach') {
      backOverrides.current.approach = 'settings';
      setAnswers((previous) => ({ ...previous, approach: approachForStyle(session.profile?.conversationStyle) }));
    }
    if (target === 'payment' && route !== target) {
      backOverrides.current.payment = route === 'chat' ? 'chat' : DEFAULT_BACK.payment;
    }
    if (route === 'chat' && target !== 'chat') { setLetterReply(null); }
    if (target === route) return;
    if (target !== 'chat') setSavedMessageTarget(null);
    window.location.hash = `/${target}`;
  }, [route, active, complete, progressPhase, finishProfile, store, session.profile?.userId, session.profile?.displayName, session.profile?.conversationStyle]);

  const nameWritePending = useRef(false);
  const saveOnboardingName = useCallback(async () => {
    if (nameWritePending.current || progressWritePending.current || complete || route !== 'name') return;
    const displayName = validateDisplayName(name);
    if (!displayName) { setToast('اسمت باید بین ۱ تا ۶۰ کاراکتر باشه.'); return; }
    nameWritePending.current = true;
    setProfileSaving(true);
    const version = identityVersion.current;
    try {
      const updated = await userProfileApi.saveOnboardingName(displayName);
      if (identityVersion.current !== version || updated.userId !== session.profile?.userId) return;
      setName(updated.displayName);
      navigate('age');
    } catch (error) {
      if (identityVersion.current !== version) return;
      if (error?.status === 401) { void store.bootstrap(); return; }
      setToast('اسمت ذخیره نشد. اتصال رو بررسی کن و دوباره امتحان کن.');
    } finally {
      if (identityVersion.current === version) {
        nameWritePending.current = false;
        setProfileSaving(false);
      }
    }
  }, [complete, route, name, navigate, session.profile?.userId, store]);

  const back = useCallback(() => {
    const override = backOverrides.current[route];
    if (override) {
      delete backOverrides.current[route];
      if (route === 'name') setName(session.profile?.displayName || '');
      if (route === 'approach') setAnswers((previous) => ({ ...previous, approach: approachForStyle(session.profile?.conversationStyle) }));
      navigate(override);
      return;
    }
    const previous = previousOnboardingRoute(route);
    if (previous) { navigate(previous); return; }
    const flowIndex = FLOW.indexOf(route);
    if (flowIndex > 0) { navigate(FLOW[flowIndex - 1]); return; }
    navigate(DEFAULT_BACK[route] || 'home');
  }, [complete, navigate, route, store, session.profile?.displayName, session.profile?.conversationStyle]);

  const setAnswer = useCallback((key, value) => setAnswers((current) => ({ ...current, [key]: value })), []);
  const notify = useCallback((message) => setToast(message), []);
  const reset = useCallback(() => {
    setAnswers({}); setSavedMessageTarget(null); setLetterReply(null); chatStore.reset(); letterStore.reset(); moodStore.reset(); setName(''); backOverrides.current = {};
    setMoodFollowUp(false);
    setHomeTourReplay(false);
    progressRequest.current?.abort();
    onboardingProgress.current = { userId: null, furthest: 0 };
    progressWritePending.current = false;
    nameWritePending.current = false;
  }, [chatStore, letterStore, moodStore]);

  const confirmLeavePendingTurn = useCallback(() => {
    if (chat.sending) {
      setToast('صبر کن پاسخ قبلی آماده بشه.');
      return false;
    }
    if (chat.pending && !window.confirm('ارسال پیام قبلی کامل نشده. اگر گفت‌وگو رو عوض کنی، فعلاً نمی‌تونی همون پیام رو دوباره تلاش کنی. ادامه می‌دی؟')) return false;
    return true;
  }, [chat.sending, chat.pending]);

  const openConversation = useCallback((id) => {
    if (!confirmLeavePendingTurn()) return false;
    setLetterReply(null);
    setSavedMessageTarget(null);
    void chatStore.open(id);
    window.location.hash = '/chat';
    return true;
  }, [chatStore, confirmLeavePendingTurn]);
  const openSavedMessage = useCallback((item) => {
    if (!item?.conversationId || !item?.id || !confirmLeavePendingTurn()) return false;
    setLetterReply(null);
    setSavedMessageTarget({ conversationId: item.conversationId, messageId: item.id });
    void chatStore.open(item.conversationId);
    window.location.hash = '/chat';
    return true;
  }, [chatStore, confirmLeavePendingTurn]);
  // Start a new, empty chat with a letter reference in the composer. No text is
  // sent until the person writes and sends their own first message.
  const discussLetter = useCallback((letter) => {
    if (!isLetterReference(letter) || !confirmLeavePendingTurn()) return false;
    if (!chatStore.startNew()) return false;
    chatStore.setDraft('');
    setLetterReply(letter);
    setSavedMessageTarget(null);
    window.location.hash = '/chat';
    return true;
  }, [chatStore, confirmLeavePendingTurn]);
  const clearSavedMessageTarget = useCallback((handled) => {
    setSavedMessageTarget((current) => current?.conversationId === handled.conversationId &&
      current?.messageId === handled.messageId ? null : current);
  }, []);

  const deleteConversation = useCallback(async (id) => {
    if (!window.confirm('گفت‌وگو حذف بشه؟ دیگه برنمی‌گرده.')) return;
    const ok = await chatStore.remove(id);
    if (!ok) setToast('گفت‌وگو حذف نشد. دوباره تلاش کن.');
  }, [chatStore]);
  const retryChatLoad = useCallback(() => {
    if (chat.greetingPhase === 'error') return chatStore.loadOnboardingGreeting();
    if (chat.conversationId) return chatStore.open(chat.conversationId);
    return chatStore.resumeLatest(true);
  }, [chatStore, chat.conversationId, chat.greetingPhase]);

  const handleLogin = useCallback((method = 'sms') => {
    // Query return hint was already allowlisted and consumed at mount. The hash
    // is preserved for unauthenticated deep links such as #/chat.
    navigateToUserLogin(postLoginRoute.current || intendedPostLoginRoute(), window.location, readThemePreference(), method);
  }, []);
  const handleLogout = useCallback(async () => {
    const handoff = await store.logout();
    if (handoff) window.location.assign(handoff.logoutUrl);
  }, [store]);

  const activeConversation = chat.conversations.find((item) => item.id === chat.conversationId) || null;
  const shared = {
    route, navigate, back, name, setName, answers, setAnswer, theme, onThemeChange: setTheme, onboardingGreeting: chat.greeting,
    messages: chat.messages, conversations: chat.conversations,
    engagement: {
      feedbackById: chat.feedbackById,
      comparison: chat.comparison, comparisonIntro: chat.comparisonIntro,
      busy: Boolean(chat.comparison?.selecting || chat.comparison?.resolving),
      onFeedbackChange: chatStore.changeFeedback,
      onSelect: chatStore.selectComparison, onResolved: chatStore.completeComparison,
    },
    conversationId: chat.conversationId, activeConversation,
    pendingTurn: chat.pending, streamText: chat.streamText, sending: chat.sending, chatLoading: chat.messagesPhase === 'loading' || chat.greetingPhase === 'loading',
    chatError: chat.messageError || (chat.greetingPhase === 'error' ? 'GREETING_UNAVAILABLE' : null), historyPhase: chat.historyPhase, historyError: chat.historyError,
    deletingId: chat.deletingId, renamingId: chat.renamingId,
    chatDraft: chat.draft, onDraftChange: chatStore.setDraft,
    letterReply, onDismissLetterReply: () => setLetterReply(null),
    bookmarks: chat.bookmarks, bookmarkPhase: chat.bookmarkPhase, bookmarkError: chat.bookmarkError,
    bookmarkBusyId: chat.bookmarkBusyId,
    onToggleBookmark: (message) => chatStore.toggleBookmark(message),
    onReloadBookmarks: () => chatStore.listBookmarks(),
    onSendMessage: (text) => {
      const previousTurn = chatStore.getState().pending;
      const queued = chatStore.send(text, letterReply ? { id: letterReply.id, title: letterReply.title } : null);
      // The store synchronously creates a pending turn when it accepts a send.
      // Retries retain the same text and typed reference.
      const acceptedTurn = chatStore.getState().pending;
      if (acceptedTurn && acceptedTurn !== previousTurn) {
        setMoodFollowUp(true);
        if (letterReply) setLetterReply(null);
      }
      return queued;
    },
    onRetryMessage: () => chatStore.retry(), onRetryChatLoad: retryChatLoad,
    onNewConversation: () => {
      if (!confirmLeavePendingTurn()) return false;
      setSavedMessageTarget(null);
      setLetterReply(null);
      return chatStore.startNew();
    },
    onOpenConversation: openConversation, onOpenSavedMessage: openSavedMessage,
    savedMessageTarget, onSavedMessageTargetDone: clearSavedMessageTarget, onDeleteConversation: deleteConversation,
    onRenameConversation: (id, title) => chatStore.rename(id, title),
    onReloadHistory: () => chatStore.list(),
    letterPhase: letters.phase, letters: letters.letters, letterError: letters.error,
    readLetterIds: letters.letters.filter(letter => letter.readAt).map(letter => letter.id),
    letterUnreadCount: letters.unreadCount, letterNextCursor: letters.nextCursor, letterLoadingMore: letters.loadingMore,
    letterPushOwner: active && complete ? session.profile?.userId : null,
    letterConsent: letters.consent, letterConsentPhase: letters.consentPhase, letterConsentError: letters.consentError,
    letterBusy: letters.busy, letterMutationError: letters.mutationError,
    onReadLetter, onLetterFeedback: letterStore.feedback, onDeleteLetter: letterStore.remove,
    onLetterConsent: letterStore.setConsent, onReloadLetterConsent: letterStore.loadConsent,
    onLoadMoreLetters: letterStore.loadMore,
    onReloadLetters: () => letterStore.load(),
    mood,
    moodFollowUp, onMoodFollowUpShown: clearMoodFollowUp,
    ownerId: complete && active ? session.profile?.userId : null,
    homeTourReplay, onHomeTourReplayConsumed: consumeHomeTourReplay, onHomeTourActiveChange: setHomeTourActive, onReplayHomeTour: () => setHomeTourReplay(true),
    onRecordMood: moodStore.record,
    onReloadMood: () => moodStore.load(),
    onDiscussLetter: discussLetter,
    notify, reset, savingProfile: profileSaving,
    profileName: session.profile?.displayName || '', conversationStyle: session.profile?.conversationStyle || 'balanced',
    onSaveSettings: saveSettings, onOpenStyle: () => navigate('approach'),
    onSessionUnauthorized: store.bootstrap,
    onDeleteAccount: async () => {
      const owner = session.profile?.userId;
      const result = await store.eraseAccount();
      if (result) {
        clearReadLetters(owner);
        clearHomeTour(owner);
        notify(result.status === 'pending'
          ? 'حذف حساب و داده‌هات در حال انجامه. از حسابت خارج شدی.'
          : 'حسابت برای همیشه حذف شد.');
      }
      return Boolean(result);
    },
    profileEdit: complete && ['name', 'approach'].includes(route) && ['menu', 'settings'].includes(backOverrides.current[route]),
    onSaveName: saveName, onSaveOnboardingName: saveOnboardingName, onSaveApproach: saveApproach,
    onLogout: handleLogout,
    loginMethod: session.loginMethod, loginContact: session.loginContact,
  };

  return (
    <div className="app-shell" data-theme={theme} data-screen-surface={active ? screenSurfaceForRoute(route, theme) : theme} dir="rtl">
      {active && !complete && progressPhase !== 'ready' ? (
        <section className="connected-status" role="status">
          {progressPhase === 'error' ? <><p>مرحلهٔ قبلیت پیدا نشد.</p><button type="button" onClick={() => setProgressRetry(n => n + 1)}>تلاش دوباره</button></> : <p>در حال آماده‌سازی…</p>}
        </section>
      ) : active ? (
        <main className="screen-transition" key={`${session.profile?.userId}:${route}`} aria-busy={progressSaving && !complete}>
          {(FLOW.includes(route) && route !== 'home') || LEGACY_INFO_ROUTES.includes(route) ? <OnboardingScreen {...shared} /> : <MainScreen {...shared} />}
        </main>
      ) : (
        <UserLogin methods={authMethods} session={session} login={handleLogin} retry={() => store.bootstrap()} theme={theme} onThemeChange={setTheme} />
      )}
      {/* Let the first-visit tour (or explicit replay) finish before inviting push permission. */}
      {active && complete && route === 'home' && !homeTourReplay && !homeTourActive && !shouldAutoStartHomeTour(session.profile?.userId) && <LetterPushIntro key={session.profile.userId} owner={session.profile.userId} consent={letters.consent} />}
      {toast && <div className="toast" role="status"><CheckCircle2 size={19} /><span>{toast}</span></div>}
    </div>
  );
}
