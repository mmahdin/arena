import { MAX_MESSAGE_CHARACTERS } from './limits.js';
import { ApiError } from '../../core/api/http.js';
import { isLetterReference } from '../letters/discuss.js';

/** Backend-owned chat state. Never persist tester conversations in browser storage. */
export function createConversationStore(api, { onUnauthorized = () => {}, newId = () => crypto.randomUUID(), setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  const initial = () => ({
    userId: null, conversations: [], historyPhase: 'idle', historyError: null,
    conversationId: null, messages: [], messagesPhase: 'idle', messageError: null,
    pending: null, streamText: '', sending: false, deletingId: null, renamingId: null,
    greeting: '', greetingPhase: 'idle',
    comparison: null, comparisonIntro: false, engagementError: null, feedbackById: {},
    bookmarks: [], bookmarkPhase: 'idle', bookmarkError: null, bookmarkBusyId: null,
    // Drafts are ephemeral React/store memory only, never browser persistence.
    drafts: {}, draft: '', selectionInitialized: false,
  });
  let state = initial();
  let epoch = 0;
  let openVersion = 0;
  let historyVersion = 0;
  let bookmarkVersion = 0;
  const feedbackWrites = new Map();
  let feedbackRevision = 0;
  const feedbackRevisions = new Map();
  let titleTimer = null;
  let titlePollVersion = 0;
  function stopTitlePolling() {
    titlePollVersion++;
    if (titleTimer !== null) clearTimer(titleTimer);
    titleTimer = null;
  }
  // Title inference is detached from the reply (7-second backend work bound).
  // Read the existing list quietly for a bounded window, including after fast
  // replies/failures. Never post another turn or request another model call.
  function watchTitles() {
    stopTitlePolling();
    if (!state.userId || typeof api.list !== 'function') return;
    const version = titlePollVersion;
    let remaining = 10;
    const schedule = () => {
      titleTimer = setTimer(async () => {
        titleTimer = null;
        if (version !== titlePollVersion || !state.userId) return;
        await list(true);
        if (version === titlePollVersion && state.userId && --remaining > 0) schedule();
      }, 1000);
      titleTimer?.unref?.();
    };
    schedule();
  }
  const controllers = new Set();
  const listeners = new Set();
  const publish = (patch) => {
    state = { ...state, ...patch };
    for (const listener of listeners) listener(state);
  };
  const draftKey = (id = state.conversationId) => id || 'new';
  function setDraft(text) {
    if (typeof text !== 'string' || !state.userId) return;
    const key = draftKey();
    publish({ draft: text, drafts: { ...state.drafts, [key]: text } });
  }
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
  const handleError = (error, req, phase) => {
    if (!req.current()) return;
    if (error?.name === 'AbortError') return;
    if (error?.status === 401) {
      reset();
      onUnauthorized();
      return;
    }
    if (phase === 'history') publish({ historyPhase: 'error', historyError: error?.code ?? 'NETWORK_ERROR' });
    else publish({ messagesPhase: 'error', messageError: error?.status === 404 ? 'RESOURCE_NOT_FOUND' : error?.code ?? 'NETWORK_ERROR' });
  };
  function reset() {
    stopTitlePolling();
    epoch++;
    feedbackWrites.clear();
    feedbackRevisions.clear();
    feedbackRevision++;
    openVersion++;
    historyVersion++;
    bookmarkVersion++;
    for (const controller of controllers) controller.abort();
    controllers.clear();
    publish(initial());
  }
  function activate(userId) {
    if (state.userId === userId) return;
    reset();
    if (userId) publish({ userId });
  }
  async function list(quiet = false) {
    if (!state.userId) return;
    const req = scope();
    const version = ++historyVersion;
    if (!quiet) publish({ historyPhase: 'loading', historyError: null });
    try {
      const conversations = await api.list(req.signal);
      if (req.current() && version === historyVersion) publish({ historyPhase: 'ready', historyError: null, conversations });
    } catch (error) {
      if (version === historyVersion && (!quiet || error?.status === 401)) handleError(error, req, 'history');
    } finally { req.done(); }
  }
  async function listBookmarks() {
    if (!state.userId || state.bookmarkBusyId) return false;
    const req = scope();
    const version = ++bookmarkVersion;
    publish({ bookmarkPhase: 'loading', bookmarkError: null });
    try {
      const bookmarks = await api.bookmarks(req.signal);
      if (req.current() && version === bookmarkVersion) publish({ bookmarks, bookmarkPhase: 'ready', bookmarkError: null });
      return req.current() && version === bookmarkVersion;
    } catch (error) {
      if (req.current() && version === bookmarkVersion) {
        if (error?.status === 401) handleError(error, req, 'history');
        else publish({ bookmarkPhase: 'error', bookmarkError: error?.code ?? 'NETWORK_ERROR' });
      }
      return false;
    } finally { req.done(); }
  }
  async function toggleBookmark(message) {
    if (!state.userId || !message?.id || state.bookmarkBusyId || state.bookmarkPhase !== 'ready') return false;
    const req = scope();
    const id = message.id;
    const already = state.bookmarks.some(item => item.id === id);
    const version = ++bookmarkVersion;
    publish({ bookmarkBusyId: id, bookmarkError: null });
    try {
      if (already) await api.removeBookmark(id, req.signal);
      else await api.saveBookmark(id, req.signal);
      if (!req.current() || version !== bookmarkVersion) return false;
      // Reload from backend; never rely on a fabricated saved result.
      const bookmarks = await api.bookmarks(req.signal);
      if (!req.current() || version !== bookmarkVersion) return false;
      publish({ bookmarks, bookmarkPhase: 'ready', bookmarkError: null });
      return true;
    } catch (error) {
      if (req.current() && version === bookmarkVersion) {
        if (error?.status === 401) handleError(error, req, 'history');
        else publish({ bookmarkPhase: 'error', bookmarkError: error?.status === 404 ? 'RESOURCE_NOT_FOUND' : error?.code ?? 'NETWORK_ERROR' });
      }
      return false;
    } finally { if (req.current()) publish({ bookmarkBusyId: null }); req.done(); }
  }
  const uiFeedback = feedback => ({
    value: feedback?.value === 'like' ? 'up' : feedback?.value === 'dislike' ? 'down' : null,
    reasons: feedback?.reason ? [feedback.reason] : [],
  });
  function hydrateFeedback(messages, revision) {
    const feedbackById = { ...state.feedbackById };
    for (const message of messages) {
      if (message.role !== 'assistant' || !message.feedback || feedbackWrites.has(message.id) ||
        (feedbackRevisions.get(message.id) || 0) > revision) continue;
      feedbackById[message.id] = uiFeedback(message.feedback);
    }
    publish({ feedbackById });
  }
  function setFeedbackView(id, value) {
    publish({ feedbackById: { ...state.feedbackById, [id]: value } });
  }
  async function changeFeedback(id, next) {
    if (!state.userId || !state.messages.some(m => m.id === id && m.role === 'assistant') ||
      ![null, 'up', 'down'].includes(next?.value) || !Array.isArray(next.reasons) ||
      next.reasons.length > 1 || next.reasons.some(r => !['unhelpful', 'tone', 'long', 'misread'].includes(r))) return false;
    const desired = { value: next.value, reasons: next.value === 'down' ? [...next.reasons] : [] };
    const existing = feedbackWrites.get(id);
    const previous = state.feedbackById[id] || { value: null, reasons: [] };
    feedbackRevisions.set(id, ++feedbackRevision);
    setFeedbackView(id, { ...desired, busy: true });
    publish({ engagementError: null });
    if (existing) { existing.desired = desired; return existing.promise; }
    const entry = { desired, confirmed: { value: previous.value, reasons: previous.reasons } };
    const same = (a, b) => a.value === b.value && a.reasons[0] === b.reasons[0];
    const req = scope();
    feedbackWrites.set(id, entry);
    entry.promise = (async () => {
      try {
        for (;;) {
          const sent = entry.desired;
          try {
            const saved = await api.feedback(id, sent, req.signal);
            if (!req.current()) return false;
            entry.confirmed = uiFeedback(saved);
            feedbackRevisions.set(id, ++feedbackRevision);
            // Keep canonical feedback in messages for a later rollback.
            publish({ messages: state.messages.map(m => m.id === id ? { ...m, feedback: saved } : m) });
          } catch (error) {
            if (!req.current()) return false;
            if (error?.status === 401) { handleError(error, req, 'messages'); return false; }
            // A newer intent supersedes the failed one. It is still serialized
            // after it, so an older response cannot overwrite a rapid change.
            if (!same(entry.desired, sent)) continue;
            if (error?.status === 0) {
              try {
                const saved = await api.readFeedback(id, req.signal);
                if (!req.current()) return false;
                entry.confirmed = uiFeedback(saved);
                feedbackRevisions.set(id, ++feedbackRevision);
                if (!same(entry.desired, sent)) continue;
                if (same(entry.confirmed, sent)) {
                  setFeedbackView(id, entry.confirmed);
                  return true;
                }
              } catch (recoveryError) {
                if (!req.current()) return false;
                if (recoveryError?.status === 401) { handleError(recoveryError, req, 'messages'); return false; }
                if (!same(entry.desired, sent)) continue;
              }
            }
            setFeedbackView(id, entry.confirmed);
            publish({ engagementError: 'feedback' });
            return false;
          }
          if (!same(entry.desired, sent)) continue;
          setFeedbackView(id, entry.confirmed);
          return true;
        }
      } finally { if (feedbackWrites.get(id) === entry) feedbackWrites.delete(id); req.done(); }
    })();
    return entry.promise;
  }
  const toComparison = (view, clientTurnId) => ({
    id: clientTurnId, turnId: view.turnId,
    alternatives: view.options.map(option => ({ id: option.optionId, content: option.text })),
  });
  async function recoverHistory(messages, id, req, version) {
    const unfinished = [...messages].reverse().find(m => m.role === 'user');
    if (!unfinished?.clientTurnId || unfinished.turnStatus === 'completed') return;
    const current = () => req.current() && version === openVersion;
    if (unfinished.turnStatus === 'awaiting_selection') {
      const view = await api.comparison(id, unfinished.clientTurnId, req.signal);
      if (!current()) return;
      if (view.status === 'pending') publish({ comparison: toComparison(view, unfinished.clientTurnId), comparisonIntro: false });
      else {
        const revision = feedbackRevision;
        const canonical = await api.messages(id, req.signal);
        if (current()) { hydrateFeedback(canonical, revision); publish({ messages: canonical, comparison: null }); }
      }
    } else if (current()) {
      publish({ pending: { clientTurnId: unfinished.clientTurnId, text: unfinished.content, conversationId: id,
        ...(unfinished.letterReference ? { letterReference: { ...unfinished.letterReference } } : {}) },
        messageError: 'TURN_ALREADY_PROCESSING' });
    }
  }
  async function selectComparison(id, optionId) {
    const comparison = state.comparison;
    if (!state.userId || state.sending || !comparison || comparison.id !== id || comparison.selecting || comparison.resolving ||
      !comparison.alternatives.some(option => option.id === optionId)) return false;
    const req = scope();
    const version = openVersion;
    const conversationId = state.conversationId;
    const current = () => req.current() && version === openVersion && state.comparison?.id === id;
    publish({ comparison: { ...comparison, selecting: true }, engagementError: null });
    try {
      let view;
      try { view = await api.selectComparison(conversationId, id, optionId, req.signal); }
      catch (error) {
        if (error?.status !== 409 && error?.status !== 0) throw error;
        // Lost acknowledgement or a competing/automatic resolution: read truth.
        view = await api.comparison(conversationId, id, req.signal);
      }
      if (!current()) return false;
      if (view.status !== 'resolved') throw new ApiError(409, 'EXPERIMENTATION_CONFLICT');
      if (!comparison.alternatives.some(option => option.id === view.selectedOptionId && option.content === view.text)) {
        throw new ApiError(0, 'INVALID_RESPONSE');
      }
      const revision = feedbackRevision;
      const messages = await api.messages(conversationId, req.signal);
      if (!current()) return false;
      if (!messages.some(m => m.id === view.assistantMessageId && m.role === 'assistant' && m.content === view.text)) throw new ApiError(0, 'INVALID_RESPONSE');
      hydrateFeedback(messages, revision);
      publish({ comparison: { ...comparison, selecting: false, canonicalMessages: messages,
        resolving: { alternativeId: view.selectedOptionId, mode: view.userSelected ? 'chosen' : 'settled' } } });
      return true;
    } catch (error) {
      if (current()) {
        if (error?.status === 401) handleError(error, req, 'messages');
        else publish({ comparison: { ...comparison, selecting: false }, engagementError: 'selection' });
      }
      return false;
    } finally { req.done(); }
  }
  function completeComparison(id) {
    if (state.comparison?.id !== id || !state.comparison.resolving || !state.comparison.canonicalMessages) return;
    publish({ messages: state.comparison.canonicalMessages, comparison: null, engagementError: null });
    void list(true);
  }
  function startNew() {
    if (!state.userId || state.sending) return false;
    openVersion++;
    publish({
      conversationId: null, messages: [], messagesPhase: 'ready', messageError: null, pending: null, streamText: '',
      comparison: null, comparisonIntro: false, engagementError: null,
      selectionInitialized: true, draft: state.drafts.new || '',
      greeting: '', greetingPhase: 'idle',
    });
    return true;
  }
  async function loadOnboardingGreeting() {
    if (!state.userId || state.sending || state.pending || state.messages.length ||
      state.conversationId || state.greetingPhase === 'loading' || state.greetingPhase === 'ready') return false;
    const req = scope();
    const version = openVersion;
    const current = () => req.current() && version === openVersion;
    publish({ greeting: '', greetingPhase: 'loading' });
    try {
      const greeting = await api.onboardingGreeting(req.signal);
      if (!current()) return false;
      publish({ greeting, greetingPhase: 'ready' });
      return true;
    } catch (error) {
      if (current()) {
        if (error?.status === 401) handleError(error, req, 'messages');
        else if (error?.name !== 'AbortError') publish({ greetingPhase: 'error' });
      }
      return false;
    } finally { req.done(); }
  }
  async function open(id) {
    if (!state.userId || state.sending) return false;
    const req = scope();
    const version = ++openVersion;
    const revision = feedbackRevision;
    publish({
      conversationId: id, messages: [], messagesPhase: 'loading', messageError: null, pending: null, streamText: '',
      comparison: null, comparisonIntro: false, engagementError: null,
      selectionInitialized: true, draft: state.drafts[id] || '',
      greeting: '', greetingPhase: 'idle',
    });
    try {
      const messages = await api.messages(id, req.signal);
      if (req.current() && version === openVersion) {
        hydrateFeedback(messages, revision);
        publish({ messages });
        await recoverHistory(messages, id, req, version);
        if (!req.current() || version !== openVersion) return false;
        publish({ messagesPhase: 'ready' });
        const users = messages.filter(message => message.role === 'user').length;
        if (users > 0 && users <= 2) watchTitles();
      }
      return req.current() && version === openVersion;
    } catch (error) {
      if (version === openVersion) handleError(error, req, 'messages');
      return false;
    } finally { req.done(); }
  }
  async function performTurn(turn, isRetry = false) {
    if (!state.userId || state.sending) return false;
    const req = scope();
    const version = openVersion;
    let conversationId = turn.conversationId;
    const continuing = state.comparison?.id;
    let continuationRead;
    const mayGenerateTitle = state.messages.filter(message => message.role === 'user').length < 2;
    publish({ sending: true, streamText: '', messagesPhase: 'ready', messageError: null, pending: turn, selectionInitialized: true,
      greeting: '', greetingPhase: 'idle' });
    const current = () => req.current() && version === openVersion;
    const readStatus = async () => {
      try { return await api.turnStatus(conversationId, turn.clientTurnId, req.signal); }
      catch (error) {
        if (error?.status === 404) return null;
        throw error;
      }
    };
    const reconcileContinuation = () => {
      if (!continuing) return Promise.resolve();
      if (continuationRead) return continuationRead;
      const revision = feedbackRevision;
      continuationRead = api.messages(conversationId, req.signal).then(messages => {
        if (!current() || state.comparison?.id !== continuing || !state.pending) return;
        const previous = messages.find(m => m.clientTurnId === continuing);
        if (previous?.turnStatus !== 'completed') return;
        hydrateFeedback(messages, revision);
        publish({ messages, comparison: null });
      }).catch(error => { if (current() && error?.status === 401) handleError(error, req, 'messages'); });
      return continuationRead;
    };
    const finish = async result => {
      if (!current()) return false;
      switch (result?.status) {
        case 'awaiting_selection': {
          const comparison = result.comparison || await api.comparison(conversationId, turn.clientTurnId, req.signal);
          const revision = feedbackRevision;
          const messages = await api.messages(conversationId, req.signal);
          if (!current()) return false;
          hydrateFeedback(messages, revision);
          if (comparison.status !== 'pending' || messages.some(m => m.id === result.userMessageId && m.turnStatus === 'completed')) {
            publish({ messages, pending: null, streamText: '', comparison: null, messageError: null });
            return true;
          }
          publish({ messages, pending: null, streamText: '', messageError: null,
            comparison: toComparison(comparison, turn.clientTurnId), comparisonIntro: true });
          void list();
          return true;
        }
        case 'completed': break;
        case 'queued':
        case 'running': throw new ApiError(409, 'TURN_ALREADY_PROCESSING');
        case 'failed':
        case 'cancelled': throw new ApiError(503, 'AI_CORE_UNAVAILABLE');
        default: throw new ApiError(0, 'INVALID_RESPONSE');
      }
      // A terminal result can contain server-normalized text. Keep it visible
      // while reconciling, but do not expose tools for an unverified message.
      publish({ streamText: result.text });
      const revision = feedbackRevision;
      const messages = await api.messages(conversationId, req.signal);
      if (!current()) return false;
      if (!messages.some(m => m.id === result.userMessageId && m.role === 'user') ||
          !messages.some(m => m.id === result.assistantMessageId && m.role === 'assistant')) {
        throw new ApiError(0, 'INVALID_RESPONSE');
      }
      hydrateFeedback(messages, revision);
      publish({ messages, pending: null, streamText: '', comparison: null, messagesPhase: 'ready', messageError: null });
      void list();
      return true;
    };
    try {
      if (!conversationId) {
        // Creation returns immediately; naming uses durable turn messages.
        const created = await api.create(req.signal);
        if (!current()) return false;
        conversationId = created.id;
        turn = { ...turn, conversationId };
        historyVersion++;
        publish({ conversationId, pending: turn,
          historyPhase: 'ready', historyError: null,
          conversations: [created, ...state.conversations.filter(item => item.id !== created.id)] });
      } else if (isRetry) {
        const previous = await readStatus();
        if (!current()) return false;
        if (previous?.status === 'completed' || previous?.status === 'awaiting_selection') return await finish(previous);
        if (previous?.status === 'failed' || previous?.status === 'cancelled') {
          const requeued = await api.retryTurn(conversationId, turn.clientTurnId, req.signal);
          if (!current()) return false;
          if (requeued?.status === 'completed') return await finish(requeued);
        }
      }
      // Retry the exact same turn rather than recovering an unrelated queued
      // turn via the user-wide recovery API. The backend owns lease/FIFO checks.
      if (mayGenerateTitle && current()) watchTitles();
      const result = await api.turn(conversationId, turn.clientTurnId, turn.text, req.signal, delta => {
        if (!current()) return;
        publish({ streamText: state.streamText + delta });
        // A delta proves admission resolved the prior pair. Read canonical history
        // once; no implicit selection request and no comparison polling.
        if (continuing && !continuationRead) void reconcileContinuation();
      }, turn.letterReference?.id ?? null);
      return await finish(result);
    } catch (error) {
      if (!current()) return false;
      await reconcileContinuation();
      if (!current()) return false;
      if (error?.code !== 'TURN_TIMEOUT') publish({ streamText: '' });
      // An interrupted stream can lose the final event after the SQL commit.
      // Only a read-only status check is automatic; never replay a POST here.
      if (conversationId && error?.status === 0) {
        try {
          const recovered = await readStatus();
          if (!current()) return false;
          if (recovered) return await finish(recovered);
        } catch (recoveryError) {
          if (current()) {
            publish({ streamText: '' });
            handleError(recoveryError, req, 'messages');
          }
          return false;
        }
      }
      handleError(error, req, 'messages');
      return false;
    } finally {
      if (current()) {
        publish({ sending: false });
        if (conversationId && mayGenerateTitle) watchTitles();
      }
      req.done();
    }
  }
  async function send(text, letterReference = null) {
    const clean = text.trim();
    if (letterReference != null && !isLetterReference(letterReference)) return false;
    if (!clean || [...clean].length > MAX_MESSAGE_CHARACTERS || state.sending || state.pending || state.comparison?.selecting || state.comparison?.resolving || state.messagesPhase === 'loading' || state.greetingPhase === 'loading' || !state.userId) return false;
    setDraft('');
    return performTurn({ clientTurnId: newId(), text: clean, conversationId: state.conversationId, ...(letterReference ? { letterReference: { id: letterReference.id, title: letterReference.title } } : {}) });
  }
  /**
   * Restore the most recent server-owned conversation after a reload, without
   * creating anything. An explicit New Conversation or opened thread is never
   * overwritten by this path.
   */
  async function resumeLatest(force = false) {
    if (!state.userId || state.sending || state.pending || state.conversationId) return false;
    if (state.selectionInitialized && !force) return false;
    const req = scope();
    const version = ++openVersion;
    const listVersion = ++historyVersion;
    publish({ selectionInitialized: true, messagesPhase: 'loading', messageError: null, historyPhase: 'loading', historyError: null });
    try {
      const conversations = await api.list(req.signal);
      if (!req.current() || version !== openVersion || listVersion !== historyVersion) return false;
      publish({ conversations, historyPhase: 'ready', historyError: null });
      if (conversations.length === 0) {
        publish({ messagesPhase: 'ready', draft: state.drafts.new || '' });
        return true;
      }
      const latest = conversations.reduce((best, item) => (
        !best || new Date(item.updatedAt).getTime() > new Date(best.updatedAt).getTime() ? item : best
      ), null);
      return await open(latest.id);
    } catch (error) {
      if (req.current() && version === openVersion) {
        if (error?.status === 401) handleError(error, req, 'history');
        else {
          publish({
            historyPhase: 'error', historyError: error?.code ?? 'NETWORK_ERROR',
            messagesPhase: 'error', messageError: error?.code ?? 'NETWORK_ERROR',
          });
        }
      }
      return false;
    } finally { req.done(); }
  }
  async function retry() {
    if (!state.pending || state.sending || state.messageError === 'RESOURCE_NOT_FOUND') return false;
    return performTurn(state.pending, Boolean(state.pending.conversationId));
  }
  async function rename(id, title) {
    const clean = typeof title === 'string' ? title.trim() : '';
    if (!state.userId || state.renamingId || state.deletingId || !clean ||
      [...clean].length > 60 || /[\u0000-\u001f\u007f]/.test(clean) ||
      !state.conversations.some(item => item.id === id)) return false;
    const req = scope();
    publish({ renamingId: id });
    try {
      const updated = await api.rename(id, clean, req.signal);
      if (!req.current()) return false;
      // Ignore any earlier list started before the rename was confirmed.
      historyVersion++;
      publish({
        conversations: state.conversations.map(item => item.id === id ? updated : item),
        historyPhase: 'ready', historyError: null,
      });
      return true;
    } catch (error) {
      if (req.current() && error?.status === 401) handleError(error, req, 'history');
      return false;
    } finally {
      if (req.current()) publish({ renamingId: null });
      req.done();
    }
  }
  async function remove(id) {
    if (!state.userId || state.sending || state.deletingId) return false;
    const req = scope();
    publish({ deletingId: id, historyError: null });
    try {
      await api.remove(id, req.signal);
      if (!req.current()) return false;
      bookmarkVersion++;
      historyVersion++;
      publish({ bookmarkPhase: 'ready', conversations: state.conversations.filter((conversation) => conversation.id !== id),
        bookmarks: state.bookmarks.filter((item) => item.conversationId !== id) });
      if (state.conversationId === id) startNew();
      return true;
    } catch (error) {
      if (req.current() && error?.status === 404) {
        bookmarkVersion++;
        historyVersion++;
        publish({ bookmarkPhase: 'ready', conversations: state.conversations.filter((conversation) => conversation.id !== id),
          bookmarks: state.bookmarks.filter((item) => item.conversationId !== id), historyError: 'RESOURCE_NOT_FOUND' });
        if (state.conversationId === id) startNew();
      } else handleError(error, req, 'history');
      return false;
    } finally {
      if (req.current()) publish({ deletingId: null });
      req.done();
    }
  }
  return {
    getState: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    activate, reset, list, open, startNew, resumeLatest, setDraft, send, retry, remove, rename, listBookmarks, toggleBookmark, loadOnboardingGreeting, changeFeedback, selectComparison, completeComparison,
    cancel() {
      stopTitlePolling(); epoch++;
      for (const controller of controllers) controller.abort();
      controllers.clear();
      for (const [id, entry] of feedbackWrites) setFeedbackView(id, entry.confirmed);
      feedbackWrites.clear();
      publish({ streamText: '', sending: false, comparison: state.comparison ? { ...state.comparison, selecting: false } : null });
    },
  };
}
