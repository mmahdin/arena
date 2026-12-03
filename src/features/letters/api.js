import { request } from '../../core/api/http.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const idPath = id => {
  if (typeof id !== 'string' || !UUID.test(id)) throw new Error('Invalid letter id');
  return `/api/v1/me/letters/${id}`;
};
const controlsPath = '/api/v1/me/ai/controls';
const consentKey = 'personalized_letters';
function consentValue(value) {
  if (!value || !value.consent || !Array.isArray(value.allowedConsentKeys) || !value.allowedConsentKeys.includes(consentKey)) throw new Error('Invalid letter controls response');
  return value.consent[consentKey] === true;
}

/** Owner identity comes only from the HttpOnly backend session cookie. */
export const letterApi = {
  async list({ signal, cursor } = {}) {
    if (cursor != null && (typeof cursor !== 'string' || !UUID.test(cursor))) throw new Error('Invalid cursor');
    const value = await request(`/api/v1/me/letters${cursor ? `?cursor=${cursor}` : ''}`, { signal });
    if (!value || !Array.isArray(value.items) || !Number.isSafeInteger(value.unreadCount) || value.unreadCount < 0 || (value.nextCursor != null && (typeof value.nextCursor !== 'string' || !UUID.test(value.nextCursor)))) throw new Error('Invalid letters list response');
    return value;
  },
  async consent({ signal } = {}) { return consentValue(await request(controlsPath, { signal })); },
  async setConsent(granted, { signal, operationId } = {}) {
    if (typeof granted !== 'boolean' || !UUID.test(operationId)) throw new Error('Invalid letter consent command');
    return consentValue(await request(controlsPath, { method: 'PATCH', body: { operationId, consent: { [consentKey]: granted } }, signal }));
  },
  async markRead(id, { signal } = {}) { return request(`${idPath(id)}/read`, { method: 'PUT', signal }); },
  async feedback(id, feedback, { signal } = {}) {
    if (!['helpful', 'not_helpful', 'incorrect_insight'].includes(feedback)) throw new Error('Invalid feedback');
    return request(`${idPath(id)}/feedback`, { method: 'PUT', body: { feedback }, signal });
  },
  async remove(id, { signal } = {}) { return request(idPath(id), { method: 'DELETE', signal }); },
};
