import { useRef } from "react";
import { gsap, registerGsap, useIsoLayoutEffect, prefersReducedMotion } from "../lib/motion";
import { buildPath, thread } from "../lib/site4-thread";
import { applyThread } from "../lib/site4-thread-driver";
export default function Site4Thread() {
  const svgRef = useRef(null);
  const mainRef = useRef(null);
  const warmRef = useRef(null);
  useIsoLayoutEffect(() => {
    registerGsap();
    const svg = svgRef.current;
    const main = mainRef.current;
    const warm = warmRef.current;
    if (!svg || !main || !warm) return;
    const group = svg.closest(".site4-chapters");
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
    const move = (e) => {
      if (e.pointerType === "touch") return;
      if (mouse.x < -9e3) {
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
      document.documentElement.addEventListener("pointerleave", leave);
    }
    let lastWash = -1;
    let hidden = false;
    const tick = (t) => {
      applyThread(window.scrollY);
      if (group && Math.abs(thread.wash - lastWash) > 5e-4) {
        lastWash = thread.wash;
        group.style.setProperty("--wash", (thread.wash * 100).toFixed(2) + "%");
      }
      if (thread.opacity < 4e-3 || thread.draw < 2e-3) {
        if (!hidden) {
          svg.style.opacity = "0";
          hidden = true;
        }
        return;
      }
      hidden = false;
      const time = still ? 0 : t;
      mouse.x += (mouse.tx - mouse.x) * 0.1;
      mouse.y += (mouse.ty - mouse.y) * 0.1;
      main.setAttribute(
        "d",
        buildPath(thread, w, h, time, { phase: 0, yOffset: 0, mouseX: mouse.x, mouseY: mouse.y })
      );
      warm.setAttribute(
        "d",
        buildPath(thread, w, h, time, { phase: 2.1, yOffset: 7, mouseX: mouse.x, mouseY: mouse.y })
      );
      svg.style.opacity = thread.opacity.toFixed(3);
      warm.style.opacity = thread.tint.toFixed(3);
    };
    gsap.ticker.add(tick);
    tick(gsap.ticker.time);
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);
  return <svg
    ref={svgRef}
    className="site4-thread-layer"
    aria-hidden="true"
    focusable="false"
    preserveAspectRatio="none"
  >
      <path ref={warmRef} className="site4-thread-warm" fill="none" />
      <path ref={mainRef} className="site4-thread-main" fill="none" />
    </svg>;
}
