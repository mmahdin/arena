import { ScrollTrigger } from "@/lib/motion";

/**
 * Marks which chapter is on screen. CSS reads `body[data-scene]`
 * to cross-fade the page backdrop between chapters.
 */
export function sceneTrigger(el: Element, name: string) {
  // refreshPriority -1 → measured after every pin spacer in the page exists,
  // so the section's height already includes its pinned scroll distance.
  return ScrollTrigger.create({
    trigger: el,
    start: "top 55%",
    end: () => "+=" + el.getBoundingClientRect().height,
    refreshPriority: -1,
    invalidateOnRefresh: true,
    onToggle: (self) => {
      if (self.isActive) {
        const group = el.closest<HTMLElement>(".site4-chapters");
        if (group) group.dataset.scene = name;
      }
    },
  });
}

/** Persian digits for chapter numbers. */
export const fa = (n: number) =>
  String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
