import { LETTER_KIND, normalizeLetter, normalizeLetters } from './model.js';

/** Owner-scoped, server-authoritative inbox. Late reads cannot undo mutations. */
export function createLetterStore(source = null, { onUnauthorized = () => {}, newId = () => crypto.randomUUID() } = {}) {
  const initial = () => ({ userId: null, phase: source ? 'idle' : 'unavailable', letters: [], error: null,
    nextCursor: null, unreadCount: 0, loadingMore: false, consent: null, consentPhase: 'idle', consentError: null,
    busy: null, mutationError: null });
  let state = initial(), epoch = 0, version = 0, listPending = false, controlsPending = false, consentCommand = null;
  const controllers = new Set(), listeners = new Set();
  const publish = patch => { state = { ...state, ...patch }; for (const listener of listeners) listener(state); };
  const scope = () => {
    const ticket = epoch, controller = new AbortController(); controllers.add(controller);
    return { signal: controller.signal, current: () => ticket === epoch && !controller.signal.aborted && state.userId !== null,
      done: () => controllers.delete(controller) };
  };
  function reset() {
    epoch++; version++; listPending = false; controlsPending = false; consentCommand = null;
    for (const controller of controllers) controller.abort(); controllers.clear(); publish(initial());
  }
  function fail(error, req, patch) {
    if (!req.current()) return;
    if (error?.status === 401) { reset(); onUnauthorized(); }
    else publish(patch);
  }
  function activate(userId) {
    if (state.userId === userId) return;
    reset(); if (userId) { publish({ userId }); if (source) { void load(); void loadConsent(); } }
  }
  async function load(more = false) {
    if (!state.userId || !source || listPending || state.busy || (more && !state.nextCursor)) return false;
    const req = scope(), ticket = ++version, cursor = more ? state.nextCursor : null;
    listPending = true;
    publish({ ...(more ? { loadingMore: true } : state.phase === 'ready' ? {} : { phase: 'loading' }), error: null });
    try {
      const page = await source.list({ signal: req.signal, cursor });
      // Array support is only for older isolated store fixtures, not the live HTTP adapter.
      const items = normalizeLetters(Array.isArray(page) ? page : page.items);
      if (items.some(letter => letter.kind !== LETTER_KIND.PERSONALIZED)) throw new Error('Expected personalized letters');
      if (!req.current() || ticket !== version) return false;
      const letters = more ? [...new Map([...state.letters, ...items].map(l => [l.id, l])).values()] : items;
      publish({ phase: 'ready', letters, unreadCount: Array.isArray(page) ? items.filter(l => !l.readAt).length : page.unreadCount, nextCursor: page.nextCursor ?? null });
      return true;
    } catch (error) {
      if (ticket === version) fail(error, req, { phase: state.letters.length ? 'ready' : 'error', error: error?.code ?? 'NETWORK_ERROR' });
      return false;
    } finally { if (req.current()) { listPending = false; publish({ loadingMore: false }); } req.done(); }
  }
  async function loadConsent() {
    if (!state.userId || !source?.consent || controlsPending) return false;
    const req = scope(); controlsPending = true; publish({ consentPhase: 'loading', consentError: null });
    try {
      const consent = await source.consent({ signal: req.signal });
      if (!req.current()) return false;
      if (consentCommand?.granted === consent) consentCommand = null;
      publish({ consent, consentPhase: 'ready' }); return true;
    } catch (error) { fail(error, req, { consentPhase: 'error', consentError: error?.code ?? 'NETWORK_ERROR' }); return false; }
    finally { if (req.current()) controlsPending = false; req.done(); }
  }
  async function setConsent(granted) {
    if (!state.userId || !source?.setConsent || controlsPending || typeof granted !== 'boolean') return false;
    // Retry an ambiguous command with its original operation UUID. Explicitly changing the desired value creates a new command.
    if (consentCommand?.granted !== granted) consentCommand = { granted, operationId: newId() };
    const req = scope(); controlsPending = true; publish({ consentPhase: 'saving', consentError: null });
    try {
      const consent = await source.setConsent(granted, { signal: req.signal, operationId: consentCommand.operationId });
      if (!req.current()) return false;
      consentCommand = null; publish({ consent, consentPhase: 'ready' }); return true;
    } catch (error) { fail(error, req, { consentPhase: 'error', consentError: error?.code ?? 'NETWORK_ERROR' }); return false; }
    finally { if (req.current()) controlsPending = false; req.done(); }
  }
  async function mutate(kind, id, action) {
    const old = state.letters.find(l => l.id === id);
    if (!state.userId || !old || state.busy || !source?.[kind]) return false;
    if (kind === 'markRead' && old.readAt) return true;
    const req = scope(); ++version; publish({ busy: { kind, id }, mutationError: null });
    try {
      const result = await action(req.signal);
      if (!req.current()) return false;
      const next = kind === 'remove' ? null : normalizeLetter(result);
      if (next && (next.id !== id || next.kind !== LETTER_KIND.PERSONALIZED)) throw new Error('Invalid letter update');
      ++version;
      publish({ letters: state.letters.flatMap(l => l.id !== id ? [l] : next ? [next] : []),
        unreadCount: Math.max(0, state.unreadCount - (!old.readAt && (!next || next.readAt) ? 1 : 0)) });
      return true;
    } catch (error) { fail(error, req, { mutationError: { id, kind, code: error?.code ?? 'NETWORK_ERROR' } }); return false; }
    finally { if (req.current()) publish({ busy: null }); req.done(); }
  }
  return { getState: () => state, subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }, activate, load,
    loadMore: () => load(true), loadConsent, setConsent, markRead: id => mutate('markRead', id, signal => source.markRead(id, { signal })),
    feedback: (id, value) => mutate('feedback', id, signal => source.feedback(id, value, { signal })),
    remove: id => mutate('remove', id, signal => source.remove(id, { signal })), reset,
    cancel() { epoch++; version++; listPending = false; controlsPending = false; for (const controller of controllers) controller.abort(); controllers.clear(); } };
}
