import { request } from '../../core/api/http.js';
import { normalizeCheckIn } from './model.js';

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const datePath = (date) => {
  if (typeof date !== 'string' || !DATE_KEY.test(date)) throw new Error('Invalid check-in date');
  return `/api/v1/me/mood-checkins/${date}`;
};

/** Owner identity comes only from the HttpOnly backend session cookie. */
export const moodApi = {
  async list({ signal } = {}) {
    const value = await request('/api/v1/me/mood-checkins', { signal });
    if (!value || !Array.isArray(value.items)) throw new Error('Invalid mood check-in list response');
    return value.items.map(normalizeCheckIn);
  },
  async record(date, level, { signal, clientCheckInId } = {}) {
    return normalizeCheckIn(await request(datePath(date), { method: 'PUT', body: { level, clientCheckInId }, signal }));
  },
  async clear(date, { signal } = {}) {
    return request(datePath(date), { method: 'DELETE', signal });
  },
};
