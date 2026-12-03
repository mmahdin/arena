import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';

test('privacy preference page and toggle are absent from the user-facing frontend', async () => {
  const app = await readFile(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const onboarding = await readFile(new URL('../src/screens/Onboarding.jsx', import.meta.url), 'utf8');
  const main = await readFile(new URL('../src/screens/Main.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /privacyPreferencesApi|createPrivacyPreferencesStore|privacyStore/);
  assert.doesNotMatch(onboarding, /function Privacy\(|privacy-screen|route === 'privacy'/);
  assert.doesNotMatch(main, /settings-privacy|اجازهٔ استفاده از گفت‌وگوها/);
});
