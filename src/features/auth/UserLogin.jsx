import React from 'react';
import { RefreshCw } from 'lucide-react';
import { TheiaLightMark, TheiaMark } from '../../components/TheiaBrand';
import { PageHeader, PrimaryButton, StatusBar } from '../../components/UI';

/** Tia only initiates browser login; Keycloak owns mobile number and SMS OTP. */
export default function UserLogin({ session, login, retry }) {
  const loading = ['loading', 'logging-out'].includes(session.phase);
  const unavailable = ['error', 'unavailable'].includes(session.phase);
  return (
    <section className="app-screen theme-light user-login-screen" aria-busy={loading}>
      <StatusBar />
      <PageHeader title="به تیا خوش اومدی!" />
      <div className="user-login-art">
        <TheiaLightMark size={144} stage="spark" luminous />
      </div>
      <div className="user-login-panel">
        <div className="user-login-heading"><TheiaMark size={21} /><strong>ورود به حساب</strong></div>
        {loading && <p role="status">{session.phase === 'logging-out' ? 'در حال خروج…' : 'در حال بررسی حساب…'}</p>}
        {unavailable && <div className="user-login-error" role="alert">
          <p>{session.error?.action === 'logout'
            ? 'خروج کامل نشد. ارتباط رو بررسی کن و دوباره تلاش کن.'
            : 'الان نمی‌تونیم به حساب وصل بشیم. دوباره تلاش کن.'}</p>
          <button className="user-login-retry" type="button" onClick={retry}>
            <RefreshCw size={18} aria-hidden="true" />تلاش دوباره
          </button>
        </div>}
        {!unavailable && <div className="auth-login-action">
          <PrimaryButton type="button" onClick={login} disabled={loading}>ادامه با شماره موبایل</PrimaryButton>
        </div>}
      </div>
    </section>
  );
}
