"use client";

import { useRef } from "react";
import { CONVERSATION } from "@/content/site4-lower";
import { registerGsap, useIsoLayoutEffect, gsap, prefersReducedMotion, scrollToTarget, ScrollTrigger } from "@/lib/motion";
import { driveOnEnter } from "@/lib/site4-thread-driver";
import { fa, sceneTrigger } from "@/lib/site4-scene";
import { Mark } from "./Icons";

// moments (within one conversation's 0–1 span) at which each message appears
const AT = [0.1, 0.3, 0.52, 0.74];
const SPAN = CONVERSATION.examples.length;

export default function Conversation() {
  const root = useRef<HTMLElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);

  useIsoLayoutEffect(() => {
    registerGsap();
    const el = root.current;
    if (!el) return;
    const still = prefersReducedMotion();
    const offs: Array<() => void> = [];

    const ctx = gsap.context(() => {
      sceneTrigger(el, "talk");
      offs.push(driveOnEnter(el, { opacity: 1 }, { opacity: 0 }));
      if (still) return;

      const viewport = el.querySelector<HTMLElement>(".chat__viewport")!;
      const convs = Array.from(el.querySelectorAll<HTMLElement>(".conv"));
      const tabs = Array.from(el.querySelectorAll<HTMLElement>(".tab"));

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el.querySelector(".talk__pin"),
          start: "top top",
          end: "+=" + SPAN * 135 + "%",
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const raw = self.progress * SPAN;
            const idx = Math.min(SPAN - 1, Math.floor(raw));
            tabs.forEach((tab, j) => {
              tab.setAttribute("aria-current", j === idx ? "true" : "false");
              const local = j < idx ? 1 : j === idx ? raw - idx : 0;
              tab.style.setProperty("--p", local.toFixed(3));
            });
          },
        },
      });
      trigger.current = tl.scrollTrigger ?? null;

      convs.forEach((conv, i) => {
        const list = conv.querySelector<HTMLElement>(".conv__list")!;
        const msgs = Array.from(conv.querySelectorAll<HTMLElement>(".msg"));

        // the conversation fades in (and out, to make room for the next)
        tl.fromTo(conv, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.06 }, i);
        if (i < SPAN - 1) tl.to(conv, { autoAlpha: 0, duration: 0.06 }, i + 0.94);

        msgs.forEach((msg, k) => {
          const t = i + AT[k];
          const theia = msg.classList.contains("msg--theia");

          if (theia) {
            const ws = msg.querySelectorAll(".w");
            tl.fromTo(msg, { opacity: 0 }, { opacity: 1, duration: 0.03 }, t);
            tl.fromTo(
              ws,
              { opacity: 0.06, y: 12 },
              { opacity: 1, y: 0, duration: 0.05, stagger: 0.12 / ws.length, ease: "power1.out" },
              t,
            );
          } else {
            tl.fromTo(
              msg,
              { opacity: 0, y: 34, filter: "blur(8px)" },
              { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.12, ease: "power2.out" },
              t,
            );
          }

          // earlier messages recede
          if (k > 0) tl.to(msgs[k - 1], { opacity: 0.36, duration: 0.1 }, t);

          // the thread of conversation rises as it grows
          tl.to(
            list,
            {
              y: () => -Math.max(0, msg.offsetTop + msg.offsetHeight - viewport.clientHeight + 18),
              duration: 0.14,
              ease: "power2.out",
            },
            t,
          );
        });
      });
      tl.to({}, { duration: 0.01 }, SPAN);
    }, el);

    return () => {
      offs.forEach((f) => f());
      ctx.revert();
    };
  }, []);

  const goTo = (i: number) => {
    const st = trigger.current;
    if (!st) return;
    scrollToTarget(st.start + ((i + 0.92) / SPAN) * (st.end - st.start));
  };

  return (
    <section ref={root} className="talk" aria-labelledby="talk-title">
      <div className="talk__pin">
        <div className="talk__side">
          <h2 id="talk-title" className="talk__title">
            {CONVERSATION.title}
          </h2>
          <div className="talk__tabs" role="group" aria-label="نمونه‌گفت‌وگوها">
            {CONVERSATION.examples.map((ex, i) => (
              <button
                key={ex.id}
                type="button"
                className="tab"
                aria-current={i === 0 ? "true" : "false"}
                onClick={() => goTo(i)}
              >
                <span className="tab__no">{fa(i + 1)}</span>
                {ex.label}
              </button>
            ))}
          </div>
          <p className="talk__note">{CONVERSATION.note}</p>
        </div>

        <div className="talk__chat">
          <div className="chat__viewport">
            {CONVERSATION.examples.map((ex) => (
              <div className="conv" key={ex.id} role="group" aria-label={`نمونه‌گفت‌وگو: ${ex.label}`}>
                <div className="conv__list">
                  {ex.messages.map((m, k) => (
                    <div className={`msg msg--${m.role}`} key={k}>
                      <span className="msg__who">
                        {m.role === "theia" && <Mark />}
                        {m.role === "theia" ? CONVERSATION.theiaLabel : CONVERSATION.userLabel}
                      </span>
                      {m.role === "theia" ? (
                        <p>
                          {m.text.split(" ").map((w, j, arr) => (
                            <span key={j}>
                              <span className="w">{w}</span>
                              {j < arr.length - 1 ? " " : ""}
                            </span>
                          ))}
                        </p>
                      ) : (
                        <p>{m.text}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
