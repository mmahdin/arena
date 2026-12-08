import type { ReactNode } from "react";
import { cn } from "@/utils/cn";
import { APP_URL } from "@/data";

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
      <circle cx="16" cy="16" r="15" className="fill-accent" />
      <circle cx="16" cy="16" r="8" className="fill-canvas" />
      <circle cx="16" cy="16" r="3.4" className="fill-ink" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <a href="#top" className="flex items-center gap-2.5" aria-label="تیا">
      <Logo />
      <span className="text-xl font-bold tracking-tight">تیا</span>
      <span dir="ltr" className="hidden text-sm font-normal text-muted sm:inline">
        Theia
      </span>
    </a>
  );
}

const paths: Record<string, ReactNode> = {
  cloud: <path d="M7 18a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 8.5a4.5 4.5 0 0 1 .5 9.5H7z" />,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </>
  ),
  split: <path d="M12 21v-8m0 0L6 6m6 7l6-7M6 6h3M6 6v3M18 6h-3M18 6v3" />,
  work: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="3" />
      <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 13h18" />
    </>
  ),
  chat: <path d="M20 12a8 8 0 0 1-11.7 7.1L4 20l1-4A8 8 0 1 1 20 12z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.6 4.6L6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
    </>
  ),
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  arrow: <path d="M19 12H5m0 0l6-6m-6 6l6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  replay: <path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4h4" />,
};

export function Icon({ name, className }: { name: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-6", className)}
      aria-hidden
    >
      {paths[name]}
    </svg>
  );
}

export function CTA({
  children,
  className,
  size = "md",
}: {
  children: ReactNode;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <a
      href={APP_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "group inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-ink font-medium text-canvas transition duration-300 hover:shadow-[0_10px_30px_-10px_var(--ink)] active:scale-[0.97]",
        size === "sm" && "h-10 px-5 text-sm",
        size === "md" && "h-12 px-6 text-[15px]",
        size === "lg" && "h-14 px-8 text-base",
        className
      )}
    >
      {children}
      <Icon
        name="arrow"
        className="size-[1.1em] transition-transform duration-300 group-hover:-translate-x-1"
      />
    </a>
  );
}

export function SectionHead({
  eyebrow,
  title,
  className,
  center,
}: {
  eyebrow?: string;
  title: ReactNode;
  className?: string;
  center?: boolean;
}) {
  return (
    <div className={cn(center && "text-center", className)}>
      {eyebrow && (
        <div
          className={cn(
            "mb-4 flex items-center gap-3 text-sm text-muted",
            center && "justify-center"
          )}
        >
          <span className="h-px w-8 bg-ink/25" />
          {eyebrow}
        </div>
      )}
      <h2 className="text-3xl font-bold leading-[1.45] sm:text-4xl lg:text-[2.75rem]">{title}</h2>
    </div>
  );
}

export const container = "mx-auto w-full max-w-6xl px-5 sm:px-8";
