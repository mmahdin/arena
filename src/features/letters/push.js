import { request } from '../../core/api/http.js';
import { browserAuthContext } from '../../core/api/browserAuthState.js';

const path = '/api/v1/me/letter-push';
export const pushApi = {
  async status(signal) {
    const value = await request(path, { signal });
    if (typeof value?.available !== 'boolean' || typeof value?.registered !== 'boolean'
      || (value.available && !/^[A-Za-z0-9_-]{87}$/.test(value.publicKey || ''))
      || (value.registered && !/^[a-f0-9]{64}$/.test(value.endpointDigest || ''))) throw new Error('Invalid push status');
    return value;
  },
  register(endpoint, publicKey, signal) { return request(path, { method: 'PUT', body: { endpoint, publicKey }, signal }); },
  remove(signal) { return request(path, { method: 'DELETE', signal }); },
};

export function pushSupported(env = globalThis) {
  return Boolean(env.isSecureContext && env.navigator?.serviceWorker && env.PushManager && env.Notification && env.crypto?.subtle);
}
export function applicationKey(key) {
  if (!/^[A-Za-z0-9_-]{87}$/.test(key)) throw new Error('Invalid VAPID key');
  const decoded = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/') + '='), ch => ch.charCodeAt(0));
  if (decoded.length !== 65 || decoded[0] !== 4) throw new Error('Invalid VAPID key');
  return decoded;
}
export function subscriptionMatchesKey(subscription, publicKey) {
  const bytes = subscription?.options?.applicationServerKey;
  if (!bytes) return false;
  const have = new Uint8Array(bytes), want = applicationKey(publicKey);
  return have.length === want.length && have.every((v, i) => v === want[i]);
}
export async function endpointDigest(endpoint, subtle = globalThis.crypto.subtle) {
  const bytes = await subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return [...new Uint8Array(bytes)].map(v => v.toString(16).padStart(2, '0')).join('');
}

// Abort stale requests on identity/session change. Never register for the new
// account using a permission result requested by the previous account.
export function samePushSession(snapshot, current = browserAuthContext()) {
  return Boolean(snapshot?.principalId && current.principalId === snapshot.principalId && current.csrfToken === snapshot.csrfToken);
}
export async function readyLetterWorker(signal) {
  const existing = await navigator.serviceWorker.getRegistration('/');
  if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
  const script = new URL('/letter-push-sw.js', window.location.origin).href;
  // Refuse to replace an unrelated existing root service worker.
  if (existing && [existing.active, existing.waiting, existing.installing].some(worker => worker && worker.scriptURL !== script)) {
    throw new Error('Existing service worker requires integration');
  }
  const reg = existing || await navigator.serviceWorker.register('/letter-push-sw.js', { scope: '/', updateViaCache: 'none' });
  if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
  if (reg.active?.scriptURL === script) return reg;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => done(null, new Error('Service worker activation timeout')), 15000);
    function done(value, error) {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
      if (error) reject(error); else resolve(value);
    }
    function abort() { done(null, new DOMException('Aborted', 'AbortError')); }
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) { abort(); return; }
    navigator.serviceWorker.ready.then(ready => {
      if (ready.active?.scriptURL !== script) done(null, new Error('Unexpected service worker'));
      else done(ready, null);
    }, error => done(null, error));
  });
}

// Reflect the registered preference, not a promise of delivery: a registered
// device can always be disconnected, even after consent/permission changes.
// The accompanying description explains paused or broken connections.
export function pushSettingState({ supported, consent, phase, snapshot }) {
  const status = snapshot?.status;
  const checked = Boolean(status?.registered);
  const busy = phase === 'loading' || phase === 'saving';
  const staleKey = Boolean(snapshot?.sub && status?.publicKey && !subscriptionMatchesKey(snapshot.sub, status.publicKey));
  const canEnable = Boolean(status?.available && consent === true && snapshot?.reg && snapshot.permission !== 'denied' && !staleKey);
  const disabled = !supported || phase !== 'ready' || (!checked && !canEnable);
  let description;
  if (!supported) description = 'این مرورگر از اعلان پشتیبانی نمی‌کنه. در آیفون، تیا رو به صفحهٔ اصلی اضافه کن.';
  else if (phase === 'loading') description = 'در حال بررسی وضعیت اعلان‌ها…';
  else if (phase === 'saving') description = 'در حال ذخیره تنظیمات…';
  else if (phase === 'error') description = 'وضعیت اعلان‌ها مشخص نشد.';
  else if (!status?.available) description = 'اعلان‌ها فعلاً در دسترس نیستند.';
  else if (consent !== true) description = 'برای دریافت اعلان، اول دریافت نامه‌های شخصی رو فعال کن.';
  else if (snapshot.permission === 'denied') description = 'اجازهٔ اعلان در تنظیمات مرورگر خاموشه.';
  else if (checked && snapshot.matches && snapshot.permission === 'granted') description = 'روی این دستگاه فعاله.';
  else if (checked) description = 'برای اتصال دوباره، اعلان رو خاموش و دوباره روشن کن.';
  else if (staleKey) description = 'برای فعال‌سازی، اتصال قبلی رو بازنشانی کن.';
  else description = 'با رسیدن نامهٔ جدید، روی این دستگاه بهت خبر می‌دیم.';
  return {
    checked, disabled, description,
    retry: supported && phase === 'error',
    reset: Boolean(supported && !busy && phase === 'ready' && status?.available && !checked && snapshot?.sub
      && (!staleKey || (consent === true && snapshot.permission !== 'denied'))),
  };
}
