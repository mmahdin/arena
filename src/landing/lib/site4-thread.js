export const thread = {
  cy: 0.66,
  opacity: 1,
  amp: 0,
  draw: 0,
  tint: 1,
  wash: 1
};
export const POINTS = 220;
const TAU = Math.PI * 2;
export function buildPath(s, w, h, time, o) {
  const draw = Math.min(1, Math.max(0, s.draw));
  if (draw < 2e-3) return "M0 0";
  const t0 = 0.5 - draw / 2;
  const t1 = 0.5 + draw / 2;
  const n = Math.max(2, Math.ceil(POINTS * draw));
  const cy = s.cy * h + o.yOffset * Math.min(1, draw * 3);
  const amp = s.amp * h;
  const reach = Math.min(220, w * 0.3);
  let d = "";
  for (let i = 0; i <= n; i++) {
    const t = t0 + (t1 - t0) * (i / n);
    const x = w * (1.04 - 1.08 * t);
    let y = cy + Math.sin(t * TAU * 2.2 + time * 0.8 + o.phase * 2) * amp * Math.sin(Math.PI * t) + // a barely-there breath, so the line never feels frozen
    Math.sin(t * TAU * 1.3 + time * 0.45 + o.phase) * 1.6;
    const dx = x - o.mouseX;
    if (Math.abs(dx) < reach) {
      const dy = o.mouseY - y;
      const near = Math.max(0, 1 - Math.abs(dy) / (h * 0.3));
      const k = 0.5 + 0.5 * Math.cos(Math.PI * dx / reach);
      y += Math.max(-26, Math.min(26, dy * 0.16)) * k * near;
    }
    d += (i === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1);
  }
  return d;
}
