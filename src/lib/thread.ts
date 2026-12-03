/**
 * The "Thread" — Theia's visual metaphor.
 *
 * A single continuous line that starts as a tangled scribble (a mind full of
 * thoughts), calms down, and then passes through different emotional states
 * (crowded, foggy, looping, broken) before finally resolving into light.
 *
 * Everything here is pure maths: it produces point arrays and SVG path strings
 * so a scroll timeline can morph between states without any library.
 */

export const N = 260;
const TAU = Math.PI * 2;

export type Layout = { W: number; H: number; mobile: boolean };

export type Scalars = {
  echo: number; // visibility of the echo copies
  rot: number; // rotation spread between echoes (radians)
  scale: number; // scale spread between echoes
  spread: number; // vertical spread between echoes (× H*0.022)
  blur: number; // blur applied to the whole thread (px)
  dash: number; // 0 solid → 1 broken pattern
  alive: number; // idle breathing amount
  par: number; // pointer parallax amount
  cx: number; // echo centre
  cy: number;
};

export type ThreadState = Scalars & { pts: Float32Array };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/* ---- geometry generators ----------------------------------------------- */

/** x runs right → left (RTL reading direction) */
const lineX = (u: number, W: number) => W * 1.06 - u * W * 1.12;

function calmPts(L: Layout, y = 0.66, amp = 0.04): Float32Array {
  const { W, H } = L;
  const a = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    a[i * 2] = lineX(u, W);
    a[i * 2 + 1] =
      H * y +
      Math.sin(u * TAU * 1.5 + 0.6) * H * amp +
      Math.sin(u * TAU * 0.7 + 2) * H * amp * 0.6;
  }
  return a;
}

function tanglePts(L: Layout): Float32Array {
  const { W, H, mobile } = L;
  const cx = mobile ? W * 0.5 : W * 0.28;
  const cy = mobile ? H * 0.77 : H * 0.54;
  const R = mobile ? Math.min(W * 0.27, H * 0.13) : Math.min(W * 0.17, H * 0.27);
  const a = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const th = u * TAU * 5.5;
    const rr = R * (0.7 + 0.3 * Math.sin(u * TAU * 1.7 + 0.8));
    a[i * 2] =
      cx + rr * (Math.sin(th) + 0.38 * Math.sin(th * 2.13 + 1.1)) * 1.05;
    a[i * 2 + 1] =
      cy + rr * (Math.cos(th * 0.93 + 0.4) + 0.38 * Math.cos(th * 2.7 + 0.3)) * 0.92;
  }
  return a;
}

function jitterPts(L: Layout): Float32Array {
  const { W, H } = L;
  const a = calmPts(L, 0.66, 0.035);
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const env = 0.55 + 0.45 * Math.sin(u * TAU * 2.4 + 1);
    a[i * 2 + 1] +=
      Math.sin(u * TAU * 23 + 0.4) * H * 0.045 * env +
      Math.sin(u * TAU * 47 + 1.3) * H * 0.018;
    a[i * 2] += Math.sin(u * TAU * 31) * W * 0.004;
  }
  return a;
}

function fogPts(L: Layout): Float32Array {
  const { H } = L;
  const a = calmPts(L, 0.66, 0.085);
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    a[i * 2 + 1] += Math.sin(u * TAU * 3.1 + 0.2) * H * 0.04;
  }
  return a;
}

