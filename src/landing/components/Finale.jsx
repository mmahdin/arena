import { useRef } from "react";
import { FINALE, LINKS } from "../content/site4-lower";
import { FINALE as CURRENT_FINALE, LINKS as CURRENT_LINKS } from "../content/site";
import { registerGsap, useIsoLayoutEffect, gsap, prefersReducedMotion, EASE } from "../lib/motion";
import { ArrowLeft } from "./Icons";
import TrustSeal from "./TrustSeal";
const TAU = Math.PI * 2;
function horizon(amp, cycles, phase) {
  let d = "";
  for (let x = 0; x <= 1200; x += 10) {
    const y = 60 + amp * Math.sin(TAU * x * cycles / 600 + phase);
    d += `${x ? "L" : "M"}${x} ${y.toFixed(1)}`;
  }
  return d;
}
export default function Finale() {
  const root = useRef(null);
  useIsoLayoutEffect(() => {
    registerGsap();
    const el = root.current;
    if (!el) return;
    const still = prefersReducedMotion();
    const ctx = gsap.context(() => {
      if (still) return;
      gsap.fromTo(
        ".finale__bg",
        { "--r": "0%" },
        {
          "--r": "135%",
          ease: "none",
          scrollTrigger: { trigger: el, start: "top 95%", end: "top 5%", scrub: true }
        }
      );
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { id: "story-finale", trigger: el, start: "top 30%", end: "bottom bottom", scrub: true }
      });
      tl.fromTo(
        ".finale__horizon",
        { clipPath: "inset(0% 50% 0% 50%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 0.6, ease: "power2.inOut" },
        0
      ).fromTo(".f-line", { yPercent: 112 }, { yPercent: 0, duration: 0.32, stagger: 0.1, ease: EASE.soft }, 0.08).fromTo(".typed__caret", { visibility: "hidden" }, { visibility: "visible", duration: 1e-3 }, 0.35).fromTo(".typed", { "--p": 0 }, { "--p": 1, duration: 0.38 }, 0.36).fromTo(".finale .cta", { opacity: 0, yPercent: 45 }, { opacity: 1, yPercent: 0, duration: 0.22, ease: EASE.soft }, 0.62).fromTo(".finale__foot", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.2, ease: EASE.soft }, 0.74);
      tl.fromTo(".finale__body", { y: 12 }, { y: -20, duration: 1.22, ease: "none" }, 0);
      const cta = el.querySelector(".finale .cta");
      const fine = window.matchMedia("(pointer: fine)").matches;
      let cleanup = () => {
      };
      if (cta && fine) {
        const mx = gsap.quickTo(cta, "x", { duration: 0.6, ease: "power3.out" });
        const my = gsap.quickTo(cta, "y", { duration: 0.6, ease: "power3.out" });
        const move = (e) => {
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
  return <section ref={root} className="finale" aria-labelledby="finale-title">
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
            {FINALE.title.map((l, i) => <span className="mask" key={l}>
                <span className={`mask__in f-line l${i + 1}`}>{l}</span>
              </span>)}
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
            <a href={CURRENT_LINKS.androidDownload} download>دانلود برای اندروید</a>
            <a href="/privacy">حریم خصوصی</a>
            <a href={LINKS.instagram} target="_blank" rel="noopener noreferrer">
              {FINALE.instagram}
            </a>
            <a href={LINKS.site} dir="ltr">
              {FINALE.site}
            </a>
          </nav>
          <TrustSeal />
        </footer>
      </div>
    </section>;
}
