import { useEffect, useRef, useState } from "react";
import { cn } from "@/utils/cn";
import { APP_URL, conversations, type Msg } from "@/data";
import { Icon, Logo, SectionHead, container } from "./ui";

export function Chat() {
  const [tab, setTab] = useState(0);
  const [shown, setShown] = useState(conversations[0].messages.length);
  const [typing, setTyping] = useState(false);
  const [animated, setAnimated] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  const play = (msgs: Msg[]) => {
    clear();
    setAnimated(true);
    setShown(0);
    setTyping(false);
    let t = 250;
    msgs.forEach((m, i) => {
      if (m.from === "theia") {
        timers.current.push(setTimeout(() => setTyping(true), t));
        t += 1300;
      } else {
        t += i === 0 ? 0 : 500;
      }
      timers.current.push(
        setTimeout(() => {
          setTyping(false);
          setShown(i + 1);
        }, t)
      );
    });
  };

  const select = (i: number) => {
    setTab(i);
    play(conversations[i].messages);
  };

  const msgs = conversations[tab].messages;

  return (
    <section id="preview" className="px-3 py-6 sm:px-5">
      <div className="mx-auto max-w-[88rem] rounded-[2rem] bg-lavender py-16 sm:rounded-[3rem] sm:py-24">
        <div className={`${container} grid items-center gap-12 lg:grid-cols-12 lg:gap-16`}>
          <div className="lg:col-span-5">
            <SectionHead eyebrow="یک نمونه گفت‌وگو" title="حرف زدن با تیا چه حسی داره؟" />
            <p className="mt-5 max-w-sm leading-8 text-muted">
              بدون قضاوت، بدون عجله. فقط چند سؤال که کمک می‌کنن خودت جواب‌ها رو پیدا کنی.
            </p>
            <div
              role="tablist"
              className="-mx-5 mt-8 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden"
            >
              {conversations.map((c, i) => (
                <button
                  key={c.label}
                  role="tab"
                  aria-selected={tab === i}
                  onClick={() => select(i)}
                  className={cn(
                    "shrink-0 rounded-full px-5 py-2.5 text-sm transition duration-300",
                    tab === i
                      ? "bg-ink text-canvas"
                      : "bg-canvas/70 text-muted hover:bg-canvas hover:text-ink"
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="mx-auto max-w-xl overflow-hidden rounded-[2rem] bg-canvas shadow-[0_30px_80px_-40px_rgba(60,60,140,0.45)] ring-1 ring-ink/5 lg:max-w-none">
              <div className="flex items-center gap-3 border-b border-ink/5 px-5 py-4 sm:px-7">
                <Logo className="size-9" />
                <div className="leading-5">
                  <div className="font-bold">تیا</div>
                  <div className="text-xs text-muted">همراه گفت‌وگوی تو</div>
                </div>
                <button
                  onClick={() => play(msgs)}
                  aria-label="پخش دوباره"
                  className="ms-auto grid size-9 place-items-center rounded-full text-muted transition hover:bg-surface hover:text-ink"
                >
                  <Icon name="replay" className="size-[18px]" />
                </button>
              </div>

              <div className="flex flex-col gap-4 px-5 py-7 sm:px-7 sm:py-9">
                {msgs.map((m, i) => {
                  const visible = i < shown;
                  const isTyping = !visible && i === shown && typing && m.from === "theia";
                  return (
                    <div
                      key={`${tab}-${i}`}
                      className={cn(
                        "flex",
                        m.from === "user" ? "justify-start" : "justify-end"
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[88%] rounded-3xl px-5 py-3 text-[15px] leading-8 sm:max-w-[80%] sm:text-base",
                          m.from === "user"
                            ? "rounded-ss-md bg-accent text-[#12110D]"
                            : "rounded-se-md bg-surface text-ink",
                          visible && animated && "msg-in",
                          !visible && !isTyping && "invisible"
                        )}
                      >
                        {isTyping ? (
                          <span className="flex h-8 items-center gap-1.5 px-2" aria-label="تیا در حال نوشتن است">
                            {[0, 1, 2].map((d) => (
                              <span
                                key={d}
                                className="typing-dot size-1.5 rounded-full bg-muted"
                                style={{ animationDelay: `${d * 0.15}s` }}
                              />
                            ))}
                          </span>
                        ) : (
                          m.text
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <a
                href={APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group mx-4 mb-4 flex items-center justify-between rounded-full bg-surface py-2 pe-2 ps-5 text-sm text-muted transition hover:bg-accent hover:text-[#12110D] sm:mx-5 sm:mb-5"
              >
                <span>خودت هم امتحان کن…</span>
                <span className="grid size-10 place-items-center rounded-full bg-ink text-canvas">
                  <Icon name="arrow" className="size-4 transition-transform group-hover:-translate-x-0.5" />
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
