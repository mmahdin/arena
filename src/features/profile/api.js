import { request } from '../../core/api/http.js';
import { PROFILE_STYLES } from './preferences.js';

async function moodInChatPreference(options) {
  const result = await request('/api/v1/me/privacy-preferences', options);
  if (typeof result?.moodInChatEnabled !== 'boolean') throw new Error('Invalid mood privacy preference');
  return result.moodInChatEnabled;
}

/** Profile and onboarding endpoints are independent of how the user signed in. */
export const userProfileApi = {
  erase(signal) { return request('/api/v1/me', { method: 'DELETE', signal }); },
  moodInChat(signal) {
    return moodInChatPreference({ signal });
  },
  saveMoodInChat(moodInChatEnabled, signal) {
    return moodInChatPreference({ method: 'PUT', body: { moodInChatEnabled }, signal });
  },
  async me(signal) {
    const result = await request('/api/v1/me', { signal });
    if (!result || typeof result.userId !== 'string' || typeof result.displayName !== 'string' ||
        !PROFILE_STYLES.includes(result.conversationStyle) ||
        !Object.hasOwn(result, 'onboardingCompletedAt')) {
      throw new Error('Invalid profile response');
    }
    return result;
  },
  async saveOnboardingName(displayName, signal) {
    const result = await request('/api/v1/me/onboarding-name', {
      method: 'PATCH', body: { displayName }, signal,
    });
    if (!result || typeof result.userId !== 'string' || result.displayName !== displayName ||
        result.onboardingCompletedAt !== null) {
      throw new Error('Invalid onboarding name response');
    }
    return result;
  },
  async profile(displayName, conversationStyle, signal, onboardingAnswers) {
    const result = await request('/api/v1/me/profile', {
      method: 'PATCH', body: { displayName, conversationStyle,
        ...(onboardingAnswers === undefined ? {} : { onboardingAnswers }) }, signal,
    });
    if (!result || typeof result.userId !== 'string' || typeof result.displayName !== 'string' ||
        !PROFILE_STYLES.includes(result.conversationStyle) ||
        !result.onboardingCompletedAt) throw new Error('Invalid updated profile response');
    return result;
  },
};
