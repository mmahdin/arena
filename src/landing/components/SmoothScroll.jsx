import { useEffect } from "react";
import Lenis from "lenis";
import {
  gsap,
  ScrollTrigger,
  registerGsap,
  setLenis,
  prefersReducedMotion
} from "../lib/motion";
export default function SmoothScroll() {
  useEffect(() => {
    registerGsap();
    const reduced = prefersReducedMotion();
    let lenis = null;
    let tick = null;
    if (!reduced) {
      lenis = new Lenis({
        lerp: 0.09,
        wheelMultiplier: 0.95,
        smoothWheel: true,
        anchors: false
      });
      setLenis(lenis);
      lenis.on("scroll", ScrollTrigger.update);
      tick = (t) => lenis?.raf(t * 1e3);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(() => setTimeout(refresh, 50));
    window.addEventListener("load", refresh);
    const bar = document.getElementById("progress-thread");
    const prog = bar ? ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (s) => {
        bar.style.transform = `scaleY(${s.progress})`;
      }
    }) : null;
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