function loopsPts(L: Layout): Float32Array {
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

const base = (over: Partial<Scalars>): Scalars => ({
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
  ...over,
});

export function makeStates(L: Layout): ThreadState[] {
  const { W, H, mobile } = L;
  const tcx = mobile ? W * 0.5 : W * 0.28;
  const tcy = mobile ? H * 0.77 : H * 0.54;
  const mid = { cx: W * 0.5, cy: H * 0.66 };
  return [
    // 0 — tangle (hero)
    {
      pts: tanglePts(L),
      ...base({ echo: 1, rot: 0.55, scale: 0.13, alive: 1, par: 1, cx: tcx, cy: tcy }),
    },
    // 1 — calm
    { pts: calmPts(L), ...base({ ...mid }) },
    // 2 — crowded thoughts
    {
      pts: jitterPts(L),
      ...base({ ...mid, echo: 1, rot: 0.012, spread: 1.2, alive: 0.8 }),
    },
    // 3 — foggy feelings
    {
      pts: fogPts(L),
      ...base({ ...mid, echo: 0.85, rot: 0.01, spread: 2.4, blur: 5, alive: 1 }),
    },
    // 4 — repetition
    {
      pts: loopsPts(L),
      ...base({ ...mid, echo: 0.55, spread: 1.4, alive: 0.5 }),
    },
    // 5 — unspoken words (broken line)
    { pts: calmPts(L, 0.66, 0.05), ...base({ ...mid, dash: 1 }) },
    // 6 — calm again
    { pts: calmPts(L), ...base({ ...mid }) },
  ];
}

/** Where the thread collapses into a single point of light */
export function anchorOf(L: Layout) {
  const p = calmPts(L);
  return { x: p[N], y: p[N + 1] };
}

/* ---- frame computation -------------------------------------------------- */

export type Frame = {
  main: string;
  echoes: string[];
  echoOpacity: number;
  blur: number;
  dashArray: string;
  dashOffset: string;
};

const scratch = new Float32Array(N * 2);
const mixed = new Float32Array(N * 2);
const ECHOES = 4;

function smoothPath(a: Float32Array): string {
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

const SCALAR_KEYS: (keyof Scalars)[] = [
  "echo",
  "rot",
  "scale",
  "spread",
  "blur",
  "dash",
  "alive",
  "par",
  "cx",
  "cy",
];

export type FrameInput = {
  states: ThreadState[];
  pos: number; // 0 … states.length-1
  stagger: number; // how far the morph travels along the line
  time: number; // seconds, for idle breathing
  pointer: { x: number; y: number }; // -1 … 1
  layout: Layout;
  drawA: number; // visible range of the line (0…1)
  drawB: number;
};

export function computeFrame(f: FrameInput): Frame {
  const { states, time, pointer, layout, drawA, drawB } = f;
  const pos = Math.min(states.length - 1, Math.max(0, f.pos));
  const i = Math.min(states.length - 2, Math.floor(pos));
  const t = pos - i;
  const A = states[i];
  const B = states[i + 1];

  // scalar blend (no stagger)
  const s = {} as Scalars;
  const ts = smooth(t);
  for (const k of SCALAR_KEYS) s[k] = lerp(A[k], B[k], ts);

  // point blend with stagger — the change travels along the line
  const st = f.stagger;
  for (let p = 0; p < N; p++) {
    const u = p / (N - 1);
    const local = smooth(t * (1 + st) - u * st);
    const wob = s.alive * 3.2;
    const ph = time * 0.7 + p * 0.09;
    mixed[p * 2] =
      lerp(A.pts[p * 2], B.pts[p * 2], local) +
      Math.sin(ph) * wob +
      pointer.x * 16 * s.par;
    mixed[p * 2 + 1] =
      lerp(A.pts[p * 2 + 1], B.pts[p * 2 + 1], local) +
      Math.cos(ph * 0.86 + 1) * wob +
      pointer.y * 12 * s.par;
  }

  const main = smoothPath(mixed);

  const echoes: string[] = [];
  const unit = layout.H * 0.022;
  for (let j = 1; j <= ECHOES; j++) {
    const k = j - (ECHOES + 1) / 2; // -1.5 … 1.5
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
    echoes.push(smoothPath(scratch));
  }

  // dash / draw range (path uses pathLength=1)
  let dashArray: string;
  let dashOffset: string;
  if (s.dash > 0.001) {
    const dash = lerp(1, 0.06, smooth(s.dash));
    const gap = 0.032 * smooth(s.dash);
    dashArray = `${dash.toFixed(4)} ${gap.toFixed(4)}`;
    dashOffset = `${(-drawA).toFixed(4)}`;
  } else {
    const len = Math.max(0.0001, drawB - drawA);
    dashArray = `${len.toFixed(4)} 3`;
    dashOffset = `${(-drawA).toFixed(4)}`;
  }

  return {
    main,
    echoes,
    echoOpacity: s.echo * 0.6,
    blur: s.blur,
    dashArray,
    dashOffset,
  };
}
