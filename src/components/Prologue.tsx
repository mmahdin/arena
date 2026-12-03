"use client";

import { useRef } from "react";
import Split from "./Split";
import Arrow from "./Arrow";
import { HERO, WHY, WHY_RESOLVE, LINKS } from "@/content/site";
import {
  gsap,
  ScrollTrigger,
  registerGsap,
  useIsoLayoutEffect,
  prefersReducedMotion,
  onWidthChange,
  scrollToTarget,
} from "@/lib/motion";
import {
  makeStates,
  anchorOf,
  computeFrame,
  type Layout,
} from "@/lib/thread";

/**
 * Chapters 1 + 2 as ONE continuous pinned scene.
 * A single line starts as a tangled scribble, calms, passes through four
 * emotional states (one per statement) and finally collapses into a point
 * of light that blooms into the next chapter.
 */
export default function Prologue() {
  const wrapRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const blurRef = useRef<SVGFEGaussianBlurElement>(null);
  const mainRef = useRef<SVGPathElement>(null);
  const echoRefs = useRef<(SVGPathElement | null)[]>([]);
  const groupRef = useRef<SVGGElement>(null);
  const bloomRef = useRef<HTMLDivElement>(null);

  useIsoLayoutEffect(() => {
    registerGsap();
    const wrap = wrapRef.current!;
    const stage = stageRef.current!;
    let teardown: (() => void) | null = null;

    const build = () => {
      teardown?.();
      const reduced = prefersReducedMotion();
      const W = stage.clientWidth;
      const H = window.innerHeight;
      const layout: Layout = { W, H, mobile: W < 760 };
      const svg = svgRef.current!;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

      const states = makeStates(layout);
      const anchor = anchorOf(layout);
      const view = { pos: 0, drawA: 0, drawB: reduced ? 1 : 0, retract: 0, bloom: 0, time: 0 };
      const pointer = { x: 0, y: 0 };
      const target = { x: 0, y: 0 };
      const maxR = Math.hypot(W, H) * 1.05;

      const render = () => {
        const f = computeFrame({
          states,
          pos: view.pos,
          stagger: 0.85,
          time: view.time,
          pointer,
          layout,
          drawA: 0.5 * view.retract,
          drawB: Math.min(view.drawB, 1 - 0.5 * view.retract),
        });
        const main = mainRef.current!;
        main.setAttribute("d", f.main);
        main.style.strokeDasharray = f.dashArray;
        main.style.strokeDashoffset = f.dashOffset;
        echoRefs.current.forEach((p, i) => {
          if (!p) return;
          p.setAttribute("d", f.echoes[i] || "M0 0");
          p.style.opacity = String(f.echoOpacity * Math.min(1, view.drawB * 1.4));
        });
        blurRef.current?.setAttribute("stdDeviation", f.blur.toFixed(2));
        groupRef.current!.style.opacity = String(1 - Math.min(1, view.bloom * 6));
        bloomRef.current!.style.clipPath = `circle(${(view.bloom * maxR).toFixed(1)}px at ${anchor.x.toFixed(1)}px ${anchor.y.toFixed(1)}px)`;
      };

      if (reduced) {
        render();
        return;
      }

      /* ---- intro (on load) ------------------------------------------------ */
      const intro = gsap.timeline({ delay: 0.15 });
      intro
        .to(view, { drawB: 1, duration: 2.6, ease: "power2.inOut" }, 0)
        .fromTo(
          stage.querySelectorAll(".hero .w"),
          { yPercent: 118, opacity: 1 },
          { yPercent: 0, duration: 1.15, ease: "expo.out", stagger: 0.09 },
          0.25,
        )
        .fromTo(
          stage.querySelectorAll(".hero-sub, .hero-cta, .cue > span, .cue > i"),
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.12 },
          1.1,
        );

      /* ---- scroll timeline ------------------------------------------------ */
      const items = gsap.utils.toArray<HTMLElement>(stage.querySelectorAll(".why-item"));
      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: {
          trigger: wrap,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.9,
        },
      });

      // untangle + hero exit
      tl.to(view, { pos: 1, duration: 1.5 }, 0.45)
        .to(stage.querySelectorAll(".hero-line"), { y: -70, opacity: 0, duration: 0.8, stagger: 0.1 }, 0.4)
        .to(stage.querySelectorAll(".hero-rest, .cue"), { opacity: 0, y: -24, duration: 0.5 }, 0.3);

      // four statements, each with its own state of the thread
      items.slice(0, 4).forEach((item, k) => {
        const s = 2.15 + k * 1.55;
        const words = item.querySelectorAll(".w");
        tl.set(item, { autoAlpha: 1 }, s - 0.01)
          .fromTo(words, { yPercent: 118 }, { yPercent: 0, duration: 0.55, ease: "power3.out", stagger: 0.06 }, s)
          .to(view, { pos: k + 2, duration: 0.95 }, s - 0.15)
          .to(item, { autoAlpha: 0, y: -34, duration: 0.35, ease: "power1.in" }, s + 1.1)
          .set(item, { y: 0 }, s + 1.46);
      });

      // Resolve in one compact gesture: the line heals as the centred
      // statement appears, then the background blooms into the next scene.
      // Keep the statement visible until the incoming section covers it.
      const r0 = 8.12;
      const resolve = items[4];
      tl.to(view, { pos: 6, duration: 0.43 }, r0)
        .set(resolve, { autoAlpha: 1 }, r0 + 0.13)
        .fromTo(
          resolve.querySelectorAll(".w"),
          { yPercent: 118 },
          { yPercent: 0, duration: 0.42, ease: "power3.out", stagger: 0.035 },
          r0 + 0.13,
        )
        .to(view, { retract: 1, duration: 0.42, ease: "power2.inOut" }, r0 + 0.59)
        .to(view, { bloom: 1, duration: 0.55, ease: "power2.inOut" }, r0 + 0.73);

      /* ---- live render loop (only while the scene is on screen) ---------- */
      let active = true;
      const st = ScrollTrigger.create({
        trigger: wrap,
        start: "top bottom",
        end: "bottom top",
        onToggle: (s) => (active = s.isActive),
      });
      const tick = (_t: number, dt: number) => {
        if (!active) return;
        view.time += dt / 1000;
        pointer.x += (target.x - pointer.x) * 0.05;
        pointer.y += (target.y - pointer.y) * 0.05;
        render();
      };
      gsap.ticker.add(tick);

      const onMove = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        target.x = (e.clientX / window.innerWidth) * 2 - 1;
        target.y = (e.clientY / window.innerHeight) * 2 - 1;
      };
      window.addEventListener("pointermove", onMove, { passive: true });

      teardown = () => {
        gsap.ticker.remove(tick);
        window.removeEventListener("pointermove", onMove);
        intro.kill();
        tl.scrollTrigger?.kill();
        tl.kill();
        st.kill();
      };
    };

    build();
    const off = onWidthChange(() => {
      build();
      ScrollTrigger.refresh();
    });
    return () => {
      off();
      teardown?.();
    };
  }, []);

  return (
    <section id="top" ref={wrapRef} className="pin-wrap prologue" aria-label="آغاز">
      <div ref={stageRef} className="pin-stage prologue-stage">
        <div ref={bloomRef} className="bloom" aria-hidden="true" />

        <svg ref={svgRef} className="thread-svg" aria-hidden="true" focusable="false">
          <defs>
            <filter id="thread-blur" x="-10%" y="-40%" width="120%" height="180%">
              <feGaussianBlur ref={blurRef} stdDeviation="0" />
            </filter>
          </defs>
          <g ref={groupRef} filter="url(#thread-blur)">
            {[0, 1, 2, 3].map((i) => (
              <path
                key={i}
                ref={(el) => {
                  echoRefs.current[i] = el;
                }}
                className="thread-echo"
                d="M0 0"
              />
            ))}
            <path ref={mainRef} className="thread-main" pathLength={1} d="M0 0" />
          </g>
        </svg>

        {/* Chapter 1 */}
        <div className="hero">
          <div className="hero-inner">
            <h1 className="hero-h1">
              {HERO.lines.map((line, i) => (
                <span key={i} className={`hero-line hero-line-${i}`}>
                  <Split text={line} />
                </span>
              ))}
            </h1>
            <div className="hero-rest">
              <p className="hero-sub">{HERO.sub}</p>
              <a className="cta hero-cta" href={LINKS.app}>
                <span>{HERO.cta}</span>
                <Arrow className="cta-arrow" />
              </a>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="cue"
          onClick={() => scrollToTarget(window.innerHeight * 1.4)}
          aria-label="ادامه با اسکرول"
        >
          <span>{HERO.cue}</span>
          <i aria-hidden="true" />
        </button>

        {/* Chapter 2 */}
        <div className="why">
          {WHY.map((w, i) => (
            <p key={i} className="why-item">
              <span className="why-plain">
                <Split text={w.text} />
              </span>
              <span className="why-em">
                <Split text={w.em} wordClass="em-w" />
              </span>
            </p>
          ))}
          <p className="why-item why-resolve">
            <span className="why-plain">
              <Split text={WHY_RESOLVE.lead} /> <Split text={WHY_RESOLVE.em} wordClass="em-w" />
            </span>
            <span className="why-em">
              <Split text={WHY_RESOLVE.tail} wordClass="em-w" />
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
