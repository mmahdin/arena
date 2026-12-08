import { useEffect, useRef, useState } from "react";
import heroLight from "@/assets/hero-light.jpg";
import heroDark from "@/assets/hero-dark.jpg";
import { typedPrompts } from "@/data";
import { CTA, Logo } from "./ui";

function useTypewriter(phrases: string[]) {
  const [text, setText] = useState("");
  useEffect(() => {
    let i = 0;
    let n = 0;
    let deleting = false;
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      const full = phrases[i];
      if (!deleting) {
        n++;
        setText(full.slice(0, n));
        if (n === full.length) {
          deleting = true;
          t = setTimeout(tick, 2200);
          return;
        }
        t = setTimeout(tick, 85);
      } else {
        n--;
        setText(full.slice(0, n));
        if (n === 0) {
          deleting = false;
          i = (i + 1) % phrases.length;
          t = setTimeout(tick, 500);
          return;
        }
        t = setTimeout(tick, 35);
      }
    };
    t = setTimeout(tick, 700);
    return () => clearTimeout(t);
  }, [phrases]);
  return text;
}

export function Hero() {
  const ref = useRef<HTMLDivElement>(null);
  const typed = useTypewriter(typedPrompts);

  const onMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <section id="top" className="px-3 pb-6 sm:px-5">
      <div
        ref={ref}
        onPointerMove={onMove}
        style={{ ["--mx" as string]: "30%", ["--my" as string]: "35%" }}
        className="relative isolate mx-auto flex min-h-[calc(100svh-6rem)] max-w-[88rem] flex-col items-center justify-center overflow-hidden rounded-[2rem] px-5 py-20 text-center sm:rounded-[3rem] sm:py-28"
      >
        <img
          src={heroLight}
          alt=""
          className="absolute inset-0 -z-20 size-full object-cover dark:hidden"
        />
        <img
          src={heroDark}
          alt=""
          className="absolute inset-0 -z-20 hidden size-full object-cover dark:block"
        />
        {/* cursor glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-90 dark:hidden"
          style={{
            background:
              "radial-gradient(420px circle at var(--mx) var(--my), rgba(255,255,255,0.7), transparent 70%)",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 hidden dark:block"
          style={{
            background:
              "radial-gradient(420px circle at var(--mx) var(--my), rgba(143,150,214,0.28), transparent 70%)",
          }}
        />

        <div className="drift mb-8 sm:mb-10">
          <Logo className="size-14 drop-shadow-[0_8px_30px_rgba(143,150,214,0.5)] sm:size-16" />
        </div>

        <h1 className="max-w-4xl text-[2.35rem] font-bold leading-[1.5] sm:text-6xl sm:leading-[1.45] lg:text-7xl lg:leading-[1.4]">
          گفت‌وگویی برای
          <br />
          نزدیک‌تر شدن به خودت
        </h1>
        <p className="mt-6 max-w-md text-base leading-8 text-ink/75 sm:mt-8 sm:text-xl">
          تیا، همراه هوشمند تو برای گفت‌وگو و شناخت بهتر خودت.
        </p>

        <div className="mt-10 flex w-full max-w-md items-center gap-2 rounded-full bg-canvas/80 p-1.5 pe-1.5 ps-5 shadow-[0_20px_60px_-25px_rgba(60,60,140,0.45)] ring-1 ring-ink/10 backdrop-blur-md sm:mt-12 sm:max-w-lg">
          <span className="min-w-0 flex-1 truncate text-start text-sm text-muted sm:text-base">
            {typed}
            <span className="caret ms-0.5 inline-block h-[1.1em] w-px translate-y-[3px] bg-ink/60" />
          </span>
          <CTA size="md" className="shrink-0 !px-5 sm:!px-6">
            شروع گفت‌وگو
          </CTA>
        </div>
      </div>
    </section>
  );
}
