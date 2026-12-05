import { useEffect, useId, useRef, useState } from 'react';
import './sprout.css';

/**
 * Lightseed Sprout — the onboarding story.
 *
 * One parametric SVG. Every part (stem, cotyledons, leaves, crown seed, light, rays,
 * pollen) is always in the DOM and grows in or out through CSS transforms, so moving
 * from one chapter to the next *grows* the plant instead of swapping pictures.
 * Only transform and opacity are ever animated, which keeps it cheap on phones.
 *
 *   seed → sprout → sapling → budding → lightseed → bloom
 *
 * The seed chapter is the very first image of the app, so it must read as a
 * promise: a seed tucked into the soil, just cracked open by a curling shoot.
 * The real, coloured plant is earned chapter by chapter.
 *
 * Light and dark have their own lighting (see sprout.css): a golden daylight sun
 * on light surfaces, a soft moonlit glow on dark ones.
 *
 * `vitality` (0‥4) is used by the mood step: low values bow the plant, drop its leaves
 * and dim the light; 4 is the full, upright, glowing sprout.
 */

export const GROWTH = {
  seed: 0,
  sprout: 1,
  sapling: 2,
  budding: 3,
  lightseed: 4,
  bloom: 5,
};

const STEM = [0, 0.3, 0.6, 1, 1, 1];
const SUN_SCALE = [0.5, 0.62, 0.74, 0.88, 1, 1.12];
const SUN_OPACITY = [0.55, 0.65, 0.76, 0.88, 1, 1];
const CROWN = [0, 0, 0, 0.42, 1, 1.12];

const LEAF = 'M0 0 C16 -26 52 -30 74 -14 C58 10 22 16 0 0 Z';
const VEIN = 'M4 -2 C26 -12 48 -16 68 -14';

