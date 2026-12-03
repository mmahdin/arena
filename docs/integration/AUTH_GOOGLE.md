# Google and SMS login

The User SPA now reads `/auth/user/methods` and offers the enabled Google and SMS methods through the existing BFF top-level navigation. Keycloak owns all authentication. No Google credentials, SDK, OAuth token storage or independent frontend authentication system is added.

Settings starts explicit Google linking with BFF session + CSRF. Keycloak confirms the link and authenticates both identities. Stale requests are aborted on owner change/logout. Onboarding still uses the same server cursor and profile UUID, independent of login method; its screens contain no remaining mobile-only login requirement.

Backend operational instructions: `ai-therapist-backend/docs/operations/google-sign-in.md`. Do not deploy until the real Google acceptance matrix there is complete.
