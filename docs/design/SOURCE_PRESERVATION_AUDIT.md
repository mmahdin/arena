# Source preservation and design authority

- Source of truth: user-uploaded `ai-therapist-frontend(1).zip` (a new **همراه** UI, not the earlier رهراه gallery or TypeScript foundation).
- This addition **does not modify** `src/**`, `public/**` or `index.html`; the UI keeps its component tree, custom CSS, illustration assets, route order, typography, images and demo interactions.
- Only developer tooling/configuration can change (Vite host/proxy, npm check scripts, docs/tests). No visual or interactive feature was implemented by the repackaging.
- Run `npm run check:source-baseline` to verify byte-identical original sources against `docs/design/original-source-sha256.json`.
- `src/styles.css` is the styling source of truth. `FRONTEND_DESIGN_SPEC.md` describes the implementation as it exists rather than introducing a new look.
- The previous Rahrah screenshot set has **not** been imported; it is a different design baseline. No older theme should override this source.


## Approved Theia visual refresh (2026-11-30)

The CSS-only `TheiaLightMark` is shared by sign-in, onboarding, Home and Chat. Its appearance grows from a spark to the completed mark as the user advances through onboarding. The former PNG and WebP companion illustrations were removed from the public assets. The official logo is `public/brand/theia-logo-cream.png`: cream background, warm-black linework and a lavender glow along the lower circular rim. The Apple touch icon and install icons use the matching `public/brand/theia-icon-{180,192,512}.png` assets; the landing-page sharing image uses the logo.