export default function Sprout({
  stage,
  vitality = 4,
  reveal = false,
  interactive = false,
  className = '',
  label = 'یک جوانهٔ کوچک که به سمت نور خم شده و دانه‌ای درخشان دارد',
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const target = GROWTH[stage];
  const [g, setG] = useState(reveal ? Math.max(0, target - 1) : target);
  const rootRef = useRef(null);

  // Grow into the target chapter (on mount when `reveal`, and whenever it changes).
  useEffect(() => {
    if (g === target) return;
    const t = window.setTimeout(() => setG(target), reveal ? 260 : 0);
    return () => window.clearTimeout(t);
  }, [target, g, reveal]);

  // Pause every animation while off-screen.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => {
      el.classList.toggle('sp--idle', !entry.isIntersecting);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The light glances toward the pointer. Skipped on touch so phones stay idle.
  useEffect(() => {
    const el = rootRef.current;
    if (!interactive || !el || !window.matchMedia('(pointer: fine)').matches) return;
    let frame = 0;
    const move = (e) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const x = (e.clientX / window.innerWidth - 0.5) * 2;
        const y = (e.clientY / window.innerHeight - 0.5) * 2;
        el.style.setProperty('--lx', x.toFixed(3));
        el.style.setProperty('--ly', y.toFixed(3));
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [interactive]);

  const vit = Math.max(0, Math.min(4, vitality));
  const droop = (4 - vit) / 4; // 0 upright … 1 worn down
  const warmth = 0.38 + 0.62 * (vit / 4); // scales the light & seed glow
  const on = (from, delay = 0) =>
    ({ '--on': g >= from ? 1 : 0, '--d': `${delay}s` });

  const rootStyle = {
    '--droop': droop.toFixed(3),
    '--stem': STEM[g],
    '--sun-s': (SUN_SCALE[g] * (0.72 + 0.28 * (vit / 4))).toFixed(3),
    '--sun-o': (SUN_OPACITY[g] * warmth).toFixed(3),
    '--crown': CROWN[g],
    '--glow': warmth.toFixed(3),
    '--motes': g >= 4 ? Math.max(0.25, vit / 4) : 0,
    '--motes-extra': g >= 5 ? 1 : 0,
    '--rays': g >= 5 ? 1 : 0,
    '--rest': g === 0 ? 1 : 0,
  };

  const id = (k) => `${uid}${k}`;
  const url = (k) => `url(#${id(k)})`;

  return (
    <div
      ref={rootRef}
      className={`sp ${reveal ? 'sp--reveal' : ''} ${className}`.trim()}
      style={rootStyle}
      data-stage={stage}
    >
      <svg viewBox="0 0 240 240" role="img" aria-label={label} focusable="false">
        <defs>
          <linearGradient id={id('l')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--sp-leaf-a)' }} />
            <stop offset="1" style={{ stopColor: 'var(--sp-leaf-b)' }} />
          </linearGradient>
          <linearGradient id={id('s')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--sp-stem-a)' }} />
            <stop offset="1" style={{ stopColor: 'var(--sp-stem-b)' }} />
          </linearGradient>
          <radialGradient id={id('m')} cx=".35" cy=".25" r=".95">
            <stop offset="0" style={{ stopColor: 'var(--sp-stone-a)' }} />
            <stop offset="1" style={{ stopColor: 'var(--sp-stone-b)' }} />
          </radialGradient>
          <radialGradient id={id('o')} cx=".5" cy=".5" r=".5">
            <stop offset="0" style={{ stopColor: 'var(--sp-glow-a)', stopOpacity: 'var(--sp-glow-a-o)' }} />
            <stop offset=".35" style={{ stopColor: 'var(--sp-glow-b)', stopOpacity: 'var(--sp-glow-b-o)' }} />
            <stop offset="1" style={{ stopColor: 'var(--sp-glow-b)', stopOpacity: 0 }} />
          </radialGradient>
          <radialGradient id={id('h')} cx=".5" cy=".5" r=".5">
            <stop offset="0" style={{ stopColor: 'var(--sp-halo-a)', stopOpacity: 'var(--sp-halo-a-o)' }} />
            <stop offset=".22" style={{ stopColor: 'var(--sp-halo-a)', stopOpacity: 'var(--sp-halo-b-o)' }} />
            <stop offset=".55" style={{ stopColor: 'var(--sp-halo-b)', stopOpacity: 'var(--sp-halo-c-o)' }} />
            <stop offset="1" style={{ stopColor: 'var(--sp-halo-b)', stopOpacity: 0 }} />
          </radialGradient>
          <radialGradient id={id('c')} cx=".4" cy=".35" r=".7">
            <stop offset="0" style={{ stopColor: 'var(--sp-core-a)' }} />
            <stop offset="1" style={{ stopColor: 'var(--sp-core-b)' }} />
          </radialGradient>
          <radialGradient id={id('d')} cx=".5" cy=".4" r=".6">
            <stop offset="0" stopColor="#fff8e0" />
            <stop offset=".5" stopColor="#ffbd6c" />
            <stop offset="1" stopColor="#ec7f45" />
          </radialGradient>
          <filter id={id('bl')} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>

        {/* Night sky: a few stars, dark mode only */}
        <g className="sp-stars" aria-hidden="true">
          {[
            [34, 44, 1.4, 0],
            [66, 26, 1, 1.2],
            [22, 92, 1.1, 2.1],
            [92, 54, 0.9, 0.6],
            [205, 120, 1, 1.8],
          ].map(([x, y, r, d]) => (
            <circle key={`${x}${y}`} className="sp-twinkle" cx={x} cy={y} r={r} fill="var(--sp-mote)" style={{ animationDelay: `-${d}s` }} />
          ))}
        </g>

        {/* The light the sprout leans toward */}
        <g transform="translate(180 58)">
          <g className="sp-look" style={{ '--k': 3 }}>
            <g className="sp-sun">
              <g className="sp-rays" aria-hidden="true">
                <g className="sp-spin">
                  {Array.from({ length: 10 }, (_, i) => (
                    <line
                      key={i}
                      x1="0" y1="-19" x2="0" y2={i % 2 ? -28 : -33}
                      transform={`rotate(${i * 36})`}
                      stroke="var(--sp-ray)" strokeWidth="1.6" strokeLinecap="round"
                    />
                  ))}
                </g>
              </g>
              <circle r="64" fill={url('h')} className="sp-pulse" />
              <circle r="10" fill={url('c')} opacity="var(--sp-sun-core)" />
            </g>
          </g>
        </g>

        {/* Pollen */}
        <g className="sp-motes" aria-hidden="true">
          {[
            [150, 110, 0], [168, 90, 2], [138, 76, 4],
          ].map(([x, y, d]) => (
            <circle key={`${x}${y}`} className="sp-rise" cx={x} cy={y} r="1.6" fill="var(--sp-mote)" style={{ animationDelay: `-${d}s` }} />
          ))}
          <g className="sp-motes-extra">
            {[
              [100, 120, 1], [186, 130, 3], [124, 62, 5],
            ].map(([x, y, d]) => (
              <circle key={`${x}${y}`} className="sp-rise" cx={x} cy={y} r="1.3" fill="var(--sp-mote)" style={{ animationDelay: `-${d}s` }} />
            ))}
          </g>
        </g>

        {/* The seed, tucked into the soil and just cracking open */}
        <g transform="translate(120 159)">
          <g className="sp-rest">
            <circle cy="-4" r="24" fill={url('o')} className="sp-pulse" />
            <g className="sp-seed-rock">
              <ellipse rx="10" ry="13.5" fill={url('d')} transform="rotate(-8)" />
              <ellipse cx="-3.6" cy="-4" rx="2.4" ry="4.4" fill="#fff" opacity=".75" transform="rotate(-8)" />
              <path d="M2.5 -12.5 L.4 -8 L3 -4.5 L1 -.5" fill="none" stroke="var(--sp-crack)" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
              {/* the first shoot, curling out of the crack */}
              <g className="sp-shoot">
                <path d="M2.4 -12.4 C3.4 -19 1 -24 -3.2 -24.6" fill="none" stroke={url('s')} strokeWidth="2.6" strokeLinecap="round" />
                <path d={LEAF} transform="translate(-3 -24.6) scale(-.15 .15) rotate(28)" fill={url('l')} />
              </g>
            </g>
          </g>
        </g>

        {/* Ground */}
        <ellipse cx="121" cy="201" rx="62" ry="7" fill="var(--sp-shadow)" opacity="var(--sp-shadow-o)" filter={url('bl')} />
        <path d="M62 198 C66 176 94 166 120 166 C148 166 174 176 178 198 C152 206 90 206 62 198 Z" fill={url('m')} />
        <ellipse cx="100" cy="177" rx="18" ry="5" fill="#fff" opacity="var(--sp-sheen)" transform="rotate(-8 100 177)" filter={url('bl')} />
        <ellipse cx="156" cy="196" rx="9" ry="5" fill="var(--sp-pebble)" />

        {/* Moss tufts on the stone — appear once the plant is established */}
        <g transform="translate(86 184)">
          <g className="sp-part" style={on(3, 0.5)}>
            {[-6, -2, 2, 6].map((x, i) => (
              <path
                key={x}
                d={`M${x} 0 C${x + (i % 2 ? 1 : -1) * 2} -5 ${x + (i % 2 ? 3 : -3)} -8 ${x + (i % 2 ? 4 : -4)} -${9 + i}`}
                fill="none" stroke="var(--sp-stem-a)" strokeWidth="1.6" strokeLinecap="round"
              />
            ))}
          </g>
        </g>

        {/* The plant */}
        <g transform="translate(120 172)">
          <g className="sp-bow">
            <g className="sp-plant">
              <path
                className="sp-stem"
                d="M0 0 C-3 -20 2 -42 4 -66"
                pathLength={1}
                fill="none"
                stroke={url('s')}
                strokeWidth="4.5"
                strokeLinecap="round"
              />

              {/* Cotyledons — the very first pair */}
              <g transform="translate(-1 -12) scale(-.48 .48) rotate(-14)">
                <g className="sp-part" style={on(1, 0.25)}><g className="sp-droop"><g className="sp-leafw" style={{ animationDelay: '-1s' }}>
                  <path d={LEAF} fill={url('l')} />
                </g></g></g>
              </g>
              <g transform="translate(1 -15) scale(.48) rotate(-10)">
                <g className="sp-part" style={on(1, 0.35)}><g className="sp-droop"><g className="sp-leafw">
                  <path d={LEAF} fill={url('l')} />
                </g></g></g>
              </g>

              {/* First true leaves */}
              <g transform="translate(-1 -26) scale(-.78 .78) rotate(-26)">
                <g className="sp-part" style={on(2, 0.3)}><g className="sp-droop"><g className="sp-leafw" style={{ animationDelay: '-2s' }}>
                  <path d={LEAF} fill={url('l')} />
                  <path d={VEIN} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1.4" strokeLinecap="round" />
                </g></g></g>
              </g>
              <g transform="translate(2 -38) rotate(-20)">
                <g className="sp-part" style={on(2, 0.45)}><g className="sp-droop"><g className="sp-leafw">
                  <path d={LEAF} fill={url('l')} />
                  <path d={VEIN} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.4" strokeLinecap="round" />
                </g></g></g>
              </g>

              {/* Young top leaves */}
              <g transform="translate(4 -58) rotate(-62) scale(.42)">
                <g className="sp-part" style={on(3, 0.35)}><g className="sp-droop"><path d={LEAF} fill={url('l')} /></g></g>
              </g>
              <g transform="translate(4 -58) scale(-.42 .42) rotate(-62)">
                <g className="sp-part" style={on(3, 0.45)}><g className="sp-droop"><path d={LEAF} fill={url('l')} /></g></g>
              </g>

              {/* The lightseed in the crown: a bud at first, then fully lit */}
              <g transform="translate(4 -72)">
                <g className="sp-crown">
                  <circle r="22" fill={url('o')} className="sp-pulse sp-crown-halo" />
                  <g transform="rotate(10)">
                    <ellipse rx="7.5" ry="10.5" fill={url('d')} />
                    <ellipse cx="-2" cy="-4" rx="2" ry="3.4" fill="#fff" opacity=".8" />
                  </g>
                </g>
              </g>
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
