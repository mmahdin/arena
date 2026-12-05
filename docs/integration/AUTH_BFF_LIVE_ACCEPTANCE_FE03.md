# Tia User BFF — FE03 live authentication acceptance

This gate verifies the **existing mobile-first Tia frontend** after the FE02
cutover; it does not build Back-Office, create a second OTP UI, use Dev Session,
or authorize clinical/public deployment. The browser test calls the **real**
local Go/Auth BFF + SQL Server + Keycloak endpoints. No authentication responses
are mocked or intercepted. The tester enters their phone and one-time code
**manually in Keycloak**; the test never reads the code from an outbox or logs it.

## 1. Required local services

The browser must use the exact local user origin below. Starting Vite directly
at `127.0.0.1:5173` is not sufficient for BFF cookies/callbacks.

| Service | Local address | Requirement |
| --- | --- | --- |
| React/Vite | `http://127.0.0.1:5173` | `npm run dev` with the Go target below |
| Go Backend | `http://127.0.0.1:18080` | AUTH-08, SQL migration 0031, correct trusted proxy |
| Keycloak | `http://auth.localhost:8180` | `theia-users` SMS-only browser flow, SMS proof mapper, enabled client |
| User edge | `http://app.localhost:8080` | `npm run dev:auth-edge` |

Do not enable `AUTH_USER_LOGIN_ENABLED` or
`AUTH_USER_SMS_FLOW_VERIFIED` before following AUTH-05/AUTH-06's verification
and activation runbooks. For a **verified local** setup:

```dotenv
APP_ENV=local
AUTH_BFF_ENABLED=true
AUTH_USER_LOGIN_ENABLED=true
AUTH_USER_SMS_FLOW_VERIFIED=true
ALLOW_DEV_LOGIN=false
```

Ensure the Go public User origin, callback URI and Keycloak client match
`http://app.localhost:8080`. Keycloak must have an appropriately configured
**private mock SMS adapter** or a permitted live test number. Do not use a real
patient's mobile number or data. Follow `AUTH_BFF_FRONTEND_CUTOVER.md` for
starting Vite, local edge and Go; follow backend
`docs/operations/auth-user-sms-auth06.md` and
`auth-session-lifecycle-auth08.md` for IdP and DB configuration.

## 2. Local tests without the full backend

```sh
npm ci
npm run test:auth
npm test
npm run build
```

`test:auth` exercises session expiry, foreground revalidation, remote revocation,
CSRF transport, safe return routes and logout handling in isolation. It does
**not** verify Keycloak SMS delivery, SQL persistence or cookies in a browser.

`npm run test:browser:auth-resume` runs a separate isolated Chromium regression
with synthetic HTTP responses at 360/390/430/1280px (including reduced motion).
It checks that slow, repeated focus/visibility/pageshow probes preserve the
mounted chat, unsent draft, focus, selection and scroll, without reloading
messages/bookmarks, and that a revoked session removes chat. Use `BROWSER_BIN`
if the installed Chromium executable differs from Playwright's default.
Shift+Space is exercised as a browser key event; actual OS language switching
and switching desktop applications still need manual verification.

For an unexpired session, foreground verification stays in the background.
The existing expiry timer remains armed during that request. On expiry, 401,
verification failure or a changed principal, private UI is blocked; a new
principal's profile is resolved only after clearing the previous owner's data.
This prevents a routine resume from remounting the screen while preserving the
existing fail-closed behavior. Initial bootstrap and retry after 401 stay blocking.

The old Dev Session browser scripts have been removed in AUTH-09; only active User BFF testing is supported.
Previously, older `test:e2e:*` scripts were retained as historical
fixtures only; they are *not* AUTH-08 acceptance tests.

## 3. Live browser test — manual OTP, automated assertions

With Go, SQL Server, Keycloak, Vite and the local auth edge running, execute on a
desktop with a graphical browser:

```sh
npm run test:e2e:auth-bff
```

The runner opens a **headed Chromium** at a 390x844 mobile viewport and starts
from an isolated empty browser context. It stops on Keycloak's hosted Persian
SMS flow. Enter a **synthetic local test number** and its code in the opened
browser; the script continues automatically after the BFF redirects to Tia.
It allows up to five minutes for this *interactive* step. No SMS credentials
or token values are printed, copied to Node, or written to files.

Default assertions:

