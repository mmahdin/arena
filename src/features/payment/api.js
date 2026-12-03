import { browserAuthContext } from '../../core/api/browserAuthState';
import { ApiError, request } from '../../core/api/http';

const path = '/api/v1/me/payments';

export const paymentApi = {
  async list(signal) {
    const owner = browserAuthContext().principalId;
    const result = await request(path, { signal });
    if (typeof result?.ownerId !== 'string' || !Array.isArray(result.items)) {
      throw new ApiError(0, 'INVALID_RESPONSE');
    }
    if (result.ownerId !== owner || browserAuthContext().principalId !== owner) {
      throw new ApiError(409, 'PAYMENT_SESSION_CHANGED');
    }
    return result;
  },
  start: (clientCheckoutId, offerVersion, previousCheckoutId, planId, signal) => request(path, {
    method: 'POST', body: { clientCheckoutId, offerVersion, previousCheckoutId, planId }, signal,
  }),
  check: (id, signal) => request(`${path}/${id}/check`, { method: 'POST', signal }),
  claim: (planId, revision, signal) => request(`/api/v1/me/plans/${planId}/claim`, { method: 'POST', body: { revision }, signal }),
};

export function zarinPalCheckoutUrl(value, sandbox) {
  const url = new URL(value);
  const origin = sandbox ? 'https://sandbox.zarinpal.com' : 'https://payment.zarinpal.com';
  const path = sandbox ? /^\/pg\/StartPay\/S[a-zA-Z0-9-]{35}$/ : /^\/pg\/StartPay\/A[a-zA-Z0-9-]{35}$/;
  if (url.origin !== origin || url.username || url.password || url.search || url.hash
    || !path.test(url.pathname)) {
    throw new Error('Invalid ZarinPal checkout URL');
  }
  return url.href;
}
