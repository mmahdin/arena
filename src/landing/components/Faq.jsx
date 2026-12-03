import { useEffect, useId, useRef, useState } from "react";
import { FAQ } from "../content/site4-lower";
import { registerGsap, useIsoLayoutEffect, gsap, prefersReducedMotion, ScrollTrigger, EASE } from "../lib/motion";
const items = FAQ.items.filter((i) => i.a.trim().length > 0);
export default function Faq() {
  const root = useRef(null);
  const uid = useId();
  const [open, setOpen] = useState(null);
  useIsoLayoutEffect(() => {
    registerGsap();
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      if (prefersReducedMotion()) return;
      gsap.fromTo(
        ".faq__title .mask__in",
        { yPercent: 112 },
        {
          yPercent: 0,
          duration: 1.3,
          ease: EASE.enter,
          scrollTrigger: { trigger: ".faq__title", start: "top 85%", once: true }
        }
      );
      ScrollTrigger.batch(".faq__item", {
        start: "top 90%",
        once: true,
        onEnter: (batch) => gsap.to(batch, {
          "--rule-x": 1,
          opacity: 1,
          y: 0,
          duration: 1.1,
          ease: EASE.soft,
          stagger: 0.08
        })
      });
      gsap.set(".faq__item", { "--rule-x": 0, opacity: 0, y: 22 });
    }, el);
    return () => ctx.revert();
  }, []);
  useEffect(() => {
    const t = window.setTimeout(() => ScrollTrigger.refresh(), 650);
    return () => window.clearTimeout(t);
  }, [open]);
  return <section ref={root} className="faq" aria-labelledby="faq-title">
      <h2 id="faq-title" className="faq__title">
        <span className="mask">
          <span className="mask__in">{FAQ.title}</span>
        </span>
      </h2>
      <div className="faq__list">
        {items.map((it, i) => {
    const isOpen = open === i;
    const qid = `${uid}-q${i}`;
    const aid = `${uid}-a${i}`;
    return <div className="faq__item" key={it.q}>
              <h3>
                <button
      type="button"
      id={qid}
      className="faq__q"
      aria-expanded={isOpen}
      aria-controls={aid}
      onClick={() => setOpen(isOpen ? null : i)}
    >
                  <span>{it.q}</span>
                  <span className="faq__icon" aria-hidden="true" />
                </button>
              </h3>
              <div
      id={aid}
      role="region"
      aria-labelledby={qid}
      className="faq__a"
      data-open={isOpen}
      inert={!isOpen}
    >
                <div>
                  <p>{it.a}</p>
                </div>
              </div>
            </div>;
  })}
      </div>
    </section>;
}
