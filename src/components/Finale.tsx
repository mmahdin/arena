"use client";

import { useRef } from "react";
import { FINALE, LINKS } from "@/content/site4-lower";
import { FINALE as CURRENT_FINALE } from "@/content/site";
import { registerGsap, useIsoLayoutEffect, gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/motion";
import { ArrowLeft } from "./Icons";

const TAU = Math.PI * 2;

/** A calm horizon that repeats every 600 units, so it can drift seamlessly. */
function horizon(amp: number, cycles: number, phase: number) {
  let d = "";
  for (let x = 0; x <= 1200; x += 10) {
    const y = 60 + amp * Math.sin((TAU * x * cycles) / 600 + phase);
    d += `${x ? "L" : "M"}${x} ${y.toFixed(1)}`;
  }
  return d;
}

export default function Finale() {
  const root = useRef<HTMLElement>(null);

  useIsoLayoutEffect(() => {
    registerGsap();
    const el = root.current;
    if (!el) return;
    const still = prefersReducedMotion();

    const ctx = gsap.context(() => {
      // nav switches to light type once the dark scene has covered the screen
      ScrollTrigger.create({
        trigger: el,
        start: "top 25%",
        end: "bottom bottom",
        onToggle: (self) => {
          if (self.isActive) el.closest<HTMLElement>(".site4-chapters")?.setAttribute("data-scene", "finale");
        },
      });
      if (still) return;

      // 1 — the night rises from the bottom edge
      gsap.fromTo(
        ".finale__bg",
        { "--r": "0%" },
        {
          "--r": "135%",
          ease: "none",
          scrollTrigger: { trigger: el, start: "top 92%", end: "top 8%", scrub: 0.5 },
        },
      );

      // 2 — the final words arrive
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: el, start: "top 22%", end: "bottom bottom", scrub: 0.6 },
      });
      tl.fromTo(".f-line", { yPercent: 115 }, { yPercent: 0, duration: 0.3, stagger: 0.12, ease: "power3.out" }, 0)
        .fromTo(
          ".finale__horizon",
          { clipPath: "inset(0% 0% 0% 100%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 0.5 },
          0.05,
        )
        .fromTo(".typed", { "--p": 0 }, { "--p": 1, duration: 0.42 }, 0.3)
        .fromTo(".finale .cta", { opacity: 0, y: 30, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.2, ease: "power3.out" }, 0.62)
        .fromTo(".finale__foot", { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.8)
        .to({}, { duration: 0.2 }, 1);

      // 3 — the button leans toward the cursor
      const cta = el.querySelector<HTMLElement>(".finale .cta");
      const fine = window.matchMedia("(pointer: fine)").matches;
      let cleanup = () => {};
      if (cta && fine) {
        const mx = gsap.quickTo(cta, "x", { duration: 0.6, ease: "power3.out" });
        const my = gsap.quickTo(cta, "y", { duration: 0.6, ease: "power3.out" });
        const move = (e: PointerEvent) => {
          const r = cta.getBoundingClientRect();
          mx((e.clientX - (r.left + r.width / 2)) * 0.28);
          my((e.clientY - (r.top + r.height / 2)) * 0.4);
        };
        const leave = () => {
          mx(0);
          my(0);
        };
        cta.addEventListener("pointermove", move);
        cta.addEventListener("pointerleave", leave);
        cleanup = () => {
          cta.removeEventListener("pointermove", move);
          cta.removeEventListener("pointerleave", leave);
        };
      }
      return cleanup;
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="finale" aria-labelledby="finale-title">
      <div className="finale__sticky">
        <div className="finale__bg" />
        <div className="finale__horizon" aria-hidden="true">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" focusable="false">
            <path className="alt" d={horizon(11, 2, 1.2)} />
            <path d={horizon(16, 1, 0)} />
          </svg>
        </div>

        <div className="finale__body">
          <h2 id="finale-title" className="finale__title">
            {FINALE.title.map((l, i) => (
              <span className="mask" key={l}>
                <span className={`mask__in f-line l${i + 1}`}>{l}</span>
              </span>
            ))}
          </h2>
          <p className="finale__sub">
            <span className="typed">
              <span className="typed__text">{FINALE.sub}</span>
              <span className="typed__caret" aria-hidden="true" />
            </span>
          </p>
          <a href={LINKS.app} className="cta">
            <span className="cta__arrow">
              <ArrowLeft />
            </span>
            {FINALE.cta}
          </a>
        </div>

        <footer className="finale__foot">
          <p>{CURRENT_FINALE.disclaimer}</p>
          <nav aria-label="پیوندها">
            <a href={LINKS.instagram} target="_blank" rel="noopener noreferrer">
              {FINALE.instagram}
            </a>
            <a href={LINKS.site} dir="ltr">
              {FINALE.site}
            </a>
          </nav>
        </footer>
      </div>
    </section>
  );
}
