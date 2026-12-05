import { useId } from 'react';
import './mood-sprout.css';

/**
 * Mood sprout — Home's living mood illustration, ported from the Theia mood
 * reference (`MoodSprout.tsx` + `shared.tsx`). Same sprout, same light, but the
 * weather and the plant's posture answer the mood level:
 *   0  rain under a low cloud, leaves drooping, light barely there
 *   1  grey and tired, the cloud is thinning
 *   2  mixed — light breaks through a drifting cloud
 *   3  clear sky, the plant lifts toward the light
 *   4  bright and open, the light high, sparkles in the air
 *
 * Every level parameter is a transform or an opacity that glides between
 * levels (CSS transitions), so dragging the slider feels continuous.
 *
 * Classes, custom properties and keyframes use the `ms-` prefix so they never
 * collide with the onboarding story sprout (`.sp-*` in sprout.css).
 */

const LEAF = 'M0 0 C16 -26 52 -30 74 -14 C58 10 22 16 0 0 Z';
const VEIN = 'M4 -2 C26 -12 48 -16 68 -14';
const STAR4 = 'M0 -5.5 L1.6 -1.6 L5.5 0 L1.6 1.6 L0 5.5 L-1.6 1.6 L-5.5 0 L-1.6 -1.6 Z';

/** Origin of the plant inside the 240 × 240 scene. */
const ROOT = { x: 120, y: 172 };
const H = 66;

/** Point on the stem curve at parameter t. */
function stemPoint(h, t) {
  const u = 1 - t;
  return {
    x: 3 * u * u * t * -3 + 3 * u * t * t * 2 + t * t * t * 4,
    y: 3 * u * u * t * (-0.3 * h) + 3 * u * t * t * (-0.64 * h) + t * t * t * -h,
  };
}
const stemPath = (h) => `M0 0 C-3 ${-0.3 * h} 2 ${-0.64 * h} 4 ${-h}`;

const LEVELS = [
  { lean: -9, grow: 0.84, droop: 26, seed: 0.74, seedGlow: 0.45, light: { x: 182, y: 72, s: 0.5, o: 0.32 }, cloud: { x: 150, y: 60, o: 1 }, rain: 1, backdrop: 0.4, motes: 0, rays: 0, sparkles: 0 },
  { lean: -5, grow: 0.9, droop: 14, seed: 0.84, seedGlow: 0.65, light: { x: 182, y: 68, s: 0.66, o: 0.55 }, cloud: { x: 160, y: 58, o: 0.85 }, rain: 0, backdrop: 0.6, motes: 0, rays: 0, sparkles: 0 },
  { lean: 0, grow: 0.97, droop: 0, seed: 0.94, seedGlow: 0.85, light: { x: 180, y: 58, s: 0.88, o: 0.82 }, cloud: { x: 205, y: 66, o: 0.5 }, rain: 0, backdrop: 0.8, motes: 2, rays: 0, sparkles: 0 },
  { lean: 2, grow: 1.02, droop: -9, seed: 1, seedGlow: 1, light: { x: 180, y: 50, s: 1, o: 1 }, cloud: { x: 240, y: 62, o: 0 }, rain: 0, backdrop: 0.95, motes: 3, rays: 0, sparkles: 0 },
  { lean: 4, grow: 1.07, droop: -16, seed: 1.1, seedGlow: 1, light: { x: 177, y: 42, s: 1.2, o: 1 }, cloud: { x: 250, y: 60, o: 0 }, rain: 0, backdrop: 1, motes: 4, rays: 1, sparkles: 1 },
];

const LEAVES = [
  { t: 0.39, side: -1, rot: -26, s: 0.78 },
  { t: 0.575, side: 1, rot: -20, s: 1 },
];

/** Dark-mode night sky; hidden entirely in the light palette. */
const STARS = [
  [34, 44, 1.2, 0],
  [62, 22, 1, 1.6],
  [196, 26, 1.1, 0.8],
  [214, 92, 1, 2.4],
  [20, 112, 0.9, 2],
  [92, 36, 0.8, 3],
];

const MOTES = [
  [18, 22, 0],
  [36, 4, 2],
  [6, -10, 4],
  [28, 30, 1],
];

const fade = (o) => ({ opacity: o });
const stop = (offset, color, opacity) => (
  <stop offset={offset} style={{ stopColor: color, stopOpacity: opacity }} />
);

