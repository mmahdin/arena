import { useRef } from "react";
import { conversationStopTime, storyTimeToScroll, MESSAGE_STARTS, CONVERSATION_SPAN, CONVERSATION_EXIT } from "../lib/story-stops.js";
import { CONVERSATION } from "../content/site4-lower";
import { registerGsap, useIsoLayoutEffect, gsap, prefersReducedMotion, scrollToTarget } from "../lib/motion";
import { driveOnEnter } from "../lib/site4-thread-driver";
import { fa } from "../lib/site4-scene";
import { Mark } from "./Icons";
const AT = MESSAGE_STARTS;
const SPAN = CONVERSATION.examples.length;
export default function Conversation() {
  const root = useRef(null);
  const trigger = useRef(null);
  useIsoLayoutEffect(() => {
    registerGsap();
    const el = root.current;
    if (!el) return;
    const still = prefersReducedMotion();
    const offs = [];
    const ctx = gsap.context(() => {
      offs.push(driveOnEnter(el, { opacity: 1 }, { opacity: 0 }, { range: [0, 0.55] }));
      if (still) return;
      const viewport = el.querySelector(".chat__viewport");
      const convs = Array.from(el.querySelectorAll(".conv"));
      const tabs = Array.from(el.querySelectorAll(".tab"));
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          id: "story-talk",
          trigger: el.querySelector(".talk__pin"),
          start: "top top",
          end: "+=" + SPAN * CONVERSATION_SPAN * 100 + "%",
          pin: true,
          scrub: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const raw = Math.min(SPAN, self.progress * (self.animation?.duration() ?? SPAN * CONVERSATION_SPAN) / CONVERSATION_SPAN);
            const idx = Math.min(SPAN - 1, Math.floor(raw));
            tabs.forEach((tab, j) => {
              tab.setAttribute("aria-current", j === idx ? "true" : "false");
              const local = j < idx ? 1 : j === idx ? raw - idx : 0;
              tab.style.setProperty("--p", local.toFixed(3));
            });
          }
        }
      });
      trigger.current = tl.scrollTrigger ?? null;
      convs.forEach((conv, i) => {
        const start = i * CONVERSATION_SPAN;
        const list = conv.querySelector(".conv__list");
        const msgs = Array.from(conv.querySelectorAll(".msg"));
        // Move the readable conversation itself, not just its progress bar.
        tl.fromTo(conv, { y: 8 }, { y: -22, duration: CONVERSATION_SPAN, ease: "none" }, start);
        if (i === 0) gsap.set(conv, { autoAlpha: 1 });
        else tl.fromTo(conv, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, start - 0.02);
        if (i < SPAN - 1)
          tl.to(conv, { autoAlpha: 0, duration: 0.08, ease: "power1.in" }, start + CONVERSATION_EXIT);
        msgs.forEach((msg, k) => {
          const t = start + AT[k];
          const theia = msg.classList.contains("msg--theia");
          tl.addLabel(`story:${i}:${k}`, conversationStopTime(i, k));
          if (i === 0 && k === 0) return;
          if (theia) {
            const ws = msg.querySelectorAll(".w");
            tl.fromTo(msg, { opacity: 0 }, { opacity: 1, duration: 0.03 }, t);
            tl.fromTo(
              ws,
              { opacity: 0.08, y: 8 },
              { opacity: 1, y: 0, duration: 0.10, stagger: 0.14 / ws.length, ease: "power2.out" },
              t
            );
          } else {
            tl.fromTo(
              msg,
              { opacity: 0, y: 26, scale: 0.97 },
              { opacity: 1, y: 0, scale: 1, duration: 0.18, ease: "power3.out" },
              t
            );
          }
          if (k > 0) tl.to(msgs[k - 1], { opacity: 0.4, duration: 0.1 }, t);
          tl.to(
            list,
            {
              y: () => -Math.max(0, msg.offsetTop + msg.offsetHeight - viewport.clientHeight + 18),
              duration: 0.26,
              ease: "power2.out"
            },
            t
          );
        });
      });

    }, el);
    return () => {
      offs.forEach((f) => f());
      ctx.revert();
    };
  }, []);
  const goTo = (i) => {
    const st = trigger.current;
    if (!st) return;
    const last = CONVERSATION.examples[i].messages.length - 1;
    scrollToTarget(storyTimeToScroll(st, st.animation.labels[`story:${i}:${last}`] ?? conversationStopTime(i, last)));
  };
  return <section ref={root} className="talk" aria-labelledby="talk-title">
      <div className="talk__pin">
        <div className="talk__side">
          <h2 id="talk-title" className="talk__title">
            {CONVERSATION.title}
          </h2>
          <div className="talk__tabs" role="group" aria-label="نمونه‌گفت‌وگوها">
            {CONVERSATION.examples.map((ex, i) => <button
    key={ex.id}
    type="button"
    className="tab"
    aria-current={i === 0 ? "true" : "false"}
    onClick={() => goTo(i)}
  >
                <span className="tab__no">{fa(i + 1)}</span>
                {ex.label}
              </button>)}
          </div>
          <p className="talk__note">{CONVERSATION.note}</p>
        </div>

        <div className="talk__chat">
          <div className="chat__viewport">
            {CONVERSATION.examples.map((ex) => <div className="conv" key={ex.id} role="group" aria-label={`\u0646\u0645\u0648\u0646\u0647\u200C\u06AF\u0641\u062A\u200C\u0648\u06AF\u0648: ${ex.label}`}>
                <div className="conv__list">
                  {ex.messages.map((m, k) => <div className={`msg msg--${m.role}`} key={k}>
                      <span className="msg__who">
                        {m.role === "theia" && <Mark />}
                        {m.role === "theia" ? CONVERSATION.theiaLabel : CONVERSATION.userLabel}
                      </span>
                      {m.role === "theia" ? <p>
                          {m.text.split(" ").map((w, j, arr) => <span key={j}>
                              <span className="w">{w}</span>
                              {j < arr.length - 1 ? " " : ""}
                            </span>)}
                        </p> : <p>{m.text}</p>}
                    </div>)}
                </div>
              </div>)}
          </div>
          <div className="chat__composer" aria-hidden="true">
            <span>{CONVERSATION.placeholder}</span>
            <i>
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 16V4M4.5 9.5 10 4l5.5 5.5" />
              </svg>
            </i>
          </div>
        </div>
      </div>
    </section>;
}
