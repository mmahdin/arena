/**
 * Hand-drawn thread gestures — one per topic. Each is a single gesture of the
 * same line that runs through the whole page (tangle, two lines meeting,
 * inward spiral, fork, climb, drift).
 */

const spiral = (() => {
  let d = "";
  const cx = 200;
  const cy = 130;
  for (let i = 0; i <= 140; i++) {
    const t = i / 140;
    const a = t * Math.PI * 2 * 3.4 - 0.6;
    const r = 118 * (1 - t) + 3;
    const x = cx + Math.cos(a) * r * 1.35;
    const y = cy + Math.sin(a) * r * 0.95;
    d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
})();

type G = { main: string[]; accent?: string[]; dot?: [number, number] };

const GLYPHS: Record<string, G> = {
  thoughts: {
    main: [
      "M18 170 C50 40 150 30 128 120 C108 205 22 170 92 105 C160 45 240 62 222 142 C204 220 128 200 168 136 C206 78 306 86 304 160 C302 216 246 222 250 182 C254 150 296 146 384 150",
    ],
  },
  relations: {
    main: ["M18 215 C130 215 150 70 205 135 S300 215 384 80"],
    accent: ["M18 70 C130 70 150 205 205 135 S300 55 384 190"],
  },
  self: { main: [spiral], dot: [200, 130] },
  decisions: {
    main: ["M18 130 C120 130 170 130 215 130 C285 130 300 50 384 40"],
    accent: ["M215 130 C285 130 300 210 384 220"],
    dot: [215, 130],
  },
  work: {
    main: ["M18 232 H110 V182 H200 V132 H290 V82 H384"],
    accent: ["M18 202 H80 V152 H170 V102 H260 V52 H384"],
  },
  daily: {
    main: ["M18 130 C80 80 140 80 200 130 S320 180 384 130"],
    dot: [384, 130],
  },
};

export default function Glyph({ id }: { id: string }) {
  const g = GLYPHS[id];
  if (!g) return null;
  return (
    <svg className="glyph" viewBox="0 0 400 260" aria-hidden="true" focusable="false">
      {g.accent?.map((d, i) => (
        <path key={`a${i}`} className="gp gp-accent" pathLength={1} d={d} />
      ))}
      {g.main.map((d, i) => (
        <path key={`m${i}`} className="gp gp-main" pathLength={1} d={d} />
      ))}
      {g.dot && <circle className="gd" cx={g.dot[0]} cy={g.dot[1]} r="7" />}
    </svg>
  );
}
