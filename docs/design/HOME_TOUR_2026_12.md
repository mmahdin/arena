# Home tour — «راهنمای تیا»

A first-visit, interactive pass over the real Home screen. Not a slide deck: the
Home stays on screen, dimmed by a theme-tinted veil, and one halo glides between
the real elements while small, local demos show how each feature behaves.

## Sequence
1. **Welcome** — Theia mark, breathing rings. «شروع آشنایی» / «رد کردن».
2. **Mood** — a detached `MoodSprout` + the real slider styling. It plays a short
   rain → sun sweep on its own, then offers a pulsing thumb. The user can drag it;
   the sprout, weather, caption and the aura behind it answer. Never saved.
3. **Conversation** — halo + calm sheen on the real «بیا حرف بزنیم»; tapping it
   only replays the pulse.
4. **Letters** — the real `MiniEnvelope` flies from the corner button to the centre
   and opens. No toggle, no permission request.
5. **Previous conversations** — the real paper stack fans; a thread joins card and target.
6. **Menu** — a preview drawer opens from the menu button with a circular reveal;
   focus cycles through روند حالِ من / پیام‌های ذخیره‌شده / تنظیمات (tap to choose),
   and ends on the replay entry «راهنمای تیا».
7. **Done** — the sprout in full light. «بریم».

## Behaviour
- Auto-start once per account per browser, only on the visible Home (650 ms after the
  mood tracker settles; 3 s fallback). Recorded when first shown.
- The optional letter-push invitation waits until the tour has been skipped or
  completed, including explicit replays; notification consent is unchanged.
- Skip (`رد کردن`) and Escape exit at any step; replay from the drawer.
- The drawer's background Home never starts it; leaving Home mid-wait cancels the start.
- Real Home is `inert` during the tour; the lit element carries `data-ht-lit`, the real
  mood tracker `data-ht-hide` during step 2. Both attributes are removed on exit.
- Reduced motion: no glide, no auto sweep, no loops; content is static and fades only.
- RTL/Persian only; light and dark follow `--light`, `--ink` and `data-theme`.
- Cards place themselves above/below the lit target using measured geometry
  (`layout.js`), respecting `env(safe-area-inset-*)`.

## Known limits
- Existing accounts see the tour once at their first Home visit after release.
- The tour is device-local by design; another browser shows it again.
