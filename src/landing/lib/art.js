const TAU = Math.PI * 2;
const sm = (x) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const f = (n) => n.toFixed(1);
const poly = (pts) => pts.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y)}`).join("");
function loops(phase, depth, turns) {
  const pts = [];
  const steps = 420;
  const x0 = 30;
  const x1 = 570;
  const total = turns * TAU;
  const r = (x1 - x0) / total;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const a = u * total;
    const env = Math.pow(Math.sin(Math.PI * u), 0.8);
    const d = depth * env * (0.85 + 0.15 * Math.sin(a * 0.7 + phase));
    pts.push([x0 + r * a - d * Math.sin(a + phase), 100 - d * Math.cos(a + phase)]);
  }
  return poly(pts);
}
function braid(sign) {
  const pts = [];
  const steps = 260;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const amp = 34 * sm(u / 0.15) * (1 - sm((u - 0.5) / 0.3));
    const osc = Math.sin(TAU * 3.1 * u);
    const part = sm((u - 0.55) / 0.45) * 52;
    pts.push([30 + 540 * u, 100 + sign * (amp * osc - part)]);
  }
  return poly(pts);
}
function spiral() {
  const cx = 300;
  const cy = 100;
  const r0 = 92;
  const turns = 3;
  const pts = [[30, 100]];
  const steps = 260;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const th = Math.PI + u * turns * TAU;
    const r = r0 * Math.pow(1 - u, 0.9) + 3;
    pts.push([cx + r * Math.cos(th), cy + r * Math.sin(th)]);
  }
  return poly(pts);
}
function wave(phase, amp) {
  const pts = [];
  const steps = 240;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const env = Math.pow(Math.sin(Math.PI * u), 0.6);
    pts.push([30 + 540 * u, 100 + amp * env * Math.sin(TAU * 2.2 * u + phase)]);
  }
  return poly(pts);
}
export const ART = {
  thoughts: {
    paths: [
      { d: loops(0, 46, 5.2), tone: "accent" },
      { d: loops(1.3, 32, 4.6), tone: "warm", lag: 0.12 }
    ]
  },
  relations: {
    paths: [
      { d: braid(1), tone: "accent" },
      { d: braid(-1), tone: "ink", lag: 0.08 }
    ]
  },
  self: {
    paths: [{ d: spiral(), tone: "accent" }],
    dot: [297, 100]
  },
  decisions: {
    paths: [
      { d: "M30 100H215", tone: "ink" },
      { d: "M215 100C285 100 300 38 380 38S500 38 570 38", tone: "accent", lag: 0.2 },
      { d: "M215 100H440", tone: "ink", lag: 0.25 },
      { d: "M215 100C285 100 300 162 380 162S500 150 570 176", tone: "warm", lag: 0.3 }
    ],
    dot: [215, 100]
  },
  work: {
    paths: [
      {
        d: "M30 100H116V86H202V72H288V58H374V44H460V30H570",
        tone: "accent"
      },
      { d: "M30 100C200 100 330 112 570 170", tone: "ink", lag: 0.1 }
    ]
  },
  daily: {
    paths: [
      { d: wave(0, 34), tone: "accent" },
      { d: wave(1.6, 18), tone: "warm", lag: 0.15 }
    ],
    dot: [570, 100]
  }
};
