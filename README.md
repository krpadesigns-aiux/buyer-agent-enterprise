# Buyer's Agent — Enterprise Edition

**Independent design exploration. Not an SAP product or affiliated with SAP SE.**

A working simulation of enterprise purchasing authority delegation, built with public SAP UI5 Web Components for React and the Horizon design theme. A purchasing manager reviews historical evidence, sets bounded rules, grants a trial, then monitors and controls autonomous purchasing.

**[Live interactive prototype →](https://www.kirubha.design/buyers-agent/enterprise-demo/index.html)**
**[Case study →](https://www.kirubha.design/work/buyers-agent/enterprise-compact)**

---

## Specifications and engineering evidence

The December enterprise simulation extends the earlier Personal Edition's documented bounded-autonomy research. The following implementation-derived specifications were curated December 9, 2026; the public enterprise commit history does not establish a separate spec-first chronology. No shared backend or inherited payment capability is claimed.

- [Behavioral specification](docs/BEHAVIORAL-SPECIFICATION.md)
- [Authority lifecycle and execution safeguards](docs/AUTHORITY-LIFECYCLE.md)
- [Semantic contracts](docs/SEMANTIC-CONTRACTS.md)
- [Requirements traceability and test evidence](docs/REQUIREMENTS-TRACEABILITY.md)
- [Personal Edition foundation and original specifications](docs/PERSONAL-EDITION-FOUNDATION.md)

## The business problem

A purchasing manager repeatedly approves routine supply orders. Those repeated approvals are a signal worth investigating — not proof that a rule-based delegation is safe. Removing human review without understanding the exception history can remove an important control.

**The question:** How do you help a purchasing manager delegate routine decisions based on actual historical evidence, while keeping meaningful human control over scope, exceptions and risk?

---

## Designing progressive autonomy

The experience has four stages:

| Stage | Description |
|-------|-------------|
| **Discover** | Surface recurring approvals as a candidate for rule-based delegation |
| **Review** | Compare ten fictional historical orders against a proposed rule; inspect risk before delegating |
| **Authorize** | Grant a bounded trial against an exact rule version — scope, limit, expiry, risk acknowledged |
| **Monitor & control** | Distinguish confirmed purchases, escalations and policy blocks; suspend, resume or revoke |

Each stage requires explicit human action. The purchasing manager must review the consequences of a proposed rule before granting authority; the grant binds to the exact version they reviewed.

---

## ACT / ASK / STOP architecture

The authority engine (`src/core.ts`) classifies every historical and simulated purchase into one of three decisions:

- **ACT** — Within the delegated rule: supplier approved, amount within limit, category in scope
- **ASK** — Outside the rule but not a hard policy block: requires a one-time human decision
- **STOP** — Hard policy violation regardless of delegation: unapproved supplier, amount exceeding the maximum regardless of limit

The rule is replayed against ten intentionally contrasting fictional historical orders to show the manager exactly what the proposed delegation would have done:

| Per-order limit | Eligible (ACT) | Risk among eligible | Human review (ASK) | Blocked (STOP) |
|-----------------|---------------|--------------------|--------------------|----------------|
| $500 | 6 | 3 | 3 | 1 |
| $750 | 8 | 4 | 1 | 1 |

---

## Historical simulation

Ten fictional purchase orders (PO-4100 through PO-4109) cover deliberate contrasts:

- **Routine ACT cases** — straightforward approved orders within any reasonable rule
- **Risk cases** — historical approvals that led to overstock, wrong substitution or other adverse outcomes; eligible but flagged
- **ASK cases** — orders that exceed the per-order limit or involve a category not covered by the rule
- **STOP case** — an order with an unapproved supplier that is blocked regardless of limit

The simulation replays the proposed rule against these records before the manager grants authority. Historical risk is explained in plain business language (e.g. "Previous approval led to overstock — quantity disputed: stock count was incorrect").

---

## Delegated authority and governance

After granting authority, the engine revalidates every execution:

- **Routine purchase** — within limit, approved supplier → executes automatically, audit event recorded
- **Price change** — over limit → escalates as ASK, requires one-time approval or decline
- **Unapproved supplier** — hard STOP regardless of authority
- **Missing confirmation** — reserves spending, requires reconciliation before the reservation is released

Authority states:

| State | Description |
|-------|-------------|
| **Active** | Delegated purchasing running within limits |
| **Suspended** | Temporarily paused; expiry and spend preserved; can be resumed |
| **Revoked** | Permanently ended; existing purchases not reversed |
| **Expired** | Trial period ended; no new autonomous purchases |

Suspension preserves the remaining budget and expiry. Resumption restores the same valid rule. Revocation is permanent for the trial. The distinction is explicit and consequential by design.

---

## Contextual conversation

Ask Agent is a persistent contextual panel with seven predefined intent families:

1. Discovery — what automation opportunity exists
2. Explanation — why a purchase was rejected or escalated
3. Simulation — what happens if the limit changes (previews draft only, does not modify active authority)
4. Evidence — historical context for a selected order
5. Policy — mandatory constraints independent of delegation
6. Authority — current delegation scope and status
7. Intervention — stopping options (pause vs. revoke) and their consequences

**No LLM, no Joule runtime, no live SAP integration.** The engine is deterministic. Earlier conversation turns are recorded as snapshots; live-answer turns update when purchasing state changes.

---

## SAP Fiori, Horizon and native components

Built on public SAP UI5 Web Components for React v2.29.0 with the `sap_horizon` theme:

- `Table`, `TableRow`, `TableHeaderRow`, `TableHeaderCell` — historical evidence and purchasing ledger
- `Dialog`, `Bar` — explicit confirmation dialogs for authority grant, suspension, revocation
- `MessageStrip` — contextual risk and information messaging
- `ObjectStatus` — ACT / ASK / STOP decision states
- `SideNavigation`, `SideNavigationItem` — workspace navigation
- `CheckBox`, `Input`, `Label` — rule configuration and conversation input
- `Button` — explicit primary, secondary and transparent actions

SAP public Fiori guidelines and [SAP Joule Work learning materials](https://learning.sap.com/courses/using-joule-work/discovering-joule-work_b374e555-1adf-43ef-9b23-74dab426e64f) informed the persistent contextual panel design and business response patterns.

**Not included:** proprietary Joule Web UI Kit, Joule FX, SAP ERP integration, connected LLM.

> `@ui5/webcomponents-ai-react` PromptInput was evaluated at v2.29.0 and deferred — the experimental component's shadow DOM submit button received `aria-label=""` when disabled (critical AXE violation) and the host element was not in the native tab order. The standard `Label + Input + Button` pattern is used instead, with the evaluation decision documented in `src/main.tsx`.

---

## Architecture

```
src/
├── core.ts           Vendor-neutral rule and execution engine
│                     Orders, Rules, Policy, Grants, Records
│                     decide() · replay() · execute() · grant()
│                     suspend() · resume() · resolveException() · reconcile()
│
├── composition.ts    Maps supported intents to typed semantic responses
│                     interpret() · isLiveAnswer() · supportedPrompts
│
├── renderer.tsx      Renders native UI5 Web Component controls
│                     Semantic value → UI output
│
└── main.tsx          Integrates the full experience
                      Screen routing · authority state · conversation panel
```

```
┌─────────────────────────────────────────────────────────┐
│                     Purchasing Manager                   │
└────────────┬────────────────────────────┬───────────────┘
             │                            │
    ┌────────▼────────┐         ┌─────────▼─────────┐
    │  Authority      │         │  Ask Agent         │
    │  Grant / Revoke │         │  7 intent families │
    │  Suspend/Resume │         │  Deterministic     │
    └────────┬────────┘         └─────────┬─────────┘
             │                            │
    ┌────────▼────────────────────────────▼─────────┐
    │               core.ts engine                  │
    │   Policy  →  Replay  →  Execute  →  Audit     │
    │                                               │
    │   ACT / ASK / STOP  per order and rule        │
    └───────────────────────────────────────────────┘
```

---

## Screenshots

### 01 · Discover — purchasing opportunity
![Discover screen showing recurring approval summary and CTA](screenshots/01-overview.png)

### 02 · Review — historical evidence and risk
![Autonomy Review with historical orders, risk flagging and rule controls](screenshots/02-autonomy-review.png)

### 03 · Contextual conversation
![Ask Agent panel open with chat history and quick replies](screenshots/03-conversation-preview.png)

### 04 · Authorize — explicit grant
![Grant authority confirmation dialog with rule version and risk acknowledgement](screenshots/04-grant.png)

### 05 · Monitor — purchasing activity
![Purchasing Activity ledger with confirmed, escalated and blocked orders](screenshots/05-purchasing-activity.png)

### 06 · Suspended authority
![Suspended state with disabled one-time approval and resume option](screenshots/06-suspended.png)

### 07 · Revocation
![Revocation confirmation dialog](screenshots/07-revocation.png)

---

## Installation

Requires Node.js 18 or later.

```bash
npm ci
npm run dev        # start development server at localhost:5173
```

---

## Tests

```bash
npm test                   # 51 unit tests (src/)
npx playwright test        # 10 browser tests
npm run build              # TypeScript + production build
```

Browser tests require Playwright browsers:

```bash
npx playwright install chromium
```

### Verified results — December 2026

| Suite | Result |
|-------|--------|
| Unit tests | 51 / 51 passing |
| Browser tests | 10 / 10 passing |
| Axe accessibility scans | 0 violations in all scanned states |
| Production build | Pass — TypeScript strict, no errors |

Browser test coverage includes: full grant/purchase/revoke/revalidation flow, accessibility scans (Discover, Autonomy Review, grant dialog, Purchasing Activity, Conversations), keyboard-only navigation, conversation entry and submission, human exception handling, reconciliation, pause/resume and live answer behavior. Six responsive widths verified in supplementary checks (390–1600px).

---

## Known limitations

- **Synthetic data only.** All orders, suppliers and outcomes are fictional. No real procurement system.
- **Session memory.** State resets on page reload. No server, authentication or durable audit.
- **One trial per session.** Grants are session-scoped; expired or revoked trials cannot be restarted in the same session.
- **Deterministic conversation.** Seven predefined intent families; free-form input that does not match a supported intent returns the nearest match. No LLM.
- **Replay ignores duration.** Historical simulation checks rule conditions only; trial period expiry is not modelled in the replay.
- **No WCAG conformance claim.** Automated AXE scans returned zero violations in tested states. Full manual screen-reader and practitioner testing is outstanding.
- **No practitioner validation.** This is a design exploration, not a validated product.
- **PromptInput deferred.** `@ui5/webcomponents-ai-react` PromptInput v2.29.0 evaluated and deferred due to experimental accessibility issues. See `src/main.tsx` for details.

---

## Attribution

SAP, SAP Fiori, SAP UI5, Horizon and related marks are trademarks or registered trademarks of SAP SE. This project uses public open-source packages from the SAP UI5 ecosystem ([Apache License 2.0](https://github.com/SAP/ui5-webcomponents/blob/main/LICENSE.txt)).

Public SAP Fiori guidelines and SAP Joule Work learning materials (SAP Learning, links in source) informed design decisions. No proprietary SAP assets, internal documentation or non-public materials are included.

This repository contains no open-source license. Redistribution is not permitted without the author's approval.

---

*Independent product design exploration by [Kirubha Parathasarathy](https://www.kirubha.design). Not an SAP product.*
