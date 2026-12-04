import { useRef } from "react";
import { DIFFERENT } from "../content/site4-lower";
import { registerGsap, useIsoLayoutEffect, gsap, prefersReducedMotion } from "../lib/motion";
import { DIFF_PHASES, DIFF_STOPS } from "../lib/story-stops.js";
import { fa } from "../lib/site4-scene";
const TAU = Math.PI * 2;
const f = (n) => n.toFixed(1);
const C = 260;
const RINGS = DIFF_PHASES.ringCount;
const TICKS = 60;
const RING_PTS = 96;
function ribbon(phase) {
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
function ringPath(i, warp) {
  const grow = 0.6 + 0.6 * i / (RINGS - 1);
  const r0 = 30 + i * 25;
  const cx = C + warp * i * 1.7;
  const cy = C - warp * i * 1.1;
  let d = "";
  for (let a = 0; a <= RING_PTS; a++) {
    const th = a / RING_PTS * TAU;
    const hand = 0.018 * Math.sin(7 * th + i * 1.7) + 0.012 * Math.sin(11 * th + i);
    const own = 0.42 * warp * grow * (0.15 * Math.sin(2 * th + i * 0.45 + 0.6) + 0.09 * Math.sin(3 * th + 1.1 + i * 0.3) + 0.055 * Math.sin(5 * th + i * 0.9));
    const r = r0 * (1 + hand + own);
    d += `${a ? "L" : "M"}${f(cx + r * Math.cos(th))} ${f(cy + r * Math.sin(th))}`;
  }
  return d + "Z";
}
const tickLine = (i) => {
  const th = i / TICKS * TAU - Math.PI / 2;
  const r1 = 222;
  const r2 = i % 5 === 0 ? 240 : 230;
  return {
    x1: f(C + r1 * Math.cos(th)),
    y1: f(C + r1 * Math.sin(th)),
    x2: f(C + r2 * Math.cos(th)),
    y2: f(C + r2 * Math.sin(th))
  };
};
export default function Different() {
  const root = useRef(null);
  useIsoLayoutEffect(() => {
    registerGsap();
    const el = root.current;
    if (!el) return;
    const still = prefersReducedMotion();
    const ctx = gsap.context(() => {
      if (still) return;
      const items = Array.from(el.querySelectorAll(".dv"));
      const rings = Array.from(el.querySelectorAll(".st-ring"));
      const marker = el.querySelector(".st-marker");
      const warp = { v: 0 };
      const orbit = { a: -90 };
      const drawRings = () => rings.forEach((r, i) => r.setAttribute("d", ringPath(i, warp.v)));
      const drawMarker = () => {
        const th = orbit.a * Math.PI / 180;
        marker.setAttribute("cx", f(C + 226 * Math.cos(th)));
        marker.setAttribute("cy", f(C + 226 * Math.sin(th)));
      };
      drawMarker();
      let active = -1;
      const setActive = (idx) => {
        if (idx === active) return;
        active = idx;
        items.forEach((it, j) => it.setAttribute("data-active", String(j === idx)));
      };
      setActive(0);
      const BOUNDS = [DIFF_PHASES.ringsStart, DIFF_PHASES.warpStart, DIFF_PHASES.ticksStart];
      const idxAt = (time) => BOUNDS.filter((b) => time >= b).length;
      gsap.fromTo(
        ".st-ribbon",
        { strokeDashoffset: 1 },
        {
          strokeDashoffset: 0,
          ease: "power1.inOut",
          stagger: 0.12,
          scrollTrigger: { trigger: el, start: "top 75%", end: "top 5%", scrub: true }
        }
      );
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          id: "story-diff",
          trigger: el.querySelector(".diff__pin"),
          start: "top top",
          end: "+=600%",
          pin: true,
          scrub: true,
          anticipatePin: 1,
          onUpdate: (self) => setActive(idxAt(self.progress * (self.animation?.duration() ?? DIFF_PHASES.end)))
        }
      });
      tl.to(".stage-a", { autoAlpha: 0, scale: 0.94, transformOrigin: "50% 50%", duration: 0.2, ease: "power1.in" }, DIFF_PHASES.ribbonExit);
      tl.fromTo(".stage-b", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.08 }, DIFF_PHASES.ringsStart - 0.04).fromTo(".st-core", { scale: 0 }, { scale: 1, duration: 0.18, transformOrigin: "50% 50%", ease: "back.out(2)" }, DIFF_PHASES.ringsStart - 0.04).fromTo(
        ".st-ring",
        { strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: DIFF_PHASES.ringDuration, stagger: DIFF_PHASES.ringStagger, ease: "power1.inOut" },
        DIFF_PHASES.ringsStart
      );
      tl.to(
        warp,
        { v: 1, duration: DIFF_PHASES.warpDuration, ease: "power1.inOut", onUpdate: drawRings },
        DIFF_PHASES.warpStart
      );
      tl.fromTo(
        ".st-tick",
        { opacity: 0 },
        { opacity: 1, duration: 0.08, stagger: 7e-3 },
        DIFF_PHASES.ticksStart
      ).fromTo(".st-marker", { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: DIFF_PHASES.markerDuration, transformOrigin: "50% 50%" }, DIFF_PHASES.markerStart).to(orbit, { a: 232, duration: DIFF_PHASES.orbitDuration, ease: "none", onUpdate: drawMarker }, DIFF_PHASES.orbitStart);
      // Slow continuous movement keeps the finished illustration responsive
      // while the text is readable; the clock face is never forced to snap.
      tl.fromTo(".diff__stage", { y: 12 }, { y: -30, duration: DIFF_PHASES.end, ease: "none" }, 0);
      DIFF_STOPS.forEach((time, i) => tl.addLabel(`story:${i}`, time));
    }, el);
    return () => ctx.revert();
  }, []);
  return <section ref={root} className="diff" aria-labelledby="diff-title">
      <div className="diff__pin">
        <div className="diff__text">
          <h2 id="diff-title" className="diff__kicker">
            {DIFFERENT.title}
          </h2>
          <ol>
            {DIFFERENT.items.map((it, i) => <li className="dv" data-active={i === 0} key={it.title}>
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
              </li>)}
          </ol>
        </div>

        <div className="diff__stage" aria-hidden="true">
          <svg viewBox="0 0 520 520" focusable="false">
            <g className="stage-a">
              <path className="st-line st-accent st-ribbon" pathLength={1} d={ribbon(0)} />
              <path className="st-line st-ink st-ribbon" pathLength={1} d={ribbon(Math.PI * 0.9)} />
            </g>
            <g className="stage-b">
              {Array.from({ length: RINGS }).map((_, i) => <path
    key={i}
    className="st-ring"
    pathLength={1}
    d={ringPath(i, 0)}
    style={{ strokeOpacity: 1 - i * 0.09 }}
  />)}
              <circle className="st-dot st-core" cx={C} cy={C} r="8" />
              {Array.from({ length: TICKS }).map((_, i) => <line key={i} className="st-tick" {...tickLine(i)} />)}
              <circle className="st-dot st-marker" cx={C} cy={C - 226} r="8" />
            </g>
          </svg>
        </div>
      </div>
    </section>;
}
