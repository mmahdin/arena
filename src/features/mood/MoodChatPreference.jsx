import { useEffect, useRef, useState } from 'react';
import { Info } from 'lucide-react';
import { isUnauthorized } from '../../core/api/http';
import { userProfileApi } from '../profile/api';

export default function MoodChatPreference({ onUnauthorized }) {
  const [enabled, setEnabled] = useState(null);
  const [phase, setPhase] = useState('loading');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [showHelp, setShowHelp] = useState(false);
  const request = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    request.current = controller;
    userProfileApi.moodInChat(controller.signal).then(value => {
      if (controller.signal.aborted) return;
      setEnabled(value);
      setPhase('ready');
    }).catch(err => {
      if (controller.signal.aborted) return;
      if (isUnauthorized(err)) void onUnauthorized();
      setError('وضعیت این گزینه بارگذاری نشد.');
      setPhase('error');
    });
    return () => controller.abort();
  }, [attempt, onUnauthorized]);

  const toggle = async () => {
    if (phase !== 'ready') return;
    const { signal } = request.current;
    setPhase('saving');
    try {
      const saved = await userProfileApi.saveMoodInChat(!enabled, signal);
      if (signal.aborted) return;
      setEnabled(saved);
      setPhase('ready');
    } catch (err) {
      if (signal.aborted) return;
      if (isUnauthorized(err)) void onUnauthorized();
      setError('نتونستیم ذخیره شدن تغییر رو تأیید کنیم.');
      setPhase('error');
    }
  };

  const reload = () => {
    setError('');
    setPhase('loading');
    setAttempt(value => value + 1);
  };

  return (
    <section className="settings-section" aria-labelledby="settings-preferences-title">
      <h2 id="settings-preferences-title">ترجیحات</h2>
      <div className="settings-mood-row">
        <div className="settings-mood-label">
          <span id="settings-mood-title">توجه به حالِ ثبت‌شده در چت</span>
          <button type="button" className="settings-mood-info" aria-label="دربارهٔ حال ثبت‌شده"
            aria-expanded={showHelp} aria-controls="settings-mood-help" onClick={() => setShowHelp(open => !open)}>
            <Info size={17} strokeWidth={1.7} aria-hidden="true" />
          </button>
        </div>
        {(phase === 'ready' || phase === 'saving') && (
          <button type="button" className="settings-mood-switch" role="switch"
            aria-checked={enabled} aria-disabled={phase === 'saving'}
            aria-labelledby="settings-mood-title" onClick={toggle}>
            <span aria-hidden="true" />
          </button>
        )}
      </div>
      <p className="settings-mood-help" id="settings-mood-help" hidden={!showHelp}>
        منظور همون حالیه که با جوانهٔ صفحهٔ اصلی ثبت می‌کنی. وقتی این گزینه روشنه، تیا می‌تونه موقع جواب دادن، حالی رو که توی یک روز گذشته ثبت کردی در نظر بگیره.
      </p>
      <p className={error ? 'settings-error' : 'settings-feedback'} role="status">
        {error || (phase === 'loading' && 'در حال بارگذاری…') || (phase === 'saving' && 'در حال ذخیره…') || ''}
      </p>
      {phase === 'error' && <button className="settings-mood-retry" type="button" onClick={reload}>دوباره بررسی کن</button>}
    </section>
  );
}
