# Enterprise behavioral specification

> **Status:** Implementation-derived baseline, documented December 9, 2026. Covers the independent simulation at commit [`99591e3`](https://github.com/krpadesigns-aiux/buyer-agent-enterprise/commit/99591e34376502da888d336fb43255a56238867a). Based on public source, tests and December 5–6 local revision records. These are retrospective specifications of verified behavior, not evidence of a separate enterprise spec-first commit chronology. No live SAP integration, real procurement or production authorization.

## Product intent
A manager reviews recurring purchasing approvals, assesses historical exceptions, and grants bounded authority only after inspecting the proposed rule. Frequency is a discovery signal, not proof of safe delegation.

## Domain and decision requirements
| ID | Requirement | Implemented behavior |
|---|---|---|
| B1 | Mandatory policy precedes delegation | Disallowed supplier/category, invalid amount or amount over mandatory cap returns STOP. Invalid rule scope returns STOP. |
| B2 | Bounded decision | Outside delegated supplier/category scope, per-order limit or cumulative allowance returns ASK; otherwise ACT. |
| B3 | Historical replay | Sort by date/id, accumulate only ACT amounts, preserve historical reason separately from replay reason. Flag eligible orders with prior modification, rejection or adverse outcome. |
| B4 | Explicit grant | Nonempty policy-compliant scope, positive integer cents/days, cumulative at least per-order, all mandatory limits satisfied; consent must match canonical rule version. |
| B5 | Authority before submission | Revalidate grant status, effective period, policy version, rule version and material order context. Changed policy requires reauthorization; inactive or stale authority prevents submission. |
| B6 | Evidence before confirmation | ACT is eligibility, not completion. A simulated ledger confirmation is required for confirmed state; absent confirmation is unknown, not failure. |
| B7 | Human exception | One-time manager approval or decline; no extension of delegated rule, mandatory policy still applies. No manager spending budget is modeled. |
| B8 | Intervention | Suspend/resume same valid trial without resetting allowance or expiry; revoke permanently for that trial. |

## Simulation fixture acceptance
Ten fictional orders: $500 limit yields six eligible (three flagged), three ASK, one STOP; $750 yields eight eligible (four flagged), one ASK, one STOP. Risk flags are descriptive, not predictive. Replay excludes trial duration and is not measured approval reduction.

See [core implementation](../src/core.ts), [core tests](../src/core.test.ts), [authority lifecycle](AUTHORITY-LIFECYCLE.md) and [traceability](REQUIREMENTS-TRACEABILITY.md).
