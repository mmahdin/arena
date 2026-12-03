// Scroll distances and readable timeline phases. These are not snap targets:
// normal input remains continuous, and only explicit buttons use a destination.
// Only explicit links/cues use a timed scroll; gestures never call this.
export function explicitScrollDuration(from, to, viewportHeight) {
  const screens = Math.abs(to - from) / Math.max(1, viewportHeight);
  return Math.min(2.8, Math.max(Math.min(from, to) <= 3 ? 2.4 : 1.15, screens * 1.05));
}
export const storyScrollEase = (t) => (1 - Math.cos(Math.PI * t)) / 2;

export function storyTimeToScroll(trigger, time) {
  const duration = trigger.animation.duration();
  const progress = Math.max(0, Math.min(1, duration ? time / duration : 0));
  return trigger.start + progress * (trigger.end - trigger.start);
}

// Hero remains visible for an initial scroll interval; each WHY gets an
// additional readable interval before its outgoing animation begins.
export const PROLOGUE_HERO_HOLD = 0.70;
export const PROLOGUE_WHY_START = PROLOGUE_HERO_HOLD + 0.95;
export const PROLOGUE_WHY_STEP = 2.15;
export const PROLOGUE_WHY_EXIT = 1.65;
export const PROLOGUE_OPENING = Object.freeze({
  calmEnd: PROLOGUE_HERO_HOLD + 1.24,
  firstWhyEnd: PROLOGUE_WHY_START + 0.89,
  heroExitStart: PROLOGUE_HERO_HOLD + 0.24,
  heroExitDuration: 0.50,
  heroExitStagger: 0.025,
  pointStagger: 0.35
});
export const PROLOGUE_RESOLVE_START = PROLOGUE_WHY_START + 4 * PROLOGUE_WHY_STEP - 0.15;
export const PROLOGUE_RESOLVE_RETRACT = 1.45;
export const PROLOGUE_STOPS = [
  ...Array.from({ length: 4 }, (_, i) => PROLOGUE_WHY_START + i * PROLOGUE_WHY_STEP + 1.25),
  PROLOGUE_RESOLVE_START + 1.05
];

// Time units are proportional to viewport scroll distance, not real seconds.
// A longer hold after a reply gives the visitor space to read at their pace.
export const MESSAGE_STARTS = [0.04, 0.52, 1.14, 1.64];
export const CONVERSATION_SPAN = 2.40;
export const CONVERSATION_EXIT = 2.30;
export const MESSAGE_STOPS = [0.33, 0.94, 1.47, 2.10];
export const conversationStopTime = (example, message) => example * CONVERSATION_SPAN + MESSAGE_STOPS[message];

export const DIFF_PHASES = Object.freeze({
  ribbonExit: 0.65, ringsStart: 0.90, ringDuration: 0.45, ringStagger: 0.10, ringCount: 7,
  warpStart: 2.60, warpDuration: 1.0,
  ticksStart: 4.25, markerStart: 4.23, markerDuration: 0.13,
  orbitStart: 4.40, orbitDuration: 1.45,
  end: 6.50
});
export const DIFF_STOPS = [0.40, 2.25, 3.95, 6.15];

// RTL track starts aligned to the right, and translates in positive X.
export function topicStopX(trackWidth, viewportWidth, center) {
  return Math.max(0, Math.min(Math.max(0, trackWidth - viewportWidth), trackWidth - viewportWidth / 2 - center));
}
export function topicDrawProgress(x, target, viewportWidth) {
  const span = Math.max(1, viewportWidth * 0.38);
  return Math.max(0, Math.min(1, 1 + (x - target + 0.5) / span));
}
export function topicLineProgress(progress, lag = 0) {
  if (progress >= 1) return 1;
  return Math.max(0, Math.min(1, (progress - lag) / Math.max(0.001, 1 - lag)));
}

// A responsive, piecewise-linear mapping from vertical scroll to horizontal X.
// Each full topic has a reading interval; all travel remains user-controlled.
export function buildTopicScrollPlan(distance, targets, viewportHeight) {
  const height = Math.max(1, viewportHeight);
  const max = Math.max(0, distance);
  const segments = [];
  let scroll = 0;
  let x = 0;
  const append = (to, length) => {
    segments.push({ start: scroll, end: scroll + length, from: x, to });
    scroll += length;
    x = to;
  };
  append(0, height * 0.30); // complete introduction
  const sorted = targets.filter(Number.isFinite).map(t => Math.max(0, Math.min(max, t))).sort((a, b) => a - b);
  for (const target of sorted) {
    if (target - x < 0.001) continue;
    append(target, Math.max((target - x) * 0.90, height * 0.50));
    append(target, height * 0.32);
  }
  if (max - x >= 0.001) append(max, Math.max((max - x) * 0.90, height * 0.18));
  return { segments, distance: max, scrollDistance: scroll };
}

export function topicXAtScroll(plan, scroll) {
  const s = Math.max(0, Math.min(plan.scrollDistance, scroll));
  const part = plan.segments.find(segment => s <= segment.end) ?? plan.segments.at(-1);
  if (!part) return 0;
  const p = (s - part.start) / (part.end - part.start);
  return part.from + (part.to - part.from) * p;
}
