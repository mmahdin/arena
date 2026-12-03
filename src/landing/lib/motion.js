import { useEffect, useLayoutEffect } from "react";
import gsap from "gsap";
import { explicitScrollDuration, storyScrollEase } from "./story-stops.js";
import { ScrollTrigger } from "gsap/ScrollTrigger";
let registered = false;
export function registerGsap() {
  if (registered || typeof window === "undefined") return;
  gsap.registerPlugin(ScrollTrigger);
  registered = true;
}
export const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
let lenisRef = null;
export const setLenis = (l) => {
  lenisRef = l;
};
export const getLenis = () => lenisRef;
export function scrollToTarget(target) {
  const behavior = prefersReducedMotion() ? "instant" : "smooth";
  if (lenisRef)
    lenisRef.scrollTo(target, {
      // Only a deliberate link/button click initiates animated navigation.
      // Do not lock wheel or touch input while it runs.
      duration: typeof target === "number" ? explicitScrollDuration(window.scrollY, target, window.innerHeight) : 1.15,
      lock: false,
      easing: storyScrollEase
    });
  else if (typeof target === "string") {
    document.querySelector(target)?.scrollIntoView({ behavior });
  } else if (typeof target === "number") {
    window.scrollTo({ top: target, behavior });
  } else target.scrollIntoView({ behavior });
}
export const SCRUB = 0.55;
export const EASE = {
  enter: "expo.out",
  soft: "power3.out",
  leave: "power2.in",
  move: "power2.inOut"
};
export const REDUCED_QUERY = "(prefers-reduced-motion: no-preference)";
export const prefersReducedMotion = () => typeof window !== "undefined" && !window.matchMedia(REDUCED_QUERY).matches;
export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
export const easeInOut = (t) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export function onWidthChange(cb) {
  let w = window.innerWidth;
  let t;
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
