import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Bookmark, ChevronLeft, ChevronRight, Compass, LineChart, Settings2 } from 'lucide-react';
import { TheiaMark, TheiaSealIcon } from '../../components/TheiaBrand';
import { MiniEnvelope } from '../../components/UI';
import MoodSprout from '../../components/illustrations/MoodSprout';
import { DEFAULT_MOOD, MOODS, MOOD_CAPTIONS } from '../mood/model';
import { MENU_FEATURES, MOOD_SWEEP, TOUR_LABELS, TOUR_STEPS } from './steps';
import { haloFor, placeCard, pointInRect, stageBand } from './layout';
import { markHomeTourSeen, shouldAutoStartHomeTour } from './tourState';
import './home-tour.css';

/**
 * Home tour — «راهنمای تیا».
 *
 * A guided pass over the *real* Home screen. The tour renders inside Home's own
 * section, dims the screen, and glides one halo between the real elements.
 * Everything it animates is a local copy (a detached sprout + slider, a flying
 * envelope icon, a preview drawer): it never touches the mood, letter,
 * conversation or profile stores, performs no network request and writes only
 * its own device-local "seen" record.
 */
const START_DELAY_MS = 650;
const FALLBACK_DELAY_MS = 3000;
const CLOSE_MS = 420;
const FEATURE_ICONS = { trend: LineChart, saved: Bookmark, settings: Settings2 };
const toFa = (value) => new Intl.NumberFormat('fa-IR').format(value);
const LAST = TOUR_STEPS.length - 1;

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query) return undefined;
    const update = () => setReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return reduced;
}

/** Keeps a stage mounted briefly after its step ends so it can fade out. */
function usePresence(active, ms) {
  const [mounted, setMounted] = useState(active);
  useEffect(() => {
    if (active) { setMounted(true); return undefined; }
    const timer = window.setTimeout(() => setMounted(false), ms);
    return () => window.clearTimeout(timer);
  }, [active, ms]);
  return mounted;
}

function readGeometry(overlay) {
  const root = overlay.parentElement;
  const box = overlay.getBoundingClientRect();
  const probe = overlay.querySelector('.ht-probe');
  const inset = probe ? getComputedStyle(probe) : null;
  const rel = (selector) => {
    const element = root.querySelector(selector);
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const raw = getComputedStyle(element).borderTopLeftRadius;
    const half = Math.min(rect.width, rect.height) / 2;
    const radius = raw.endsWith('%') ? (parseFloat(raw) / 100) * Math.min(rect.width, rect.height) : parseFloat(raw) || 0;
    return {
      x: Math.round(rect.left - box.left), y: Math.round(rect.top - box.top),
      w: Math.round(rect.width), h: Math.round(rect.height), radius: Math.round(Math.min(radius, half)),
    };
  };
  const targets = {};
  for (const step of TOUR_STEPS) if (step.target) targets[step.id] = rel(step.target);
  return {
    w: Math.round(box.width), h: Math.round(box.height),
    safeTop: parseFloat(inset?.paddingTop) || 0, safeBottom: parseFloat(inset?.paddingBottom) || 0,
    targets,
  };
}

