import { MAX_REPLY_UTF16_UNITS } from './limits.js';
import { ApiError, request } from '../../core/api/http.js';
import { requestSSE } from '../../core/api/sse.js';
import { isLetterReference } from '../letters/discuss.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function validateTurnId(id) {
  if (typeof id !== 'string' || !UUID.test(id)) throw new Error('Invalid turn ID');
  return id;
}
const route = (id, suffix = '') => {
  if (typeof id !== 'string' || !UUID.test(id)) throw new Error('Invalid conversation ID');
  return `/api/v1/conversations/${id}${suffix}`;
};
const items = (value, kind) => {
  if (!value || !Array.isArray(value.items)) throw new Error('Invalid conversation API response');
  if (kind === 'conversation' && !value.items.every((item) =>
    item && typeof item.id === 'string' && UUID.test(item.id) && typeof item.title === 'string' &&
    typeof item.createdAt === 'string' && typeof item.updatedAt === 'string')) throw new Error('Invalid conversation list');
  if (kind === 'message' && !value.items.every((item) =>
    item && typeof item.id === 'string' && UUID.test(item.id) && ['user', 'assistant'].includes(item.role) &&
    typeof item.content === 'string' && typeof item.createdAt === 'string' &&
    (item.letterReference == null || (item.role === 'user' && isLetterReference(item.letterReference))))) throw new Error('Invalid message list');
  return value.items;
};

const validateMessageId = id => {
  if (typeof id !== 'string' || !UUID.test(id)) throw new Error('Invalid message ID');
  return id;
};
const savedItems = value => {
  if (!value || !Array.isArray(value.items) || !value.items.every(item =>
    item && typeof item.id === 'string' && UUID.test(item.id) &&
    typeof item.conversationId === 'string' && UUID.test(item.conversationId) &&
    ['user','assistant'].includes(item.role) && typeof item.content === 'string' &&
    typeof item.createdAt === 'string' && typeof item.savedAt === 'string')) {
    throw new Error('Invalid saved messages response');
  }
  return value.items;
};

const invalidTurn = () => new ApiError(0, 'INVALID_RESPONSE');
const isUUID = value => typeof value === 'string' && UUID.test(value);
const REASONS = ['unhelpful', 'tone', 'long', 'misread'];
// Bound an individual HTTP operation, never the time a user may keep a pair open.
async function engagementRequest(path, options = {}) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  options.signal?.addEventListener('abort', abort, { once: true });
  if (options.signal?.aborted) abort();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, 15000);
  try { return await request(path, { ...options, signal: controller.signal }); }
  catch (error) {
    if (timedOut && !options.signal?.aborted) throw new ApiError(0, 'REQUEST_TIMEOUT');
    throw error;
  } finally { clearTimeout(timer); options.signal?.removeEventListener('abort', abort); }
}
function feedbackResult(value, id) {
  if (!value || value.messageId !== id || ![null, 'like', 'dislike'].includes(value.value) ||
    !(value.reason === null || (value.value === 'dislike' && REASONS.includes(value.reason)))) throw invalidTurn();
  return value;
}
function comparisonResult(value) {
  if (!value || !isUUID(value.turnId) || !['pending', 'resolved', 'unavailable'].includes(value.status) ||
    !Array.isArray(value.options) || typeof value.userSelected !== 'boolean') throw invalidTurn();
  if (value.status === 'pending' && (value.options.length !== 2 || value.selectedOptionId !== null || value.userSelected ||
    value.options[0]?.optionId === value.options[1]?.optionId || !value.options.every(option =>
      isUUID(option?.optionId) && typeof option.text === 'string' && option.text.trim() && option.text.length <= MAX_REPLY_UTF16_UNITS))) throw invalidTurn();
  if (value.status === 'resolved' && (!isUUID(value.assistantMessageId) || !isUUID(value.selectedOptionId) ||
    typeof value.text !== 'string' || !value.text.trim() || value.text.length > MAX_REPLY_UTF16_UNITS)) throw invalidTurn();
  return value;
}
function turnResult(value) {
  if (!value || !isUUID(value.turnId) || !isUUID(value.userMessageId) ||
    !['queued', 'running', 'awaiting_selection', 'completed', 'failed', 'cancelled'].includes(value.status) ||
    typeof value.degraded !== 'boolean') throw invalidTurn();
  if (value.status === 'completed' && (!isUUID(value.assistantMessageId) ||
    typeof value.text !== 'string' || !value.text.trim() || value.text.length > MAX_REPLY_UTF16_UNITS)) throw invalidTurn();
  return value;
}

