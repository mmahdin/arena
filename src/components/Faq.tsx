"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FAQ } from "@/content/site4-lower";
import { registerGsap, useIsoLayoutEffect, gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/motion";
import { sceneTrigger } from "@/lib/site4-scene";

// Entries without an approved answer are never rendered.
const items = FAQ.items.filter((i) => i.a.trim().length > 0);

export default function Faq() {
  const root = useRef<HTMLElement>(null);
  const uid = useId();
  const [open, setOpen] = useState<number | null>(null);

  useIsoLayoutEffect(() => {
    registerGsap();
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      sceneTrigger(el, "faq");
      if (prefersReducedMotion()) return;
      gsap.fromTo(
        ".faq__title .mask__in",
        { yPercent: 115 },
        {
          yPercent: 0,
          duration: 1.1,
          ease: "expo.out",
          scrollTrigger: { trigger: ".faq__title", start: "top 85%", toggleActions: "play none none reverse" },
        },
      );
      gsap.utils.toArray<HTMLElement>(".faq__item").forEach((it, i) => {
        gsap.fromTo(
          it,
          { y: 34, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.9,
            ease: "power3.out",
            delay: i * 0.04,
            scrollTrigger: { trigger: it, start: "top 92%", toggleActions: "play none none reverse" },
          },
        );
      });
    }, el);
    return () => ctx.revert();
  }, []);

  // opening an answer changes the page height — let the finale re-measure
  useEffect(() => {
    const t = window.setTimeout(() => ScrollTrigger.refresh(), 650);
    return () => window.clearTimeout(t);
  }, [open]);

  return (
    <section ref={root} className="faq" aria-labelledby="faq-title">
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
          return (
            <div className="faq__item" key={it.q}>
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
            </div>
          );
        })}
      </div>
    </section>
  );
}