/* ---------- Mood: a detached sprout + slider that never saves ---------- */
function MoodDemo({ band, reduced, leaving }) {
  const [level, setLevel] = useState(DEFAULT_MOOD);
  const [touched, setTouched] = useState(false);
  const [swept, setSwept] = useState(reduced);
  const hintId = useId();

  useEffect(() => {
    if (reduced || touched) return undefined;
    const timers = [];
    MOOD_SWEEP.forEach((value, index) => {
      timers.push(window.setTimeout(() => setLevel(value), 1000 + index * 640));
    });
    timers.push(window.setTimeout(() => setSwept(true), 1000 + MOOD_SWEEP.length * 640));
    return () => timers.forEach(window.clearTimeout);
  }, [reduced, touched]);

  const interact = () => { setTouched(true); setSwept(true); };
  const { title } = MOOD_CAPTIONS[level];
  const size = Math.max(120, Math.min(270, band.height - 112));

  return (
    <div
      className="ht-stage ht-mood-stage"
      data-state={leaving ? 'leaving' : 'in'}
      style={{ top: band.top, height: band.height, '--ht-sprout': `${size}px` }}
    >
      <div className="home-mood is-settled ht-mood" data-mood={level}>
        <span className="ht-aura" aria-hidden="true" />
        <div className="home-mood-scene">
          <MoodSprout level={level} flip={false} className="home-mood-sprout" />
        </div>
        <p key={level} className="home-mood-caption-title" aria-live="polite">{title}</p>
        <div className="home-mood-controls" dir="ltr">
          <div className="home-mood-slider-wrap" style={{ '--mood-pos': level / (MOODS.length - 1) }}>
            <span className="home-mood-track" aria-hidden="true"><span className="home-mood-fill" /></span>
            <div className="home-mood-ticks" aria-hidden="true">
              {MOODS.map((item, index) => (
                <i key={item.label} style={{ '--tick-index': index }} className={index < level ? 'is-passed' : index === level ? 'is-active' : ''} />
              ))}
            </div>
            {swept && !touched && <span className="ht-thumb-hint" aria-hidden="true" />}
            <input
              className="home-mood-slider"
              type="range"
              min="0"
              max="4"
              step="1"
              value={level}
              onPointerDown={interact}
              onKeyDown={interact}
              onChange={(event) => { interact(); setLevel(Number(event.currentTarget.value)); }}
              aria-label="حال من"
              aria-valuetext={title}
              aria-describedby={hintId}
            />
          </div>
        </div>
        <span id={hintId} className="sr-only">{TOUR_STEPS[1].body}</span>
      </div>
    </div>
  );
}

/* ---------- Letters: the real envelope flies out of its button and opens ---------- */
function LetterDemo({ band, button, width, poke, leaving }) {
  const cx = width / 2;
  const cy = band.top + band.height / 2;
  const scale = Math.max(0.62, Math.min(1.1, (band.height - 24) / 190));
  const fromX = button ? button.x + button.w / 2 - cx : 0;
  const fromY = button ? button.y + button.h / 2 - cy : -120;
  return (
    <div
      key={poke}
      className="ht-stage ht-letter-stage"
      data-state={leaving ? 'leaving' : 'in'}
      style={{ left: cx, top: cy, '--fx': `${fromX}px`, '--fy': `${fromY}px`, '--ls': scale }}
    >
      <div className="ht-letter">
        <span className="ht-letter-glow" aria-hidden="true" />
        <span className="ht-letter-paper" aria-hidden="true">
          <i /><i /><i className="is-short" />
          <span className="ht-letter-seal"><TheiaSealIcon size={16} /></span>
        </span>
        <span className="ht-letter-envelope" aria-hidden="true"><MiniEnvelope /></span>
      </div>
    </div>
  );
}

