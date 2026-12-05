import { useId } from 'react';
import { GROWTH } from './Sprout';
import './sprout.css';

const LEAF = 'M0 0 C16 -26 52 -30 74 -14 C58 10 22 16 0 0 Z';

/**
 * Small, static sibling of the story illustration. It shows the same plant at the same
 * chapter, drawn on a 48-unit grid. No animation, no filters: it is free to render
 * on every screen.
 */
export default function SproutMark({
  stage = 'lightseed',
  size = 40,
  className = '',
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const g = GROWTH[stage];
  const dim = typeof size === 'number' ? `${size}px` : size;
  const stemTop = [41, 33.5, 27, 20.5, 17.5, 17.5][g];

  return (
    <span className={`sp sp-mark ${className}`.trim()} style={{ '--sp-size': dim }} aria-hidden="true">
      <svg viewBox="0 0 48 48" focusable="false">
        <defs>
          <linearGradient id={`${uid}l`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--sp-leaf-a)' }} />
            <stop offset="1" style={{ stopColor: 'var(--sp-leaf-b)' }} />
          </linearGradient>
          <radialGradient id={`${uid}m`} cx=".35" cy=".25" r=".95">
            <stop offset="0" style={{ stopColor: 'var(--sp-stone-a)' }} />
            <stop offset="1" style={{ stopColor: 'var(--sp-stone-b)' }} />
          </radialGradient>
          <radialGradient id={`${uid}o`} cx=".5" cy=".5" r=".5">
            <stop offset="0" stopColor="#fff3cc" stopOpacity=".95" />
            <stop offset=".4" stopColor="#ffc77a" stopOpacity=".5" />
            <stop offset="1" stopColor="#ffb060" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${uid}d`} cx=".5" cy=".4" r=".6">
            <stop offset="0" stopColor="#fff8e0" />
            <stop offset=".5" stopColor="#ffbd6c" />
            <stop offset="1" stopColor="#ec7f45" />
          </radialGradient>
        </defs>

        {/* light, growing with the chapter */}
        <circle cx="37" cy="11" r={6 + g * 1.6} fill={`url(#${uid}o)`} opacity={0.5 + g * 0.1} />

        {/* stone */}
        <path d="M10 41 C11 36 18 34 24 34 C30 34 37 36 38 41 C32 43 16 43 10 41 Z" fill={`url(#${uid}m)`} />

        {g === 0 ? (
          <g transform="translate(24 32.5)">
            <circle r="5" fill={`url(#${uid}o)`} />
            <ellipse rx="1.9" ry="2.7" fill={`url(#${uid}d)`} transform="rotate(72)" />
          </g>
        ) : (
          <g transform="translate(24 36)">
            <path
              d={`M0 0 C-.5 -3 .4 -${(36 - stemTop) * 0.62} .8 -${36 - stemTop}`}
              fill="none"
              stroke="var(--sp-stem-a)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            {g >= 1 && (
              <>
                <path d={LEAF} transform="translate(-.2 -3) scale(-.11 .11) rotate(-14)" fill={`url(#${uid}l)`} />
                <path d={LEAF} transform="translate(.2 -4) scale(.11) rotate(-10)" fill={`url(#${uid}l)`} />
              </>
            )}
            {g >= 2 && (
              <>
                <path d={LEAF} transform="translate(-.2 -8) scale(-.18 .18) rotate(-26)" fill={`url(#${uid}l)`} />
                <path d={LEAF} transform="translate(.4 -11.5) scale(.18) rotate(-20)" fill={`url(#${uid}l)`} />
              </>
            )}
            {g >= 3 && (
              <>
                <path d={LEAF} transform="translate(.8 -16) rotate(-62) scale(.1)" fill={`url(#${uid}l)`} />
                <path d={LEAF} transform="translate(.8 -16) scale(-.1 .1) rotate(-62)" fill={`url(#${uid}l)`} />
              </>
            )}
            {g >= 3 && (
              <g transform={`translate(.8 -${36 - stemTop + 2.4})`}>
                <circle r={g >= 4 ? 5.4 : 3} fill={`url(#${uid}o)`} />
                <ellipse rx={g >= 4 ? 1.9 : 1} ry={g >= 4 ? 2.7 : 1.5} fill={`url(#${uid}d)`} transform="rotate(10)" />
              </g>
            )}
          </g>
        )}
      </svg>
    </span>
  );
}
