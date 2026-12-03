"use client";

import { useRef } from "react";
import { TOPICS, TOPICS_INTRO } from "@/content/site";
import { ART } from "@/lib/art";
import { gsap, registerGsap, useIsoLayoutEffect, prefersReducedMotion } from "@/lib/motion";
import { driveOnEnter } from "@/lib/site4-thread-driver";
import { fa, sceneTrigger } from "@/lib/site4-scene";
import { LongArrow } from "./Icons";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const sm = (x: number) => clamp(x) * clamp(x) * (3 - 2 * clamp(x));

export default function Topics() {
  const root = useRef<HTMLElement>(null);

  useIsoLayoutEffect(() => {
    registerGsap();
    const el = root.current;
    if (!el) return;
    const still = prefersReducedMotion();
    const offs: Array<() => void> = [];

    const ctx = gsap.context(() => {
      sceneTrigger(el, "topics");
      offs.push(
        driveOnEnter(el, { cy: 0.88, amp: 0.032 }, { cy: 0.5, amp: 0 }),
      );
      if (still) return;

      const pin = el.querySelector<HTMLElement>(".topics__pin")!;
      const track = el.querySelector<HTMLElement>(".topics__track")!;
      const panels = Array.from(el.querySelectorAll<HTMLElement>(".tp[data-topic]"));
      const parts = panels.map((p) => ({
        title: p.querySelector<HTMLElement>(".tp__title")!,
        body: p.querySelector<HTMLElement>(".tp__body")!,
        lines: Array.from(p.querySelectorAll<SVGPathElement>(".art-line")),
        dot: p.querySelector<SVGCircleElement>(".art-dot"),
      }));
      let centers: number[] = [];

      const measure = () => {
        centers = panels.map((p) => p.offsetLeft + p.offsetWidth / 2);
      };
      const distance = () => Math.max(0, track.offsetWidth - pin.clientWidth);

      // Each panel reacts to how close it is to the middle of the screen:
      // its headline gains weight and its drawing is traced onto the thread.
      const update = () => {
        const vw = pin.clientWidth;
        const x = Number(gsap.getProperty(track, "x"));
        const base = vw - track.offsetWidth + x;
        panels.forEach((_, i) => {
          const d = (base + centers[i] - vw / 2) / vw; // -0.5 … 0.5 on screen
          const focus = 1 - Math.min(1, Math.abs(d) / 0.6);
          const g = clamp((d + 0.38) / 0.52);
          const p = parts[i];
          p.title.style.fontWeight = String(Math.round(350 + 300 * sm(focus * 1.4)));
          p.title.style.opacity = String(0.28 + 0.72 * sm(focus * 1.5));
          p.body.style.opacity = String(0.2 + 0.8 * sm(focus * 1.6));
          p.lines.forEach((ln) => {
            const lag = Number(ln.dataset.lag ?? 0);
            const gg = clamp((g - lag) / (1 - lag));
            ln.style.strokeDashoffset = String(1 - gg);
            ln.style.opacity = gg > 0.003 ? "1" : "0";
          });
          if (p.dot) {
            const a = sm((g - 0.8) / 0.2);
            p.dot.style.opacity = String(a);
            p.dot.style.transform = `scale(${0.4 + 0.6 * a})`;
          }
        });
      };

      gsap.to(track, {
        x: () => distance(),
        ease: "none",
        onUpdate: update,
        scrollTrigger: {
          trigger: pin,
          start: "top top",
          end: () => "+=" + distance(),
          pin: true,
          scrub: 0.6,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onRefresh: () => {
            measure();
            update();
          },
        },
      });
      measure();
      update();
    }, el);

    return () => {
      offs.forEach((f) => f());
      ctx.revert();
    };
  }, []);

  return (
    <section ref={root} id="topics" className="topics" aria-labelledby="topics-title">
      <div className="topics__pin">
        <div className="topics__track">
          <div className="tp tp--intro">
            <div className="tp__head">
              <h2 id="topics-title" className="tp__title">
                {TOPICS_INTRO.title}
              </h2>
            </div>
            <div aria-hidden="true" />
            <div className="tp__body">
              <span className="tp__hint" aria-hidden="true">
                <LongArrow />
                {TOPICS_INTRO.hint}
              </span>
            </div>
          </div>

          {TOPICS.map((t, i) => {
            const art = ART[t.key];
            return (
              <article className="tp" data-topic={t.key} key={t.key}>
                <div className="tp__head">
                  <span className="tp__no" aria-hidden="true">
                    {fa(i + 1)}
                  </span>
                  <h3 className="tp__title">
                    {t.lines.map((line, j) => (
                      <span key={j} style={{ display: "block", whiteSpace: "nowrap" }}>
                        {line}
                      </span>
                    ))}
                  </h3>
                </div>
                <svg className="tp__art" viewBox="0 0 600 200" aria-hidden="true" focusable="false">
                  {art.paths.map((p, j) => (
                    <path
                      key={j}
                      d={p.d}
                      pathLength={1}
                      data-lag={p.lag ?? 0}
                      className={`art-line${p.tone === "warm" ? " art-line--warm" : p.tone === "ink" ? " art-line--ink" : ""}`}
                    />
                  ))}
                  {art.dot && (
                    <circle
                      className="art-dot"
                      cx={art.dot[0]}
                      cy={art.dot[1]}
                      r={7}
                      style={{ transformBox: "fill-box", transformOrigin: "center" }}
                    />
                  )}
                </svg>
                <div className="tp__body">
                  <p className="tp__text">{t.text}</p>
                </div>
              </article>
            );
          })}
          <div className="tp tp--end" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
