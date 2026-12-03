import { isMoodLevel } from './model.js';

/**
 * Identity-scoped, server-backed daily mood check-ins (same lifecycle as the
 * letters store): activated for the signed-in user, reset on logout or user
 * switch, with stale responses fenced by epoch/version.
 */
export function createMoodStore(source = null, { onUnauthorized = () => {} } = {}) {
  const initial = () => ({
    userId: null,
    phase: source ? 'idle' : 'unavailable',
    entries: [],
    error: null,
    saving: false,
    saveError: null,
  });
  let state = initial();
  // At most one save is in flight; a newer value waits here (latest wins) so
  // quick successive changes on Home are never dropped or reordered.
  let queued = null;
  let epoch = 0;
  let version = 0;
  const controllers = new Set();
  const listeners = new Set();
  const publish = (patch) => {
    state = { ...state, ...patch };
    for (const listener of listeners) listener(state);
  };
  const scope = () => {
    const ticket = epoch;
    const controller = new AbortController();
    controllers.add(controller);
    return {
      signal: controller.signal,
      current: () => ticket === epoch && !controller.signal.aborted && state.userId !== null,
      done: () => controllers.delete(controller),
    };
  };
  const failed = (req, error, field) => {
    if (!req.current()) return;
    if (error?.status === 401) { reset(); onUnauthorized(); return; }
    publish({ [field]: error?.code ?? 'NETWORK_ERROR' });
  };
  function reset() {
    epoch++;
    version++;
    if (queued) { queued.resolve(false); queued = null; }
    for (const controller of controllers) controller.abort();
    controllers.clear();
    publish(initial());
  }
  function activate(userId) {
    if (state.userId === userId) return;
    reset();
    if (userId) {
      publish({ userId });
      if (source) void load();
    }
  }
  async function load() {
    if (!state.userId || !source) return false;
    const req = scope();
    const requestVersion = ++version;
    publish({ phase: 'loading', error: null });
    try {
      const entries = await source.list({ signal: req.signal });
      if (!req.current() || requestVersion !== version) return false;
      publish({ phase: 'ready', entries, error: null });
      return true;
    } catch (error) {
      if (!req.current() || requestVersion !== version) return false;
      if (error?.status === 401) { reset(); onUnauthorized(); }
      else publish({ phase: 'error', error: error?.code ?? 'NETWORK_ERROR' });
      return false;
    } finally {
      req.done();
    }
  }
  /**
   * Confirm the mood for one local calendar day. The confirmation ID identifies
   * retries of the same selection. While a save is in flight, the newest queued
   * value replaces any older queued one and is sent after the current save.
   */
  function record(date, level, clientCheckInId) {
    if (!state.userId || !source || !isMoodLevel(level)) return Promise.resolve(false);
    if (state.saving) {
      if (queued) queued.resolve(false);
      return new Promise((resolve) => { queued = { date, level, clientCheckInId, resolve }; });
    }
    return send(date, level, clientCheckInId);
  }
  async function send(date, level, clientCheckInId) {
    const req = scope();
    const requestVersion = ++version;
    publish({ saving: true, saveError: null });
    try {
      const entry = await source.record(date, level, { signal: req.signal, clientCheckInId });
      if (!req.current() || requestVersion !== version) return false;
      publish({
        phase: 'ready',
        entries: [entry, ...state.entries.filter((item) => item.date !== entry.date)]
          .sort((a, b) => (a.date < b.date ? 1 : -1)),
        saveError: null,
      });
      return true;
    } catch (error) {
      failed(req, error, 'saveError');
      return false;
    } finally {
      req.done();
      if (req.current()) {
        publish({ saving: false });
        const next = queued;
        queued = null;
        if (next) void send(next.date, next.level, next.clientCheckInId).then(next.resolve);
      }
    }
  }
  /** Clear one day's entry (the server keeps it as soft-deleted history). */
  async function clear(date) {
    if (!state.userId || !source || state.saving) return false;
    const req = scope();
    const requestVersion = ++version;
    publish({ saving: true, saveError: null });
    try {
      await source.clear(date, { signal: req.signal });
      if (!req.current() || requestVersion !== version) return false;
      publish({ entries: state.entries.filter((item) => item.date !== date), saveError: null });
      return true;
    } catch (error) {
      failed(req, error, 'saveError');
      return false;
    } finally {
      req.done();
      if (req.current()) publish({ saving: false });
    }
  }
  return {
    getState: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    activate,
    load,
    record,
    clear,
    reset,
  };
}
