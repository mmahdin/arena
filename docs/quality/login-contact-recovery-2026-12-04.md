# Login contact recovery validation — 2026-12-04

Settings now shows a non-blocking missing-contact message instead of instructing
users to repeat logout/login regardless of the cause. Retry reads the verified
current session, deduplicates clicks, has a 10-second timeout, preserves unsaved
profile edits on network/server failure, and offers another attempt. Expiry and
revocation clear access; account switches reload the matching profile; stale
responses after logout, profile save, cancellation or another bootstrap are ignored.
No contact is inferred, persisted in browser storage, linked or sent to AI context.

The backend/provider deployment is essential: the old installed Keycloak JAR
cannot emit full contact even after fresh login. A metadata retry cannot populate
an old session that never received the signed claim. Production has not been
modified; release and real-login acceptance remain separate steps.

## Source synchronization

Fetched both repositories from origin after VPN DNS recovered. Backend develop
was already current at `bcbb26e`. Frontend fast-forwarded 19 commits from
`e2b9061` to `b650d32`. Contact changes were reapplied, resolving the Settings
signature conflict while preserving the newer unauthorized-session handler and
removal of the old Settings payment link. The logout browser fixture now includes
the payment summary requested by the newly pulled menu. Original backend local
configuration changes were preserved.

## Final checks on the synchronized version

| Check | Result |
| --- | --- |
| `npm test` | PASSED: 299 tests |
| Contact-specific unit suite | PASSED: 37 tests |
| `npm run check:foundation` | PASSED: 43/43 |
| `npm run build` | PASSED |
| Contact browser regression | PASSED: 320/360/390/430/1280 px, light + dark |
| Auth resume browser regression | PASSED: 360/390/430/1280 px |
| Account erasure browser regression | PASSED: 360/390/430/1280 px |
| Logout browser regression | PASSED: four widths plus untrusted handoff |
| `git diff --check` | PASSED |
| Original source byte baseline | FAILED as expected for the historically redesigned app; 35/52 matched |

Browser cases include valid SMS and Google contact, long-email wrapping and RTL,
missing/invalid metadata, HTTP 429/503, loading/disabled retry, duplicate clicks,
draft preservation, retry recovery, owner switch, revoked session, read-only
contact and absence of account linking. Unit cases additionally cover timeout,
HTTP 0/403/500, invalid expiry, stale responses, anonymous retry and malformed
contact values. All test identities and network fixtures were synthetic.

The complete provider JUnit suite (46 tests), Auth Python suite (64, 2 skipped),
Auth Go race tests and disposable Keycloak SMS/broker integration also passed.
The broad backend suites have pre-existing unrelated failures; see the backend
`docs/operations/login-contact-rollout.md` for exact limits and deployment steps.
No real SMS, Google account, production login or production write was used.

## Completed coordinated production rollout

The owner authorized production rollout and requested the latest committed
upstream changes. This section supersedes the earlier no-production and
pre-existing-suite-failure statements above. The separately edited, uncommitted
backend callback files were explicitly excluded and remain untouched.

Published code: backend `4b2432b344471f4e9e389b90d315ec90841f6009`, frontend
`61c843f`, Back Office `ca933cc`. All code is committed and pushed on `develop`.
The Back Office unpublished author/committer email was corrected to the
owner-supplied `m.taslimi@ramonafamily.ir`; published history was not rewritten.

Final verification: full backend Go suite passed; Python discovery passed
308 tests with 4 optional skips; frontend passed 299 unit tests, production
build and all 10 contact browser width/theme combinations; Back Office passed
77 unit tests, production build and AI Management/letter browser regressions.
Five live disposable SQL integration tests each passed three repetitions,
covering runtime validation/audit/costs, title-route upgrades, audited letters,
permanent account erasure and concurrent mood writes. The one-time runtime
importer separately passed SQL validation, idempotency, mismatch detection and
unexpected-revision protection. The exact deployed provider previously passed
46 Java tests and disposable Keycloak SMS/Google broker integration.

Official backend job `20261204T133212Z-d7d20e0c` created and verified a copy-only
SQL backup before migrations 0079–0081. Backup remains server-side at
`/opt/theia/backend/backups/20261204T133212Z-d7d20e0c.bak` with SHA verification.
The existing production model chains and supported operational settings were
projected and validated, then imported at revision 3 before API startup. The
infrastructure-only YAML preserves the existing provider/security fields. The
one-time systemd pre-start hook was verified and removed after successful startup.
Schema 0080 does not support switching back to the old binary alone; recovery
must account for the database schema and verified backup.

Keycloak provider SHA-256:
`63f9214152ad7ba31c24efcda7f9391229ab3899093628551f5130c2b40bdde2`.
Its provider/theme/mapper backups remain under
`/opt/theia/keycloak/releases/login-contact-6991380/before` on the server.
Both realm discovery issuers and the verified contact mapper passed verification.
Frontend publication verified all 50 files, retained old hashed assets and saved
the previous site at `/opt/theia/frontend-releases/61c843f-20261204/previous.tgz`.
Back Office used its independent atomic current/previous release symlinks.

Live verification passed: exact app/landing/privacy HTML and application asset
hashes, API live/ready, both Keycloak discovery endpoints, unauthenticated User
and Staff sessions (401), session no-store and wrong-host Admin rejection
(400 AUTH_ORIGIN_MISMATCH). No real SMS, paid model call or real-account Google
login was initiated as a test. Existing sessions without contact metadata need
a fresh login following this provider/mapper update. These checks do not claim
that all possible production failures are excluded.
