'use client';

import { ChevronDown } from 'lucide-react';
import {
  useCallback, useEffect, useId, useLayoutEffect, useRef, useState,
  type KeyboardEvent,
} from 'react';
import ChatMarkdown from '../../../components/ChatMarkdown.js';
import type { Comparison } from '../types';
import { useReducedMotion } from '../useReducedMotion';
import './comparison.css';

const TAB_LABELS = ['اول', 'دوم'] as const;
/** Height a long response is folded to, and how much overflow is needed before folding at all. */
const CLAMP = 264;
const CLAMP_SLACK = 72;
const CONFIRM_MS = 680;
const COLLAPSE_MS = 560;

type Index = 0 | 1;
type Phase = 'idle' | 'confirm' | 'collapse';

interface ResponseComparisonProps {
  comparison: Comparison;
  /** Play the arrival motion (only for a comparison that just arrived in this session). */
  intro?: boolean;
  busy?: boolean;
  /** The user explicitly picked a response. */
  onSelect: (comparisonId: string, alternativeId: string) => void;
  /** The collapse animation finished; the host should swap in the single final message. */
  onResolved: (comparisonId: string) => void;
}

function DuoGlyph() {
  return (
    <svg className="duo-glyph" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="6" width="12" height="14" rx="3.5" stroke="currentColor" strokeWidth="1.7" opacity=".5" />
      <rect x="9" y="4" width="12" height="14" rx="3.5" fill="var(--t-raise)" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

/** Response text that folds softly when it is long, so a long answer never takes over the conversation. */
function PaneText({ content, expanded, forceFull, inactive, onToggle }: {
  content: string; expanded: boolean; forceFull: boolean; inactive: boolean; onToggle: () => void;
}) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(0);

  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    setFull(el.offsetHeight);
    const ro = new ResizeObserver(() => setFull(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const clampable = full > CLAMP + CLAMP_SLACK;
  const open = !clampable || expanded || forceFull;
  const height = full ? (open ? full : CLAMP) : undefined;

  return (
    <>
      <div className={`duo-text ${clampable && !open ? 'is-clamped' : ''}`} style={{ height }} inert={inactive}>
        <div ref={innerRef} className="message-text"><ChatMarkdown text={content} /></div>
      </div>
      {clampable && (
        <div className="duo-fold">
          <div className="duo-fold-in" inert={inactive}>
            <button type="button" className="duo-more" aria-expanded={expanded || forceFull} onClick={onToggle}>
              {expanded ? 'بستن' : 'ادامهٔ پاسخ'}
              <ChevronDown size={15} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default function ResponseComparison({ comparison, intro = false, busy = false, onSelect, onResolved }: ResponseComparisonProps) {
  const reduced = useReducedMotion();
  const uid = useId();
  const { alternatives, resolving } = comparison;

  const [active, setActive] = useState<Index>(0);
  const [seen, setSeen] = useState<[boolean, boolean]>([true, false]);
  const [expanded, setExpanded] = useState<[boolean, boolean]>([false, false]);
  const [phase, setPhase] = useState<Phase>('idle');

  const rootRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([null, null]);
  const measureRefs = useRef<(HTMLDivElement | null)[]>([null, null]);
  const heights = useRef<[number, number]>([0, 0]);
  const progress = useRef(0);
  const activeRef = useRef<Index>(0);
  const phaseRef = useRef<Phase>('idle');
  const programmatic = useRef(0);
  const raf = useRef(0);
  const cb = useRef({ onResolved });
  cb.current = { onResolved };

  const applyHeight = useCallback((animate: boolean) => {
    const vp = viewportRef.current;
    const [h0, h1] = heights.current;
    if (!vp || (!h0 && !h1)) return;
    vp.style.transition = animate && !reduced ? 'height 380ms var(--ease-out)' : 'none';
    vp.style.height = `${Math.round(h0 + (h1 - h0) * progress.current)}px`;
  }, [reduced]);

  // The viewport height follows the swipe: it glides between the two responses' heights.
  const sync = useCallback(() => {
    raf.current = 0;
    const track = trackRef.current;
    const root = rootRef.current;
    if (!track || !root || phaseRef.current !== 'idle') return;
    const max = track.scrollWidth - track.clientWidth;
    const p = max > 1 ? Math.min(1, Math.abs(track.scrollLeft) / max) : 0;
    progress.current = p;
    root.style.setProperty('--p', p.toFixed(3));
    applyHeight(false);
    if (!programmatic.current) {
      const next: Index = p > 0.5 ? 1 : 0;
      activeRef.current = next;
      setActive(next);
    }
  }, [applyHeight]);

  const onScroll = useCallback(() => {
    if (!raf.current) raf.current = requestAnimationFrame(sync);
  }, [sync]);

  const goTo = useCallback((i: Index) => {
    const track = trackRef.current;
    if (!track) return;
    const max = track.scrollWidth - track.clientWidth;
    const dir = getComputedStyle(track).direction === 'rtl' ? -1 : 1;
    activeRef.current = i;
    setActive(i);
    window.clearTimeout(programmatic.current);
    programmatic.current = window.setTimeout(() => { programmatic.current = 0; sync(); }, reduced ? 60 : 480);
    track.scrollTo({ left: i ? dir * max : 0, behavior: reduced ? 'auto' : 'smooth' });
  }, [reduced, sync]);

  // Track card heights (text folding, wrapping, font loading, rotation…).
  useLayoutEffect(() => {
    const cards = cardRefs.current;
    const measure = (animate: boolean) => {
      heights.current = [cards[0]?.offsetHeight ?? 0, cards[1]?.offsetHeight ?? 0];
      if (phaseRef.current === 'idle') applyHeight(animate);
    };
    measure(false);
    const ro = new ResizeObserver(() => measure(true));
    cards.forEach((c) => c && ro.observe(c));
    return () => ro.disconnect();
  }, [applyHeight]);

  useEffect(() => () => {
    window.clearTimeout(programmatic.current);
    cancelAnimationFrame(raf.current);
  }, []);

  // Having looked at a response is only a UI hint; it never submits anything.
  useEffect(() => {
    setSeen((s) => (s[active] ? s : (active === 0 ? [true, s[1]] : [s[0], true])));
  }, [active]);

  // Resolution: "confirm" (only for an explicit choice) → "collapse" → hand back to the host.
  useEffect(() => {
    if (!resolving) return;
    const keptIndex = (alternatives[0].id === resolving.alternativeId ? 0 : 1) as Index;
    const timers: number[] = [];
    const after = (fn: () => void, ms: number) => { timers.push(window.setTimeout(fn, ms)); };

    const collapse = () => {
      const target = measureRefs.current[keptIndex]?.offsetHeight ?? 0;
      phaseRef.current = 'collapse';
      setPhase('collapse');
      const vp = viewportRef.current;
      if (vp) {
        vp.style.transition = reduced ? 'none' : `height ${COLLAPSE_MS}ms var(--ease-out)`;
        vp.style.height = `${target}px`;
      }
      after(() => cb.current.onResolved(comparison.id), reduced ? 40 : COLLAPSE_MS + 60);
    };

    if (resolving.mode === 'chosen') {
      // The server acknowledgement may arrive after the user swiped away.
      if (keptIndex !== activeRef.current) goTo(keptIndex);
      phaseRef.current = 'confirm';
      setPhase('confirm');
      after(collapse, reduced ? 320 : CONFIRM_MS);
    } else if (keptIndex !== activeRef.current) {
      goTo(keptIndex);
      after(collapse, reduced ? 100 : 400);
    } else {
      collapse();
    }
    return () => timers.forEach((id) => window.clearTimeout(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolving?.alternativeId, resolving?.mode]);

  const resolved = Boolean(resolving);

  const onTabsKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const backward = rtl ? 'ArrowRight' : 'ArrowLeft';
    let next: Index | null = null;
    if (event.key === forward || event.key === 'End') next = 1;
    else if (event.key === backward || event.key === 'Home') next = 0;
    if (next === null) return;
    event.preventDefault();
    goTo(next);
    document.getElementById(`${uid}-tab-${next}`)?.focus();
  };

  const toggleExpanded = (i: Index) => setExpanded((e) => (i === 0 ? [!e[0], e[1]] : [e[0], !e[1]]));

  return (
    <section
      ref={rootRef}
      className={`duo ${intro ? 'is-intro' : ''} is-${phase} ${resolved ? 'is-resolving' : ''}`}
      aria-label="دو پاسخ آماده است"
      aria-busy={resolved || busy}
    >
      <div className="duo-fold duo-fold--head">
        <div className="duo-fold-in">
          <div className="duo-head">
            <p className="duo-ask"><DuoGlyph />کدوم پاسخ برات راحت‌تره؟</p>
            <div className="duo-tabs" role="tablist" aria-label="پاسخ‌ها" onKeyDown={onTabsKey}>
              <span className="duo-thumb" aria-hidden="true" />
              {TAB_LABELS.map((label, i) => (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  id={`${uid}-tab-${i}`}
                  aria-selected={active === i}
                  aria-controls={`${uid}-pane-${i}`}
                  tabIndex={active === i ? 0 : -1}
                  className="duo-tab"
                  disabled={resolved}
                  onClick={() => goTo(i as Index)}
                >
                  {label}
                  <i className={`duo-dot ${seen[i] ? '' : 'is-new'}`} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div ref={viewportRef} className="duo-viewport">
        <div ref={trackRef} className="duo-track" onScroll={onScroll}>
          {alternatives.map((alt, i) => {
            const index = i as Index;
            const isActive = active === index;
            const kept = resolving?.alternativeId === alt.id;
            const confirming = kept && resolving?.mode === 'chosen';
            return (
              <div
                key={alt.id}
                className={`duo-pane ${resolved ? (kept ? 'is-kept' : 'is-dropped') : ''}`}
                data-i={i}
                role="tabpanel"
                id={`${uid}-pane-${i}`}
                aria-labelledby={`${uid}-tab-${i}`}
                aria-hidden={!isActive && !resolved ? true : undefined}
                onClick={!isActive && !resolved ? () => goTo(index) : undefined}
              >
                <div
                  ref={(el) => { cardRefs.current[i] = el; }}
                  className={`duo-card ${confirming ? 'is-confirm' : ''}`}
                >
                  <PaneText
                    content={alt.content}
                    expanded={expanded[i]}
                    forceFull={phase === 'collapse' && kept}
                    inactive={!isActive || resolved}
                    onToggle={() => toggleExpanded(index)}
                  />
                  <div className="duo-fold">
                    <div className="duo-fold-in" inert={!isActive || resolved}>
                      <div className="duo-foot">
                        <button
                          type="button"
                          className={`duo-pick ${confirming ? 'is-done' : ''}`}
                          disabled={resolved || busy}
                          onClick={() => onSelect(comparison.id, alt.id)}
                        >
                          <span className="duo-pick-label">انتخاب این پاسخ</span>
                          <span className="duo-pick-done" aria-hidden="true">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                              <path d="M5 12.5l4.5 4.5L19 7.5" pathLength="1" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            انتخاب شد
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Off-screen copies at the final column width give the collapse an exact target height. */}
      <div className="duo-measure" aria-hidden="true" inert>
        {alternatives.map((alt, i) => (
          <div key={alt.id} ref={(el) => { measureRefs.current[i] = el; }} className="message-text">
            <ChatMarkdown text={alt.content} />
          </div>
        ))}
      </div>

      <p className="sr-only" role="status">{resolving?.mode === 'chosen' ? 'پاسخ انتخاب شد.' : ''}</p>
    </section>
  );
}
