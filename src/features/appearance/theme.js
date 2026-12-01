export const THEME_STORAGE_KEY = 'theia-theme';
const LEGACY_THEME_STORAGE_KEY = 'theia-landing-theme';

export function normalizeTheme(value) {
  return value === 'dark' ? 'dark' : 'light';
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