function Defs({ u }) {
  return (
    <defs>
      <linearGradient id={`${u}l`} x1="0" y1="0" x2="1" y2="1">
        {stop(0, 'var(--ms-leaf-a)')}
        {stop(1, 'var(--ms-leaf-b)')}
      </linearGradient>
      <linearGradient id={`${u}s`} x1="0" y1="0" x2="0" y2="1">
        {stop(0, 'var(--ms-stem-a)')}
        {stop(1, 'var(--ms-stem-b)')}
      </linearGradient>
      <radialGradient id={`${u}m`} cx=".35" cy=".25" r=".95">
        {stop(0, 'var(--ms-stone-a)')}
        {stop(1, 'var(--ms-stone-b)')}
      </radialGradient>
      <radialGradient id={`${u}o`} cx=".5" cy=".5" r=".5">
        {stop(0, '#fff3cc', 0.95)}
        {stop(0.35, '#ffc77a', 0.55)}
        {stop(1, '#ffb060', 0)}
      </radialGradient>
      <radialGradient id={`${u}d`} cx=".5" cy=".4" r=".6">
        {stop(0, '#fff8e0')}
        {stop(0.5, '#ffbd6c')}
        {stop(1, '#ec7f45')}
      </radialGradient>
      <radialGradient id={`${u}b`} cx=".5" cy=".5" r=".5">
        {stop(0, 'var(--ms-backdrop)', 1)}
        {stop(1, 'var(--ms-backdrop)', 0)}
      </radialGradient>
      <filter id={`${u}bl`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="5" />
      </filter>
    </defs>
  );
}

function Leaf({ u, x, y, rot, s, side, delay = 0, droop }) {
  const place = side === 1
    ? `translate(${x} ${y}) rotate(${rot}) scale(${s})`
    : `translate(${x} ${y}) scale(${-s} ${s}) rotate(${rot})`;
  return (
    <g transform={place}>
      <g className="ms-droop" style={{ transform: `rotate(${droop}deg)` }}>
        <g className="ms-leafw" style={{ animationDelay: `${-delay}s` }}>
          <path d={LEAF} fill={`url(#${u}l)`} stroke="var(--ms-leaf-edge)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <path d={VEIN} fill="none" stroke="#fff" strokeOpacity=".48" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
}

const Glow = ({ u, r }) => <circle r={r} fill={`url(#${u}o)`} className="ms-pulse" />;

function Sparkle({ x, y, s = 1, delay = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path className="ms-twinkle ms-spark" d={STAR4} fill="#ffe2a8" style={{ animationDelay: `${-delay}s` }} />
    </g>
  );
}

export default function MoodSprout({ level, flip = false, palette, paused = false, className = '' }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, '');
  const lv = Math.max(0, Math.min(4, Math.round(Number(level) || 0)));
  const p = LEVELS[lv];
  const crown = [ROOT.x + 4, ROOT.y - H - 6];

  return (
    <span
      className={`ms ${className}`.trim()}
      data-level={lv}
      data-palette={palette}
      data-paused={paused ? 'true' : undefined}
      aria-hidden="true"
    >
      <svg viewBox="0 0 240 240" focusable="false">
        <Defs u={u} />
        <g transform={flip ? 'translate(240 0) scale(-1 1)' : undefined}>
          <g className="ms-level" style={fade(p.backdrop)}>
            <circle cx="122" cy="132" r="112" fill={`url(#${u}b)`} />
          </g>

          <g className="ms-stars">
            {STARS.map(([cx, cy, r, d]) => (
              <circle key={`${cx}-${cy}`} className="ms-twinkle" cx={cx} cy={cy} r={r} fill="var(--ms-star)" style={{ animationDelay: `${-d}s` }} />
            ))}
          </g>

          {/* Light */}
          <g className="ms-level" style={{ transform: `translate(${p.light.x}px, ${p.light.y}px) scale(${p.light.s})`, opacity: p.light.o }}>
            <g className="ms-level" style={fade(p.rays)}>
              <g className="ms-rays">
                {Array.from({ length: 10 }, (_, i) => (
                  <line key={i} x1="0" y1="18" x2="0" y2="52" stroke="var(--ms-ray)" strokeOpacity="var(--ms-ray-o)" strokeWidth="1.2" strokeLinecap="round" transform={`rotate(${i * 36})`} />
                ))}
              </g>
            </g>
            <Glow u={u} r={64} />
            <circle r="9" fill="var(--ms-core)" style={{ opacity: 'var(--ms-core-o)' }} />
          </g>

          {/* Weather */}
          <g className="ms-level" style={{ transform: `translate(${p.cloud.x}px, ${p.cloud.y}px)`, opacity: p.cloud.o }}>
            <g className="ms-drift">
              <ellipse cx="0" cy="9" rx="46" ry="6" fill="var(--ms-cloud-shade)" />
              <ellipse cx="-22" cy="4" rx="26" ry="11" fill="var(--ms-cloud)" />
              <ellipse cx="2" cy="-4" rx="22" ry="14" fill="var(--ms-cloud)" />
              <ellipse cx="24" cy="5" rx="24" ry="10" fill="var(--ms-cloud)" />
            </g>
            <g className="ms-level" style={fade(p.rain)}>
              {[-24, -8, 10, 26].map((x, i) => (
                <line
                  key={x}
                  className="ms-rain"
                  x1={x} y1="20" x2={x - 3} y2="30"
                  stroke="var(--ms-rain)" strokeWidth="1.6" strokeLinecap="round"
                  style={{ animationDelay: `${-i * 0.45}s` }}
                />
              ))}
            </g>
          </g>

          {/* Pollen motes rising from the crown */}
          <g className="ms-level" style={fade(p.motes ? 1 : 0)}>
            {MOTES.slice(0, Math.max(1, p.motes)).map(([dx, dy, d]) => (
              <circle key={`${dx}-${dy}`} className="ms-rise" cx={crown[0] + dx} cy={crown[1] + dy} r="1.6" fill="var(--ms-mote)" style={{ animationDelay: `${-d}s` }} />
            ))}
          </g>

          {/* Stone */}
          <ellipse cx="121" cy="201" rx="62" ry="7" fill="var(--ms-shadow)" style={{ opacity: 'var(--ms-shadow-o)' }} filter={`url(#${u}bl)`} />
          <path d="M62 198 C66 176 94 166 120 166 C148 166 174 176 178 198 C152 206 90 206 62 198 Z" fill={`url(#${u}m)`} stroke="var(--ms-stone-edge)" strokeWidth="1" />
          <ellipse cx="100" cy="177" rx="18" ry="5" fill="#fff" style={{ opacity: 'var(--ms-hl-o)' }} transform="rotate(-8 100 177)" filter={`url(#${u}bl)`} />
          <ellipse cx="156" cy="196" rx="9" ry="5" fill="var(--ms-pebble)" />

          {/* The plant */}
          <g transform={`translate(${ROOT.x} ${ROOT.y})`}>
            <g className="ms-level" style={{ transform: `rotate(${p.lean}deg) scaleY(${p.grow})` }}>
              <g className="ms-plant">
                <path d={stemPath(H)} fill="none" stroke={`url(#${u}s)`} strokeWidth="4.5" strokeLinecap="round" />
                {LEAVES.map((leaf, i) => {
                  const pt = stemPoint(H, leaf.t);
                  return (
                    <Leaf
                      key={leaf.t}
                      u={u}
                      x={pt.x - (leaf.side === -1 ? 1 : -1)}
                      y={pt.y}
                      rot={leaf.rot}
                      s={leaf.s}
                      side={leaf.side}
                      delay={i * 1.3}
                      droop={p.droop}
                    />
                  );
                })}
                <g transform={`translate(4 ${-(H - 8)})`}>
                  <g transform="rotate(-62) scale(.42)"><path d={LEAF} fill={`url(#${u}l)`} stroke="var(--ms-leaf-edge)" strokeWidth="1" vectorEffect="non-scaling-stroke" /></g>
                  <g transform="scale(-.42 .42) rotate(-62)"><path d={LEAF} fill={`url(#${u}l)`} stroke="var(--ms-leaf-edge)" strokeWidth="1" vectorEffect="non-scaling-stroke" /></g>
                </g>
                <g transform={`translate(4 ${-H - 6})`}>
                  <g className="ms-level" style={{ transform: `scale(${p.seed})` }}>
                    <g className="ms-level" style={fade(p.seedGlow)}>
                      <Glow u={u} r={22} />
                    </g>
                    <g className="ms-seed">
                      <ellipse rx="7.5" ry="10.5" fill={`url(#${u}d)`} transform="rotate(10)" />
                      <ellipse cx="-2" cy="-4" rx="2" ry="3.4" fill="#fff" opacity=".8" transform="rotate(10)" />
                    </g>
                  </g>
                  <g className="ms-level" style={fade(p.sparkles)}>
                    <Sparkle x={-30} y={-16} s={1} delay={0} />
                    <Sparkle x={28} y={-24} s={0.8} delay={1.6} />
                    <Sparkle x={24} y={14} s={0.6} delay={2.8} />
                  </g>
                </g>
              </g>
            </g>
          </g>
        </g>
      </svg>
    </span>
  );
}
