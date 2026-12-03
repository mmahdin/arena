"use client";

import { useRef } from "react";
import { WHAT } from "@/content/site";
import { gsap, registerGsap, useIsoLayoutEffect, prefersReducedMotion } from "@/lib/motion";
import { driveOnEnter, driveThread } from "@/lib/site4-thread-driver";
import { sceneTrigger } from "@/lib/site4-scene";

const emphasis = new Set<string>(WHAT.emphasis);

export default function WhatIs() {
  const root = useRef<HTMLElement>(null);

  useIsoLayoutEffect(() => {
    registerGsap();
    const el = root.current;
    if (!el) return;
    const still = prefersReducedMotion();
    const offs: Array<() => void> = [];

    const ctx = gsap.context(() => {
      sceneTrigger(el, "what");
      offs.push(driveOnEnter(el, { cy: 0.72 }, { cy: 0.88 }));
      if (still) return;

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el.querySelector(".what__pin"),
          start: "top top",
          end: "+=190%",
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
        },
      });

      // the sentence is "read" word by word as you scroll
      tl.fromTo(
        ".what__text .w",
        { opacity: 0.13 },
        { opacity: 1, stagger: 0.1, duration: 0.3 },
        0.1,
      );
      tl.fromTo(".what__marker", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4 }, 0);

      // as the sentence settles, the line starts to carry a voice
      offs.push(
        driveThread(tl.scrollTrigger!, { amp: 0 }, { amp: 0.032 }, { range: [0.1, 0.9] }),
      );
    }, el);

    return () => {
      offs.forEach((f) => f());
      ctx.revert();
    };
  }, []);

  const words = WHAT.text.split(" ");

  return (
    <section ref={root} id="what" className="what" aria-label={WHAT.marker}>
      <div className="what__pin">
        <h2 className="what__marker">{WHAT.marker}</h2>
        <p className="what__text">
          {words.map((w, i) => (
            <span key={i}>
              <span className={emphasis.has(w) ? "w w--accent" : "w"}>{w}</span>
              {i < words.length - 1 ? " " : ""}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
