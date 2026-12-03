import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getStoredTheme, normalizeTheme, saveStoredTheme, THEME_STORAGE_KEY } from '../src/features/appearance/theme.js';

class MemoryStorage {
  constructor(entries = {}) { this.entries = new Map(Object.entries(entries)); }
  getItem(key) { return this.entries.has(key) ? this.entries.get(key) : null; }
  setItem(key, value) { this.entries.set(key, String(value)); }
  removeItem(key) { this.entries.delete(key); }
}

test('light is the safe default and unknown preferences normalize to light', () => {
  assert.equal(normalizeTheme('dark'), 'dark');
  assert.equal(normalizeTheme('system'), 'light');
  assert.equal(getStoredTheme(new MemoryStorage()), 'light');
});

test('the shared preference reads the new key and migrates the landing-page legacy key', () => {
  assert.equal(getStoredTheme(new MemoryStorage({ [THEME_STORAGE_KEY]: 'dark' })), 'dark');
  assert.equal(getStoredTheme(new MemoryStorage({ 'theia-landing-theme': 'dark' })), 'dark');
  assert.equal(getStoredTheme(new MemoryStorage(), 'dark'), 'dark');
});

test('saving a preference writes the shared key and clears the old key', () => {
  const storage = new MemoryStorage({ 'theia-landing-theme': 'dark' });
  assert.equal(saveStoredTheme('light', storage), true);
  assert.equal(storage.getItem(THEME_STORAGE_KEY), 'light');
  assert.equal(storage.getItem('theia-landing-theme'), null);
});

test('settings exposes an accessible theme switch and the landing page shares its preference key', () => {
  const settings = readFileSync(new URL('../src/screens/Main.jsx', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const landing = readFileSync(new URL('../src/landing/components/Nav.jsx', import.meta.url), 'utf8');
  const privacy = readFileSync(new URL('../src/landing/main.js', import.meta.url), 'utf8');
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const themeSwitch = readFileSync(new URL('../src/components/ThemeSwitch.jsx', import.meta.url), 'utf8');
  assert.match(settings, /<ThemeSwitch\b[^>]*theme=\{theme\}[^>]*onThemeChange=\{onThemeChange\}/);
  assert.match(themeSwitch, /const dark = theme === 'dark'/);
  assert.match(themeSwitch, /role="switch"/);
  assert.match(themeSwitch, /aria-checked=\{dark\}/);
  assert.match(themeSwitch, /onThemeChange\?\.\(dark \? 'light' : 'dark'\)/);
  assert.match(app, /persistThemePreference\(theme\)/);
  assert.equal(THEME_STORAGE_KEY, 'theia-theme');
  assert.match(landing, /import\s*\{[^}]*\bpersistThemePreference\b[^}]*\}\s*from\s*["']\.\.\/\.\.\/features\/appearance\/theme\.js["']/);
  assert.match(landing, /persistThemePreference\(next\)/);
  assert.match(privacy, /persistThemePreference\(next\)/);
  assert.match(index, /localStorage\.getItem\('theia-theme'\)/);
});
