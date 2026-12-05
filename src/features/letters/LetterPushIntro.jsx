import { useEffect, useState } from 'react';
import PushControl from './PushControl';
import { pushSupported } from './push';

// Device-wide UI dismissal only: no user identifier, token or subscription is
// retained here. The server/browser remain authoritative for notification state.
export const PUSH_INTRO_KEY = 'theia-letter-push-intro-v1';
let dismissedInDocument = false;
export default function LetterPushIntro({ owner, consent }) {
  const [dismissed, setDismissed] = useState(() => {
    try { return dismissedInDocument || localStorage.getItem(PUSH_INTRO_KEY) === 'dismissed'; }
    catch { return dismissedInDocument; }
  });
  useEffect(() => {
    const onStorage = event => {
      if (event.key === PUSH_INTRO_KEY && event.newValue === 'dismissed') setDismissed(true);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  const dismiss = () => {
    dismissedInDocument = true;
    try { localStorage.setItem(PUSH_INTRO_KEY, 'dismissed'); } catch { /* Still dismiss for this document. */ }
    setDismissed(true);
  };
  if (dismissed || !owner || consent !== true || !pushSupported() || Notification.permission === 'denied') return null;
  return <PushControl key={owner} owner={owner} consent={consent} presentation="intro" onDismiss={dismiss} />;
}
