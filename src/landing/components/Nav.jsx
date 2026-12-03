import { useEffect, useRef, useSyncExternalStore } from "react";
import Logo, { LogoMark } from "./Logo";
import { LINKS, NAV } from "../content/site";
import { scrollToTarget, prefersReducedMotion } from "../lib/motion";
import { applyDocumentTheme, persistThemePreference } from "../../features/appearance/theme.js";
const THEME_COLOR = { light: "#ffffff", dark: "#12110d" };
const readTheme = () => document.documentElement.dataset.theme === "dark" ? "dark" : "light";
const subscribeTheme = (cb) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
};
function applyTheme(next) {
  applyDocumentTheme(next);
  persistThemePreference(next);
}
export default function Nav() {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => "light");
  const toggleRef = useRef(null);
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[readTheme()]);
    const root = document.documentElement;
    let on = false;
    const onScroll = () => {
      const next = window.scrollY > window.innerHeight * 0.35;
      if (next !== on) {
        on = next;
        root.classList.toggle("scrolled", on);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    const doc = document;
    if (!doc.startViewTransition || prefersReducedMotion()) {
      applyTheme(next);
      return;
    }
    const r = toggleRef.current?.getBoundingClientRect();
    const x = r ? r.left + r.width / 2 : window.innerWidth / 2;
    const y = r ? r.top + r.height / 2 : 0;
    const end = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    document.documentElement.classList.add("theme-vt");
    const vt = doc.startViewTransition(() => applyTheme(next));
    vt.ready.then(() => {
      const anim = document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        {
          duration: 900,
          easing: "cubic-bezier(0.65, 0, 0.25, 1)",
          pseudoElement: "::view-transition-new(root)"
        }
      );
      anim.finished.finally(() => document.documentElement.classList.remove("theme-vt"));
    }).catch(() => document.documentElement.classList.remove("theme-vt"));
  };
  return <>
      <div className="nav-scrim" aria-hidden="true" />
      <header className="nav">
        <a
    href="#top"
    className="nav-logo"
    aria-label="تیا — بازگشت به بالا"
    onClick={(e) => {
      e.preventDefault();
      scrollToTarget(0);
    }}
  >
          <Logo />
        </a>
        <div className="nav-actions">
          <button
    ref={toggleRef}
    type="button"
    className="theme-toggle"
    onClick={toggle}
    aria-label={theme === "dark" ? NAV.themeToLight : NAV.themeToDark}
    aria-pressed={theme === "dark"}
  >
            <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden="true">
              <circle cx="11" cy="11" r="8" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M11 3a8 8 0 0 0 0 16Z" fill="currentColor" />
            </svg>
          </button>
          <a className="nav-cta" href={LINKS.app}>
            <span>{NAV.cta}</span>
          </a>
        </div>
      </header>
      <div className="nav-brand-art" aria-hidden="true">
        <LogoMark />
      </div>
      <div className="progress" aria-hidden="true">
        <i id="progress-thread" />
      </div>
    </>;
}
