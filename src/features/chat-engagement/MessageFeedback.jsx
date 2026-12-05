import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { FEEDBACK_COPY as C } from './copy';
import { haptic, prefersReducedMotion } from './motion';
import { ThumbDownIcon, ThumbUpIcon } from './icons';
import './engagement-tokens.css';
import './message-feedback.css';

const CUE_MS = { full: 5200, soft: 1900 };
const NOTE_MS = { hint: 4600, thanks: 2200, removed: 1900 };
const REASONS_IDLE_MS = 9000;
const BURST = [0, 1, 2, 3, 4, 5];

/**
 * Like / dislike for ONE finalized assistant message.
 *
 * Controlled: `value` + `reasons` come from the store, `onChange({ value, reasons })` reports intent.
 * Tapping the active thumb removes feedback. `children` render at the far end of the same row
 * (the host's quiet tools: copy, save, read aloud) so the whole row wakes and sleeps together.
 *
 * @param {any} props
 */
export default function MessageFeedback(props) {
  const { messageId, value = null, reasons = [], open = false, busy = false, cue = null, onChange, onCueConsumed, children } = props;

  const rootRef = useRef(null);
  const timers = useRef({});
  const [cueing, setCueing] = useState(null);
  const [pop, setPop] = useState('');
  const [burstKey, setBurstKey] = useState(0);
  const [note, setNote] = useState({ text: '', shown: false });
  const [reasonsOpen, setReasonsOpen] = useState(false);
  const [reasonsMounted, setReasonsMounted] = useState(false);
  const [announce, setAnnounce] = useState({ key: 0, text: '' });

  const later = useCallback((name, fn, ms) => {
    window.clearTimeout(timers.current[name]);
    timers.current[name] = window.setTimeout(fn, ms);
  }, []);
  useEffect(() => () => Object.values(timers.current).forEach((id) => window.clearTimeout(id)), []);

  const showNote = useCallback((kind) => {
    window.clearTimeout(timers.current.note);
    if (!kind) { setNote((prev) => ({ ...prev, shown: false })); return; }
    setNote({ text: C[kind], shown: true });
    timers.current.note = window.setTimeout(() => setNote((prev) => ({ ...prev, shown: false })), NOTE_MS[kind]);
  }, []);

  const say = (text) => setAnnounce((prev) => ({ key: prev.key + 1, text }));

  // Attention cue: plays once, only when the row is actually on screen, never if feedback exists.
  useEffect(() => {
    if (!cue || value) return undefined;
    const node = rootRef.current;
    if (!node) return undefined;
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      setCueing(cue);
      if (cue === 'full') showNote('hint');
      later('cue', () => setCueing(null), CUE_MS[cue]);
      onCueConsumed?.(messageId);
    };
    if (typeof IntersectionObserver === 'undefined') { start(); return undefined; }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { start(); observer.disconnect(); }
    }, { threshold: 0.9 });
    observer.observe(node);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cue, messageId]);

  // The reasons panel is a quiet follow-up: it folds itself away if ignored.
  const armReasonsTimer = useCallback(() => {
    later('reasons', () => setReasonsOpen(false), REASONS_IDLE_MS);
  }, [later]);

  const choose = (next) => {
    const target = value === next ? null : next;
    window.clearTimeout(timers.current.cue);
    setCueing(null);
    onChange?.({ value: target, reasons: target === 'down' && value === 'down' ? reasons : [] });
    if (target) {
      haptic();
      setPop(target);
      setBurstKey((key) => key + 1);
      later('pop', () => setPop(''), 800);
      say(target === 'up' ? C.announceUp : C.announceDown);
      if (target === 'up') { showNote('thanks'); setReasonsOpen(false); window.clearTimeout(timers.current.reasons); }
      else {
        showNote(null);
        setReasonsMounted(true);
        // Open one frame after mounting so the panel can unfold instead of appearing.
        requestAnimationFrame(() => requestAnimationFrame(() => setReasonsOpen(true)));
        armReasonsTimer();
        // Once the panel has unfolded, make sure the chips are not hidden under the composer.
        later('reveal', () => rootRef.current?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion(rootRef.current) ? 'auto' : 'smooth' }), 460);
      }
    } else {
      showNote('removed');
      say(C.announceRemoved);
      setReasonsOpen(false);
      window.clearTimeout(timers.current.reasons);
    }
  };

  const selectReason = (key) => {
    onChange?.({ value: 'down', reasons: [key] });
    // Move focus out before the panel becomes inert, without scrolling the chat.
    if (rootRef.current?.querySelector('.fb-reasons')?.contains(document.activeElement)) {
      rootRef.current.querySelector('.fb-btn--down')?.focus({ preventScroll: true });
    }
    window.clearTimeout(timers.current.reasons);
    window.clearTimeout(timers.current.reveal);
    setReasonsOpen(false);
    showNote('thanks');
    say(C.thanks);
  };

  const panelOpen = reasonsOpen && value === 'down';

  return (
    <div
      ref={rootRef}
      aria-busy={busy}
      className={`fb-wrap ${cueing ? 'is-cueing' : ''}`}
      data-open={open ? 'true' : 'false'}
      data-has-value={value ? 'true' : 'false'}
      data-value={value || 'none'}
      data-pop={pop || undefined}
      data-cue={cueing || undefined}
    >
      <div className="fb-row">
        <div className="fb">
          <div className="fb-pill" role="group" aria-label={C.group}>
            <span className="fb-ind" aria-hidden="true" />
            <button
              type="button"
              className={`fb-btn fb-btn--up ${value === 'up' ? 'is-on' : ''}`}
              style={{ '--n': 0 }}
              aria-pressed={value === 'up'}
              aria-label={C.up}
              title={C.up}
              onClick={() => choose('up')}
            >
              <ThumbUpIcon />
              {pop === 'up' && (
                <span className="fb-burst" key={burstKey} aria-hidden="true">
                  {BURST.map((i) => <i key={i} style={{ '--a': `${i * 60 + 18}deg` }} />)}
                </span>
              )}
            </button>
            <button
              type="button"
              className={`fb-btn fb-btn--down ${value === 'down' ? 'is-on' : ''}`}
              style={{ '--n': 1 }}
              aria-pressed={value === 'down'}
              aria-label={C.down}
              title={C.down}
              onClick={() => choose('down')}
            >
              <ThumbDownIcon />
              {pop === 'down' && <span className="fb-ripple" key={burstKey} aria-hidden="true" />}
            </button>
          </div>
          <span className={`fb-note ${note.shown ? 'is-shown' : ''}`} aria-hidden="true">{note.text}</span>
        </div>
        {children ? <div className="fb-extra">{children}</div> : null}
      </div>

      {reasonsMounted && <div className={`fb-reasons ${panelOpen ? 'is-open' : ''}`} inert={!panelOpen}>
        <div className="fb-reasons-clip">
          <div
            className="fb-reasons-inner"
            role="group"
            aria-label={C.reasonsTitle}
            onFocus={() => window.clearTimeout(timers.current.reasons)}
            onBlur={armReasonsTimer}
          >
            <div className="fb-reasons-head">
              <span>{C.reasonsTitle}</span>
              <button type="button" className="fb-close" aria-label={C.close} onClick={() => setReasonsOpen(false)}>
                <X size={14} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
            <div className="fb-chips">
              {C.reasons.map((reason) => (
                <button
                  key={reason.key}
                  type="button"
                  className="fb-chip"
                  aria-pressed={reasons.includes(reason.key)}
                  onClick={() => selectReason(reason.key)}
                >
                  <span className="fb-chip-check" aria-hidden="true"><Check size={12} strokeWidth={2.6} /></span>
                  {reason.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>}

      <span className="sr-only" role="status" aria-live="polite" key={announce.key}>{announce.text}</span>
    </div>
  );
}
