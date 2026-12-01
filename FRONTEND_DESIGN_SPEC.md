# Frontend design and interaction contract — تیا (current authority)

> Theia logo: `public/brand/theia-logo-cream.png` uses a cream background (`#f3f2ee`), warm-black profile, hair and star (`#12110d`), and a blue-lavender glow (`#6e76c8`) hugging the lower circular rim and fading up its sides. `favicon.svg` embeds a PNG rendition of this artwork. Apple touch and install icons use `public/brand/theia-icon-{180,192,512}.png`; the landing-page sharing preview uses the logo. The official logo appears in the menu, login heading, letter signatures and seals.
>
> 2026-11-30 appearance decision: the app and landing page share one appearance system. Light mode is the default and uses the landing palette (white canvas `#ffffff`, ink `#12110d`, soft surface `#f3f2ee`, lavender `#d5d9f7`). Dark mode is optional, user-controlled from Settings, and uses the landing dark palette (`#12110d` canvas, `#f4f3ef` text, `#232220` raised surfaces). The preference is shared across the landing page and app using `theia-theme`; migrate the legacy `theia-landing-theme` key when encountered. Every route, including chat, home, letters, history and onboarding, must follow the selected theme.
>
> 2026-11-30 assistant-identity refinement: The CSS-only light-companion mark (`TheiaLightMark`) starts as a spark on sign-in and Welcome. The onboarding chapters add a halo, two orbits and two glints. Check-ins, Ready, Home and the Chat opener show the completed mark.

> 2026-11-06 approach design: use the `ui-ux-pro-max` Minimalism & Swiss Style direction with low density. Show one heading, the current style name between two subtle, unboxed chevrons, one shared example prompt and one authored reply. The style name is plain text; swipe the example left/right, tap a chevron or use the arrow keys to change it. There is no dropdown. Back, Continue and quiet Skip/Cancel remain. The chevrons have 44px hit areas with no visible container; style lists, dropdowns, written gesture instructions, subtitles, counters, descriptions and footer notes are removed. Five small, noninteractive position dots sit below the style name, ordered to match the physical slide positions (LTR), with one elongated active mark synchronized to swipe, arrows and keyboard. Preserve the five original style keys, mapping, default, swipe/keyboard behavior, stable reply slot, reduced motion, beige palette and local typography. See `docs/design/APPROACH_REDESIGN_2026_11.md`.

> 2026-11-04 product update: the active Home no longer preserves the reflection card or diary-writing UI. The envelope opens Letters, and Chat is a separate continuous conversation experience. Older reflection-preservation notes below are historical; see `docs/integration/UX_REFINEMENT_2026_11.md` and `docs/integration/LETTERS_FRONTEND_BOUNDARY.md`.

## Authority / preservation
**This uploaded 2026-11-02 new `ai-therapist-frontend(1).zip` is the definitive visual product reference.** It replaces the earlier Rahrah design and the older TypeScript Wellbeing prototype as a visual source. No broad redesign is requested; the 2026-11-06 approach-screen refinement and 2026-11-30 shared appearance update above are explicitly approved scoped exceptions. Make each new functional state feel native to this exact UI; do not migrate from another app.

## Visual language observed in source
- Persian-friendly, soft organic floral figures; a shared landing/app theme with light as the default and optional dark mode.
- Max-width **430px** centered mobile viewport; page transitions ~180ms in CSS; RTL throughout. Keep mobile portrait hierarchy intact when adding loader/errors.
- Fonts: Estedad for primary, Vazirmatn and Noto Naskh Arabic installed locally.
- Main CSS tokens: light `--light:#ffffff`, `--ink:#12110d`, `--beige:#f3f2ee`; dark `--light:#12110d`, `--ink:#f4f3ef`, `--beige:#1a1915`; shared `--dark:#12110d`, `--lavender:#d5d9f7` (dark `#8f96d6`), `--yellow:#f6cf98`, `--green:#9eda9e`.
- Components `StatusBar`, `BackButton`, `PrimaryButton`, `ChoiceButton`, `PageHeader`, `PagerDots`, `VoiceWave` etc. are already implemented; reuse rather than replacing them.

