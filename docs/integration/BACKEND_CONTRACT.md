> **2026-12-03 engagement integration:** finalized assistant feedback, optional dislike
> reasons and server-selected response comparisons now use the actual backend
> through the existing BFF/SSE conversation store. Deploy migration 0069 first.
> See [MODEL_EXPERIMENTATION.md](MODEL_EXPERIMENTATION.md) and its validation report.

> **Chat streaming update:** The supplied backend OpenAPI and Go SSE handler support `POST /api/v1/conversations/{id}/turns/stream`, owner-scoped turn status and explicit retry. The frontend now uses those routes. The streaming route alone has been synchronized into the reference snapshot; the older JSON-only statements below are historical. See [CHAT_STREAMING.md](CHAT_STREAMING.md).

> **ARCHIVED — before AUTH-09:** The `/api/v1/dev/*` routes and Dev Session have been removed. Do not follow legacy authentication instructions below. For current setup, see `AUTH09_DEV_SESSION_RETIREMENT.md`.

## 2026-11-11 profile extension

`PATCH /api/v1/me/profile` optionally accepts `onboardingAnswers`; omission preserves
saved selections and `{}` clears them. GET `/me` returns them when present. Final
Ready submits only explicit allowlisted choices; name/style settings edits omit
the field. Migration 0016 must precede the new API and frontend. Authenticated
`GET /api/v1/me/ai-status` reports configured provider/model/mock/promptVersion only;
it does not verify provider connectivity. The backend OpenAPI and synchronized
snapshot specify field bounds and schemas. Earlier name/style-only restrictions
below are superseded for internal synthetic onboarding personalization.

## Task 03 — verified contract usage (no new endpoints)
- Frontend `src/features/conversation/api.js` implements list/create/read messages/delete/submit turn using the existing `GET/POST /api/v1/conversations`, `GET /api/v1/conversations/{id}/messages`, `DELETE /api/v1/conversations/{id}`, and `POST /api/v1/conversations/{id}/turns`.
- `store.js` uses `credentials:'include'` via `src/core/api/http.js`, body `{clientTurnId, message}`, and the same UUID/text on any retry. `401` invalidates session; 404 inaccessible thread; 409 in-progress turn; 503/provider issues are recoverable. Browser never calls LLM/MSSQL directly.
- Server's 100-item limits and lack of conversation-creation idempotency are explicitly documented. No streamed response, voice, insight, bookmark or regenerate endpoint is implied.
- No backend changes are required for this vertical slice. Run the real local Go/MSSQL + Mock AI acceptance test to establish runtime compatibility.

---

# Backend API contract — available validated Task07-era snapshot

**Authority:** an up-to-date backend checkout's `contracts/openapi/openapi.yaml`, not this snapshot. This frontend-only upload has no newer backend ZIP, so the bundled YAML is copied from the prior Task07-derived frontend reference. User reported subsequent MSSQL migration/lease/deadline fixes with unchanged public HTTP routes. Recheck the actual server when integrating.

| HTTP | Relative path | Use on Hamrah UI |
|---|---|---|
| POST | `/api/v1/dev/identity-session` | `{phone: "09000000001"}` (fictional only) → `{ok:true,created:boolean}` and signed cookie; new user gets incomplete profile |
| GET | `/api/v1/dev/users` | legacy test route; **NOT used by Hamrah UI** |
| POST | `/api/v1/dev/session` | legacy seeded-tester session route; **NOT used by Hamrah UI** |
| DELETE | `/api/v1/dev/session` | logout; backend revokes session |
| GET | `/api/v1/me` | profile identity and onboardingCompletedAt |
| PATCH | `/api/v1/me/profile` | `{displayName,conversationStyle,onboardingAnswers?}`; answers are the explicit frontend allowlist and omission preserves existing answers |
| GET | `/api/v1/conversations` | `{items:[{id,title,createdAt,updatedAt}]}` list, max 100 |
| POST | `/api/v1/conversations` | create new owned conversation; server onboarding gate |
| GET | `/api/v1/conversations/{id}/messages` | `{items:[{id,role,content,createdAt}]}`; last 100 ordered |
| DELETE | `/api/v1/conversations/{id}` | delete owned thread; confirmation in UI |
| POST | `/api/v1/conversations/{id}/turns` | `{clientTurnId,message}` → JSON `{userMessageId,assistantMessageId,reply,promptVersion}` |
| GET | `/health/live`, `/health/ready` | backend service health |

