import { ScrollTrigger } from "./motion";
import { thread } from "./site4-thread";
const drivers = [];
const clamp = (v) => Math.min(1, Math.max(0, v));
export const easeInOut = (p) => p * p * (3 - 2 * p);
export function driveThread(st, from, to, opts = {}) {
  const d = {
    st,
    from,
    to,
    range: opts.range ?? [0, 1],
    ease: opts.ease ?? easeInOut
  };
  drivers.push(d);
  return () => {
    const i = drivers.indexOf(d);
    if (i >= 0) drivers.splice(i, 1);
  };
}
export function driveOnEnter(el, from, to, opts = {}) {
  const st = ScrollTrigger.create({
    trigger: el,
    start: "top bottom",
    end: "top top"
  });
  const off = driveThread(st, from, to, opts);
  return () => {
    off();
    st.kill();
  };
}
const BASE = {
  cy: 0.66,
  opacity: 1,
  amp: 0,
  draw: 0,
  tint: 1,
  wash: 1
};
export function applyThread(scroll) {
  Object.assign(thread, BASE);
  const ordered = [...drivers].sort((a, b) => a.st.start - b.st.start);
  for (const d of ordered) {
    const { start, end } = d.st;
    const span = end - start;
    if (span <= 0) continue;
    const p = (scroll - start) / span;
    const [a, b] = d.range;
    if (p < a) continue;
    const local = d.ease(clamp((p - a) / (b - a)));
    const keys = Object.keys(d.to);
    for (const k of keys) {
      const from = d.from[k] ?? thread[k];
      const to = d.to[k];
      thread[k] = from + (to - from) * local;
    }
  }
}
