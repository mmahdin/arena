import { ScrollTrigger } from "@/lib/motion";
import { thread, type ThreadState } from "@/lib/site4-thread";

/**
 * Deterministic thread choreography.
 *
 * Instead of letting several scrubbed timelines fight over one shared object,
 * each chapter registers a "driver": a scroll range plus from/to values.
 * On every frame the thread state is recomputed from the scroll position
 * alone (drivers are applied in page order, later ones win), so the result
 * is identical scrolling down, scrolling up, or jumping via anchors.
 */

type Keys = Partial<Omit<ThreadState, "draw">>;

type Driver = {
  st: ScrollTrigger;
  from: Keys;
  to: Keys;
  range: [number, number];
  ease: (p: number) => number;
};

const drivers: Driver[] = [];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const easeInOut = (p: number) => p * p * (3 - 2 * p);

export function driveThread(
  st: ScrollTrigger,
  from: Keys,
  to: Keys,
  opts: { range?: [number, number]; ease?: (p: number) => number } = {},
) {
  const d: Driver = {
    st,
    from,
    to,
    range: opts.range ?? [0, 1],
    ease: opts.ease ?? ((p) => p),
  };
  drivers.push(d);
  return () => {
    const i = drivers.indexOf(d);
    if (i >= 0) drivers.splice(i, 1);
  };
}

/** A driver spanning the scroll distance in which `el` travels into place. */
export function driveOnEnter(
  el: Element,
  from: Keys,
  to: Keys,
  ease?: (p: number) => number,
) {
  const st = ScrollTrigger.create({
    trigger: el,
    start: "top bottom",
    end: "top top",
  });
  const off = driveThread(st, from, to, { ease });
  return () => {
    off();
    st.kill();
  };
}

const BASE: Keys = {
  unravel: 1,
  chaos: 1,
  cx: 0.5,
  cy: 0.72,
  scale: 1,
  opacity: 1,
  amp: 0,
  tint: 1,
};

export function applyThread(scroll: number) {
  Object.assign(thread, BASE);
  const ordered = [...drivers].sort((a, b) => a.st.start - b.st.start);
  for (const d of ordered) {
    const { start, end } = d.st;
    const span = end - start;
    if (span <= 0) continue;
    const p = (scroll - start) / span;
    if (p < d.range[0]) continue;
    const [a, b] = d.range;
    const local = d.ease(clamp((p - a) / (b - a)));
    const keys = Object.keys(d.to) as (keyof Keys)[];
    for (const k of keys) {
      const from = d.from[k] ?? thread[k];
      const to = d.to[k] as number;
      thread[k] = (from as number) + (to - (from as number)) * local;
    }
  }
}
