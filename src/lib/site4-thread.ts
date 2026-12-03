/**
 * The "thread" — a single continuous line that runs through the whole page.
 * It begins as a tangled knot (thoughts), is pulled straight (clarity),
 * and becomes the horizon of the final scene.
 *
 * Sections tween the shared `thread` state with GSAP; <Thread /> renders it.
 */

export type ThreadState = {
  /** 0 = tangled knot, 1 = straight line */
  unravel: number;
  /** density of the tangle (1 = calm, 3 = overwhelmed) */
  chaos: number;
  /** centre of the knot / vertical position of the line, as viewport fractions */
  cx: number;
  cy: number;
  scale: number;
  opacity: number;
  /** wave amplitude of the straight line (fraction of viewport height) */
  amp: number;
  /** portion of the thread that is drawn (0–1) */
  draw: number;
  /** opacity of the warm secondary strand */
  tint: number;
};

export const thread: ThreadState = {
  unravel: 0,
  chaos: 1,
  cx: 0.5,
  cy: 0.5,
  scale: 1,
  opacity: 1,
  amp: 0,
  draw: 1,
  tint: 1,
};

export const POINTS = 360;
const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (x: number) => x * x * (3 - 2 * x);

export type PathOptions = {
  phase: number;
  size: number;
  yOffset: number;
  mouseX: number;
  mouseY: number;
};

export function buildPath(
  s: ThreadState,
  w: number,
  h: number,
  time: number,
  o: PathOptions,
): string {
  const count = Math.max(2, Math.floor(clamp(s.draw) * POINTS) + 1);
  const loops = 4.5 + s.chaos * 3.2;
  const rx = Math.min(w * 0.5, Math.min(w, h) * 0.55) * s.scale * o.size;
  const ry = Math.min(w, h) * 0.4 * s.scale * o.size;
  const cx = s.cx * w;
  const cy = s.cy * h;
  const ph = time * 0.22 + o.phase;
  const p = s.unravel;
  const reach = 150 + 60 * (1 - p);
  let d = "";

  for (let i = 0; i < count; i++) {
    const t = i / (POINTS - 1);
    const th = t * TAU * loops;
    const env = 0.78 + 0.22 * Math.sin(th * 0.11 + ph * 0.7);

    // — tangled state —
    let kx = cx + Math.sin(th + 1.3 * Math.sin(th * 0.23 + ph)) * env * rx;
    let ky =
      cy + Math.sin(th * 1.37 + 1.1 * Math.cos(th * 0.19 + ph * 1.3)) * env * ry;

    // the knot leans away from the pointer
    const dx = kx - o.mouseX;
    const dy = ky - o.mouseY;
    const dist = Math.hypot(dx, dy);
    if (dist < reach && dist > 0.001) {
      const f = (1 - dist / reach) ** 2 * 70 * (1 - p);
      kx += (dx / dist) * f;
      ky += (dy / dist) * f;
    }

    // — straight state (starts on the right, as Persian is read) —
    const lx = w * (1.06 - 1.12 * t);
    const ly =
      cy +
      o.yOffset +
      Math.sin(t * TAU * 2.4 + time * 0.9 + o.phase * 2) *
        s.amp *
        h *
        Math.sin(Math.PI * t);

    // the thread is pulled straight from its beginning
    const q = smooth(clamp(p * 1.6 - t * 0.6));
    const x = kx + (lx - kx) * q;
    const y = ky + (ly - ky) * q;
    d += (i === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1);
  }
  return d;
}
