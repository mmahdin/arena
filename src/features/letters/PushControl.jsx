import React, { useEffect, useRef, useState } from 'react';
import { browserAuthContext } from '../../core/api/browserAuthState.js';
import { applicationKey, endpointDigest, pushApi, pushSupported, readyLetterWorker, samePushSession, subscriptionMatchesKey, pushSettingState } from './push.js';
import LetterSetting from './LetterSetting';
import { BottomSheet, PrimaryButton } from '../../components/UI';

export default function PushControl({ owner, consent, presentation = 'settings', onDismiss }) {
  const [snapshot, setSnapshot] = useState(null);
  const [phase, setPhase] = useState('loading');
  const [notice, setNotice] = useState('');
  const [refresh, setRefresh] = useState(0);
  const current = useRef(null);
  const busy = useRef(false);
  const supported = pushSupported();

  useEffect(() => {
    if (!supported || !owner) return;
    const controller = new AbortController();
    const auth = browserAuthContext();
    if (auth.principalId !== owner) return;
    current.current = controller;
    const valid = () => !controller.signal.aborted && samePushSession(auth);
    let readVersion = 0;
    async function read() {
      if (!valid()) return;
      const version = ++readVersion;
      const latest = () => valid() && version === readVersion;
      setPhase('loading');
      setSnapshot(null);
      try {
        const status = await pushApi.status(controller.signal);
        if (!latest()) return;
        let reg = null, sub = null, matches = false;
        // Prepare the worker before a user gesture, but do not ask permission
        // or subscribe until the user expressly enables notifications.
        if (status.available && (consent === true || status.registered)) {
          reg = await readyLetterWorker(controller.signal);
          sub = await reg.pushManager.getSubscription();
          matches = Boolean(status.registered && sub && subscriptionMatchesKey(sub, status.publicKey)
            && await endpointDigest(sub.endpoint) === status.endpointDigest);
        }
        if (latest()) { setSnapshot({ status, reg, sub, matches, permission: Notification.permission, auth }); setPhase('ready'); }
      } catch {
        if (latest()) setPhase('error');
      }
    }
    void read();
    const visible = () => { if (document.visibilityState === 'visible' && !busy.current) void read(); };
    document.addEventListener('visibilitychange', visible);
    return () => { controller.abort(); document.removeEventListener('visibilitychange', visible); };
  }, [supported, owner, consent, refresh]);

  const action = async mode => {
    const active = snapshot;
    const controller = current.current;
    const valid = () => controller && !controller.signal.aborted && samePushSession(active?.auth);
    if (!active || !valid() || busy.current) return;
    busy.current = true;
    setPhase('saving'); setNotice('');
    try {
      if (mode === 'disable') {
        await pushApi.remove(controller.signal); // server revocation first
        if (!valid()) return;
        if (active.sub) await active.sub.unsubscribe().catch(() => false);
        setNotice('اعلان این دستگاه خاموش شد.');
      } else if (mode === 'reset') {
        // Explicit reset on a stale/rotated browser key; never replace the active
        // subscription of another account in the database.
        if (active.status.registered) await pushApi.remove(controller.signal);
        if (!valid()) return;
        if (active.sub && !(await active.sub.unsubscribe())) throw new Error('Subscription reset failed');
        setNotice('برای اتصال دوباره، اعلان‌ها رو فعال کن.');
      } else {
        if (consent !== true || !active.reg || !active.status.available) return;
        // subscribe() is invoked directly in the click handler, before any await,
        // so Safari and Firefox retain the user's activation.
        const sub = (Notification.permission === 'granted' && active.sub) || await active.reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: applicationKey(active.status.publicKey) });
        if (!valid()) return;
        if (Notification.permission !== 'granted') throw new Error('Permission not granted');
        await pushApi.register(sub.endpoint, active.status.publicKey, controller.signal);
        if (valid()) {
          setNotice('اعلان نامه‌ها فعال شد.');
          if (presentation === 'intro') onDismiss?.();
        }
      }
    } catch (error) {
      if (valid() && presentation === 'intro' && (Notification.permission === 'denied' || error?.name === 'NotAllowedError')) { onDismiss?.(); return; }
      if (valid()) setNotice(error?.code === 'PUSH_SUBSCRIPTION_CONFLICT'
        ? 'این مرورگر قبلاً متصل بوده یا اجازهٔ دریافت نامه‌ها فعال نیست. در صورت نیاز اتصال رو بازنشانی کن.'
        : 'تنظیم اعلان انجام نشد. دوباره تلاش کن.');
    } finally {
      busy.current = false;
      if (valid()) setRefresh(value => value + 1);
    }
  };

  const view = pushSettingState({ supported, consent, phase, snapshot });
  if (presentation === 'intro') {
    // A soft offer may open automatically, but subscribe() above runs only
    // from the explicit enable click. Never re-enrol an existing registration.
    if (!snapshot || !snapshot.status.available || snapshot.status.registered
      || consent !== true || snapshot.permission === 'denied' || (view.reset && view.disabled)) return null;
    return <BottomSheet open onClose={onDismiss} title="از نامهٔ تازه باخبرت کنیم؟" className="letter-push-intro">
      <p>وقتی نامه‌ای از تیا رسید، بهت خبر می‌دیم.</p>
      <p className="letter-push-intro-help">با زدن دکمه، اجازهٔ مرورگر رو هم تأیید کن. هر وقت بخوای از تنظیمات نامه‌ها خاموشش می‌کنی.</p>
      <PrimaryButton disabled={view.disabled} onClick={() => action('enable')}>{phase === 'saving' ? 'در حال فعال‌سازی…' : 'فعال‌کردن اعلان‌ها'}</PrimaryButton>
      {notice && <p role="alert">{notice} از تنظیمات نامه‌ها هم می‌تونی دوباره اقدام کنی.</p>}
      <button type="button" className="letter-push-intro-later" onClick={onDismiss}>فعلاً نه</button>
    </BottomSheet>;
  }
  return <LetterSetting
    title="اعلان نامه‌های جدید"
    description={view.description}
    descriptionRole={phase === 'error' ? 'alert' : undefined}
    checked={view.checked}
    disabled={view.disabled}
    busy={supported && (phase === 'loading' || phase === 'saving')}
    onChange={checked => action(checked ? 'enable' : 'disable')}
  >
    {view.retry && <button type="button" className="letter-setting-link" onClick={() => setRefresh(value => value + 1)}>تلاش دوباره</button>}
    {view.reset && <button type="button" className="letter-setting-link" onClick={() => action('reset')}>بازنشانی اتصال مرورگر</button>}
    {notice && <p role="status">{notice}</p>}
  </LetterSetting>;
}
