# Requirements traceability

> **Status:** Implementation-derived baseline, documented December 9, 2026. Covers the independent simulation at commit [`99591e3`](https://github.com/krpadesigns-aiux/buyer-agent-enterprise/commit/99591e34376502da888d336fb43255a56238867a). Based on public source, tests and December 5–6 local revision records. These are retrospective specifications of verified behavior, not evidence of a separate enterprise spec-first commit chronology. No live SAP integration, real procurement or production authorization.

Static mapping to named automated cases in the released code. The full 51 unit and 10 Playwright tests were rerun December 8, 2026 Central Time in an isolated copy; build passed; zero axe violations in scanned states. Not a production safety or accessibility conformance claim.

| Requirement | Implementation | Representative named test evidence |
|---|---|---|
| B1 Mandatory policy | core decide/valid | supplier policy; category policy; preference cannot override policy |
| B2 Scope/limits | decide | per order limit; cumulative limit; price revalidation |
| B3 Replay | replay | replay chronological and bounded; preserves human reason and separate replay reason; default includes adverse eligible outcome |
| B4 Consent | grant/version | stale consent; company duration limit; cleared numeric field is empty and cannot grant authority |
| B5 Revalidate | checkAuthority/advance | expiry; revocation; suspension; policy change; stale price blocked before submission; revocation before submission blocks |
| B6 Execution truth | execute/advance/reconcile | routine purchase; duplicate; missing confirmation; unknown outcome reserves budget then releases once; unknown outcome confirmed after revocation |
| B7 Exception | resolveException/approvalBlock | approve once does not change authority or budget; decline exception; revocation prevents stale exception approval; approval during suspension leaves the order waiting |
| B8 Intervention | suspend/resume and UI grant state | suspended authority resumes without extending expiry or resetting spend; revoked, expired, stale or policy-changed authority cannot resume |
| Conversation | interpret/isLiveAnswer | draft only; over limit rejected; unsupported execution intent; revocation requires review; malformed contract rejected; same question resolves selected historical versus live record |
| Interaction | UI and renderer | keyboard-only grant, purchase, revoke and prevention; keyboard conversation entry and submission; contextual conversation preserves draft and governed authority |

[Core tests](../src/core.test.ts) · [Composition tests](../src/composition.test.ts) · [Playwright tests](../tests). Coverage is scenario-specific, not an exhaustive formal proof. No practitioner validation or measured business outcome.
