// Static marketing landing. Intentionally independent of the React app,
// auth session and API: no network calls. The only stored value is the
// visitor's light/dark preference (non-sensitive UI setting).
import '@fontsource-variable/vazirmatn';
import '@fontsource-variable/noto-naskh-arabic';
import './landing.css';

const STORAGE_KEY = 'theia-theme';
const THEME_COLORS = { light: '#ffffff', dark: '#12110d' };
const root = document.documentElement;
const toggle = document.querySelector('[data-theme-toggle]');

function currentTheme() {
  return root.dataset.theme === 'dark' ? 'dark' : 'light';
}

function applyTheme(theme) {
  if (theme === 'dark') root.dataset.theme = 'dark';
  else delete root.dataset.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
  if (toggle) {
    toggle.setAttribute('aria-pressed', String(theme === 'dark'));
    toggle.setAttribute('aria-label', theme === 'dark' ? 'حالت روشن' : 'حالت تیره');
  }
}

applyTheme(currentTheme());

toggle?.addEventListener('click', () => {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try { localStorage.setItem(STORAGE_KEY, next); localStorage.removeItem('theia-landing-theme'); } catch { /* storage unavailable */ }
});

// Keep the verification link readable when the external badge cannot load.
const trustSeal = document.querySelector('[data-trust-seal]');
if (trustSeal) {
  const updateSeal = () => { trustSeal.hidden = !(trustSeal.complete && trustSeal.naturalWidth > 0); };
  trustSeal.addEventListener('load', updateSeal);
  trustSeal.addEventListener('error', updateSeal);
  updateSeal();
}
