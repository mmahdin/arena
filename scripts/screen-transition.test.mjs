import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { screenSurfaceForRoute } from '../src/features/appearance/screenSurface.js';

const styles = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('light is the default route surface, with beige reserved for the designed onboarding moments', () => {
  for (const route of ['home', 'chat', 'history', 'survey', 'day', 'letter', 'insight', 'menu', 'research', 'experts', 'simple-intro', 'deeper-intro', 'know-intro', 'almost-intro', 'welcome', 'name', 'ready', 'therapist', 'age', 'concerns', 'checkins', 'interests']) {
    assert.equal(screenSurfaceForRoute(route), 'light', route);
  }
  for (const route of ['testimonials', 'approach']) assert.equal(screenSurfaceForRoute(route), 'beige', route);
});

test('dark preference keeps every route transition on the dark surface', () => {
  for (const route of ['home', 'chat', 'history', 'survey', 'day', 'letter', 'insight', 'menu', 'research', 'experts', 'approach', 'interests', 'welcome']) {
    assert.equal(screenSurfaceForRoute(route, 'dark'), 'dark', route);
  }
});

test('the shell applies the selected theme and uses a matching transition surface', () => {
  assert.match(app, /data-theme=\{theme\}/);
  assert.match(app, /screenSurfaceForRoute\(route, theme\)/);
  assert.match(styles, /\.app-shell\[data-theme='light'\] \.app-screen\.theme-dark/);
  assert.match(styles, /:root\[data-theme='dark'\]/);
  assert.match(styles, /\.screen-transition\s*\{[^}]*background:\s*var\(--screen-surface\)/s);
  assert.match(styles, /@keyframes screen-in\s*\{\s*from\s*\{\s*opacity:\s*\.96/);
  assert.doesNotMatch(styles, /@keyframes screen-in\s*\{\s*from\s*\{\s*opacity:\s*0\s*;/);
  assert.match(styles, /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{\s*\.screen-transition\s*\{\s*animation:\s*none/);
});
