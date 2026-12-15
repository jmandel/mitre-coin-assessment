# MITRE COIN (`draft-3`): What to Keep, What to Layer, and How to Ship It

> **Read the 5-Minute Interactive Visual Brief:** **[https://joshuamandel.com/mitre-coin-assessment/](https://joshuamandel.com/mitre-coin-assessment/)** *(also reachable via [jmandel.github.io/mitre-coin-assessment](https://jmandel.github.io/mitre-coin-assessment/))*

A constructive technical review of **[MITRE COIN `draft-3`](https://github.com/mitre/COIN/tree/f23404930792a5ea5300f96c4cc20654fdac7d02)** (`11,176` lines of specification prose and JSON Schema) paired with actionable options for layering COIN's healthcare governance semantics onto the **[Linux Foundation Agent2Agent (A2A `v1.0.1`)](https://github.com/a2aproject/A2A/tree/v1.0.1)** protocol, **NIST SP 800-63-4 IAL2 / CMS-Aligned Network** trust frameworks, and a deterministic **Agent Harness**.

---

## Core Takeaway: Keep the Clinical Governance, Layer the Plumbing

- **Keep & champion from COIN `draft-3`:** 3-valued `Criteria` evaluation (`satisfied | not-satisfied | unresolved`, plus separate `applicability: applies | does-not-apply | unknown`), explicit *missing ≠ negative* epistemic provenance (`sources`, `coverage`, `gap_reasons`), separation of conversational dialogue from authoritative Prior Authorization filings (+ finite deficiency budgets), untrusted-content prompt-injection boundaries, and message-scoped Activity Records.
- **Layer on open standards instead:** Delegate transport, discovery (`AgentCard`), streaming/polling, and multi-turn dialogue to **Linux Foundation A2A `v1.0.1`** (`lf.a2a.v1`), delegate trust and identity across topologies to **UDAP / TEFCA + NIST SP 800-63-4 IAL2 / OpenID4VP / SD-JWT**, and enforce protocol, PHI, and clinical-safety invariants inside a deterministic **Agent Harness**.

---

## Five Concrete Proposals

1. **Fix the 9 prose-vs.-schema inconsistencies and 5 deferred `http-binding` obligations in `draft-3`:** An itemized PR checklist with exact `mitre/COIN@f234049` file and line links is included right on the [live brief](https://joshuamandel.com/mitre-coin-assessment/).
2. **Re-express COIN's domain semantics as two thin Linux Foundation A2A `v1.0.1` extensions:** Package provenance, 3-valued `Criteria`, Prior Auth milestones, and disclosure receipts in `coin-core/v1` and healthcare trust/purpose metadata in `coin-trust/v1`—eliminating symmetric-webhook requirements and per-turn `REQUEST`/`RECEIPT` overhead while preserving full clinical accountability.
3. **Separate fluid multi-turn dialogue from formal auditable deliverables:** Use A2A `contextId`, `Task`, `TASK_STATE_INPUT_REQUIRED`, and sibling tasks for clinical clarifications, refusals, and scope pivots (e.g., Cardiology Specialist Consult), emitting JWS `disclosure-receipt` `Artifact`s at material PHI and decision boundaries.
4. **Match trust and identity to four distinct interaction topologies:** Support unauthenticated Public Discovery (Guideline Consult), organizational B2B (`UDAP` / mTLS + `HPAYMT` / `TREAT`), Patient-Directed Consumer Agents (`NIST SP 800-63-4 IAL2/AAL2` + `OpenID4VP 1.0` + `RFC 9901 SD-JWT` + Request Issuance for Trial Matching), and bounded HITL / multi-hop delegation (`RFC 8693 act`).
5. **Standardize around a deterministic Harness vs. Plugged-In AI Agent boundary:** Enforce schema/auth, vaulted `EvidenceHandle` provenance, 3-valued `Criteria` math, egress PHI DLP, and mandatory clinician/medical-director HITL behind a deterministic `Propose → Verify → Sign/Emit` commit gate.

---

## Companion 2-Page Visual Reference Sheets

| Visual Sheet | Web View | Print-Ready PDF | Focus |
| --- | --- | --- | --- |
| **MITRE COIN (`draft-3`) Protocol Sheet** | [HTML](https://joshuamandel.com/mitre-coin-assessment/explainers/coin-protocol-explainer.html) | [2-Page PDF](./explainers/coin-protocol-explainer.pdf) | 4-layer stack, actor/referee topology, 5 item types, Answer Duty lifecycle, JCS+SHA-256 wire anatomy, Specified vs. Open Seams |
| **Agent Harness & Tool-Binding Sheet** | [HTML](https://joshuamandel.com/mitre-coin-assessment/explainers/agent-harness-explainer.html) | [2-Page PDF](./explainers/agent-harness-explainer.pdf) | Deterministic harness vs. LLM boundary, 6-stage `Propose → Verify → Sign/Emit` gate, TypeScript tool surface, 8 *"Never Expose"* boundaries, 4 clinical traces |

---

**Audited Baseline:** [`mitre/COIN@f234049`](https://github.com/mitre/COIN/tree/f23404930792a5ea5300f96c4cc20654fdac7d02) (`draft-3`, 17 spec pages + 7 Draft 2020-12 schemas) · Linux Foundation Agent2Agent (A2A) **`v1.0.1`** (`lf.a2a.v1`, `a2a.proto`) · NIST SP 800-63-4 · OpenID4VP 1.0 · RFC 9901 SD-JWT · CMS-Aligned Network criteria.
