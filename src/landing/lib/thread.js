export const N = 260;
const TAU = Math.PI * 2;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const lineX = (u, W) => W * 1.06 - u * W * 1.12;
function calmPts(L, y = 0.66, amp = 0.04) {
  const { W, H } = L;
  const a = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    a[i * 2] = lineX(u, W);
    a[i * 2 + 1] = H * y + Math.sin(u * TAU * 1.5 + 0.6) * H * amp + Math.sin(u * TAU * 0.7 + 2) * H * amp * 0.6;
  }
  return a;
}
function tanglePts(cx, cy, R) {
  const a = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const th = u * TAU * 5.5;
    const rr = R * (0.7 + 0.3 * Math.sin(u * TAU * 1.7 + 0.8));
    a[i * 2] = cx + rr * (Math.sin(th) + 0.38 * Math.sin(th * 2.13 + 1.1)) * 1.05;
    a[i * 2 + 1] = cy + rr * (Math.cos(th * 0.93 + 0.4) + 0.38 * Math.cos(th * 2.7 + 0.3)) * 0.92;
  }
  return a;
}
function jitterPts(L) {
  const { W, H } = L;
  const a = calmPts(L, 0.66, 0.035);
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const env = 0.55 + 0.45 * Math.sin(u * TAU * 2.4 + 1);
    a[i * 2 + 1] += Math.sin(u * TAU * 23 + 0.4) * H * 0.045 * env + Math.sin(u * TAU * 47 + 1.3) * H * 0.018;
    a[i * 2] += Math.sin(u * TAU * 31) * W * 4e-3;
  }
  return a;
}
function fogPts(L) {
  const { H } = L;
  const a = calmPts(L, 0.66, 0.085);
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    a[i * 2 + 1] += Math.sin(u * TAU * 3.1 + 0.2) * H * 0.04;
  }
  return a;
}
function loopsPts(L) {
  const { W, H, mobile } = L;
  const r = (mobile ? 0.045 : 0.07) * H;
  const turns = mobile ? 4.2 : 6;
  const a = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const ph = u * TAU * turns;
    const x0 = lineX(Math.min(1, u * 0.86 + 0.07), W);
    a[i * 2] = x0 + Math.sin(ph) * r * 1.15;
    a[i * 2 + 1] = H * 0.66 - Math.cos(ph) * r + r * 0.9;
  }
  return a;
}
const base = (over) => ({
  echo: 0,
  rot: 0,
  scale: 0,
  spread: 0,
  blur: 0,
  dash: 0,
  alive: 0.6,
  par: 0.1,
  cx: 0,
  cy: 0,
  ...over
});
export function makeStates(L, tangle) {
  const { W, H, mobile } = L;
  const tcx = mobile ? W * 0.5 : W * 0.28;
  const tcy = tangle ? (tangle.top + tangle.bottom) / 2 : H * 0.54;
  const radius = tangle
    ? Math.min(W * 0.27, H * 0.13, (tangle.bottom - tangle.top) / 4)
    : Math.min(W * 0.17, H * 0.27);
  const mid = { cx: W * 0.5, cy: H * 0.66 };
  return [
    // 0 — tangle (hero)
    {
      pts: tanglePts(tcx, tcy, radius),
      ...base({ echo: 1, rot: 0.55, scale: 0.13, alive: 1, par: 1, cx: tcx, cy: tcy })
    },
    // 1 — calm
    { pts: calmPts(L), ...base({ ...mid }) },
    // 2 — crowded thoughts
    {
      pts: jitterPts(L),
      ...base({ ...mid, echo: 1, rot: 0.012, spread: 1.2, alive: 0.8 })
    },
    // 3 — foggy feelings
    {
      pts: fogPts(L),
      ...base({ ...mid, echo: 0.85, rot: 0.01, spread: 2.4, blur: 5, alive: 1 })
    },
    // 4 — repetition
    {
      pts: loopsPts(L),
      ...base({ ...mid, echo: 0.55, spread: 1.4, alive: 0.5 })
    },
    // 5 — unspoken words (broken line)
    { pts: calmPts(L, 0.66, 0.05), ...base({ ...mid, dash: 1 }) },
    // 6 — calm again
    { pts: calmPts(L), ...base({ ...mid }) }
  ];
}
export function anchorOf(L) {
  const p = calmPts(L);
  return { x: p[N], y: p[N + 1] };
}
const scratch = new Float32Array(N * 2);
const mixed = new Float32Array(N * 2);
const ECHOES = 4;
function includeVerticalBounds(points, bounds) {
  for (let i = 1; i < points.length; i += 2) {
    bounds.top = Math.min(bounds.top, points[i]);
    bounds.bottom = Math.max(bounds.bottom, points[i]);
  }
}
function fitVertically(bounds, { top, bottom, amount }) {
  const height = bounds.bottom - bounds.top;
  const scale = Math.min(1, (bottom - top) / Math.max(1, height));
  const fittedTop = Math.min(Math.max(bounds.top, top), bottom - height * scale);
  const offset = fittedTop - bounds.top * scale;
  return `translate(0 ${offset * amount}) scale(1 ${lerp(1, scale, amount)})`;
}
function smoothPath(a) {
  let d = `M${a[0].toFixed(1)} ${a[1].toFixed(1)}`;
  for (let i = 1; i < N - 1; i++) {
    const x = a[i * 2];
    const y = a[i * 2 + 1];
    const nx = (x + a[i * 2 + 2]) / 2;
    const ny = (y + a[i * 2 + 3]) / 2;
    d += `Q${x.toFixed(1)} ${y.toFixed(1)} ${nx.toFixed(1)} ${ny.toFixed(1)}`;
  }
  d += `L${a[(N - 1) * 2].toFixed(1)} ${a[(N - 1) * 2 + 1].toFixed(1)}`;
  return d;
}
const SCALAR_KEYS = [
  "echo",
  "rot",
  "scale",
  "spread",
  "blur",
  "dash",
  "alive",
  "par",
  "cx",
  "cy"
];
export function computeFrame(f) {
  const { states, time, pointer, layout, verticalFit, drawA, drawB } = f;
  const pos = Math.min(states.length - 1, Math.max(0, f.pos));
  const i = Math.min(states.length - 2, Math.floor(pos));
  const t = pos - i;
  const A = states[i];
  const B = states[i + 1];
  const s = {};
  const ts = smooth(t);
  for (const k of SCALAR_KEYS) s[k] = lerp(A[k], B[k], ts);
  const st = f.stagger;
  for (let p = 0; p < N; p++) {
    const u = p / (N - 1);
    const local = smooth(t * (1 + st) - u * st);
    const wob = s.alive * 3.2;
    const ph = time * 0.7 + p * 0.09;
    mixed[p * 2] = lerp(A.pts[p * 2], B.pts[p * 2], local) + Math.sin(ph) * wob + pointer.x * 16 * s.par;
    mixed[p * 2 + 1] = lerp(A.pts[p * 2 + 1], B.pts[p * 2 + 1], local) + Math.cos(ph * 0.86 + 1) * wob + pointer.y * 12 * s.par;
  }
  // Fit the complete stroke and its echoes below the hero during the opening morph.
  const bounds = verticalFit ? { top: Infinity, bottom: -Infinity } : null;
  if (bounds) includeVerticalBounds(mixed, bounds);
  const main = smoothPath(mixed);
  const echoes = [];
  const unit = layout.H * 0.022;
  for (let j = 1; j <= ECHOES; j++) {
    const k = j - (ECHOES + 1) / 2;
    if (s.echo < 0.01) {
      echoes.push("");
      continue;
    }
    const ang = s.rot * k * s.echo;
    const c = Math.cos(ang);
    const sn = Math.sin(ang);
    const sc = 1 + s.scale * k * s.echo;
    const dy = k * s.spread * unit * s.echo;
    const dx = Math.sin(j * 1.9) * s.spread * unit * 0.6 * s.echo;
    for (let p = 0; p < N; p++) {
      const x = mixed[p * 2] - s.cx;
      const y = mixed[p * 2 + 1] - s.cy;
      scratch[p * 2] = s.cx + (x * c - y * sn) * sc + dx;
      scratch[p * 2 + 1] = s.cy + (x * sn + y * c) * sc + dy;
    }
    if (bounds) includeVerticalBounds(scratch, bounds);
    echoes.push(smoothPath(scratch));
  }
  let dashArray;
  let dashOffset;
  if (s.dash > 1e-3) {
    const dash = lerp(1, 0.06, smooth(s.dash));
    const gap = 0.032 * smooth(s.dash);
    dashArray = `${dash.toFixed(4)} ${gap.toFixed(4)}`;
    dashOffset = `${(-drawA).toFixed(4)}`;
  } else {
    const len = Math.max(1e-4, drawB - drawA);
    dashArray = `${len.toFixed(4)} 3`;
    dashOffset = `${(-drawA).toFixed(4)}`;
  }
  return {
    main,
    echoes,
    transform: verticalFit ? fitVertically(bounds, verticalFit) : "",
    echoOpacity: s.echo * 0.45,
    blur: s.blur,
    dashArray,
    dashOffset
  };
}