1. Local origin, Keycloak discovery and User BFF are reachable; Dev Session
   route is blocked at the edge and unauthenticated session returns `401`.
2. Hosted Keycloak SMS form is reached through a **top-level** browser login.
3. Signed BFF user session matches the owner of `GET /api/v1/me`.
4. Theia session cookie is host-only, HttpOnly, SameSite=Lax; no browser Bearer
   header or known browser-storage auth-token key exists.
5. A deliberately invalid, **non-mutating** onboarding `PUT` without CSRF is
   rejected with `403` before the handler. Normal UI mutations must include
   session-bound `X-CSRF-Token`.
6. Completed users return to `#/history` and retain their identity and route
   after refresh. Incomplete users cannot jump ahead to `#/chat`.
7. Existing, completed users can list their conversations. Logging out through
   the UI (or BFF for incomplete onboarding) revokes the current Theia session,
   initiates the Keycloak logout request and leaves `/auth/user/session` at `401`.

This confirms the **Theia application session** is revoked; Keycloak may still
require browser confirmation of the SSO logout. Confirm that separate screen
manually; do not report full SSO termination just because the Theia cookie was
revoked.

### Optional deeper checks (local synthetic users only)

```sh
# Traverse all existing onboarding pages and persist a fictional test profile
THEIA_E2E_COMPLETE_ONBOARDING=1 npm run test:e2e:auth-bff

# After logout, sign in with the SAME test phone from a fresh browser context
THEIA_E2E_SECOND_LOGIN=1 npm run test:e2e:auth-bff

# Optional: also send one harmless synthetic message (requires a working AI)
THEIA_E2E_SEND_CHAT=1 npm run test:e2e:auth-bff

# Preserve the test session, skipping logout for manual inspection
THEIA_E2E_SKIP_LOGOUT=1 npm run test:e2e:auth-bff
```

`THEIA_E2E_COMPLETE_ONBOARDING=1` uses the existing onboarding browser helper,
which fills **fictional** answers and persists the profile to the local DB.
Do not run it against real user records. If using it for a fresh account, use
a distinct synthetic test phone; the helper does not erase a completed profile.
`THEIA_E2E_SECOND_LOGIN=1` opens a fresh browser context after logout and
requires manually entering the **same** test phone again. This checks stable
Keycloak-to-Theia user mapping and onboarding status. It cannot be used with
`THEIA_E2E_SKIP_LOGOUT=1`.

If Chromium is installed at a custom path, set `BROWSER_BIN` to it. Both local
origins are intentionally restricted to `app.localhost` and `auth.localhost`
with HTTP; the script **refuses nonlocal/public origins**. The test requires
`playwright` installed and the relevant Chromium browser executable available.

## 4. Additional manual security/recovery matrix

| Scenario | Expected result |
| --- | --- |
| Reload during onboarding | Server cursor resumes; route cannot skip ahead |
| Returning account | Same User UUID, saved name, onboarding and conversation history |
| Start at `/#/history` while signed out | After OTP, open History when profile is complete |
| Finish onboarding after incomplete login | Remains on actual server-owned flow; no Dev Session call |
| Another tab/device revokes session | Refocusing Tia checks `/auth/user/session`, clears owner data on `401` |
| Session expiry while app is open | Private view hidden while session revalidates; no expired session is trusted |
| Go/SQL outage during foreground resume | Unavailable + Retry, not a false success or Dev Session fallback |
| API call without/mismatched CSRF | `403`, no unsafe automatic retry |
| SSO logout network failure | No success claim; private UI hidden until revalidation |
| User/Admin origin confusion | Staff cookies never enter User frontend / User BFF endpoints |
| 360/390/430px viewports | RTL login, onboarding and chat remain usable with keyboard |
| Keycloak logout confirmation | Browser finishes IdP signout as well as Theia revocation |

For server-side revocation testing, use the backend's AUTH-08 logout-all or
Keycloak back-channel flow in a **separate authenticated browser**; do not forge
logout tokens. Do not assume the presence of a Keycloak cookie means Theia is
authenticated; always trust the User BFF session endpoint.

## 5. Validation status and known limits

Record these separately: isolated Node tests, frontend build, live browser
Keycloak/Go/SQL test, remote revocation and SMS provider. A passing local Node
suite is not proof of a working production identity provider or SMS delivery.
Keep AUTH-09 Dev Session removal out of this frontend patch; the active app has
no Dev Session fallback, while the legacy modules/scripts remain for history.
