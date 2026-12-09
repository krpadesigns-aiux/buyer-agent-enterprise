# From household autonomy to organizational purchasing authority

> **Status:** Implementation-derived baseline, documented December 9, 2026. Covers the independent simulation at commit [`99591e3`](https://github.com/krpadesigns-aiux/buyer-agent-enterprise/commit/99591e34376502da888d336fb43255a56238867a). Based on public source, tests and December 5–6 local revision records. These are retrospective specifications of verified behavior, not evidence of a separate enterprise spec-first commit chronology. No live SAP integration, real procurement or production authorization.

The Personal Edition's August 14, 2026 decision contract, verification and subsequent implementation established deterministic authorization and truthful execution semantics before the December enterprise exploration. The August 25 execution-safety specification and October 7 historical evaluation framework extend that lineage. The enterprise implementation is separate; its tests are not inherited from the consumer edition.

| Personal Edition | Enterprise Edition |
|---|---|
| Household policy and merchant permissions | Mandatory organizational policy and delegated supplier/category scope |
| Price ceilings | Per-order and cumulative spending limits |
| Purchase-specific approval | Manager reviews proposed future authority and one-time exceptions |
| Purchase history | Fictional historical decision replay and risk flags |
| ACT / ASK / STOP | Deterministic authority decisions |
| Verified transaction outcome | Simulated ledger confirmation and reconciliation |
| Household permission boundaries | Time-bounded grant, suspension, resumption and revocation |

Shared principles: explicit authority, deterministic policy, human oversight, evidence before success. No shared runtime, production backend or payment capability is claimed.

## Original Personal Edition evidence
- [Spec-driven methodology](https://github.com/krpadesigns-aiux/buyer-agent-v3-case-study/blob/main/docs/SPEC-DRIVEN-DEVELOPMENT.md)
- [Original decision contract](https://github.com/krpadesigns-aiux/buyer-agent-v3-case-study/blob/main/docs/historical/2026-08-14-decision-contract.md)
- [Original R1–R8 verification](https://github.com/krpadesigns-aiux/buyer-agent-v3-case-study/blob/main/docs/historical/2026-08-14-verification.md)
- [Implementation history](https://github.com/krpadesigns-aiux/buyer-agent-v3-case-study/blob/main/docs/verification/IMPLEMENTATION-HISTORY.md)
- [Execution safety ADR](https://github.com/krpadesigns-aiux/buyer-agent-v3-case-study/blob/main/docs/adr/013-purchase-execution-safety.md)
- [Public Personal Edition repository](https://github.com/krpadesigns-aiux/buyer-agent-v3-case-study)

See [Enterprise behavioral baseline](BEHAVIORAL-SPECIFICATION.md), [traceability](REQUIREMENTS-TRACEABILITY.md), [proof of work](https://www.kirubha.design/work/buyers-agent/enterprise-compact).
