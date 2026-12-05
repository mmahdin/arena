export const THEME_STORAGE_KEY = 'theia-theme';
const LEGACY_THEME_STORAGE_KEY = 'theia-landing-theme';

export function normalizeTheme(value) {
  return value === 'dark' ? 'dark' : 'light';
}

export function applyDocumentTheme(theme) {
  const dark = theme === 'dark';
  const root = document.documentElement;
  if (dark) root.dataset.theme = 'dark';
  else delete root.dataset.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#12110d' : '#ffffff');

  for (const link of document.head.querySelectorAll('link[data-dark-href]')) {
    link.dataset.lightHref ??= link.getAttribute('href');
    const href = dark ? link.dataset.darkHref : link.dataset.lightHref;
    if (link.getAttribute('href') !== href) link.setAttribute('href', href);
  }
}

export function getStoredTheme(storage, fallback = 'light') {
  try {
    const stored = storage?.getItem(THEME_STORAGE_KEY) ?? storage?.getItem(LEGACY_THEME_STORAGE_KEY);
    return normalizeTheme(stored ?? fallback);
  } catch {
    return normalizeTheme(fallback);
  }
}

export function saveStoredTheme(theme, storage) {
  try {
    storage?.setItem(THEME_STORAGE_KEY, normalizeTheme(theme));
    storage?.removeItem(LEGACY_THEME_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function readThemePreference() {
  const fallback = typeof document !== 'undefined' ? document.documentElement.dataset.theme : 'light';
  try {
    return getStoredTheme(window.localStorage, fallback);
  } catch {
    return normalizeTheme(fallback);
  }
}

export function persistThemePreference(theme) {
  try {
    saveStoredTheme(theme, window.localStorage);
  } catch {
    // The theme still applies for this session when browser storage is unavailable.
  }
}
