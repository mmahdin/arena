"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import {
  gsap,
  ScrollTrigger,
  registerGsap,
  setLenis,
  prefersReducedMotion,
} from "@/lib/motion";

/**
 * Mounts Lenis smooth scrolling and wires it to GSAP's ticker so that every
 * ScrollTrigger scene shares one clock. Disabled for reduced-motion users.
 */
export default function SmoothScroll() {
  useEffect(() => {
    registerGsap();
    const reduced = prefersReducedMotion();
    let lenis: Lenis | null = null;
    let tick: ((t: number) => void) | null = null;

    if (!reduced) {
      lenis = new Lenis({
        lerp: 0.09,
        wheelMultiplier: 0.95,
        smoothWheel: true,
        anchors: false,
      });
      setLenis(lenis);
      lenis.on("scroll", ScrollTrigger.update);
      tick = (t: number) => lenis?.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    // layout depends on web fonts; re-measure once they are ready
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(() => setTimeout(refresh, 50));
    window.addEventListener("load", refresh);

    // thin reading-progress thread
    const bar = document.getElementById("progress-thread");
    const prog = bar
      ? ScrollTrigger.create({
          start: 0,
          end: "max",
          onUpdate: (s) => {
            bar.style.transform = `scaleY(${s.progress})`;
          },
        })
      : null;

    return () => {
      window.removeEventListener("load", refresh);
      prog?.kill();
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
      setLenis(null);
    };
  }, []);

  return null;
}
