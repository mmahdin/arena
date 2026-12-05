# Frontend design and interaction contract — تیا (current authority)

> Theia uses `public/brand/theia-logo-{light,dark}.webp` for the official logo on matching surfaces, including the menu, Keycloak login heading, letter signatures and seals. The tab favicon follows `prefers-color-scheme`. Each variant has a contrasting circular background so the mark stays legible against custom tab colors. The Apple touch icon and install manifest follow the selected appearance in Tia. The landing-page sharing preview uses the light artwork.
>
> 2026-11-30 appearance decision: the app and landing page share one appearance system. Light mode is the default and uses the landing palette (white canvas `#ffffff`, ink `#12110d`, soft surface `#f3f2ee`, lavender `#d5d9f7`). Dark mode is optional, user-controlled from Settings, and uses the landing dark palette (`#12110d` canvas, `#f4f3ef` text, `#232220` raised surfaces). The preference is shared across the landing page and app using `theia-theme`; migrate the legacy `theia-landing-theme` key when encountered. Every route, including chat, home, letters, history and onboarding, must follow the selected theme.
>
> Illustration roles in the live UI follow the approved Home and Chat updates in [AGENTS.md](AGENTS.md). `Sprout` carries the sign-in and onboarding story. `MoodSprout` is the interactive centerpiece on Home. Keep the Chat greeting and empty conversation free of the animated `TheiaLightMark`.

> 2026-11-06 approach design: use the `ui-ux-pro-max` Minimalism & Swiss Style direction with low density. Show one heading, the current style name between two subtle, unboxed chevrons, one shared example prompt and one authored reply. The style name is plain text; swipe the example left/right, tap a chevron or use the arrow keys to change it. There is no dropdown. Back, Continue and quiet Skip/Cancel remain. The chevrons have 44px hit areas with no visible container; style lists, dropdowns, written gesture instructions, subtitles, counters, descriptions and footer notes are removed. Five small, noninteractive position dots sit below the style name, ordered to match the physical slide positions (LTR), with one elongated active mark synchronized to swipe, arrows and keyboard. Preserve the five original style keys, mapping, default, swipe/keyboard behavior, stable reply slot, reduced motion, beige palette and local typography. See `docs/design/APPROACH_REDESIGN_2026_11.md`.

> 2026-11-04 product update: the Home envelope opens Letters. Chat is a separate conversation experience. See [the UX refinement](docs/integration/UX_REFINEMENT_2026_11.md).

## Authority / preservation
The 2026-11-02 `ai-therapist-frontend(1).zip` established the original visual baseline. Use the live JSX/CSS and approved updates in [AGENTS.md](AGENTS.md) for current behavior and visual decisions. Bring new screens and states into the existing design through the [design baseline skill](.agents/skills/wellbeing-frontend-design-baseline/SKILL.md).

## Principles for extending Tia

- Use the nearest screen's hierarchy, spacing and controls. Give the main action a clear place, keep secondary actions quieter, and include copy and visual accents where they clarify an action, a state or the content.
- Use headings, spacing and dividers to organize related content, settings rows and disclosure lists. Reserve cards for self-contained items or states where a distinct surface helps the user recognize the boundary, such as a letter preview.
- Use the existing theme tokens for backgrounds, text, controls and interaction states. Keep light as the default and support the shared, user-selected dark theme. Use Home's warmer `--home-surface` treatment for its menu, Letter and «بیا حرف بزنیم» controls.
- Keep Estedad as the app's primary font and Vazirmatn as its fallback and the landing page's primary font. Use Noto Naskh Arabic in the existing display roles, including letter headings and signatures and selected landing headings.
- Keep the app's centered 430px maximum shell and the landing page's responsive layout. Match existing illustration roles, and use motion sparingly to show a transition or respond to an action. Preserve information and interaction when reduced motion is enabled.
- Treat Persian RTL and WCAG 2.2 AA as requirements for new and changed UI. Write concise, conversational Persian, keep optional actions voluntary, and describe the actual behavior of the feature. [Mobile and RTL guidance](.agents/skills/wellbeing-frontend-mobile-rtl/references/ui-states.md) · [Copy and consent guidance](.agents/skills/wellbeing-frontend-safety-ux/references/copy-safety.md)

