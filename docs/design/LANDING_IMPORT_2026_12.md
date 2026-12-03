# Supplied marketing landing — 2026-12-03

The owner requested replacing the marketing landing with the local design at
`/home/mahdi/Documents/everything/ramona/vision/ramona social worker` (source
commit `69be73536370e94871e746ec7abc38c0c04f20b3`). This explicitly supersedes the
previous marketing design; the authenticated app retains its existing UI.

The source's page composition, illustrations, Persian copy, scroll timing,
GSAP scenes, Lenis scrolling, FAQ and appearance transition are imported into
`src/landing`. Type annotations and Next-specific directives were removed to
fit the repository's JSX/Vite stack; imports are relative. The reference's
Tailwind import supplies only a base reset for these custom CSS components, so
the import is replaced with plain CSS. No Next.js, Tailwind or database layer
is added. GSAP 3.15.1 and Lenis 1.3.30 are pinned in both lockfiles.

Integration changes:

- Navigation uses the existing shared theme helpers, including legacy preference
  migration, theme color and favicon changes. The privacy page retains its own
  existing CSS and script, separate from the new React landing entry.
- Footer keeps the existing eNAMAD id/code and official remote image URL,
  origin referrer policy and external verification link. If the badge image
  fails, its readable verification link stays available. A failed image does
  not imply anything about certification status.
- The existing `/privacy` link, app URL, canonical URL and sharing image are
  retained. The HTML title keeps the `تیا |` prefix expected by the existing
  deployment health check.
- `integration.css` makes room for the badge/footer and clips horizontal
  animation overflow at the document boundary without breaking sticky scenes.
  Reduced-motion navigation jumps immediately instead of smooth scrolling.
- The HTML provides a readable introduction, app link and verification link
  before JavaScript loads. Full animated content mounts in the independent
  React entry. Marketing code never mounts auth or calls product APIs.

Local preview: `npm run dev`, then `/landing.html`. Existing builds still emit
`index.html` (app), `landing.html` (marketing) and `privacy.html` separately.
No deployment or backend change is part of this import.

## Verification

- PASSED: clean `npm ci`, `npm test` (197/197), `npm run build`, `git diff --check`.
- PASSED: local Playwright at 360/390/430/1280px in animated and reduced-motion
  modes; theme persistence and icon changes, scroll sections, FAQ keyboard
  interaction, footer layout, verification link and absence of auth/product API calls.
- PASSED: production-bundle smoke at 360×800, 1280×900 and 844×390; keyboard
  skip link, successful badge-image layout using a transparent image fixture,
  privacy-page theme sharing and a separate app entry with an anonymous fixture.
- PASSED: explicit remote-image failure fixture keeps the eNAMAD link visible.
  Local preview did not establish the external badge's availability or
  certificate status. URLs and public credentials are preserved from the old page.
- FAILED (unchanged baseline): `npm run check:foundation` remains 31/41
  (nine missing historical assets and an outdated onboarding count).
- FAILED before edits: `npm run check:source-baseline` was 23/41. Not repeated
  after this intentionally approved source change.
- NOT RUN: live authenticated BFF/Keycloak/backend E2E, physical-device checks,
  or deployment. Browser screenshots are under `/tmp/theia-landing-*`.
