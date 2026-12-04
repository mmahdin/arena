import { useRef } from "react";
import { WHAT } from "../content/site";
import { gsap, registerGsap, useIsoLayoutEffect, prefersReducedMotion } from "../lib/motion";
import { driveOnEnter, driveThread } from "../lib/site4-thread-driver";
const emphasis = new Set(WHAT.emphasis);
export default function WhatIs() {
  const root = useRef(null);
  useIsoLayoutEffect(() => {
    registerGsap();
    const el = root.current;
    if (!el) return;
    const still = prefersReducedMotion();
    const offs = [];
    const ctx = gsap.context(() => {
      offs.push(driveOnEnter(el, { draw: 0 }, { draw: 1 }, { range: [0.02, 0.5] }));
      offs.push(driveOnEnter(el, { cy: 0.66 }, { cy: 0.86 }, { range: [0.4, 1] }));
      if (still) return;
      gsap.fromTo(
        ".what__marker",
        { opacity: 0, y: 16 },
        {
          opacity: 1,
          y: 0,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top 70%", end: "top 25%", scrub: true }
        }
      );
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          id: "story-what",
          trigger: el.querySelector(".what__pin"),
          start: "top top",
          end: "+=150%",
          pin: true,
          scrub: true,
          anticipatePin: 1
        }
      });
      tl.fromTo(
        ".what__text .w",
        { opacity: 0.14 },
        { opacity: 1, stagger: 0.1, duration: 0.35 },
        0
      );
      const ready = tl.duration();
      tl.addLabel("story:ready", ready + 0.30);
      // The completed paragraph continues to travel during the reading phase.
      tl.fromTo(".what__text", { y: 8 }, { y: -28, duration: ready + 0.65, ease: "none" }, 0);
      offs.push(
        driveThread(tl.scrollTrigger, { amp: 0 }, { amp: 0.03 }, { range: [0.05, 0.85] })
      );
    }, el);
    return () => {
      offs.forEach((f) => f());
      ctx.revert();
    };
  }, []);
  const words = WHAT.text.split(" ");
  return <section ref={root} id="what" className="what" aria-label={WHAT.marker}>
      <div className="what__pin">
        <h2 className="what__marker">{WHAT.marker}</h2>
        <p className="what__text">
          {words.map((w, i) => <span key={i}>
              <span className={emphasis.has(w) ? "w w--accent" : "w"}>{w}</span>
              {i < words.length - 1 ? " " : ""}
            </span>)}
        </p>
      </div>
    </section>;
}
