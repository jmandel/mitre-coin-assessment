# MITRE COIN (`draft-3`) — Technical Assessment, A2A Reframing & Agent Harness Architecture

> **Live Web Edition & Visual Explainers:** **[https://jmandel.github.io/mitre-coin-assessment/](https://jmandel.github.io/mitre-coin-assessment/)**

A bottom-up technical audit of **[MITRE COIN `draft-3`](https://github.com/mitre/COIN/tree/f23404930792a5ea5300f96c4cc20654fdac7d02)** (`11,176` lines of specification prose and Draft 2020-12 JSON Schema), paired with a concrete reframing onto **[Google / Linux Foundation A2A `v1.0.1`](https://github.com/a2aproject/A2A/tree/v1.0.1)** (`lf.a2a.v1`), an **IAL2 / CMS-Aligned Network identity & trust framework**, and a **deterministic Agent Harness & Tool-Binding architecture**.

---

## Core Thesis: *Building a Courthouse Before a Telephone*

MITRE COIN `draft-3` is a thoughtful essay on **epistemic provenance and legal accountability** (*"missing ≠ negative"*, source-backed clinical findings, explicit coverage gaps, and auditable disclosure records) trapped inside a greenfield B2B transport protocol that ignores the modern interoperability stack (**zero references** to A2A, MCP, SMART on FHIR, OAuth 2.0, OIDC, UDAP, TEFCA, or NIST IAL2).

By forcing every conversational turn through pre-confirmed out-of-band contracts, symmetric server-to-server webhook endpoints (`POST /coin/v1/messages`), mandatory JCS-hashed per-turn `RECEIPT`s, and non-pausing Answer Duties, COIN `draft-3` creates an awkward cliff between zero-tracking prose and heavy regulatory ticket choreography—while shipping **9 hard prose-vs-schema contradictions** and **5 unfulfilled `http-binding` obligations**.

**The constructive alternative:** Keep COIN's six high-value healthcare domain insights as two tight A2A `v1.0.1` extensions (`coin-core/v1` and `coin-trust/v1`), pair them with **NIST SP 800-63-4 IAL2 / CMS-Aligned Network** trust rails (OpenID4VP 1.0 + RFC 9901 SD-JWT for patient-directed topologies, UDAP/mTLS for B2B), and enforce protocol, PHI, and clinical-safety invariants inside a **deterministic harness** behind a strict `Propose → Verify → Sign/Emit` commit gate.

---

## Start Here: 2-Page Visual Explainers

| Explainer | Web View (GitHub Pages) | Print-Ready PDF (2-Page Landscape) | Coverage |
| --- | --- | --- | --- |
| **COIN Protocol & A2A Reframing** | [Open HTML](https://jmandel.github.io/mitre-coin-assessment/explainers/coin-protocol-explainer.html) | [Download PDF](https://jmandel.github.io/mitre-coin-assessment/explainers/coin-protocol-explainer.pdf) ([repo](./explainers/coin-protocol-explainer.pdf)) | Wire anatomy, 5 item types, `REQUEST`/`SUPPLY` rigidity stress test, 9 prose-vs-schema defects, COIN-on-A2A reframing, and IAL2/CMS-Aligned trust topologies |
| **Agent Harness & Tool-Binding** | [Open HTML](https://jmandel.github.io/mitre-coin-assessment/explainers/agent-harness-explainer.html) | [Download PDF](https://jmandel.github.io/mitre-coin-assessment/explainers/agent-harness-explainer.pdf) ([repo](./explainers/agent-harness-explainer.pdf)) | Deterministic Harness vs. LLM boundary, 6-stage `Propose → Verify → Sign/Emit` commit gate, TypeScript tool contracts, 8 *"Never Expose to LLM"* red lines, and 4 clinical tool traces |

---

## Deep-Dive Technical Reports

| # | Report | Web Reader (GitHub Pages) | Markdown Source | Key Findings |
| --- | --- | --- | --- | --- |
| **01** | **Bottom-Up Protocol Audit** | [Read Web Edition](https://jmandel.github.io/mitre-coin-assessment/reports/01-coin-protocol-audit.html) | [01-coin-protocol-audit.md](./reports/01-coin-protocol-audit.md) | Complete wire-element inventory of `mitre/COIN@f234049`, 9 verified prose-vs-schema contradictions, 5 unfulfilled `http-binding` obligations, 13 `*-version` fields, and 6 conversational subpath stress tests (`0/16` MITRE examples ever close a conversation) |
| **02** | **COIN vs. A2A `v1.0.1` & Reframing** | [Read Web Edition](https://jmandel.github.io/mitre-coin-assessment/reports/02-a2a-comparison-and-reframing.html) | [02-a2a-comparison-and-reframing.md](./reports/02-a2a-comparison-and-reframing.md) | Protocol-by-protocol comparison against Google/LF A2A `v1.0.1` (`a2a.proto` ProtoJSON) and a complete spec for **`coin-core/v1`** + **`coin-trust/v1`** preserving epistemic provenance & disclosure receipts without per-turn `REQUEST`/`RECEIPT` tax |
| **03** | **Identity, IAL2 & CMS-Aligned Trust** | [Read Web Edition](https://jmandel.github.io/mitre-coin-assessment/reports/03-identity-ial2-cms-framework.html) | [03-identity-ial2-cms-framework.md](./reports/03-identity-ial2-cms-framework.md) | Topologies A–D (Public/Anonymous Discovery, B2B Org-to-Org, Patient-Directed Consumer Agent, HITL/Caregiver & Multi-Hop Delegation), Identity Options 1–5 (NIST SP 800-63-4 IAL2/AAL2/FAL2, OpenID4VP 1.0 + RFC 9901 SD-JWT, TEFCA/UDAP, CMS-Aligned Networks), and 4-workflow comparative matrix |
| **04** | **Agent Harness & Tool-Binding** | [Read Web Edition](https://jmandel.github.io/mitre-coin-assessment/reports/04-agent-harness-and-tool-binding.html) | [04-agent-harness-and-tool-binding.md](./reports/04-agent-harness-and-tool-binding.md) | Production architecture separating deterministic harness infrastructure from the plugged-in AI agent: TypeScript `CoinAgentPlugin` & tool contracts, 8 forbidden LLM surfaces, Liaison UX HITL gates, 4 end-to-end clinical traces, and COIN vs. COIN-on-A2A harness delta |

---

## Four-Workflow Architectural Lens

A recurring finding across all four reports is that **"healthcare conversational interop" is not one homogeneous protocol problem**:

| Workflow | Topology & Trust | Protocol Cadence | Harness Guardrail |
| --- | --- | --- | --- |
| **Prior Authorization** | B2B (`UDAP` / mTLS + `HPAYMT`) | Criteria-driven, structured evidence + formal PAS handoff | Deterministic 3-valued Criteria roll-up; mandatory medical-director HITL before adverse findings |
| **Clinical Trial Matching** | Patient-Directed (`IAL2` + `OpenID4VP` / `SD-JWT` + `HRESCH`) | Exploratory screening with progressive consent | `TASK_STATE_AUTH_REQUIRED` step-up; egress PHI DLP gate + selective disclosure |
| **Guideline Consultation** | Public / Unauthenticated (Non-HIPAA) | Free-form clinical Q&A, zero patient context | Hard zero-PHI de-identification rail; reject any patient identifiers before egress |
| **Cardiology Specialist Consult** | Provider-to-Provider (`TREAT`) | Fluid multi-turn diagnostic negotiation & topic pivots | Native `INPUT_REQUIRED` clarifications, sibling-task pivots, and clinician-signoff Liaison UX |

---

## Audited Baseline & Reproduction Metadata

- **MITRE COIN Repository:** [`mitre/COIN`](https://github.com/mitre/COIN/tree/f23404930792a5ea5300f96c4cc20654fdac7d02) — `specVersion: "draft-3"`, commit `f23404930792a5ea5300f96c4cc20654fdac7d02` (17 Markdown spec files, 6,584 lines + 7 Draft 2020-12 JSON Schema files, 4,592 lines = 11,176 lines; 52 base `#coin-*` + 9 Prior Auth `#coin-pa-*` requirement groups).
- **A2A Reference Specification:** Google / Linux Foundation A2A **`v1.0.1`** (`package lf.a2a.v1`, released `2026-05-28`, normative `specification/a2a.proto`).
- **Identity & Healthcare Standards:** NIST SP 800-63-4 / 63A-4 (IAL2) / 63B-4 (AAL2) / 63C-4 (FAL2 & subscriber-controlled wallets), RFC 9901 (SD-JWT), OpenID4VP 1.0, OAuth 2.0 Token Exchange (RFC 8693), DPoP (RFC 9449), HL7 FHIR UDAP Security IG, SMART App Launch, and CMS Health Tech Ecosystem / CMS-Aligned Network criteria.
- **Repository Layout:**
  - `index.html` — Landing page, thesis, visual reading map, and workflow matrix
  - `explainers/` — Standalone 2-page visual explainers (`.html` + print-ready `.pdf`)
  - `reports/` — Sanitized Markdown sources (`01`–`04.md`) and styled static HTML web editions (`01`–`04.html`)
  - `assets/report.css` — Shared responsive editorial stylesheet for the web report pages
