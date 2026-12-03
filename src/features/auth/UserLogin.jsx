import React from 'react';
import { RefreshCw } from 'lucide-react';
import Sprout from '../../components/illustrations/Sprout';
import ThemeSwitch from '../../components/ThemeSwitch';
import { PrimaryButton, StatusBar } from '../../components/UI';
import GoogleButton from './GoogleButton';

/**
 * Tia only initiates browser login; Keycloak owns SMS verification, Google brokering and account creation.
 *
 * Visually this is the opening frame of onboarding: same header line, the same
 * resting seed in the same place and the same bottom action as the Welcome
 * step, so signing in flows straight into «به «تیا» خوش اومدی :)».
 */
export default function UserLogin({ session, login, retry, theme, onThemeChange, methods = ['sms'] }) {
  const loading = ['loading', 'logging-out'].includes(session.phase);
  const unavailable = ['error', 'unavailable'].includes(session.phase);
  return (
    <section className="app-screen theme-light onboarding-story-screen user-login-screen" aria-busy={loading}>
      <StatusBar />
      {onThemeChange && <ThemeSwitch theme={theme} onThemeChange={onThemeChange} />}
      {/* Just the greeting. The empty line keeps the Welcome description's
          height, so the seed stays exactly in place when sign-in hands over. */}
      <header className="page-header">
        <h1>به تیا خوش اومدی!</h1>
        <p className="user-login-header-space" aria-hidden="true" />
      </header>
      <div className="onboarding-story-art">
        <Sprout stage="seed" interactive label="دانه‌ای درخشان که روی سنگی آرام گرفته و آمادهٔ جوانه زدنه" />
      </div>
      <div className="user-login-actions">
        {loading && (
          <p className="user-login-status" role="status">
            {session.phase === 'logging-out' ? 'در حال خروج…' : 'در حال بررسی حساب…'}
          </p>
        )}
        {unavailable && (
          <div className="user-login-error" role="alert">
            <p>{session.error?.action === 'logout'
              ? 'خروج کامل نشد. ارتباط رو بررسی کن و دوباره تلاش کن.'
              : 'الان نمی‌تونیم به حساب وصل بشیم. دوباره تلاش کن.'}</p>
            <button className="user-login-retry" type="button" onClick={retry}>
              <RefreshCw size={16} aria-hidden="true" />تلاش دوباره
            </button>
          </div>
        )}
        {!unavailable && (
          <div className="auth-login-action">
            {methods.includes('google') && <>
              <GoogleButton onClick={() => login('google')} disabled={loading} />
              <span className="auth-method-divider" aria-hidden="true">یا</span>
            </>}
            <PrimaryButton type="button" onClick={() => login('sms')} disabled={loading}>ادامه با شماره موبایل</PrimaryButton>
          </div>
        )}
      </div>
    </section>
  );
}
