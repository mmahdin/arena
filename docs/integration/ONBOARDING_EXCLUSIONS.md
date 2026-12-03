# Hidden onboarding screens and cursor compatibility

The current UI exposes 21 onboarding screens. Five removed screens (`privacy`,
`identity`, `faith`, `neurodivergent`, and `voice`) are retained only as hidden
positions in `ONBOARDING_CURSOR_ROUTES` so the existing `hamrah-v2` server cursor
is not renumbered. They are not valid routes and have no rendered screen.

The active sequence skips those positions. Cursor writes still happen sequentially,
including the hidden positions, so existing incomplete users resume at the next
visible step without a backend migration. `ACTIVE_ONBOARDING_ROUTES` is the visible
sequence; `ONBOARDING_ROUTES` is the stable server cursor sequence.

Legacy testimonials, research, and experts remain separate completed-profile routes
and are not onboarding steps.
