import { LogoMark } from "./Logo";
export function ArrowLeft() {
  return <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 10H3.5M8.5 4.5 3 10l5.5 5.5" />
    </svg>;
}
export function DownloadIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
    </svg>;
}
export function Mark({ className }) {
  return <LogoMark size={24} className={className} />;
}
export function ThemeIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" />
    </svg>;
}
export function LongArrow() {
  return <svg viewBox="0 0 46 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M45 6H2M7 1 1.5 6 7 11" />
    </svg>;
}
