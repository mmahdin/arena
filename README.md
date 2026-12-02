# Theia — standalone landing page

Extracted from the existing frontend as a reference for a fresh landing-page redesign. The original HTML, CSS, JS and brand assets are unchanged. Only the standalone project setup is new.

## Run locally

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173/. To produce a static build: `npm run build` (output: `dist/`).

## Redesign scope

- This is the public marketing website at https://theia.chat/, not the authenticated application.
- The current implementation is a reference for content and functionality, not a required visual layout. A fresh design is welcome.
- Preserve Persian/RTL support, responsive behavior, light/dark support, correct application links (https://app.theia.chat/), the product's non-clinical positioning, and the existing verification and social links. Do not invent product claims.
- No backend or authentication integration is needed for this standalone page. The existing external trust-seal image may depend on network availability.

## Source mapping

| Standalone path | Original frontend path |
| --- | --- |
| `index.html` | `landing.html` |
| `src/landing/main.js` | `src/landing/main.js` |
| `src/landing/landing.css` | `src/landing/landing.css` |
| `public/` | Relevant assets from `public/` |

The standalone `package.json` and reduced lockfile contain only Vite and the two font packages used by the landing page. In the original frontend, the landing page is a separate Vite entry; do not overwrite the application's `index.html` when integrating a redesign back into the original repository.

Verification: source files and local asset references were checked. Dependency installation/build could not be completed offline because the Vite package was not cached.
