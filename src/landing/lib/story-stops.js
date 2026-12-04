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

// Keep text readable while the visual layer moves continuously with scroll.
// These times describe timeline choreography, not input locks.
export const PROLOGUE_HERO_HOLD = 0.70;
export const PROLOGUE_WHY_START = PROLOGUE_HERO_HOLD + 0.95;
export const PROLOGUE_WHY_STEP = 1.90;
export const PROLOGUE_WHY_EXIT = 1.40;
export const PROLOGUE_OPENING = Object.freeze({
  calmEnd: PROLOGUE_HERO_HOLD + 1.24,
  firstWhyEnd: PROLOGUE_WHY_START + 0.89,
  heroExitStart: PROLOGUE_HERO_HOLD + 0.24,
  heroExitDuration: 0.50,
  heroExitStagger: 0.025,
  pointStagger: 0.35
});
export const PROLOGUE_RESOLVE_START = PROLOGUE_WHY_START + 4 * PROLOGUE_WHY_STEP - 0.15;
export const PROLOGUE_RESOLVE_RETRACT = 1.25;
export const PROLOGUE_STOPS = [
  ...Array.from({ length: 4 }, (_, i) => PROLOGUE_WHY_START + i * PROLOGUE_WHY_STEP + 1.15),
  PROLOGUE_RESOLVE_START + 1.0
];

// Time units are proportional to viewport scroll distance, not real seconds.
// Shorter reading intervals with continuous list/scene movement.
export const MESSAGE_STARTS = [0.04, 0.43, 0.91, 1.32];
export const CONVERSATION_SPAN = 1.90;
export const CONVERSATION_EXIT = 1.80;
export const MESSAGE_STOPS = [0.34, 0.76, 1.22, 1.66];
export const conversationStopTime = (example, message) => example * CONVERSATION_SPAN + MESSAGE_STOPS[message];

export const DIFF_PHASES = Object.freeze({
  ribbonExit: 0.30, ringsStart: 0.58, ringDuration: 0.65, ringStagger: 0.12, ringCount: 7,
  warpStart: 2.15, warpDuration: 1.45,
  ticksStart: 3.88, markerStart: 3.86, markerDuration: 0.13,
  orbitStart: 4.02, orbitDuration: 1.65,
  end: 5.95
});
export const DIFF_STOPS = [0.18, 2.05, 3.75, 5.83];

// RTL track starts aligned to the right, and translates in positive X.
export function topicStopX(trackWidth, viewportWidth, center) {
  return Math.max(0, Math.min(Math.max(0, trackWidth - viewportWidth), trackWidth - viewportWidth / 2 - center));
}
export function topicDrawProgress(x, target, viewportWidth) {
  const span = Math.max(1, viewportWidth * 0.38);
  return Math.max(0, Math.min(1, 1 + (x - target + viewportWidth * 0.10 + 0.5) / span));
}
export function topicLineProgress(progress, lag = 0) {
  if (progress >= 1) return 1;
  return Math.max(0, Math.min(1, (progress - lag) / Math.max(0.001, 1 - lag)));
}

// Scroll cost is a smooth, strictly positive density over horizontal travel.
// A raised cosine adds distance near readable panels without any flat plateau.
// At the center of an isolated zone the speed is 35% of the normal speed.
export const TOPIC_SLOW_SPEED = 0.35;
const BASE_COST = 0.90;
const EXTRA_COST = BASE_COST * (1 / TOPIC_SLOW_SPEED - 1);
function bumpIntegral(x, center, radius) {
  const u = Math.max(-1, Math.min(1, (x - center) / radius));
  return radius * (u + 1 + Math.sin(Math.PI * u) / Math.PI) / 2;
}
export function buildTopicScrollPlan(distance, targets, viewportHeight, viewportWidth = viewportHeight) {
  const max = Math.max(0, distance);
  const centers = [...new Set([0, ...targets.filter(Number.isFinite)
    .map(t => Math.max(0, Math.min(max, t)))])].sort((a, b) => a - b);
  const zones = centers.map((center, i) => ({
    center,
    radius: Math.max(0.001, Math.min(viewportWidth * 0.23, viewportHeight * 0.30,
      i ? (center - centers[i - 1]) / 2 : Infinity,
      i + 1 < centers.length ? (centers[i + 1] - center) / 2 : Infinity))
  })).map(zone => ({ ...zone, origin: bumpIntegral(0, zone.center, zone.radius) }));
  const plan = { zones, distance: max, scrollDistance: 0 };
  plan.scrollDistance = topicScrollAtX(plan, max);
  return plan;
}

export function topicScrollAtX(plan, position) {
  const x = Math.max(0, Math.min(plan.distance, position));
  return BASE_COST * x + EXTRA_COST * plan.zones.reduce((sum, zone) =>
    sum + bumpIntegral(x, zone.center, zone.radius) - zone.origin, 0);
}

export function topicXAtScroll(plan, scroll) {
  if (scroll <= 0 || !plan.distance) return 0;
  if (scroll >= plan.scrollDistance) return plan.distance;
  // Invert the monotone cost function. Stateless and identical in both directions.
  let lo = 0, hi = plan.distance;
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2;
    if (topicScrollAtX(plan, mid) < scroll) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