/* ---------- Menu: a preview drawer; rows are local focus only ---------- */
function MenuDemo({ geo, button, reduced, leaving }) {
  const [focus, setFocus] = useState(0);
  const [manual, setManual] = useState(false);
  useEffect(() => {
    if (reduced || manual) return undefined;
    const timer = window.setInterval(() => setFocus((value) => (value + 1) % MENU_FEATURES.length), 3000);
    return () => window.clearInterval(timer);
  }, [reduced, manual]);
  const drawerWidth = Math.min(geo.w * 0.86, 370);
  const originX = button ? button.x + button.w / 2 - (geo.w - drawerWidth) : drawerWidth - 40;
  const originY = button ? button.y + button.h / 2 : 70;
  return (
    <aside
      className="ht-drawer"
      data-state={leaving ? 'leaving' : 'in'}
      style={{ width: drawerWidth, '--ox': `${originX}px`, '--oy': `${originY}px` }}
      aria-label="منوی اصلی"
    >
      <div className="ht-drawer-brand">
        <TheiaMark size={44} luminous />
        <span>تیا</span>
      </div>
      <ul className="ht-drawer-list">
        {MENU_FEATURES.map((item, index) => {
          const Icon = FEATURE_ICONS[item.id];
          const open = index === focus;
          return (
            <li key={item.id} style={{ '--row': index }}>
              <button
                type="button"
                className={`ht-drawer-row${open ? ' is-open' : ''}`}
                aria-expanded={open}
                onClick={() => { setManual(true); setFocus(index); }}
              >
                <span className="ht-drawer-icon"><Icon size={21} strokeWidth={1.7} aria-hidden="true" /></span>
                <span className="ht-drawer-label">{item.label}</span>
                <span className="ht-drawer-body"><span>{item.body}</span></span>
              </button>
            </li>
          );
        })}
        <li style={{ '--row': MENU_FEATURES.length }} className="ht-drawer-replay">
          <span className="ht-drawer-row" aria-hidden="true">
            <span className="ht-drawer-icon"><Compass size={21} strokeWidth={1.7} /></span>
            <span className="ht-drawer-label">{TOUR_LABELS.replay}</span>
          </span>
        </li>
      </ul>
    </aside>
  );
}

function HeroVisual({ id }) {
  if (id === 'done') {
    return (
      <div className="ht-hero-visual ht-hero-visual--done" aria-hidden="true">
        <span className="ht-bloom" />
        <MoodSprout level={4} flip={false} className="ht-done-sprout" />
      </div>
    );
  }
  return (
    <div className="ht-hero-visual" aria-hidden="true">
      <span className="ht-ring ht-ring--1" /><span className="ht-ring ht-ring--2" /><span className="ht-ring ht-ring--3" />
      <TheiaMark size={84} luminous className="ht-hero-mark" />
    </div>
  );
}