## Network + cookies
- Use `fetch('/api/v1/...', {credentials:'include'})` through Vite proxy at `127.0.0.1:5173` → API `127.0.0.1:8080`. Don't mix hostnames. Cookie is server-issued `HttpOnly`, signed and MSSQL-revocable, no JS access.
- Hamrah local tester identity is resolved via `/dev/identity-session`; all other user-scoped requests derive ownership on the backend from session. No auth tokens in local/session storage.
- Errors: `401` invalid session; `404` missing/not-owned conversation; `409 ONBOARDING_REQUIRED` / `TURN_ALREADY_PROCESSING`; `503` AI/service failure; `application/problem+json` with `code` and `status`.
- Retry the **same `clientTurnId` and exact text** after a timeout/dropped reply; reconcile persisted records by fetching messages. Never assume request failure means DB did not commit.
- No SSE, voice transport, survey, insights, bookmarks, regeneration, report-feedback, daily letter or review endpoint exists in this contract.

## Onboarding UI → profile mapping
- Name screen → displayName, normalized to server constraints.
- Approach screen is not directly persisted. Proposed mapping requires a *product approval* (not yet coded):
  - `همدلی و شنیدن` → `listening`;
  - `راهنمایی آرام`, `حل مسئله با هم`, `به من یاد بده` → `guidance`;
  - `گفت‌وگوی آزاد` → `balanced`.
- The onboarding voice picker is removed; browser read-aloud is a separate client-side accessibility feature. Only the explicit allowlisted onboarding answers documented in `ONBOARDING_V2.md` are sent with final Ready.

## Drift and acceptance
When backend checkout is available, diff actual OpenAPI with snapshot before coding. Run backend contract check and update snapshot only after confirming contract changes. Run connected HTTP tests using **actual** Go/MSSQL and `LLM_PROVIDER=mock`; browser mock interception alone is not acceptance.
# 2026-11-30: onboarding opener

`POST /api/v1/me/onboarding-greeting` has no request body and returns `{text}`.
It requires a completed profile and the existing User BFF session/CSRF protection;
the backend selects the current user's profile and configured Conversation LLM.
Errors use existing Problem Details (401, 409 `ONBOARDING_REQUIRED`, 503 provider
unavailable). The welcome is transient; no conversation or user turn is created.
See [onboarding chat changes](ONBOARDING_CHAT_OPENING_2026_11.md).

## 2026-12-02: two-stage conversation titles

Creation sends no naming context and returns the default title immediately. The
backend independently titles the first durable user message, then updates it from
both first user messages. From message three onward it never auto-renames. There
are at most two title-provider attempts, with no retry/fallback; failure retains
the previous title. Manual titles and the second result are protected from stale
writes. Only user messages reach the existing dedicated title model.

`initialMessage` remains deprecated compatibility input (1–4,000 characters),
validated but ignored for naming. It is not a stored user message. The normal
turn API persists messages and keeps its stable UUID/retry/SSE contracts.

The store quietly polls the existing `GET /api/v1/conversations` once per second,
up to ten reads, around the first two sends and on opening a chat with one or two
user messages. This catches results after fast replies/failures without a refresh
or more AI calls. Polls are serial and stop on logout/cancel. Version fences
protect account switches, manual renames and deletion from stale reads.
Deploy backend migration 0059 and the backend before this frontend. Old titles
are preserved; pre-upgrade chats reserve any possible old first title call and
can use the second slot only when a second user message is admitted.
