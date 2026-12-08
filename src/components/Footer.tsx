import { useState } from "react";
import horizon from "@/assets/horizon.jpg";
import { cn } from "@/utils/cn";
import { faqs } from "@/data";
import { CTA, Icon, SectionHead, Wordmark, container } from "./ui";

export function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="py-20 sm:py-28">
      <div className={`${container} grid gap-10 lg:grid-cols-12 lg:gap-16`}>
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <SectionHead eyebrow="پرسش‌ها" title="سؤال‌های رایج" />
            <p className="mt-5 max-w-xs leading-8 text-muted">
              اگه چیز دیگه‌ای تو ذهنته، بهترین راه اینه که مستقیم از خود تیا بپرسی.
            </p>
          </div>
        </div>
        <div className="lg:col-span-8">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={f.q} className="border-t border-ink/10 last:border-b">
                <h3>
                  <button
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-6 py-6 text-start text-lg font-medium leading-8 transition-colors hover:text-ink sm:py-7 sm:text-xl"
                  >
                    <span className={cn(!isOpen && "text-ink/90")}>{f.q}</span>
                    <span
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-full transition duration-300",
                        isOpen ? "rotate-45 bg-accent text-[#12110D]" : "bg-surface"
                      )}
                    >
                      <Icon name="plus" className="size-4" />
                    </span>
                  </button>
                </h3>
                <div
                  className={cn(
                    "grid transition-[grid-template-rows,opacity] duration-500 ease-out",
                    isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  )}
                >
                  <div className="overflow-hidden">
                    <p className="max-w-2xl pb-7 leading-9 text-muted sm:text-[17px]">{f.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FinalCTA() {
  return (
    <section className="px-3 pb-4 sm:px-5">
      <div className="relative isolate mx-auto flex min-h-[30rem] max-w-[88rem] flex-col items-center justify-center overflow-hidden rounded-[2rem] px-5 py-20 text-center sm:min-h-[36rem] sm:rounded-[3rem]">
        <img
          src={horizon}
          alt=""
          className="absolute inset-0 -z-20 size-full object-cover transition duration-700 dark:brightness-[0.55] dark:saturate-[0.8]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-canvas/55 via-canvas/20 to-transparent dark:from-canvas/50" />
        <h2 className="max-w-2xl text-4xl font-bold leading-[1.5] sm:text-6xl sm:leading-[1.45]">
          از هر جایی که هستی،
          <br />
          شروع کن.
        </h2>
        <p className="mt-6 max-w-md text-lg leading-8 text-ink/80 sm:text-xl">
          لازم نیست بدونی دقیقاً چی می‌خوای بگی.
        </p>
        <CTA size="lg" className="mt-10">
          با تیا حرف بزن
        </CTA>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className={`${container} py-12 sm:py-16`}>
      <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-md">
          <Wordmark />
          <p className="mt-5 text-sm leading-7 text-muted">
            تیا یک همراه هوشمند برای گفت‌وگو و شناخت بهتر خودته و جایگزین روان‌شناس، مشاور یا
            خدمات تخصصی سلامت روان نیست. در شرایط اضطراری با اورژانس (۱۱۵) یا اورژانس اجتماعی
            (۱۲۳) تماس بگیر.
          </p>
        </div>
        <nav className="flex gap-6 text-sm text-muted">
          <a href="#preview" className="transition hover:text-ink">نمونه گفت‌وگو</a>
          <a href="#faq" className="transition hover:text-ink">سؤال‌های رایج</a>
          <a
            href="https://app.theia.chat/direct"
            target="_blank"
            rel="noopener noreferrer"
            className="transition hover:text-ink"
          >
            شروع گفت‌وگو
          </a>
        </nav>
      </div>
    </footer>
  );
}
