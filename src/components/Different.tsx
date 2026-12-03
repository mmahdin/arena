"use client";

import { useRef } from "react";
import { DIFFERENT } from "@/content/site4-lower";
import { registerGsap, useIsoLayoutEffect, gsap, prefersReducedMotion } from "@/lib/motion";
import { fa, sceneTrigger } from "@/lib/site4-scene";

const TAU = Math.PI * 2;
const f = (n: number) => n.toFixed(1);
const C = 260; // centre of the ring drawing
const RINGS = 7;
const TICKS = 60;
const RING_PTS = 96;

/** Two voices weaving back and forth, widening as the exchange grows. */
function ribbon(phase: number) {
  let d = "";
  const n = 220;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const amp = 18 + 104 * u;
    const x = 460 - 400 * u;
    const y = 318 + amp * Math.sin(TAU * 3.3 * u + phase);
    d += `${i ? "L" : "M"}${f(x)} ${f(y)}`;
  }
  return d;
}

/**
 * One year-ring of understanding. `warp` bends it from an even circle into
 * something specific to one person (off-centre, uneven).
 */
function ringPath(i: number, warp: number) {
  const grow = 0.5 + i / (RINGS - 1);
  const r0 = 34 + i * 27;
  const cx = C + warp * i * 2.4;
  const cy = C - warp * i * 1.6;
  let d = "";
  for (let a = 0; a <= RING_PTS; a++) {
    const th = (a / RING_PTS) * TAU;
    const hand = 0.018 * Math.sin(7 * th + i * 1.7) + 0.012 * Math.sin(11 * th + i);
    const own =
      warp *
      grow *
      (0.15 * Math.sin(2 * th + i * 0.45 + 0.6) +
        0.09 * Math.sin(3 * th + 1.1 + i * 0.3) +
        0.055 * Math.sin(5 * th + i * 0.9));
    const r = r0 * (1 + hand + own);
    d += `${a ? "L" : "M"}${f(cx + r * Math.cos(th))} ${f(cy + r * Math.sin(th))}`;
  }
  return d + "Z";
}

const tickLine = (i: number) => {
  const th = (i / TICKS) * TAU - Math.PI / 2;
  const r1 = 214;
  const r2 = i % 5 === 0 ? 232 : 224;
  return {
    x1: f(C + r1 * Math.cos(th)),
    y1: f(C + r1 * Math.sin(th)),
    x2: f(C + r2 * Math.cos(th)),
    y2: f(C + r2 * Math.sin(th)),
  };
};

export default function Different() {
  const root = useRef<HTMLElement>(null);

  useIsoLayoutEffect(() => {
    registerGsap();
    const el = root.current;
    if (!el) return;
    const still = prefersReducedMotion();

    const ctx = gsap.context(() => {
      sceneTrigger(el, "diff");
      if (still) return;

      const items = Array.from(el.querySelectorAll<HTMLElement>(".dv"));
      const rings = Array.from(el.querySelectorAll<SVGPathElement>(".st-ring"));
      const marker = el.querySelector<SVGCircleElement>(".st-marker")!;
      const warp = { v: 0 };
      const orbit = { a: -90 };

      const drawRings = () => rings.forEach((r, i) => r.setAttribute("d", ringPath(i, warp.v)));
      const drawMarker = () => {
        const th = (orbit.a * Math.PI) / 180;
        marker.setAttribute("cx", f(C + 219 * Math.cos(th)));
        marker.setAttribute("cy", f(C + 219 * Math.sin(th)));
      };
      drawMarker();

      const setActive = (idx: number) =>
        items.forEach((it, j) => it.setAttribute("data-active", String(j === idx)));
      setActive(0);

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el.querySelector(".diff__pin"),
          start: "top top",
          end: "+=430%",
          pin: true,
          scrub: 0.7,
          anticipatePin: 1,
          onUpdate: (self) => setActive(Math.min(items.length - 1, Math.floor(self.progress * 4))),
        },
      });

      /* 1 — not a question and an answer, but an exchange */
      tl.fromTo(
          ".st-ribbon",
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 0.7, stagger: 0.12 },
          0.18,
        )
        .to(".stage-a", { autoAlpha: 0, scale: 0.94, transformOrigin: "50% 50%", duration: 0.22, ease: "power1.in" }, 0.9);

      /* 2 — time lays down rings: continuity */
      tl.fromTo(".stage-b", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 1.05)
        .fromTo(
          ".st-ring",
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 0.34, stagger: 0.095, ease: "power1.inOut" },
          1.05,
        )
        .fromTo(".st-core", { scale: 0 }, { scale: 1, duration: 0.15, transformOrigin: "50% 50%" }, 1.05);

      /* 3 — the same rings, shaped by one person */
      tl.to(
        warp,
        { v: 1, duration: 0.95, ease: "power1.inOut", onUpdate: drawRings },
        2.02,
      );

      /* 4 — a dial with no appointments: any moment is a way in */
      tl.fromTo(
        ".st-tick",
        { opacity: 0 },
        { opacity: 1, duration: 0.08, stagger: 0.011 },
        3.02,
      )
        .fromTo(".st-marker", { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.15, transformOrigin: "50% 50%" }, 3.45)
        .to(orbit, { a: 232, duration: 0.5, ease: "power2.inOut", onUpdate: drawMarker }, 3.5);
      tl.to({}, { duration: 0.2 }, 4);
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="diff" aria-labelledby="diff-title">
      <div className="diff__pin">
        <div className="diff__text">
          <h2 id="diff-title" className="diff__kicker">
            {DIFFERENT.title}
          </h2>
          <ol>
            {DIFFERENT.items.map((it, i) => (
              <li className="dv" data-active={i === 0} key={it.title}>
                <div className="dv__row">
                  <span className="dv__no" aria-hidden="true">
                    {fa(i + 1)}
                  </span>
                  <h3 className="dv__title">{it.title}</h3>
                </div>
                <div className="dv__more">
                  <div>
                    <p className="dv__text">{it.text}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="diff__stage" aria-hidden="true">
          <svg viewBox="0 0 520 520" focusable="false">
            <g className="stage-a">
              <path className="st-line st-accent st-ribbon" pathLength={1} d={ribbon(0)} />
              <path className="st-line st-ink st-ribbon" pathLength={1} d={ribbon(Math.PI * 0.9)} />
            </g>
            <g className="stage-b">
              {Array.from({ length: RINGS }).map((_, i) => (
                <path
                  key={i}
                  className="st-ring"
                  pathLength={1}
                  d={ringPath(i, 0)}
                  style={{ strokeOpacity: 1 - i * 0.09 }}
                />
              ))}
              <circle className="st-dot st-core" cx={C} cy={C} r="8" />
              {Array.from({ length: TICKS }).map((_, i) => (
                <line key={i} className="st-tick" {...tickLine(i)} />
              ))}
              <circle className="st-dot st-marker" cx={C} cy={C - 219} r="9" />
            </g>
          </svg>
        </div>
      </div>
    </section>
  );
}
