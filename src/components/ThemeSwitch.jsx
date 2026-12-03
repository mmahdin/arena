import { Moon, Sun } from 'lucide-react';

export default function ThemeSwitch({ theme, onThemeChange, className = 'onboarding-theme-switch' }) {
  const dark = theme === 'dark';
  return (
    <button
      type="button"
      className={`theme-switch ${className}`}
      role="switch"
      aria-checked={dark}
      aria-label="حالت تیره"
      onClick={() => onThemeChange?.(dark ? 'light' : 'dark')}
    >
      {dark ? <Moon size={21} strokeWidth={1.7} aria-hidden="true" /> : <Sun size={21} strokeWidth={1.7} aria-hidden="true" />}
    </button>
  );
}
