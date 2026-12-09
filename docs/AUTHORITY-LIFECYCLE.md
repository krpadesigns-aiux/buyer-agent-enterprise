# Authority and execution lifecycle

> **Status:** Implementation-derived baseline, documented December 9, 2026. Covers the independent simulation at commit [`99591e3`](https://github.com/krpadesigns-aiux/buyer-agent-enterprise/commit/99591e34376502da888d336fb43255a56238867a). Based on public source, tests and December 5–6 local revision records. These are retrospective specifications of verified behavior, not evidence of a separate enterprise spec-first commit chronology. No live SAP integration, real procurement or production authorization.

## Authority
Draft rule → explicit reviewed consent → active trial → suspended → active (same valid rule) or revoked. Expiry is derived from start/expiry timestamps, not a stored Grant status. Revocation is terminal for the trial. One trial per browser session. Consent is a canonical serialized rule fingerprint, not cryptographic authorization or identity verification.

| Operation | Preconditions and effect |
|---|---|
| Grant | Valid rule; exact consent version; store rule, policy version, start, expiry, spent=0. |
| Suspend | Active → suspended; preserve expiry and spend. |
| Resume | Suspended, unexpired, policy and rule unchanged, valid scope, matching consent; restore active. |
| Revoke | End new delegated execution; do not reverse confirmed purchases. |
| Expire | Effective period elapsed; block new execution/resumption. |

## Execution
Queued → authorized → executing → confirmed or unknown. Before submission, stale material context or inactive authority blocks execution; ASK escalates. At submission, reserve amount in session allowance. Unknown outcome retains reservation; reconciliation confirms simulated placement or releases reservation once when not placed. Already-submitted outcomes can be reconciled after revocation. Duplicate order ID returns existing ledger; this is session-local deduplication, not durable concurrency-safe idempotency.

Escalated → declined or one-time confirmed (if permitted), otherwise blocked. Suspension leaves an approval waiting; revocation/expiry/policy change can prevent approval. Human-approved spend is separate from autonomous allowance; no manager budget modeled. The Stage type also includes failed; the demonstrated missing-confirmation path uses unknown, not failed.

Production gaps: authentication, server enforcement, durable audit/transactions, external supplier verification, recovery across sessions and concurrency controls. See [core](../src/core.ts) and [tests](../src/core.test.ts).
