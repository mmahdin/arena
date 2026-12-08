import { CTA, Icon, Wordmark, container } from "./ui";

export function Header({ dark, onToggle }: { dark: boolean; onToggle: () => void }) {
  return (
    <header className="sticky top-0 z-40 bg-canvas/75 backdrop-blur-xl">
      <div className={`${container} flex h-[4.5rem] items-center justify-between`}>
        <Wordmark />
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={onToggle}
            aria-label={dark ? "حالت روشن" : "حالت تاریک"}
            className="grid size-10 place-items-center rounded-full bg-surface text-ink transition hover:bg-accent hover:text-[#12110D] active:scale-95"
          >
            <Icon name={dark ? "sun" : "moon"} className="size-5" />
          </button>
          <CTA size="sm">شروع گفت‌وگو</CTA>
        </div>
      </div>
    </header>
  );
}
