# MITRE COIN (`draft-3`) — Technical Assessment, A2A Reframing & Agent Harness Architecture

> **Live Web Edition & Visual Explainers:** **[https://joshuamandel.com/mitre-coin-assessment/](https://joshuamandel.com/mitre-coin-assessment/)** (also reachable via [jmandel.github.io/mitre-coin-assessment](https://jmandel.github.io/mitre-coin-assessment/))

A bottom-up technical review of **[MITRE COIN `draft-3`](https://github.com/mitre/COIN/tree/f23404930792a5ea5300f96c4cc20654fdac7d02)** (`11,176` lines of specification prose and Draft 2020-12 JSON Schema), alongside architectural options for layering COIN's healthcare governance semantics onto **[Linux Foundation Agent2Agent (A2A) `v1.0.1`](https://github.com/a2aproject/A2A/tree/v1.0.1)** (`lf.a2a.v1`), **NIST SP 800-63-4 IAL2 / CMS-Aligned Network** trust frameworks, and a **deterministic Agent Harness & Tool-Binding architecture**.

---

## Overview & Architectural Synthesis

**What MITRE COIN `draft-3` contributes:** COIN articulates several high-value healthcare governance primitives that general-purpose agent protocols do not specify—including 3-valued `Criteria` evaluation, explicit epistemic provenance (*"missing ≠ negative"*, source-backed clinical findings, and coverage gaps), reciprocal Prior Authorization accountability, prompt-injection / untrusted-content boundaries, and message-scoped Activity Records separated from internal model traces.

**Key findings from the bottom-up audit (`mitre/COIN@f234049`):** In `draft-3`, those healthcare semantics are packaged inside a standalone B2B HTTP/JSON protocol with no references yet to A2A, MCP, SMART on FHIR, OAuth 2.0, OIDC, UDAP, TEFCA, or NIST IAL2. Our wire-level audit documents **9 prose-vs.-schema inconsistencies**, **5 deferred `http-binding` obligations**, symmetric webhook endpoint requirements (`POST /coin/v1/messages`), and structural friction when multi-turn conversational subpaths (clarifications, proposals, or scope pivots) must pass through formal per-turn `REQUEST`/`SUPPLY`/`RECEIPT` obligation tracking.

**Constructive architecture options explored here:**
1. **Layer COIN onto A2A `v1.0.1`** via two compact, composable extensions (`coin-core/v1` and `coin-trust/v1`)—retaining COIN's epistemic provenance, Criteria evaluation, and disclosure receipts while delegating transport, discovery (`AgentCard`), streaming/polling, and fluid task dialogue to A2A.
2. **Align trust & identity across four interaction topologies** (Public Discovery, B2B Org-to-Org via UDAP/mTLS, Patient-Directed via NIST SP 800-63-4 IAL2 + OpenID4VP 1.0 / RFC 9901 SD-JWT, and HITL/Multi-Hop Delegation).
3. **Separate deterministic harness infrastructure from the plugged-in AI agent** behind a strict `Propose → Verify → Sign/Emit` commit gate so protocol invariants, PHI guardrails, and human-in-the-loop clinical safety boundaries are enforced deterministically.

---

## Start Here: 2-Page Visual Explainers

| Explainer | Web View (GitHub Pages) | Print-Ready PDF (2-Page Landscape) | Coverage |
| --- | --- | --- | --- |
| **MITRE COIN (`draft-3`) Protocol Explainer** | [Open HTML](https://joshuamandel.com/mitre-coin-assessment/explainers/coin-protocol-explainer.html) | [Download PDF](https://joshuamandel.com/mitre-coin-assessment/explainers/coin-protocol-explainer.pdf) ([repo](./explainers/coin-protocol-explainer.pdf)) | 4-layer stack, actor/referee topology, 5 item types, mixed payloads, end-to-end subpath flow, Answer Duty lifecycle vs. escape hatches, JCS+SHA-256 wire anatomy, and Specified vs. Open Seams heatmap |
| **Agent Harness & Tool-Binding** | [Open HTML](https://joshuamandel.com/mitre-coin-assessment/explainers/agent-harness-explainer.html) | [Download PDF](https://joshuamandel.com/mitre-coin-assessment/explainers/agent-harness-explainer.pdf) ([repo](./explainers/agent-harness-explainer.pdf)) | Deterministic Harness vs. LLM boundary, 6-stage `Propose → Verify → Sign/Emit` commit gate, TypeScript tool contracts, 8 *"Never Expose to LLM"* boundaries, and 4 clinical tool traces |

---

## Deep-Dive Technical Reports

| # | Report | Web Reader (GitHub Pages) | Markdown Source | Key Findings |
| --- | --- | --- | --- | --- |
| **01** | **Bottom-Up Protocol Audit** | [Read Web Edition](https://joshuamandel.com/mitre-coin-assessment/reports/01-coin-protocol-audit.html) | [01-coin-protocol-audit.md](./reports/01-coin-protocol-audit.md) | Complete wire-element inventory of `mitre/COIN@f234049`, 9 verified prose-vs.-schema inconsistencies, 5 deferred `http-binding` obligations, 13 `*-version` fields, and 6 conversational subpath stress tests (`0/16` example fixtures declare conversation completion) |
| **02** | **COIN vs. A2A `v1.0.1` & Reframing** | [Read Web Edition](https://joshuamandel.com/mitre-coin-assessment/reports/02-a2a-comparison-and-reframing.html) | [02-a2a-comparison-and-reframing.md](./reports/02-a2a-comparison-and-reframing.md) | Protocol-by-protocol comparison against Linux Foundation A2A `v1.0.1` (`a2a.proto` ProtoJSON) and a complete spec for **`coin-core/v1`** + **`coin-trust/v1`** preserving epistemic provenance & disclosure receipts without per-turn `REQUEST`/`RECEIPT` overhead |
| **03** | **Identity, IAL2 & CMS-Aligned Trust** | [Read Web Edition](https://joshuamandel.com/mitre-coin-assessment/reports/03-identity-ial2-cms-framework.html) | [03-identity-ial2-cms-framework.md](./reports/03-identity-ial2-cms-framework.md) | Topologies A–D (Public/Anonymous Discovery, B2B Org-to-Org, Patient-Directed Consumer Agent, HITL/Caregiver & Multi-Hop Delegation), Identity Options 1–5 (NIST SP 800-63-4 IAL2/AAL2/FAL2, OpenID4VP 1.0 + RFC 9901 SD-JWT, TEFCA/UDAP, CMS-Aligned Networks), and 4-workflow comparative matrix |
| **04** | **Agent Harness & Tool-Binding** | [Read Web Edition](https://joshuamandel.com/mitre-coin-assessment/reports/04-agent-harness-and-tool-binding.html) | [04-agent-harness-and-tool-binding.md](./reports/04-agent-harness-and-tool-binding.md) | Production architecture separating deterministic harness infrastructure from the plugged-in AI agent: TypeScript `CoinAgentPlugin` & tool contracts, 8 forbidden LLM surfaces, Liaison UX HITL gates, 4 end-to-end clinical traces, and COIN vs. COIN-on-A2A harness comparison |

---

## Four-Workflow Architectural Lens

A recurring theme across all four reports is that **healthcare conversational interoperability spans structurally distinct workflows** with different trust, cadence, and safety requirements:

| Workflow | Topology & Trust | Protocol Cadence | Harness Guardrail |
| --- | --- | --- | --- |
| **Prior Authorization** | B2B (`UDAP` / mTLS + `HPAYMT`) | Criteria-driven, structured evidence + formal PAS handoff | Deterministic 3-valued Criteria roll-up; mandatory medical-director HITL before adverse findings |
| **Clinical Trial Matching** | Patient-Directed (`IAL2` + `OpenID4VP` / `SD-JWT` + `HRESCH`) | Exploratory screening with progressive consent | `TASK_STATE_AUTH_REQUIRED` step-up; egress PHI DLP gate + selective disclosure |
| **Guideline Consultation** | Public / Unauthenticated (Non-HIPAA) | Free-form clinical Q&A, zero patient context | Hard zero-PHI de-identification rail; reject any patient identifiers before egress |
| **Cardiology Specialist Consult** | Provider-to-Provider (`TREAT`) | Fluid multi-turn diagnostic negotiation & topic pivots | Native `INPUT_REQUIRED` clarifications, sibling-task pivots, and clinician-signoff Liaison UX |

---

## Audited Baseline & Reproduction Metadata

- **MITRE COIN Repository:** [`mitre/COIN`](https://github.com/mitre/COIN/tree/f23404930792a5ea5300f96c4cc20654fdac7d02) — `specVersion: "draft-3"`, commit `f23404930792a5ea5300f96c4cc20654fdac7d02` (17 Markdown spec files, 6,584 lines + 7 Draft 2020-12 JSON Schema files, 4,592 lines = 11,176 lines; 52 base `#coin-*` + 9 Prior Auth `#coin-pa-*` requirement groups).
- **A2A Reference Specification:** Linux Foundation Agent2Agent (A2A) **`v1.0.1`** (`package lf.a2a.v1`, released `2026-05-28`, normative `specification/a2a.proto`).
- **Identity & Healthcare Standards:** NIST SP 800-63-4 / 63A-4 (IAL2) / 63B-4 (AAL2) / 63C-4 (FAL2 & subscriber-controlled wallets), RFC 9901 (SD-JWT), OpenID4VP 1.0, OAuth 2.0 Token Exchange (RFC 8693), DPoP (RFC 9449), HL7 FHIR UDAP Security IG, SMART App Launch, and CMS Health Tech Ecosystem / CMS-Aligned Network criteria.
- **Repository Layout:**
  - `index.html` — Landing page, synthesis, visual reading map, and workflow matrix
  - `explainers/` — Standalone 2-page visual explainers (`.html` + print-ready `.pdf`)
  - `reports/` — Sanitized Markdown sources (`01`–`04.md`) and styled static HTML web editions (`01`–`04.html`)
  - `assets/report.css` — Shared responsive editorial stylesheet for the web report pages
