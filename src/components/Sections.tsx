import { useState } from "react";
import windowImg from "@/assets/window.jpg";
import { cn } from "@/utils/cn";
import { differences, topics, whenItems } from "@/data";
import { Icon, Logo, SectionHead, container } from "./ui";

const faNum = (n: number) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]);

/* ---------------- When to talk ---------------- */
export function When() {
  const [active, setActive] = useState<number | null>(null);
  return (
    <section className="py-20 sm:py-28">
      <div className={`${container} grid items-center gap-10 lg:grid-cols-12 lg:gap-16`}>
        <div className="relative mx-auto w-full max-w-sm lg:col-span-5 lg:max-w-none">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] sm:rounded-[2.5rem]">
            <img
              src={windowImg}
              alt="فردی که کنار پنجره نشسته و به آسمان صبحگاهی نگاه می‌کند"
              className="size-full object-cover object-[50%_60%] transition duration-700 dark:brightness-[0.7] dark:saturate-[0.85]"
              style={{ transform: active !== null ? "scale(1.05)" : "scale(1)" }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
            <div className="absolute inset-x-5 bottom-5 rounded-2xl bg-canvas/80 px-5 py-4 text-sm leading-7 text-ink backdrop-blur-md">
              «لازم نیست مشکلت بزرگ باشه تا حق داشته باشی درباره‌ش حرف بزنی.»
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <SectionHead eyebrow="کی سراغ تیا بیای؟" title="گاهی فقط لازمه کسی گوش بده." />
          <ul className="mt-10 sm:mt-12" onMouseLeave={() => setActive(null)}>
            {whenItems.map((t, i) => (
              <li
                key={t}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                tabIndex={0}
                className={cn(
                  "group flex items-baseline gap-5 border-t border-ink/10 py-5 outline-none transition-all duration-500 last:border-b sm:py-6",
                  active !== null && active !== i && "opacity-35",
                  active === i && "-translate-x-2"
                )}
              >
                <span
                  className={cn(
                    "w-8 shrink-0 text-sm tabular-nums transition-colors",
                    active === i ? "text-ink" : "text-muted"
                  )}
                >
                  {faNum(i + 1).padStart(2, "۰")}
                </span>
                <span className="text-xl leading-9 sm:text-2xl sm:leading-10">{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ---------------- What is Theia ---------------- */
export function What() {
  return (
    <section className="relative isolate overflow-hidden py-24 sm:py-36">
      <div
        aria-hidden
        className="breathe absolute left-1/2 top-1/2 -z-10 size-[34rem] max-w-[140vw] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-90 blur-3xl sm:size-[48rem]"
        style={{
          background: "radial-gradient(closest-side, var(--lavender), transparent)",
        }}
      />
      <div className={`${container} text-center`}>
        <Logo className="mx-auto mb-8 size-12" />
        <div className="mb-6 text-sm text-muted">تیا چیه؟</div>
        <p className="mx-auto max-w-3xl text-2xl leading-[2.1] text-muted sm:text-[2rem] sm:leading-[2.2]">
          تیا یک <b className="font-medium text-ink">همراه هوشمند</b> برای گفت‌وگو درباره
          احساسات، افکار، روابط و چالش‌های زندگیه. بهت کمک می‌کنه{" "}
          <b className="font-medium text-ink">خودت رو بهتر بشناسی</b>،{" "}
          <b className="font-medium text-ink">افکارت رو مرتب کنی</b> و مسائل رو از{" "}
          <b className="font-medium text-ink">زاویه‌های تازه‌ای</b> ببینی.
        </p>
        <div className="mx-auto mt-10 inline-flex max-w-full items-center gap-2 rounded-full bg-surface px-5 py-2.5 text-[13px] leading-6 text-muted sm:text-sm">
          <span className="size-1.5 shrink-0 rounded-full bg-accent ring-4 ring-accent/30" />
          تیا جایگزین خدمات تخصصی سلامت روان نیست.
        </div>
      </div>
    </section>
  );
}

/* ---------------- Topics ---------------- */
export function Topics() {
  return (
    <section className="py-16 sm:py-24">
      <div className={container}>
        <SectionHead
          eyebrow="موضوع‌ها"
          title={
            <>
              درباره چی می‌تونی
              <br className="sm:hidden" /> حرف بزنی؟
            </>
          }
        />
        <div className="mt-12 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {topics.map((t) => (
            <article
              key={t.title}
              className="group relative overflow-hidden rounded-[1.75rem] bg-surface p-7 transition duration-500 hover:-translate-y-1 hover:bg-lavender sm:p-8"
            >
              <div className="mb-10 grid size-12 place-items-center rounded-full bg-accent text-[#12110D] transition duration-500 group-hover:rotate-[-12deg] group-hover:scale-110 sm:mb-14">
                <Icon name={t.icon} className="size-6" />
              </div>
              <h3 className="mb-2 text-xl font-bold">{t.title}</h3>
              <p className="leading-8 text-muted">{t.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- What makes Theia different ---------------- */
export function Different() {
  return (
    <section className="py-20 sm:py-28">
      <div className={container}>
        <SectionHead
          center
          eyebrow="تفاوت تیا"
          title={
            <>
              تیا چه فرقی داره؟
            </>
          }
        />
        <div className="mt-14 grid sm:grid-cols-2">
          {differences.map((d, i) => (
            <div
              key={d.title}
              className={cn(
                "group relative border-t border-ink/10 py-9 sm:px-8 sm:py-12",
                i % 2 === 0 ? "sm:border-e" : "",
                i >= 2 && "sm:border-b",
                i === 3 && "border-b sm:border-b",
                i === 1 && "sm:border-s-0"
              )}
            >
              <div className="mb-5 flex items-center gap-4">
                <span className="grid size-10 place-items-center rounded-full bg-accent text-sm font-medium text-[#12110D] transition duration-500 group-hover:scale-110">
                  {faNum(i + 1)}
                </span>
                <span className="h-px flex-1 bg-gradient-to-l from-transparent to-ink/15" />
              </div>
              <h3 className="mb-3 text-xl font-bold leading-9 sm:text-2xl">{d.title}</h3>
              <p className="max-w-sm leading-8 text-muted">{d.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
