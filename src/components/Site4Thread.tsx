"use client";

import { useRef } from "react";
import { gsap, registerGsap, useIsoLayoutEffect, prefersReducedMotion } from "@/lib/motion";
import { buildPath, thread } from "@/lib/site4-thread";
import { applyThread } from "@/lib/site4-thread-driver";

/** Fixed full-viewport renderer for the shared thread state. */
export default function Site4Thread() {
  const svgRef = useRef<SVGSVGElement>(null);
  const mainRef = useRef<SVGPathElement>(null);
  const warmRef = useRef<SVGPathElement>(null);

  useIsoLayoutEffect(() => {
    registerGsap();
    const svg = svgRef.current;
    const main = mainRef.current;
    const warm = warmRef.current;
    if (!svg || !main || !warm) return;

    const still = prefersReducedMotion();
    let w = window.innerWidth;
    let h = window.innerHeight;
    const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999 };

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    };
    resize();

    const move = (e: PointerEvent) => {
      if (mouse.x < -9000) {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
      }
      mouse.tx = e.clientX;
      mouse.ty = e.clientY;
    };
    const leave = () => {
      mouse.tx = -9999;
      mouse.ty = -9999;
    };
    window.addEventListener("resize", resize);
    if (!still) {
      window.addEventListener("pointermove", move, { passive: true });
      document.addEventListener("pointerleave", leave);
    }

    const tick = (t: number) => {
      const time = still ? 0 : t;
      applyThread(window.scrollY);
      mouse.x += (mouse.tx - mouse.x) * 0.12;
      mouse.y += (mouse.ty - mouse.y) * 0.12;
      main.setAttribute(
        "d",
        buildPath(thread, w, h, time, {
          phase: 0,
          size: 1,
          yOffset: 0,
          mouseX: mouse.x,
          mouseY: mouse.y,
        }),
      );
      warm.setAttribute(
        "d",
        buildPath(thread, w, h, time, {
          phase: 2.1,
          size: 0.93,
          yOffset: 9,
          mouseX: mouse.x,
          mouseY: mouse.y,
        }),
      );
      svg.style.opacity = String(thread.opacity);
      warm.style.opacity = String(thread.tint);
    };
    gsap.ticker.add(tick);

    thread.draw = 1;
    tick(gsap.ticker.time);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <svg
      ref={svgRef}
      className="site4-thread-layer"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="none"
    >
      <path ref={warmRef} className="site4-thread-warm" fill="none" />
      <path ref={mainRef} className="site4-thread-main" fill="none" />
    </svg>
  );
}
