"use client";

import { useEffect, useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";

let registered = false;
export function registerGsap() {
  if (registered || typeof window === "undefined") return;
  gsap.registerPlugin(ScrollTrigger);
  registered = true;
}

export const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/* ---- shared Lenis instance ------------------------------------------------ */
let lenisRef: Lenis | null = null;
export const setLenis = (l: Lenis | null) => {
  lenisRef = l;
};
export const getLenis = () => lenisRef;

export function scrollToTarget(target: string | number | HTMLElement) {
  if (lenisRef) lenisRef.scrollTo(target, { duration: 1.6 });
  else if (typeof target === "string") {
    document.querySelector(target)?.scrollIntoView({ behavior: "smooth" });
  } else if (typeof target === "number") {
    window.scrollTo({ top: target, behavior: "smooth" });
  } else target.scrollIntoView({ behavior: "smooth" });
}

export const REDUCED_QUERY = "(prefers-reduced-motion: no-preference)";
export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  !window.matchMedia(REDUCED_QUERY).matches;

/* ---- math helpers --------------------------------------------------------- */
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
export const easeInOut = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/**
 * Debounced resize hook for scroll scenes: calls `cb` when the viewport width
 * changes (ignoring mobile URL-bar height jitter).
 */
export function onWidthChange(cb: () => void) {
  let w = window.innerWidth;
  let t: ReturnType<typeof setTimeout>;
  const handler = () => {
    if (window.innerWidth === w) return;
    w = window.innerWidth;
    clearTimeout(t);
    t = setTimeout(cb, 220);
  };
  window.addEventListener("resize", handler);
  return () => {
    clearTimeout(t);
    window.removeEventListener("resize", handler);
  };
}

export { gsap, ScrollTrigger };
