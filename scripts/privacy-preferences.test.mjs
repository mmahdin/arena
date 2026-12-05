import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';

test('onboarding privacy page and conversation-sharing toggle are absent while the privacy policy link remains', async () => {
  const app = await readFile(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const onboarding = await readFile(new URL('../src/screens/Onboarding.jsx', import.meta.url), 'utf8');
  const main = await readFile(new URL('../src/screens/Main.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /privacyPreferencesApi|createPrivacyPreferencesStore|privacyStore/);
  assert.doesNotMatch(onboarding, /function Privacy\(|privacy-screen|route === 'privacy'/);
  // Match the retired class token, not the current settings-privacy-link anchor.
  assert.doesNotMatch(main, /\bsettings-privacy(?:\s|["']|$)|اجازهٔ استفاده از گفت‌وگوها/);
  assert.match(main, /<a\b[^>]*\bclassName="[^"]*\bsettings-privacy-link\b[^"]*"[^>]*\bhref="\/privacy\.html"/);
});