The [source notes](.agents/skills/wellbeing-frontend-design-baseline/references/preservation-checklist.md#external-design-skills) identify the external skills and the parts that fit Tia.

## Visual language observed in source

- Persian-friendly, soft organic floral figures; a shared landing/app theme with light as the default and optional dark mode.
- The Persian RTL app uses a centered **430px** maximum shell and a short CSS screen transition. Keep the mobile portrait hierarchy clear when adding loaders and errors.
- Fonts: Estedad for primary, Vazirmatn and Noto Naskh Arabic installed locally.
- Main CSS tokens: light `--light:#ffffff`, `--ink:#12110d`, `--beige:#f3f2ee`; dark `--light:#12110d`, `--ink:#f4f3ef`, `--beige:#1a1915`; shared `--dark:#12110d`, `--lavender:#d5d9f7` (dark `#8f96d6`), `--yellow:#f6cf98`, `--green:#9eda9e`.
- Shared primitives in `src/components/UI.jsx` include `BackButton`, `PrimaryButton`, `ChoiceButton`, `PageHeader` and `BottomSheet`.

## Screen behavior notes

Use [AGENTS.md](AGENTS.md) and the live screen code for current integration behavior.

- **Sign-in and Welcome** share the opening seed composition. Sign-in offers the enabled authentication methods from the existing flow. [Authentication guide](docs/integration/AUTH_GOOGLE.md)
- **Onboarding** follows the visible `FLOW` in `src/data.js` and the stable 26-position server cursor. Keep optional questions skippable and submit the selected, allowlisted answers on final Ready. Use the current privacy and personalization decisions in [AGENTS.md](AGENTS.md).
- **Approach** shows one shared prompt and the current style's authored reply, with visible direction controls, swipe, keyboard support, and reduced-motion behavior. Preserve the five style mappings and legacy `guidance` compatibility in `src/features/profile/preferences.js`. [Approach design](docs/design/APPROACH_REDESIGN_2026_11.md)
- **Home** keeps the optional mood tracker above «بیا حرف بزنیم», with separate entry points to Letters, History and the menu. The slider previews the mood, shows a Persian caption, and runs physically left to right inside the RTL screen.
- **Chat and History** preserve message spacing, the composer, and the conversation list. Keep pending, incomplete, and completed replies distinguishable. Message actions use the existing clipboard, bookmarks, and browser read-aloud. [Chat streaming](docs/integration/CHAT_STREAMING.md)
- **Letters** uses its existing list and reading views. Label sample content as illustrative and follow the current consent and availability rules for personalized letters. [Letters integration](docs/integration/LETTERS_BACKEND_CONNECTED.md)
- **Legacy information screens** use verified copy for testimonials, research and experts. Apply the [product constitution](PRODUCT_CONSTITUTION.md) to clinical and privacy claims.

## Responsive + accessible states

- Compare at width 360 / 390 / 430 and desktop; check safe area, 100dvh, keyboard open, dynamic scrolling and long mixed Persian/English text.
- Cover applicable loading, empty, pending, error, retry, disabled, permission, and delete confirmation states in the existing layout.
- Give icon buttons accessible names, keep focus visible, announce meaningful status updates, and accommodate reduced motion. Keep screen order consistent under hash back and forward navigation.
- Use the current sign-in flow for expired sessions and the affected feature's existing UI for unavailable data, pending work, and retryable errors.

## Visual QA acceptance

- Updated screens follow the closest live layout at mobile and desktop widths and use the approved shared light and dark treatments.
- No original CSS classes/asset references deleted by integration unless explicitly approved.
- RTL keyboards and screen-reader labels work. Chat status reflects the active streaming and save state.
- No active real-user screen has unsupported clinical, research or privacy guarantees.
- Every visible connected action either performs its advertised behavior or clearly says unavailable; demo-only art remains intact.
