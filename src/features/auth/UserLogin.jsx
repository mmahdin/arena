import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import Sprout from '../../components/illustrations/Sprout';
import ThemeSwitch from '../../components/ThemeSwitch';
import { PrimaryButton, StatusBar } from '../../components/UI';
import GoogleButton from './GoogleButton';

/**
 * Tia only initiates browser login; Keycloak owns SMS verification, Google brokering and account creation.
 *
 * The first screen uses the Welcome layout and explains data use before either handoff.
 */
export default function UserLogin({ session, login, retry, theme, onThemeChange, methods = ['sms'] }) {
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const loading = ['loading', 'logging-out'].includes(session.phase);
  const unavailable = ['error', 'unavailable'].includes(session.phase);
  const googleAvailable = methods.includes('google');
  return (
    <section className="app-screen theme-light onboarding-story-screen user-login-screen" aria-busy={loading}>
      <StatusBar />
      {onThemeChange && <ThemeSwitch theme={theme} onThemeChange={onThemeChange} />}
      <header className="page-header">
        <h1>به تیا خوش اومدی!</h1>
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
          <>
            <section className="user-login-privacy" aria-label="حریم خصوصی">
              <p id="user-login-privacy-summary">
                با ورود پیامکی، شماره‌ات برای فرستادن کد تأیید استفاده می‌شه.
                {googleAvailable && ' با ورود گوگل، تیا ایمیل و اطلاعات پایهٔ حساب گوگل رو برای ورود دریافت می‌کنه و شمارهٔ موبایل لازم نیست.'}
                {' برای شخصی‌سازی و پاسخ‌گویی، بخش‌هایی از گفت‌وگو و جواب‌هایی که خودت وارد می‌کنی به سرویس‌های هوش مصنوعی فرستاده می‌شن.'}
              </p>
              <a href="/privacy.html">سیاست حریم خصوصی تیا</a>
              <label className="user-login-privacy-choice">
                <input type="checkbox" checked={privacyAccepted} disabled={loading}
                  aria-describedby="user-login-privacy-summary"
                  onChange={(event) => setPrivacyAccepted(event.target.checked)} />
                <span>با استفاده از داده‌هام برای ورود و ارائهٔ خدمات، طبق سیاست حریم خصوصی تیا، موافقم.</span>
              </label>
            </section>
            <div className="auth-login-action">
              {googleAvailable && <>
                <GoogleButton onClick={() => login('google')} disabled={loading || !privacyAccepted} />
                <span className="auth-method-divider" aria-hidden="true">یا</span>
              </>}
              <PrimaryButton type="button" onClick={() => login('sms')} disabled={loading || !privacyAccepted}>ادامه با شماره موبایل</PrimaryButton>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