export const conversationApi = {
  async readFeedback(id, signal) {
    return feedbackResult(await engagementRequest(`/api/v1/messages/${validateMessageId(id)}/feedback`, { signal }), id);
  },
  async feedback(id, next, signal) {
    const body = next.value === null ? undefined : { value: next.value === 'up' ? 'like' : 'dislike', reason: next.reasons[0] ?? null };
    return feedbackResult(await engagementRequest(`/api/v1/messages/${validateMessageId(id)}/feedback`, {
      method: body ? 'PUT' : 'DELETE', body, signal,
    }), id);
  },
  async comparison(id, clientTurnId, signal) {
    return comparisonResult(await engagementRequest(`/api/v1/turns/${validateTurnId(clientTurnId)}/comparison`, { signal }));
  },
  async selectComparison(id, clientTurnId, optionId, signal) {
    return comparisonResult(await engagementRequest(`/api/v1/turns/${validateTurnId(clientTurnId)}/comparison`, {
      method: 'PUT', body: { optionId: validateMessageId(optionId) }, signal,
    }));
  },
  async onboardingGreeting(signal) {
    const value = await request('/api/v1/me/onboarding-greeting', { method: 'POST', signal });
    if (typeof value?.text !== 'string' || !value.text.trim() || [...value.text].length > 1000) {
      throw new Error('Invalid onboarding greeting');
    }
    return value.text;
  },
  async bookmarks(signal) { return savedItems(await request('/api/v1/me/bookmarks', {signal})); },
  async saveBookmark(id, signal) { return request(`/api/v1/messages/${validateMessageId(id)}/bookmark`, { method: 'PUT', signal }); },
  async removeBookmark(id, signal) { return request(`/api/v1/messages/${validateMessageId(id)}/bookmark`, { method: 'DELETE', signal }); },
  async list(signal) { return items(await request('/api/v1/conversations', { signal }), 'conversation'); },
  async create(signal) {
    const value = await request('/api/v1/conversations', { method: 'POST', signal });
    if (!value || typeof value.id !== 'string' || !UUID.test(value.id) ||
      typeof value.title !== 'string' || !value.title.trim() || [...value.title].length > 60 ||
      typeof value.createdAt !== 'string' || typeof value.updatedAt !== 'string') throw new Error('Invalid created conversation');
    return value;
  },
  async messages(id, signal) {
    const messages = items(await request(route(id, '/messages'), { signal }), 'message');
    for (const message of messages) {
      if (message.role === 'assistant' && message.feedback) feedbackResult(message.feedback, message.id);
      if (message.clientTurnId !== undefined && (!isUUID(message.clientTurnId) ||
        !['queued', 'running', 'awaiting_selection', 'completed', 'failed', 'cancelled'].includes(message.turnStatus))) throw invalidTurn();
    }
    return messages;
  },
  async turn(id, clientTurnId, message, signal, onDelta = () => {}, letterId = null) {
    validateTurnId(clientTurnId); // route() also validates conversation ID
    let textLength = 0;
    return requestSSE(route(id, '/turns/stream'), {
      body: { clientTurnId, message, ...(letterId ? { letterId: validateTurnId(letterId) } : {}) }, signal,
      onEvent(name, value) {
        if (name === 'delta') {
          if (typeof value?.text !== 'string' || (textLength += value.text.length) > MAX_REPLY_UTF16_UNITS) throw invalidTurn();
          if (value.text) onDelta(value.text);
          return undefined;
        }
        if (name === 'done') return turnResult(value);
        if (name === 'comparison_ready') {
          if (!isUUID(value?.turnId) || !isUUID(value.userMessageId) || value.status !== 'awaiting_selection' ||
            value.comparison?.status !== 'pending') throw invalidTurn();
          return { ...value, comparison: comparisonResult({ ...value.comparison, turnId: value.turnId }) };
        }
        if (name === 'error') {
          const code = typeof value?.code === 'string' && /^[A-Z][A-Z0-9_]{0,63}$/.test(value.code)
            ? value.code : 'AI_UNAVAILABLE';
          throw new ApiError(503, code);
        }
        throw invalidTurn();
      },
    });
  },
  async turnStatus(id, clientTurnId, signal) {
    return turnResult(await request(route(id, `/turns/${validateTurnId(clientTurnId)}`), { signal }));
  },
  async retryTurn(id, clientTurnId, signal) {
    return turnResult(await request(route(id, `/turns/${validateTurnId(clientTurnId)}/retry`), { method: 'POST', signal }));
  },
  async recoverTurn(signal) {
    return request('/api/v1/me/ai/recover', { method: 'POST', signal });
  },
  async rename(id, title, signal) {
    if (typeof title !== 'string' || !title.trim() || [...title.trim()].length > 60) throw new Error('Invalid conversation title');
    const value = await request(route(id), {method: 'PATCH', body: {title: title.trim()}, signal});
    if (!value || value.id !== id || typeof value.title !== 'string' ||
      typeof value.createdAt !== 'string' || typeof value.updatedAt !== 'string') throw new Error('Invalid renamed conversation');
    return value;
  },
  async remove(id, signal) { return request(route(id), { method: 'DELETE', signal }); },
};