## Screen behavior map (design preserved, functionality gated by current scope)
1. **Welcome:** continue to designed onboarding. Add a Dev Tester picker in the same visual vocabulary, before connected user data. No email/signup façade.
2. **Testimonials / Research / Experts:** preserve cards, typography and imagery; do not claim 6,000 reviews, 14 papers, affiliations, clinicians, publications or outcomes without verification. Prefer disabled gallery preview or truthful copy of identical length.
3. **Name:** save displayName when connected; avoid hard-coded default `محمدمهدی` before loading `/me`; validate required and backend length constraints.
4. **Privacy:** the onboarding privacy page and Settings conversation-sharing toggle are removed. The Ready screen invites users to start a conversation. Placement of the privacy disclosure is pending a product decision.
5. **Intake questions:** the current 21-screen journey collects only allowlisted selections with a clear personalization purpose. Gender, faith and neurodivergence questions are removed. Therapy history is optional and skippable; age and mood are not stored unless the user actively selects a value. Selected allowlisted answers are sent on final Ready for conversation personalization and are not used to train models. See `docs/integration/ONBOARDING_V2.md`.
6. **Voice and Approach:** the onboarding Voice picker and its unused voice catalogue are removed because Tia has no generated voice feature. Browser read-aloud in Chat remains a separate accessibility action. Approach uses the 2026-11-06 minimal chat preview: one shared prompt, five concise authored replies, RTL swipe/keyboard selection with a plain style name and subtle unboxed directional controls, and reduced-motion support. Approach names (`گفت‌وگوی آزاد`, `همدلی و شنیدن`, `به من یاد بده`, `راهنمایی آرام`, `حل مسئله با هم`) still map explicitly to the five persistent `conversationStyle` values in `preferences.js`; legacy `guidance` remains readable. Do not conflate voice with style.
7. **Home:** preserve greeting, animated envelope and reflection card. The letter/day reflections currently static; either clearly label demo or plan new domain endpoints after approval.
8. **History:** replace one hard-coded row and weekly score with `GET /conversations`, display stable list. Don't imply weekly progress insights from conversation counts alone.
9. **Chat:** preserve message hierarchy, paragraph spacing, suggestions, action menu and composer; bubble and surface colors adapt to the selected shared theme. Replace the `setTimeout(...850ms)` mock response with a single JSON `/turns` request in connected mode; use loading state, exact `clientTurnId` replay and guard duplicate send.
10. **Message actions:** copy is local; browser speech synthesis may read locally, but label honestly. Bookmark, regenerate and report currently fake; disable or add *approved* API work, never show a fake success toast.
11. **Insight / Survey / Day:** remain design-intent screens. The current insight text and health-questionnaire response are static. Before use with real connected testing require new product/safety/back-end contracts and real metrics provenance.
12. **Menu / Logout:** logout must revoke the backend Dev Session; clear all local tester-state and in-flight requests; never just reset visual fields.

## Responsive + accessible states
- Compare at width 360 / 390 / 430 and desktop; check safe area, 100dvh, keyboard open, dynamic scrolling and long mixed Persian/English text.
- For all connected actions support `loading`, `empty`, `pending`, `error`, `retry`, `disabled`, `permission` and delete confirmation, without changing page silhouettes.
- Announce errors in a live region; provide `aria-label` for icon buttons; focus-visible and reduced-motion. Keep screen order consistent under hash back/forward navigation.
- With 401 show the fictional mobile-shaped test identifier form; 404 show unavailable conversation; 409 onboarding/pending turn; 503 network/provider unavailable with retry. Never infer another tester's conversation.

## Visual QA acceptance
- Default routes and imagery preserve the original layout at 390px and desktop; color treatment follows the approved shared light/dark theme.
- No original CSS classes/asset references deleted by integration unless explicitly approved.
- RTL keyboards and screen-reader labels work. Chat is not pretending to stream tokens.
- No active real-user screen has unsupported clinical, research or privacy guarantees.
- Every visible connected action either performs its advertised behavior or clearly says unavailable; demo-only art remains intact.


> 2026-11-19 onboarding update: the current visible journey has 21 screens while
> retaining 26 server cursor positions. Privacy and voice picker screens are removed;
> gender, faith and neurodivergence questions are removed; therapy history is optional.
> See `docs/integration/ONBOARDING_V2.md` for the exact sequence and data allowlist.
