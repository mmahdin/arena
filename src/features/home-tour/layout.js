/**
 * Pure placement maths for the Home tour card (no DOM). Heights are in CSS
 * pixels relative to the Home screen, not the viewport, so the 430px shell on
 * desktop behaves like a phone.
 */
export const HALO_PAD = 9;
export const THREAD_GAP = 30;
const EDGE = 16;
const MIN_TOP = 56;

/**
 * @returns {{ y: number, side: 'center' | 'above' | 'bottom' }}
 * - hero steps sit in the optical centre,
 * - a target in the lower half gets the card above it, joined by a thread,
 * - everything else docks at the bottom (above the home indicator).
 */
export function placeCard({ height, cardHeight, target = null, variant = 'card', safeTop = 0, safeBottom = 0 }) {
  const bottomY = Math.max(0, Math.round(height - cardHeight - Math.max(EDGE, safeBottom + 12)));
  if (variant === 'hero') {
    return { y: Math.max(safeTop + 24, Math.round((height - cardHeight) / 2)), side: 'center' };
  }
  if (target && target.y + target.h / 2 > height * 0.55) {
    const y = Math.round(target.y - HALO_PAD - THREAD_GAP - cardHeight);
    if (y >= safeTop + MIN_TOP) return { y, side: 'above' };
  }
  return { y: bottomY, side: 'bottom' };
}

/** Halo rectangle around a measured target (x/y/w/h/radius). */
export function haloFor(target) {
  return {
    x: target.x - HALO_PAD,
    y: target.y - HALO_PAD,
    w: target.w + HALO_PAD * 2,
    h: target.h + HALO_PAD * 2,
    r: target.radius + HALO_PAD,
  };
}

/** Free vertical band for a stage (mood sprout / letter) between the top bar and the card. */
export function stageBand({ top, cardY, gap = 10 }) {
  return { top, height: Math.max(0, Math.round(cardY - gap - top)) };
}

export function pointInRect(x, y, rect) {
  return Boolean(rect) && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
