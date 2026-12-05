import { userAuthApi } from './api.js';
import {
  enableUserBffMode, rememberUserBffSession, clearUserBffSession,
} from '../../core/api/browserAuthState.js';

/**
 * The session/profile pair belongs to one server-verified identity. Fences
 * discard stale responses. CSRF stays in the private transport, never state.
 * Mobile tabs and PWAs revalidate when resumed (and at session expiry).
 */
export function createUserAuthStore(api = userAuthApi, {
  profileApi = null, onInvalidate = () => {},
  now = () => Date.now(),
  schedule = (callback, delay) => setTimeout(callback, delay),
  unschedule = (timer) => clearTimeout(timer),
} = {}) {
  enableUserBffMode();
  let state = { phase: 'loading', principalId: null, expiresAt: null, loginMethod: null, loginContact: null, verifiedPhoneLastFour: null, profile: null, error: null, contactRefreshPhase: 'idle' };
  let generation = 0;
  let contactRefresh = null;
  let controller = null;
  let expiryTimer = null;
  let resumeGeneration = null;
  const listeners = new Set();

  const publish = (patch) => {
    state = { ...state, ...patch };
    for (const listener of listeners) listener(state);
  };
  const cancelExpiryTimer = () => {
    if (expiryTimer !== null) unschedule(expiryTimer);
    expiryTimer = null;
  };
  const begin = (phase, { keepExpiry = false } = {}) => {
    generation++;
    controller?.abort();
    if (phase !== 'saving-profile' && !keepExpiry) cancelExpiryTimer();
    controller = new AbortController();
    publish({ phase, error: null, contactRefreshPhase: 'idle' });
    const ticket = generation;
    return {
      signal: controller.signal,
      current: () => generation === ticket && !controller.signal.aborted,
    };
  };
  const revokeLocal = () => {
    const hadIdentity = state.principalId !== null;
    clearUserBffSession();
    if (hadIdentity) onInvalidate();
  };
  const discard = (phase, error = null) => {
    cancelExpiryTimer();
    revokeLocal();
    publish({ phase, principalId: null, expiresAt: null, loginMethod: null, loginContact: null, verifiedPhoneLastFour: null, profile: null, error, contactRefreshPhase: 'idle' });
  };

  function armExpiry(expiresAt) {
    cancelExpiryTimer();
    const expiresMs = Date.parse(expiresAt);
    const remaining = Math.max(0, expiresMs - now());
    // Browsers clamp long timers. Recheck when they fire, and on foreground resume.
    const delay = Math.min(remaining + 1, 2_147_483_647);
    expiryTimer = schedule(() => {
      expiryTimer = null;
      if (['authenticated', 'saving-profile'].includes(state.phase) && state.expiresAt === expiresAt) {
        // Hide privileged UI while verifying the potentially expired session.
        void bootstrap();
      }
    }, delay);
    expiryTimer?.unref?.(); // Node unit tests must not stay alive until 2030.
  }

  async function bootstrap({ background = false } = {}) {
    // Keep the mounted screen (drafts, focus, scroll and open panels) while
    // checking a still-valid identity. Expiry/401 checks always block the UI.
    const keepView = background && state.phase === 'authenticated'
      && Date.parse(state.expiresAt) > now();
    const req = begin(keepView ? 'authenticated' : 'loading', { keepExpiry: keepView });
    try {
      const session = await api.session(req.signal);
      if (!req.current()) return;
      if (!session || !Number.isFinite(Date.parse(session.expiresAt)) ||
          Date.parse(session.expiresAt) <= now()) return discard('anonymous');
      if (state.principalId !== null && state.principalId !== session.principalId) {
        // A cookie changed account: hide and clear the old owner's data before
        // waiting for the new profile, including during background checks.
        discard('loading');
      }
      rememberUserBffSession(session);
      const profile = profileApi ? await profileApi.me(req.signal) : null;
      if (!req.current()) return;
      if (profileApi && (!profile || profile.userId !== session.principalId)) {
        throw new Error('Profile identity mismatch');
      }
      if (Date.parse(session.expiresAt) <= now()) return discard('anonymous');
      publish({ phase: 'authenticated', principalId: session.principalId,
        expiresAt: session.expiresAt, loginMethod: session.loginMethod ?? null, loginContact: session.loginContact ?? null, verifiedPhoneLastFour: session.verifiedPhoneLastFour ?? null, profile, error: null });
      armExpiry(session.expiresAt);
    } catch (error) {
      if (!req.current()) return;
      if (error?.status === 401) return discard('anonymous');
      discard(error?.status === 503 || error?.status === 0 ? 'unavailable' : 'error', {
        status: error?.status ?? 0, code: error?.code ?? 'AUTH_UNAVAILABLE', action: 'bootstrap',
      });
    }
  }

  /** Recheck browser cookies after foreground focus, bfcache restore or resume. */
  async function revalidateOnResume() {
    if (state.phase !== 'authenticated' || resumeGeneration === generation) return;
    // Focus, visibility and pageshow can co-fire. Deduplicate without changing
    // the visible phase, even when a request lasts longer than the event throttle.
    const pending = bootstrap({ background: true });
    const ticket = generation;
    resumeGeneration = ticket;
    try {
      await pending;
    } finally {
      if (resumeGeneration === ticket) resumeGeneration = null;
    }
  }

  /** Refresh optional display metadata without losing profile edits on an outage. */
  function refreshLoginContact() {
    if (state.phase !== 'authenticated') return Promise.resolve();
    if (contactRefresh?.generation === generation) return contactRefresh.promise;
    const ticket = generation;
    const parentSignal = controller.signal;
    const request = new AbortController();
    const abort = () => request.abort();
    parentSignal.addEventListener('abort', abort, { once: true });
    const timeout = schedule(abort, 10_000);
    const current = () => generation === ticket && !parentSignal.aborted;
    publish({ contactRefreshPhase: 'loading' });
    const promise = Promise.resolve().then(async () => {
      try {
        const session = await api.session(request.signal);
        if (!current()) return;
        if (!session || Date.parse(session.expiresAt) <= now()) return discard('anonymous');
        if (!Number.isFinite(Date.parse(session.expiresAt))) throw new Error('Invalid session expiry');
        if (session.principalId !== state.principalId) {
          discard('loading');
          return await bootstrap();
        }
        rememberUserBffSession(session);
        publish({ expiresAt: session.expiresAt, loginMethod: session.loginMethod ?? null,
          loginContact: session.loginContact ?? null, verifiedPhoneLastFour: session.verifiedPhoneLastFour ?? null,
          contactRefreshPhase: session.loginContact ? 'idle' : 'missing' });
        armExpiry(session.expiresAt);
      } catch (error) {
        if (!current()) return;
        if (error?.status === 401) return discard('anonymous');
        publish({ contactRefreshPhase: 'error' });
      } finally {
        unschedule(timeout);
        parentSignal.removeEventListener('abort', abort);
        if (contactRefresh?.generation === ticket) contactRefresh = null;
      }
    });
    contactRefresh = { generation: ticket, promise };
    return promise;
  }

  /** The caller completes browser navigation to the validated Keycloak URL. */
  async function logout({ allDevices = false } = {}) {
    if (state.phase !== 'authenticated') return null;
    const req = begin('logging-out');
    try {
      const result = allDevices ? await api.logoutAll(req.signal) : await api.logoutSSO(req.signal);
      if (!req.current()) return null;
      discard('anonymous');
      return result;
    } catch (error) {
      // The request may have reached Go before a network failure. Never claim
      // logout succeeded or expose user data while the outcome is uncertain.
      if (req.current()) discard('unavailable', {
        status: error?.status ?? 0, code: error?.code ?? 'LOGOUT_UNAVAILABLE', action: 'logout',
      });
      return null;
    }
  }

  async function saveProfile(displayName, conversationStyle, onboardingAnswers) {
    if (state.phase !== 'authenticated' || !state.profile || !profileApi) return false;
    const previous = state.profile;
    const req = begin('saving-profile');
    try {
      const updated = await profileApi.profile(displayName, conversationStyle, req.signal, onboardingAnswers);
      if (!req.current()) return false;
      if (updated.userId !== state.principalId) {
        discard('error', { status: 0, code: 'PROFILE_IDENTITY_MISMATCH', action: 'profile' });
        return false;
      }
      publish({ phase: 'authenticated', profile: updated, error: null });
      armExpiry(state.expiresAt);
      return true;
    } catch (error) {
      if (!req.current()) return false;
      if (error?.status === 401) discard('anonymous');
      else {
        publish({ phase: 'authenticated', profile: previous, error: {
          status: error?.status ?? 0, code: error?.code ?? 'PROFILE_SAVE_FAILED', action: 'profile',
        } });
        armExpiry(state.expiresAt);
      }
      return false;
    }
  }

  async function eraseAccount() {
    if (state.phase !== 'authenticated' || !profileApi?.erase) return null;
    const req = begin('saving-profile');
    try {
      const result = await profileApi.erase(req.signal);
      if (!req.current()) return null;
      discard('anonymous');
      return result ?? { status: 'deleted' };
    } catch (error) {
      if (!req.current()) return null;
      if (error?.status === 401) discard('anonymous');
      else {
        publish({ phase: 'authenticated', error: { status: error?.status ?? 0,
          code: error?.code ?? 'ACCOUNT_ERASURE_UNAVAILABLE', action: 'erasure' } });
        armExpiry(state.expiresAt);
      }
      return null;
    }
  }

  return {
    getState: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    bootstrap, revalidateOnResume, refreshLoginContact, logout, saveProfile, eraseAccount,
    cancel() { generation++; controller?.abort(); cancelExpiryTimer(); },
  };
}
