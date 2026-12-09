# Contextual conversation and semantic contracts

> **Status:** Implementation-derived baseline, documented December 9, 2026. Covers the independent simulation at commit [`99591e3`](https://github.com/krpadesigns-aiux/buyer-agent-enterprise/commit/99591e34376502da888d336fb43255a56238867a). Based on public source, tests and December 5–6 local revision records. These are retrospective specifications of verified behavior, not evidence of a separate enterprise spec-first commit chronology. No live SAP integration, real procurement or production authorization.

The deterministic interpreter consumes current workspace, draft rule, grant, ledger and selected order. It returns an intent, typed components and optional target/draft/review request. No LLM or Joule runtime. Supported families: discovery, explanation, simulation, historical evidence, policy, authority, intervention (pause/revoke variants). Unsupported requests explicitly state no action taken.

| Contract | Payload/purpose |
|---|---|
| OpportunitySummary | total, approved, modified, rejected counts |
| DecisionSummary | explanatory text |
| DelegationRule | draft rule |
| HistoricalEvidence | replay rows |
| ImpactSimulation | replay rows for proposed rule |
| PolicyViolation | reason |
| ApprovalRequest | review text |
| AuthorityStatus | grant or null |
| ExecutionConfirmation | execution record |

A valid simulation previews a draft; applying it does not alter active authority. Stop/pause opens intervention review, never silently grants or revokes. Current authority and applicable ledger answers update; historical/preview answers remain snapshots. Selected historical vs live record controls context. Unknown components are rejected by contract checks; these are not a comprehensive external input security boundary.

See [typed interpreter](../src/composition.ts), [renderer](../src/renderer.tsx), [composition tests](../src/composition.test.ts) and [browser tests](../tests).
