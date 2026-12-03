"use client";

import { useEffect, useState } from "react";
import Logo, { LogoMark } from "./Logo";
import { LINKS, NAV } from "@/content/site";
import { scrollToTarget } from "@/lib/motion";

/**
 * Minimal navigation. Uses mix-blend-mode: difference so it stays legible
 * over white, lavender and night scenes alike.
 */
export default function Nav() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const t = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    setTheme(t);
  }, []);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theia-theme", next);
    } catch {
      /* ignore */
    }
  };

  return (
    <>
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
            type="button"
            className="theme-toggle"
            onClick={toggle}
            aria-label={theme === "dark" ? NAV.themeToLight : NAV.themeToDark}
            aria-pressed={theme === "dark"}
          >
            <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
              <circle cx="11" cy="11" r="8" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M11 3a8 8 0 0 0 0 16Z" fill="currentColor" />
            </svg>
          </button>
          <a className="nav-cta" href={LINKS.app}>
            {NAV.cta}
          </a>
        </div>
      </header>
      <div className="nav-brand-art" aria-hidden="true">
        <LogoMark />
      </div>
      <div className="progress" aria-hidden="true">
        <i id="progress-thread" />
      </div>
    </>
  );
}
