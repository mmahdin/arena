/** Test-only verified BFF session, never imported by production source. */
import { enableUserBffMode, rememberUserBffSession } from '../src/core/api/browserAuthState.js';

export const TEST_USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const TEST_USER_ID_2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
export const fakeSession = (principalId = TEST_USER_ID) => ({
  authenticated: true, principalType: 'user', principalId,
  csrfToken: 'unit-test-only-csrf-token', expiresAt: '2030-01-01T00:00:00Z',
});
export function activateTestBffSession(principalId = TEST_USER_ID) {
  enableUserBffMode();
  rememberUserBffSession(fakeSession(principalId));
}