export default function HomeTour({ ownerId, underlay = false, moodSettled = false, replayRequested = false, onReplayConsumed, onActiveChange }) {
  const [phase, setPhase] = useState('closed'); // closed | open | closing
  const [index, setIndex] = useState(0);
  const [geo, setGeo] = useState(null);
  const [cardHeight, setCardHeight] = useState(0);
  const [poke, setPoke] = useState(0);
  const [settled, setSettled] = useState(false);
  const reduced = useReducedMotion();
  const overlayRef = useRef(null);
  const cardRef = useRef(null);
  const primaryRef = useRef(null);
  const geoKey = useRef('');
  const lastHalo = useRef(null);
  const returnFocus = useRef(null);
  const titleId = useId();
  const bodyId = useId();
  const open = phase !== 'closed';
  const step = TOUR_STEPS[index];

  /* Start: only for the visible Home, never the drawer's background copy. */
  useEffect(() => {
    if (underlay || open) return undefined;
    const replay = Boolean(replayRequested);
    if (!replay && !shouldAutoStartHomeTour(ownerId)) return undefined;
    let timer;
    const attempt = () => {
      if (document.hidden) { timer = window.setTimeout(attempt, 500); return; }
      // Recorded when first shown: a refresh or an early exit never re-triggers it.
      onActiveChange?.(true);
      markHomeTourSeen(ownerId);
      if (replay) onReplayConsumed?.();
      returnFocus.current = document.activeElement;
      setIndex(0);
      setPhase('open');
    };
    timer = window.setTimeout(attempt, moodSettled || replay ? START_DELAY_MS : FALLBACK_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [underlay, open, ownerId, replayRequested, moodSettled, onReplayConsumed, onActiveChange]);

  useEffect(() => () => onActiveChange?.(false), [onActiveChange]);

  /* A drawer opened over a running tour (or a lost owner) closes it quietly. */
  useEffect(() => {
    if (open && underlay) setPhase('closed');
  }, [open, underlay]);

  // The card may only glide between placements after its first one.
  const ready = Boolean(geo && cardHeight);
  useEffect(() => {
    if (!open || !ready) { setSettled(false); return undefined; }
    const frame = window.requestAnimationFrame(() => window.requestAnimationFrame(() => setSettled(true)));
    return () => window.cancelAnimationFrame(frame);
  }, [open, ready]);

  const measure = useCallback(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const next = readGeometry(overlay);
    const key = JSON.stringify(next);
    if (key === geoKey.current) return;
    geoKey.current = key;
    setGeo(next);
  }, []);

  useLayoutEffect(() => {
    if (!open) { geoKey.current = ''; setGeo(null); return undefined; }
    const overlay = overlayRef.current;
    measure();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    observer?.observe(overlay);
    window.addEventListener('resize', measure);
    const timers = [120, 420, 1000].map((delay) => window.setTimeout(measure, delay));
    document.fonts?.ready.then(measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      timers.forEach(window.clearTimeout);
    };
  }, [open, measure]);

  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!open || !card) return undefined;
    const update = () => setCardHeight(card.offsetHeight);
    update();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null;
    observer?.observe(card);
    return () => observer?.disconnect();
  }, [open, geo !== null]);

  /* The real Home stays visible but unreachable; the current target is lifted above the veil. */
  useEffect(() => {
    if (!open) return undefined;
    const overlay = overlayRef.current;
    const siblings = [...overlay.parentElement.children].filter((node) => node !== overlay);
    siblings.forEach((node) => { node.inert = true; });
    return () => siblings.forEach((node) => { node.inert = false; });
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const root = overlayRef.current.parentElement;
    const lit = step.target ? root.querySelector(step.target) : null;
    const mood = root.querySelector('.home-invitation .home-mood');
    lit?.setAttribute('data-ht-lit', 'true');
    if (step.id === 'mood') mood?.setAttribute('data-ht-hide', 'true');
    return () => {
      lit?.removeAttribute('data-ht-lit');
      mood?.removeAttribute('data-ht-hide');
    };
  }, [open, step]);

  const close = useCallback(() => {
    markHomeTourSeen(ownerId);
    setPhase((current) => (current === 'open' ? 'closing' : current));
  }, [ownerId]);

  useEffect(() => {
    if (phase !== 'closing') return undefined;
    const timer = window.setTimeout(() => {
      setPhase('closed');
      onActiveChange?.(false);
      const previous = returnFocus.current;
      if (previous instanceof HTMLElement && previous.isConnected && previous !== document.body) previous.focus({ preventScroll: true });
    }, reduced ? 0 : CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [phase, reduced, onActiveChange]);

  useEffect(() => {
    if (phase !== 'open') return undefined;
    primaryRef.current?.focus({ preventScroll: true });
    const onKey = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [phase, close]);

  const go = (delta) => setIndex((value) => Math.max(0, Math.min(LAST, value + delta)));
  const advance = () => (index === LAST ? close() : go(1));

  const onPointerDown = (event) => {
    // Tapping the lit element plays its demo again; it never activates the real control.
    const target = step.target ? geo?.targets[step.id] : null;
    if (!target) return;
    const box = overlayRef.current.getBoundingClientRect();
    if (pointInRect(event.clientX - box.left, event.clientY - box.top, target)) setPoke((value) => value + 1);
  };

  const moodActive = open && step.id === 'mood';
  const letterActive = open && step.id === 'letters';
  const menuActive = open && step.id === 'menu';
  const moodMounted = usePresence(moodActive, 380);
  const letterMounted = usePresence(letterActive, 380);
  const menuMounted = usePresence(menuActive, 380);

  if (!open) return null;

  const target = step.target && geo ? geo.targets[step.id] : null;
  const placement = geo && cardHeight
    ? placeCard({ height: geo.h, cardHeight, target, variant: step.variant, safeTop: geo.safeTop, safeBottom: geo.safeBottom })
    : { y: 0, side: 'bottom' };
  const halo = target ? haloFor(target) : null;
  if (halo) lastHalo.current = halo;
  const shownHalo = halo ?? lastHalo.current;
  const stageTop = (geo?.safeTop ?? 0) + 64;
  const band = stageBand({ top: stageTop, cardY: placement.y });
  const letterBand = geo ? stageBand({ top: (geo.targets.letters?.y ?? 0) + (geo.targets.letters?.h ?? 0) + 18, cardY: placement.y }) : band;
  const primaryLabel = index === 0 ? TOUR_LABELS.start : index === LAST ? TOUR_LABELS.finish : TOUR_LABELS.next;
  const threadTop = placement.y + cardHeight;

  return (
    <div
      ref={overlayRef}
      className="ht"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={step.body ? bodyId : undefined}
      data-step={step.id}
      data-phase={phase}
      data-ready={ready ? 'true' : 'false'}
      data-settled={settled ? 'true' : 'false'}
      data-motion={reduced ? 'reduced' : 'full'}
      onPointerDown={onPointerDown}
    >
      <span className="ht-probe" aria-hidden="true" />
      <div className="ht-scrim" aria-hidden="true" />

      {geo && shownHalo && (
        <span
          className="ht-halo"
          aria-hidden="true"
          data-on={halo ? 'true' : 'false'}
          style={{ width: shownHalo.w, height: shownHalo.h, borderRadius: shownHalo.r, transform: `translate3d(${shownHalo.x}px, ${shownHalo.y}px, 0)` }}
        >
          <span className="ht-halo-pulse" />
          {poke > 0 && <span key={poke} className="ht-halo-poke" />}
        </span>
      )}

      {geo && target && placement.side === 'above' && (
        <span
          className="ht-thread"
          aria-hidden="true"
          style={{ left: target.x + target.w / 2, top: threadTop + 2, height: Math.max(0, target.y - 9 - threadTop - 4) }}
        />
      )}

      {geo && moodMounted && <MoodDemo band={band} reduced={reduced} leaving={!moodActive} />}
      {geo && letterMounted && <LetterDemo band={letterBand} button={geo.targets.letters} width={geo.w} poke={poke} leaving={!letterActive} />}
      {geo && menuMounted && <MenuDemo geo={geo} button={geo.targets.menu} reduced={reduced} leaving={!menuActive} />}

      <section
        ref={cardRef}
        className="ht-card"
        data-variant={step.variant}
        data-side={placement.side}
        style={{ transform: `translate3d(0, ${placement.y}px, 0)` }}
      >
        <div className="ht-card-head">
          <ol className="ht-dots" aria-label={`مرحلهٔ ${toFa(index + 1)} از ${toFa(TOUR_STEPS.length)}`}>
            {TOUR_STEPS.map((item, position) => (
              <li key={item.id} data-state={position < index ? 'done' : position === index ? 'current' : 'todo'} />
            ))}
          </ol>
          {index < LAST && (
            <button type="button" className="ht-skip" onClick={close}>{TOUR_LABELS.skip}</button>
          )}
        </div>

        {step.variant === 'hero' && <HeroVisual key={`hero-${step.id}`} id={step.id} />}

        <div className="ht-copy" key={`copy-${step.id}`} aria-live="polite">
          <h2 id={titleId} className="ht-title">{step.title}</h2>
          {step.body && <p id={bodyId} className="ht-body">{step.body}</p>}
        </div>

        <div className="ht-actions">
          {index > 0 && (
            <button type="button" className="ht-button ht-button--ghost" onClick={() => go(-1)}>
              <ChevronRight size={17} strokeWidth={1.8} aria-hidden="true" />
              <span>{TOUR_LABELS.previous}</span>
            </button>
          )}
          <button ref={primaryRef} type="button" className="ht-button ht-button--primary" onClick={advance}>
            <span key={primaryLabel}>{primaryLabel}</span>
            {index > 0 && index < LAST && <ChevronLeft size={17} strokeWidth={1.8} aria-hidden="true" />}
          </button>
        </div>
      </section>
    </div>
  );
}
