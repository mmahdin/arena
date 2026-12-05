# Source preservation and design authority

- Source of truth: user-uploaded `ai-therapist-frontend(1).zip` (a new **همراه** UI, not the earlier رهراه gallery or TypeScript foundation).
- This addition **does not modify** `src/**`, `public/**` or `index.html`; the UI keeps its component tree, custom CSS, illustration assets, route order, typography, images and demo interactions.
- Only developer tooling/configuration can change (Vite host/proxy, npm check scripts, docs/tests). No visual or interactive feature was implemented by the repackaging.
- Run `npm run check:source-baseline` to verify byte-identical original sources against `docs/design/original-source-sha256.json`.
- `src/styles.css` is the styling source of truth. `FRONTEND_DESIGN_SPEC.md` describes the implementation as it exists rather than introducing a new look.
- The previous Rahrah screenshot set has **not** been imported; it is a different design baseline. No older theme should override this source.


## Approved Theia visual refresh (2026-11-30)

The CSS-only `TheiaLightMark` is shared by sign-in, onboarding, Home and Chat. Its appearance grows from a spark to the completed mark as the user advances through onboarding. The former PNG and WebP companion illustrations were removed from the public assets. The official logo uses the supplied `public/brand/theia-logo-{light,dark}.webp` artwork. The 192 and 512 pixel WebP variants supply install icons. The 180 pixel Apple touch variants are PNG renditions of the supplied artwork, and the landing-page sharing image uses the light version.

## Current foundation checks (2026-12-03)

The nine original assets in `public/assets/` (expert photos and floral PNGs)
were removed during the approved visual refresh. `check:foundation` explicitly
lists these retired paths, checks that current source no longer references them,
and verifies both current logo variants. The legacy Experts gallery uses the
existing dark logo where two removed stock photos were still referenced.
The original SHA-256 manifest remains immutable; `check:source-baseline` still
performs the strict historical comparison and is not a current-runtime check.
