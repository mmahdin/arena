/**
 * Device-local memory of the Home tour (راهنمای تیا). One tiny record per
 * account: only a timestamp, never answers, mood levels or letter content.
 *
 * - Keyed by the verified `/me` user id, so accounts sharing a browser never
 *   see or hide each other's tour.
 * - "Seen" is recorded the moment the tour is first shown (not when it ends),
 *   so a refresh, a crash or leaving mid-tour can never restart it by itself.
 *   Replaying is always an explicit menu action.
 * - If storage cannot remember (blocked / full / private mode) the tour is not
 *   started automatically: a tour that cannot be remembered would repeat.
 */
export const HOME_TOUR_PREFIX = 'hamrah:home-tour:v1:';
const MAX_OWNER_LENGTH = 120;

const keyFor = (userId) => `${HOME_TOUR_PREFIX}${encodeURIComponent(userId)}`;
const validOwner = (userId) => typeof userId === 'string' && userId.length > 0 && userId.length <= MAX_OWNER_LENGTH;
const defaultStorage = () => {
  try { return globalThis.localStorage ?? null; } catch { return null; }
};

/** True when this browser can persist the flag (write + remove probe). */
export function canRememberHomeTour(storage = defaultStorage()) {
  if (!storage) return false;
  const probe = `${HOME_TOUR_PREFIX}probe`;
  try {
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return true;
  } catch { return false; }
}

/** Unknown owner, unreadable storage or any stored record all count as "seen". */
export function hasSeenHomeTour(userId, storage = defaultStorage()) {
  if (!validOwner(userId) || !storage) return true;
  try { return storage.getItem(keyFor(userId)) !== null; } catch { return true; }
}

export function shouldAutoStartHomeTour(userId, storage = defaultStorage()) {
  return validOwner(userId) && Boolean(storage) && canRememberHomeTour(storage) && !hasSeenHomeTour(userId, storage);
}

/** Returns whether the record was persisted. Safe to call repeatedly. */
export function markHomeTourSeen(userId, storage = defaultStorage(), now = new Date()) {
  if (!validOwner(userId) || !storage) return false;
  try {
    if (storage.getItem(keyFor(userId)) !== null) return true;
    storage.setItem(keyFor(userId), JSON.stringify({ version: 1, seenAt: now.toISOString() }));
    return true;
  } catch { return false; }
}

/** Used when an account is permanently deleted. */
export function clearHomeTour(userId, storage = defaultStorage()) {
  if (!validOwner(userId) || !storage) return;
  try { storage.removeItem(keyFor(userId)); } catch { /* unavailable storage */ }
}
