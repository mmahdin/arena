import { ScrollTrigger } from "./motion";
export function sceneTrigger(el, name) {
  return ScrollTrigger.create({
    trigger: el,
    start: "top 55%",
    end: () => "+=" + el.getBoundingClientRect().height,
    refreshPriority: -1,
    invalidateOnRefresh: true,
    onToggle: (self) => {
      if (self.isActive) {
        const group = el.closest(".site4-chapters");
        if (group) group.dataset.scene = name;
      }
    }
  });
}
export const fa = (n) => String(n).replace(/\d/g, (d) => "\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9"[Number(d)]);
