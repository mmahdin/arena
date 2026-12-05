import { useRef } from "react";
import { TOPICS, TOPICS_INTRO } from "../content/site";
import { ART } from "../lib/art";
import { gsap, registerGsap, useIsoLayoutEffect, prefersReducedMotion } from "../lib/motion";
import { driveOnEnter } from "../lib/site4-thread-driver";
import { fa } from "../lib/site4-scene";
import { topicStopX, topicDrawProgress, topicLineProgress, buildTopicScrollPlan, topicXAtScroll } from "../lib/story-stops.js";
import { LongArrow } from "./Icons";
const clamp = (v) => Math.min(1, Math.max(0, v));
const sm = (x) => clamp(x) * clamp(x) * (3 - 2 * clamp(x));
export default function Topics() {
  const root = useRef(null);
  useIsoLayoutEffect(() => {
    registerGsap();
    const el = root.current;
    if (!el) return;
    const still = prefersReducedMotion();
    const offs = [];
    const ctx = gsap.context(() => {
      offs.push(driveOnEnter(el, { wash: 1 }, { wash: 0 }, { range: [0.05, 0.85] }));
      offs.push(driveOnEnter(el, { cy: 0.86, amp: 0.03 }, { cy: 0.5, amp: 0 }, { range: [0.15, 1] }));
      if (still) return;
      const pin = el.querySelector(".topics__pin");
      const track = el.querySelector(".topics__track");
      const panels = Array.from(el.querySelectorAll(".tp[data-topic]"));
      const parts = panels.map((p) => ({
        head: p.querySelector(".tp__head"),
        body: p.querySelector(".tp__body"),
        lines: Array.from(p.querySelectorAll(".art-line")),
        dot: p.querySelector(".art-dot")
      }));
      let centers = [];
      let plan;
      const distance = () => Math.max(0, track.offsetWidth - pin.clientWidth);
      const measure = () => {
        centers = panels.map((p) => p.offsetLeft + p.offsetWidth / 2);
        plan = buildTopicScrollPlan(distance(), centers.map(center =>
          topicStopX(track.offsetWidth, pin.clientWidth, center)), pin.clientHeight, pin.clientWidth);
      };
      const update = () => {
        const vw = pin.clientWidth;
        const x = Number(gsap.getProperty(track, "x"));
        const trackWidth = track.offsetWidth;
        const base = vw - trackWidth + x;
        panels.forEach((_, i) => {
          const d = (base + centers[i] - vw / 2) / vw;
          const focus = 1 - Math.min(1, Math.abs(d) / 0.6);
          const stopX = topicStopX(trackWidth, vw, centers[i]);
          const g = topicDrawProgress(x, stopX, vw);
          const p = parts[i];
          const fh = sm(focus * 1.5);
          const fb = sm(focus * 1.7);
          p.head.style.opacity = (0.22 + 0.78 * fh).toFixed(3);
          p.head.style.transform = `translate3d(0, ${(10 * (1 - fh)).toFixed(2)}px, 0)`;
          p.body.style.opacity = (0.12 + 0.88 * fb).toFixed(3);
          p.body.style.transform = `translate3d(0, ${(-8 * (1 - fb)).toFixed(2)}px, 0)`;
          p.lines.forEach((ln) => {
            const lag = Number(ln.dataset.lag ?? 0);
            const gg = topicLineProgress(g, lag);
            ln.style.strokeDashoffset = String(1 - gg);
            ln.style.opacity = gg > 3e-3 ? "1" : "0";
          });
          if (p.dot) {
            const a = sm((g - 0.8) / 0.2);
            p.dot.style.opacity = String(a);
            p.dot.style.transform = `scale(${0.4 + 0.6 * a})`;
          }
        });
      };
      measure();
      gsap.fromTo(track, { x: 0 }, {
        x: () => plan.distance,
        ease: (progress) => plan.distance ? topicXAtScroll(plan, progress * plan.scrollDistance) / plan.distance : 0,
        onUpdate: update,
        scrollTrigger: {
          id: "story-topics",
          trigger: pin,
          start: "top top",
          end: () => { measure(); return "+=" + Math.max(1, plan.scrollDistance); },
          pin: true,
          scrub: true,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onRefresh: () => {
            measure();
            update();
          }
        }
      });
      measure();
      update();
    }, el);
    return () => {
      offs.forEach((f) => f());
      ctx.revert();
    };
  }, []);
  return <section ref={root} id="topics" className="topics" aria-labelledby="topics-title">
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
    return <article className="tp" data-topic={t.key} key={t.key}>
                <div className="tp__head">
                  <span className="tp__no" aria-hidden="true">
                    {fa(i + 1)}
                  </span>
                  <h3 className="tp__title">
                    {t.lines.map((line, j) => <span key={j} style={{ display: "block", whiteSpace: "nowrap" }}>
                        {line}
                      </span>)}
                  </h3>
                </div>
                <svg className="tp__art" viewBox="0 0 600 200" aria-hidden="true" focusable="false">
                  {art.paths.map((p, j) => <path
      key={j}
      d={p.d}
      pathLength={1}
      data-lag={p.lag ?? 0}
      className={`art-line${p.tone === "warm" ? " art-line--warm" : p.tone === "ink" ? " art-line--ink" : ""}`}
    />)}
                  {art.dot && <circle
      className="art-dot"
      cx={art.dot[0]}
      cy={art.dot[1]}
      r={7}
      style={{ transformBox: "fill-box", transformOrigin: "center" }}
    />}
                </svg>
                <div className="tp__body">
                  <p className="tp__text">{t.text}</p>
                </div>
              </article>;
  })}
          <div className="tp tp--end" aria-hidden="true" />
        </div>
      </div>
    </section>;
}
