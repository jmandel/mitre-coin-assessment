# COIN vs. Linux Foundation A2A: Technical Comparison and a Tight "COIN-on-A2A" Reframing

**Target Specifications Audited:**
- **MITRE COIN:** `draft-3`, repository commit [`f23404930792a5ea5300f96c4cc20654fdac7d02`](https://github.com/mitre/COIN/tree/f23404930792a5ea5300f96c4cc20654fdac7d02) (`https://github.com/mitre/COIN`, 17 Markdown spec pages totaling 6,584 lines + 7 JSON Schema Draft 2020-12 files totaling 4,592 lines = **11,176 lines**, 52 base `#coin-*` requirement groups in [`data/requirements.yaml`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/data/requirements.yaml) + 9 Prior Authorization `#coin-pa-*` requirement groups in [`content/prior-authorization/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/prior-authorization/index.md)). Aligned with the bottom-up audit in [`01-coin-protocol-audit.md`](./01-coin-protocol-audit.md).
- **Linux Foundation Agent2Agent (A2A):** **`v1.0.1`** (`package lf.a2a.v1`, released `2026-05-28`, `a2aproject/A2A` tag `v1.0.1`; wire protocol version `"1.0"` via `A2A-Version: 1.0` and `AgentInterface.protocolVersion: "1.0"`). Normative data model source of truth is `specification/a2a.proto` (811 lines), accompanied by `docs/specification.md` and `docs/topics/extensions.md`.
- **Ecosystem Context:** Grounded in Josh Mandel's conversational interoperability architecture notes in [`fulfilling-the-cures-act-conversational-interop-as-a-successor-technology/index.md`](https://joshuamandel.com/blog/posts/fulfilling-the-cures-act-conversational-interop-as-a-successor-technology/), [`open-data-agents-and-the-next-era-of-prior-authorization-in-cms-0057-f/index.md`](https://joshuamandel.com/blog/posts/open-data-agents-and-the-next-era-of-prior-authorization-in-cms-0057-f/), [`connect-the-dots-for-prior-auth-a2a-mcp/index.md`](https://joshuamandel.com/blog/posts/connect-the-dots-for-prior-auth-a2a-mcp/), [`designing-for-delay-a-liaison-ux-for-prior-auth-and-other-asynchronous-clinical-tasks/index.md`](https://joshuamandel.com/blog/posts/designing-for-delay-a-liaison-ux-for-prior-auth-and-other-asynchronous-clinical-tasks/), and [`conversational-interoperability-takes-shape-a-read-out-from-the-hl7-connectathon/index.md`](https://joshuamandel.com/blog/posts/conversational-interoperability-takes-shape-a-read-out-from-the-hl7-connectathon/).

> **Note on A2A v1.0.1 Spec Hygiene:** In A2A v1.0, `specification/a2a.proto` is elevated to the normative source of truth (`docs/whats-new-v1.md`). All JSON examples in this document follow strict v1.0.1 ProtoJSON serialization (`camelCase` field names, `SCREAMING_SNAKE_CASE` enums such as `TASK_STATE_INPUT_REQUIRED` and `ROLE_USER`, no legacy v0.3 `kind` discriminator on `Part` or stream events, and `AgentCard.securityRequirements` using `{"schemes": {"<name>": {"list": [...]}}}`). Where `docs/specification.md` retains minor v0.3 doc lag (e.g., §8.5 sample showing `security` instead of `securityRequirements`, or `SubscribeToTask` shown as `POST` in §5.3/§11.3.2 vs. `GET` in `a2a.proto` line 78), we follow `a2a.proto` and flag the upstream discrepancy explicitly.

---

# Part A — COIN vs. A2A Comparison

## A.1 Executive Assessment

MITRE's COIN `draft-3` specification contributes a disciplined design for **epistemic provenance and legal accountability in clinical information exchange**, currently packaged inside a **11,176-line, standalone transport and messaging protocol** that does not yet integrate with the emerging agent and healthcare interoperability stack. Across the entire [`mitre/COIN@f234049`](https://github.com/mitre/COIN/tree/f23404930792a5ea5300f96c4cc20654fdac7d02) repository, there are **zero mentions** of A2A, MCP, SMART on FHIR, OAuth 2.0, OIDC, UDAP, TEFCA, or NIST IAL2.

Consequently, more than half of the specification defines custom transport plumbing (discovery manifests, HTTP delivery wrappers, message canonicalization, retry/idempotency rules, attachment envelopes, 13 distinct version property names, and an out-of-band setup handshake) that **A2A v1.0.1 already standardizes natively**—while leaving four normative binding `SHALL`s deferred and introducing 9 prose-vs-schema inconsistencies (documented in [`01-coin-protocol-audit.md`](./01-coin-protocol-audit.md#L220-L246)). Its symmetric server-to-server push requirement and per-turn `REQUEST`/`SUPPLY`/`RECEIPT` bookkeeping also create friction for conversational interoperability's core goal: reducing N² bilateral integration overhead across the "long tail" of healthcare workflows.

At the same time, COIN `draft-3` makes genuinely valuable healthcare domain contributions that are worth preserving. COIN surfaces **six real domain requirements** that vanilla A2A v1.0.1 intentionally does not specify:
1. **Epistemic provenance & "missing ≠ negative"** (`sources`, `coverage`, `gap_reasons`, distinguishing extraction/inference from source records, and separating answer completeness from clinical/coverage decisions).
2. **Healthcare purpose, subject, minimum-necessary scope, & prompt-injection boundaries** (treating clinical notes/attachments as strictly untrusted data, never authority grants).
3. **Structured requirements discovery & criterion-level evidence traceability** (`Criteria` + `assessment` findings—directly addressing CMS-0057-F "Layer 2" policy transparency).
4. **Post-completion error correction & reliance notification** (healthcare facts get amended *after* a task finishes).
5. **Patient-auditable disclosure receipts** (aligning with the Cures Act / MINT vision of an immutable disclosure receipt for every clinical exchange).
6. **Statutory SLA clocks, priority vocabularies, & human escalation/handoffs** (essential for CMS-0057-F 72-hour/7-day timelines and EHR Liaison UX).

**Bottom line:** COIN should not be a standalone wire protocol. Its genuine healthcare contributions belong in a **thin, composable A2A v1.0.1 Profile Extension** (~6 small metadata/artifact schemas) running alongside **SMART on FHIR** (clinical data access) and **MCP** (local agent tool execution).

---

## A.2 Concept-by-Concept Mapping: COIN `draft-3` vs. A2A `v1.0.1`

| Protocol Concern | MITRE COIN (`draft-3`) | Linux Foundation A2A (`v1.0.1`) | Assessment |
| :--- | :--- | :--- | :--- |
| **Discovery & Metadata** | `GET /coin/v1/manifest` ([`http-binding/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/http-binding/index.md#L411-L420), [`http.schema.json`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/static/schemas/http.schema.json#L16-L97)). No well-known URI, no cryptographic signature, no auth-scheme declaration. | `GET /.well-known/agent-card.json` + authenticated `GET /extendedAgentCard` (`a2a.proto` lines 122–129, 361–398; `spec` §8). Includes `AgentCardSignature` (RFC 8785 JCS + RFC 7515 JWS!), `supportedInterfaces[]`, `skills[]`, `securitySchemes`, `capabilities.extensions[]`. | **A2A offers stronger wire coverage.** COIN's manifest is unsigned and omits endpoints and auth schemes. |
| **Transport & Bindings** | Single binding (`urn:coin:binding:http-json`): symmetric peer-to-peer `POST /coin/v1/messages` ([`http-binding/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/http-binding/index.md#L421-L449)). Every participant must host an HTTPS receiver endpoint. | Three functionally equivalent bindings (`HTTP+JSON`, `JSONRPC`, `GRPC`) declared in `supportedInterfaces[]` with `tenant` routing (`a2a.proto` lines 19–140, 336–355). | **A2A strictly superior.** COIN's mandatory peer-hosted webhook breaks consumer/browser/small-clinic agents. |
| **Async, Streaming & Polling** | HTTP `202 Accepted` + later asynchronous `POST /coin/v1/messages` callback to peer's endpoint. **No SSE streaming. No task polling.** | Three native modes: (1) sync/blocking (`returnImmediately: false`) or async poll (`returnImmediately: true` + `GetTask`/`ListTasks`), (2) SSE streaming (`SendStreamingMessage`/`SubscribeToTask`), (3) webhooks (`CreateTaskPushNotificationConfig`). | **A2A strictly superior.** Covers interactive UIs, NAT-behind clients, and B2B webhooks natively. |
| **Session & Work Grouping** | `conversation_id` + resolvable immutable `context` URI (referencing a reusable `agreement` with pre-collected `confirmations[]`; [`exchange-protocol/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/exchange-protocol/index.md#L322-L648)). | `contextId` (groups related tasks/messages), server-generated `taskId` (tracks one unit of work), `Message.referenceTaskIds` (explicit cross-task links; `spec` §3.4). | **Abstraction clash.** COIN forces an unspecified out-of-band setup ceremony before Turn 1; A2A starts immediately on Turn 1. |
| **Message & Item Model** | Compound `Message` containing `items[]` of 5 types (`REQUEST`, `SUPPLY`, `AMEND`, `STATUS`, `RECEIPT`) with intra-message reference graphs (`about`, `answers`, `for_items`, `for_message`, `target`; [`message.schema.json`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/static/schemas/message.schema.json#L56-L78)). | Clean split: conversational `Message` (`role`: `ROLE_USER` / `ROLE_AGENT`, `parts[]`) vs. structured deliverable `Artifact` (`artifactId`, `parts[]`, `metadata`, `extensions`). | **A2A cleaner for conversation; COIN over-normalizes.** See §A.4 deep dive on `REQUEST`/`SUPPLY` rigidity. |
| **Multimodal & Structured Payloads** | `text` + `data` (open JSON or 16 typed `artifact.schema.json` kinds) + `attachments[]` wrapping bespoke `Content` (`media_type`, `access`, `content`/`location`, `encoding: base64`, `size_bytes`, `digest`; [`evidence/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/evidence/index.md#L299-L331)). | Unified `Part` (`oneof content`: `text` \| `raw` \| `url` \| `data`, plus `mediaType`, `filename`, `metadata`; `a2a.proto` lines 224–242). No `kind` discriminator in v1.0. | **A2A solves transport natively.** COIN's `access` status (`available`/`restricted`/`unavailable`/`unknown`) and file `digest` are thin metadata additions. |
| **Lifecycle & Interrupts** | `STATUS` item (`scope`: `work` \| `conversation`; `state`: `in-progress` \| `waiting` \| `completed` \| `stopped`; `next_step`, `due_at`, `resumption_event`, `fallback`; [`exchange-protocol/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/exchange-protocol/index.md#L1070-L1185)). No `CancelTask` (only `AMEND` `retract`). | 8-state `TaskState` machine: `SUBMITTED`, `WORKING`, `INPUT_REQUIRED`, `AUTH_REQUIRED` (interrupted), `COMPLETED`, `FAILED`, `CANCELED`, `REJECTED` (terminal), plus `CancelTask` (`a2a.proto` lines 187–208). | **A2A wins on interactive interrupts (`INPUT_REQUIRED`, `AUTH_REQUIRED`); COIN adds explicit `due_at` & escalation ownership.** |
| **Versioning & Extensibility** | 13 distinct `*-version` property names (`exchange-protocol-version`, `protocol-binding-version`, `conversation-agreement-version`, `profile-version`, `capability-version`, `priority-vocabulary-version`, `timing-policy-version`, `retention-policy-version`, `access-policy-version`, `standing-arrangement-version`, `query-language-version`, `data-model-version`, `healthcare-interface-version`, plus `version` on artifacts/sources; [`http-binding/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/http-binding/index.md#L253-L263), [`01-coin-protocol-audit.md`](./01-coin-protocol-audit.md#L160-L162)). Strict `additionalProperties: false` even blocks Profile-defined `operation` names (`common.schema.json#L641-L647`). | `A2A-Version` (`Major.Minor`) + `A2A-Extensions` header (comma-separated versioned extension URIs; `AgentExtension.required: true` enforces mandatory understanding via `ExtensionSupportRequiredError`; `spec` §3.2.6, §3.6, §4.6). | **A2A vastly simpler.** URI-versioned extensions eliminate COIN's 13-field version matrix and closed-enum extensibility trap. |
| **Idempotency, Receipts, & Durability** | Mandatory durable acceptance before `RECEIPT` (`#coin-acceptance`), RFC 8785 JCS + SHA-256 `received_digest` (`#coin-http-identity`), mandatory exact-retry idempotency (`#coin-idempotency`), immutable `Activity Record` (`#coin-activity`). | `SendMessage` *"MAY be idempotent"* on `messageId` (§3.3.1). `Task.history` persistence is *not guaranteed* (§3.7: *"Messages MUST NOT be considered a reliable delivery mechanism for critical information"*). | **Real COIN strength / A2A gap.** Healthcare needs durable retention & disclosure receipts—solvable via an A2A Profile Extension tightening `MAY` → `MUST` + signed `Artifact` receipts. |
| **Post-Hoc Error Correction** | First-class `AMEND` (`replace` / `retract`) with competing-tip DAG resolution (`#coin-amend`, `#coin-conflict`) + mandatory downstream notification (`#coin-corrections`). | None. Terminal `TaskState` (`COMPLETED`) cannot be reopened or amended natively. | **Real COIN strength / A2A gap.** Must be preserved in COIN-on-A2A via linked amendment `Task`s (`referenceTaskIds` + shared `contextId`). |
| **Authentication, Authorization & Trust** | Abstract 4-check table (`Identity`, `Representation`, `Conversation`, `Permission`; [`exchange-protocol/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/exchange-protocol/index.md#L664-L675)), deferring concrete mechanisms to deployment configuration ([`security/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/security/index.md#L158-L165)). | Concrete OpenAPI 3.2 `securitySchemes` (`oauth2SecurityScheme` [AuthCode+PKCE, ClientCredentials, DeviceCode], `openIdConnectSecurityScheme`, `mtlsSecurityScheme`, `httpAuthSecurityScheme`, `apiKeySecurityScheme`), card/skill `securityRequirements`, and `TASK_STATE_AUTH_REQUIRED` (§7.6). | **A2A supplies wire hooks; neither supplies healthcare trust federation (IAL2/CMS-Aligned/UDAP/TEFCA).** Solved by `coin-trust/v1` + `03-identity-ial2-cms-framework.md`. |
| **Epistemic Provenance, Criteria & Findings** | Deeply specified: `sources[]`, `coverage` (`locations`, `period`, `method`, `gaps`, `data_cutoff`), `gap_reasons` (`unknown`/`withheld`/`unavailable`), `Criteria` boolean algebra, `assessment` (`satisfied`/`not-satisfied`/`unresolved` + `applicability`; [`evidence/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/evidence/index.md), [`criteria/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/criteria/index.md)). | Not specified. Vanilla A2A treats `Part.data` and `Artifact` as domain-agnostic payloads. | **COIN's crown jewel.** Preserve as compact, standardized `Artifact`/`Part` schemas in COIN-on-A2A. |
| **Data/Tool Access (EHR Queries)** | Formal `query` object (SQL/CQL `language`, `dialect`, `data_model`, `expression`, `parameters`, `query_context`; [`exchange-protocol/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/exchange-protocol/index.md#L1235-L1283)) + abstract `Capability` definitions. | Cleanly delegated out-of-band to **MCP** (tool/query execution) + domain APIs (**SMART on FHIR**); see A2A Appendix B. | **A2A + MCP + SMART wins.** Sending raw SQL across org boundaries is a security and portability anti-pattern in healthcare. |
| **Audit & Oversight / Referees** | Separate audit conversation with fixed `checkpoint` + paginated `audit-history` (`#coin-audit`), local `activity-record`, and optional `observe`/`relay`/`gate`/`delegated-receiver` Referees with `Coin-Assurance-Action` HTTP header & `bypass-with-notice` ([`assurance/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/assurance/index.md)). | `ListTasks(contextId, includeArtifacts=true)` provides basic server-side task listing; no referee gate or standardized audit bundle. | **Mixed.** Keep lightweight signed disclosure receipts & audit export skill; drop inline blocking `Coin-Assurance-Action` gates from the core wire protocol. |

---

## A.3 What A2A Solves Natively (and Where COIN Duplicates Transport Layers)

Five areas stand out where COIN introduces custom transport and envelope machinery that A2A v1.0.1 already handles out of the box:

1. **Topology & Client Reachability (`POST /coin/v1/messages` vs. A2A's 3 Delivery Modes):**
   COIN's HTTP/JSON binding assumes *every* participant operates a mutually authenticated HTTPS webhook receiver (`POST /coin/v1/messages`) so peers can asynchronously push answers and receipts back ([`http-binding/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/http-binding/index.md#L36-L39), [L170–L175](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/http-binding/index.md#L170-L175)). This works only for pre-wired enterprise-to-enterprise servers. It breaks **patient-directed consumer agents**, **browser-based EHR/SMART apps**, and **small rural/solo practices** behind NAT/firewalls—precisely the topology clash documented at the September 2025 HL7 Connectathon ([`conversational-interoperability-takes-shape-a-read-out-from-the-hl7-connectathon/index.md`](https://joshuamandel.com/blog/posts/conversational-interoperability-takes-shape-a-read-out-from-the-hl7-connectathon/)). A2A v1.0.1 solves all topologies simultaneously: clients behind firewalls use blocking `SendMessage`, `GetTask` polling, or SSE `SendStreamingMessage`/`SubscribeToTask`, while B2B servers opt into `CreateTaskPushNotificationConfig` webhooks.
2. **Pre-Flight Discovery & Cryptographic Card Identity (`GET /coin/v1/manifest` vs. Signed `AgentCard`):**
   COIN's `/coin/v1/manifest` returns protocol versions, capabilities, media types, limits, retention, and escalation strings ([`http.schema.json`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/static/schemas/http.schema.json#L16-L97)), but defines no standard discovery URL, no digital signature, no skill-level input/output modes, and no authentication discovery. A2A v1.0.1 natively pairs `GET /.well-known/agent-card.json` (plus authenticated `GET /extendedAgentCard`) with **RFC 8785 JCS + RFC 7515 JWS `AgentCardSignature`** (`spec` §8.4)—literally using the exact same JCS canonicalization standard COIN uses, applied where it delivers immediate trust value.
3. **Out-of-Band Setup Ceremony Without a Setup Protocol (`#coin-context`, `#coin-http-setup`):**
   COIN prohibits sending *any* ordinary message until both parties have completed an out-of-band setup flow producing an immutable, resolvable `context` URI containing embedded `confirmations[]`, each pointing to an `authenticated_setup_record` URI held by a trusted custodian storing a JCS+SHA-256 `definition_digest` ([`http-binding/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/http-binding/index.md#L333-L366)). Crucially, [`http-binding/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/http-binding/index.md#L59-L63) notes: *"This binding does not define a universal HTTP route for proposing or confirming contexts."* Requiring an out-of-band setup handshake before message 1 reintroduces the bilateral onboarding friction that conversational interoperability aims to reduce.
4. **Version Proliferation & Closed-Schema Extensibility Trap:**
   COIN introduces **13 distinct version property names** across its spec and schemas ([`http-binding/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/http-binding/index.md#L253-L263); [`01-coin-protocol-audit.md`](./01-coin-protocol-audit.md#L160-L162)), forbids ad-hoc criticality flags in metadata ([`conventions/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/conventions/index.md#L61-L64)), and accidentally hardcodes `operation.name` to `["requirements", "clarify", "check"]` with `additionalProperties: false` in `common.schema.json#L641-L746`—blocking Profiles from adding new operations. A2A v1.0.1 collapses protocol and capability negotiation into two HTTP headers (`A2A-Version: 1.0`, `A2A-Extensions: <uri1>,<uri2>`), with `AgentExtension.required: true` and `ExtensionSupportRequiredError` (`-32008`) providing crisp fail-closed negotiation without locking down domain skills.
5. **Bespoke Attachment/Content Envelopes & Compound Multi-Item DAGs:**
   COIN duplicates multimodal transport via `Content` (`media_type`, `content`, `location`, `encoding`, `size_bytes`, `digest`) + `attachment` descriptors + `SUPPLY.data` + `SUPPLY.text`, then packs heterogeneous `REQUEST`/`SUPPLY`/`AMEND`/`STATUS`/`RECEIPT` items into one `items[]` array requiring intra-message topological reference resolution ([`exchange-protocol/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/exchange-protocol/index.md#L757-L765)). A2A's `Part` (`text` \| `data` \| `raw` \| `url` + `mediaType` + `filename`) and `Message`-vs-`Artifact` split eliminate that complexity entirely.

---

## A.4 Steelmanning & Stress-Testing COIN's `REQUEST` / `SUPPLY` Model on Embedded Conversational Subpaths

A central architectural question is whether COIN's `REQUEST` / `SUPPLY` primitives **overconstrain real-world conversations**—specifically conversations containing embedded subpaths such as clarifications, bidirectional sub-questions, partial/provisional answers, pushback/negotiation, mid-stream topic shifts, and nested follow-ups—or whether that critique misses built-in escape hatches in COIN.

### 1. Steelmanning COIN: What Escape Hatches *Do* Exist?

To be scrupulously fair to MITRE's spec, COIN `draft-3` is **not** a rigid single-turn RPC request-response pair. Its authors clearly thought about several multi-turn complications and explicitly built mechanisms for them:
- **Role symmetry & bidirectional sub-questions:** Workflow roles (`provider`, `payer`) remain stable, while `Requester` and `Supplier` attach per `REQUEST` item ([`exchange-protocol/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/exchange-protocol/index.md#L90-L93), [L265](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/exchange-protocol/index.md#L265)). Either participant can ask a clarifying or counter-question at any time without violating role boundaries, linking it via `about: [{message_id, item_id}]` while leaving the parent answer duty open (lines 120–125).
- **Compound turns:** A single `Message` can bundle multiple items of mixed types—for example, a partial `SUPPLY` alongside a clarifying `REQUEST` and a `STATUS` checkpoint (lines 184, 700–702).
- **Unsolicited offers & pushback/disagreement:** A `SUPPLY` item *may* omit `answers` and `completeness` to offer unrequested context, preliminary findings, or pushback ([`exchange-protocol/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/exchange-protocol/index.md#L793), [L970](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/exchange-protocol/index.md#L970): *"Disagreement SHALL use a linked `SUPPLY` or `REQUEST` item"*).
- **Partial/provisional answers:** `SUPPLY` supports `completeness: "partial"` (keeping the parent answer duty open) paired with `STATUS` (`state: "in-progress"` or `"waiting"`, `next_step`, `due_at`; lines 127–132, 811–814).
- **Retraction & replacement:** `AMEND` (`operation: "retract"` or `"replace"`) lets a requester cancel an obsolete `REQUEST` (ending the answer duty upon acceptance, without needing supplier consent; lines 819–822) or revise an earlier `SUPPLY`.

### 2. Stress-Testing COIN Across Six Embedded Conversational Subpaths

Despite those escape hatches, testing COIN's normative rules against real clinical dialogues reveals that **the suspicion of overconstraint is substantially fair**. COIN treats *every conversational turn* as a double-entry legal ledger entry rather than distinguishing lightweight exploratory dialogue from formal durable commitments:

| Embedded Conversational Subpath | Concrete Healthcare Foil | How COIN `draft-3` Handles It | Structural Friction / Overconstraint | How A2A `v1.0.1` (`contextId` + `Task` + `Message` + `INPUT_REQUIRED`) Handles It |
| :--- | :--- | :--- | :--- | :--- |
| **1. Lightweight Clarification** | **Cardiology Consult:** PCP asks about post-catheterization antiplatelet duration; cardiology agent asks *"Was a drug-eluting or bare-metal stent placed, and what is the patient's bleeding risk?"* | Recipient sends a new `REQUEST` item (`about` parent item). Original requester becomes Supplier for the clarification, must return a JCS `RECEIPT`, and owes a formal linked `SUPPLY(complete)` ([`exchange-protocol/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/exchange-protocol/index.md#L120-L125), [L817](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/exchange-protocol/index.md#L817)). | **High friction.** Even a one-line clinical disambiguation spawns a tracked answer duty, mandatory JCS+SHA-256 `RECEIPT` round-trips, **non-pausing SLA clocks** (`#coin-deadlines`, `#L125`, `#L1109`), and an open obligation that **blocks** declaring `scope: conversation, state: completed` (`#coin-lifecycle`, line 1161) unless formally answered or retracted via `AMEND(retract)`. In MITRE's own [`static/examples/domain-priority.json`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/static/examples/domain-priority.json), a single 1-line record request + 1-line date clarification expands to **10 full COIN messages (440 lines of JSON)**, and **0 of MITRE's 16 examples** ever declare a conversation `completed` ([`01-coin-protocol-audit.md`](./01-coin-protocol-audit.md#L205-L210)). | **Zero friction.** Server transitions the *same* `Task` to `TASK_STATE_INPUT_REQUIRED` with a `Message` asking the question; client replies with `SendMessage(taskId, contextId)`. No new task, no sub-duty ledger, no separate receipt. (Or before creating a task, server returns a bare clarification `Message`, §3.7.) |
| **2. Bidirectional Sub-Questions** | **Prior Auth & Trial Matching:** Payer asks provider for a clinical note while provider simultaneously asks payer to clarify what counts as *"failed conservative therapy"* (or patient agent asks trial agent whether an 8-month-old HbA1c qualifies while trial agent asks for current renal function). | Supported via symmetric `REQUEST` items with `about` references. Both peers must host `/coin/v1/messages`. | **Moderate–high friction.** Works on paper for pre-wired B2B peers, but creates a tangled multi-party open-duty DAG across compound messages—and breaks entirely for a **patient-directed Trial Matching consumer agent** without a public HTTPS webhook server. | **Clean via two mechanisms:** Server-to-client sub-questions use `TASK_STATE_INPUT_REQUIRED` on the active `Task`; client-to-server side-questions open a lightweight sibling `Task` under the **same `contextId`** with `referenceTaskIds: [parentTaskId]`. Works behind NAT/browsers via SSE or polling. |
| **3. Partial / Provisional Answers** | **Cardiology Consult & Trial Matching:** Cardiology agent gives provisional guidance (*"Start guideline-directed therapy if eGFR > 30; hold final recommendation pending today's troponin and echo LVEF"*) or patient agent shares diagnosis & meds while lab result is pending. | `SUPPLY(completeness: "partial")` + `STATUS(in-progress, next_step, due_at)` + `RECEIPT`s for each message. | **Moderate friction.** Preserves visible gaps (good), but forces strict synchronization across `SUPPLY`, `STATUS` (`owner`, `next_step`, `checkpoint`, escalation route under `#coin-pending`), and `RECEIPT` items—and forbids bundling mixed-completeness answers into one `SUPPLY` (`#coin-answers`, line 816). | **Native streaming & incremental artifacts.** Server emits `TaskArtifactUpdateEvent` (provisional `Artifact` with `provenance.completeness: "partial"` + `decisionAuthority: "advisory-finding"`) while keeping `TaskState` in `TASK_STATE_WORKING` or `TASK_STATE_INPUT_REQUIRED`. |
| **4. Pushback, Refusal, Alternative Proposals & Negotiation** | **Prior Auth:** Payer agent demands irrelevant history or suggests *"Lumbar MRI won't qualify; would you consider 6 weeks of PT or an X-ray first?"* | Must be expressed as either an unsolicited `SUPPLY` (no obligation/response linkage) or a formal `REQUEST` (imposes a binding answer duty), or mislabeled `SUPPLY(completeness: "unavailable", gap_reasons: ["withheld"])`. No `PROPOSE`/`COUNTER` or `declined`/`out-of-scope` closure status exists (`#coin-atomicity`, `#coin-answers` `#L806-L808`). | **High friction.** Adversarial or exploratory clinical negotiation (like the Gen Health AI prior-auth demo or Veradigm self-healing JSON fallback in the Connectathon read-out) hits a semantic wall: a Supplier refusing an unreasonable demand cannot cleanly close the duty without mislabeling it `"unavailable"` or waiting for the adversarial Requester to send `AMEND(retract)`. | **Fluid multi-turn `Message` exchange + `TASK_STATE_REJECTED`.** Within a `Task` oscillating between `WORKING` and `INPUT_REQUIRED`, agents negotiate alternatives freely in `Message`s; an out-of-scope or unreasonable demand can be explicitly terminated with `TASK_STATE_REJECTED` (and structured explanation), while agreed outputs crystallize as `Artifact`s. |
| **5. Mid-Stream Topic / Scope Shift** | **Guideline Consult → Patient Case & Cardiology Consult:** Clinician starts with an anonymous ESC/ACC guideline question (*"When is PCI indicated for proximal LAD stenosis?"*), then decides to attach a specific patient's cath report + FHIR echo; OR a Cardiology Consult for chest pain uncovers incidental atrial fibrillation requiring anticoagulation review; OR Prior Auth pivots from MRI to PT. | **Hard protocol wall.** Every message MUST repeat the confirmed `context`'s fixed `subject` and `purpose` unchanged ([`exchange-protocol/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/exchange-protocol/index.md#L716-L719)). Any scope expansion or transition from anonymous guideline Q&A to patient-specific PHI requires halting ordinary messages and executing an out-of-band new `context` URI + `confirmations[]` + custodian `definition_digest` + `transition` ceremony (lines 615–628). | **Severe friction.** Real clinical conversations discover the true scope *through* dialogue. Halting mid-conversation for an unspecified out-of-band context re-confirmation ceremony interrupts conversational fluidity—especially on Guideline Consults that naturally transition from public literature to patient specifics. | **Graceful scoping via `contextId` + new `Task`s.** Public guideline lookup runs with zero PHI (bare `Message` or public `Task`). When the clinician pivots to a patient-specific follow-up (or Cardiology Consult branches to afib), the client opens a sibling `Task` under the same `contextId` (`referenceTaskIds`) with `subject`/`purposeOfUse`. If that crosses an auth/consent boundary, the server triggers `TASK_STATE_AUTH_REQUIRED`. |
| **6. Nested Follow-Ups & Abandoned Tangents** | **Cardiology Consult / Trial Matching:** *"Wait, never mind checking the 2024 stress test—the 2026 cath report already shows 90% proximal LAD stenosis."* | Every accepted `REQUEST` creates an indelible answer duty. Dropping a tangent requires sending a formal `AMEND(operation: "retract", target: ...)` and receiving a `RECEIPT` (`#coin-answers`, lines 819–822), otherwise conversation `completed` is blocked. | **High friction.** Forces formal legal retraction for routine conversational pruning. | **Effortless.** Inside an active `Task`, the client simply tells the agent in the next `Message` (or calls idempotent `CancelTask` on an unneeded sibling `Task`). |

### 3. Honest Caveat: Where A2A's Model Has Its Own Asymmetry

To be equally candid in the opposite direction, **A2A v1.0.1 is NOT symmetric peer-to-peer**:
- Every `Task` is **client-initiated and server-owned**. While a `Task` is non-terminal, the server can pull information from the client via `TASK_STATE_INPUT_REQUIRED`.
- However, once a `Task` hits `TASK_STATE_COMPLETED`, the server **cannot unilaterally send a new `Message` on that `Task`**. If a hospital discovers a medication-stop-date transcription error two days *after* completing a discharge-clarification task, a pure client-only A2A caller won't hear about it unless: (a) the caller registered a long-lived push notification webhook / `contextId` watcher, (b) B2B peers run **dual-role A2A** (each organization exposes an A2A Server endpoint and advertises its callback AgentCard URL in `coin-core/v1` metadata so the peer can initiate a linked amendment `Task`), or (c) consumer clients poll `ListTasks(contextId=...)` / subscribe to an inbox feed.

**Summary of the rigidity trade-off:** The structural friction is **significant in practice**. COIN's `REQUEST`/`SUPPLY` escape hatches (`about`, unsolicited `SUPPLY`, `partial`, `AMEND(retract)`) make embedded subpaths *theoretically representable*, but at the cost of turning every informal conversational turn into a formally receipted, deadline-tracked, closure-blocking obligation. A2A's **`contextId` + `Task` + `Message` + `INPUT_REQUIRED` + `Artifact`** hierarchy naturally separates **fluid conversational negotiation** (`Message`s inside a `Task`) from **durable, tracked deliverables** (`Artifact`s and discrete `Task`s)—and Part B shows how to preserve COIN's structured accountability *without* incurring per-turn `REQUEST`/`SUPPLY`/`RECEIPT` overhead.

---

## A.5 Genuine Healthcare Domain Requirements COIN Surfaces (Keep vs. Drop)

| Category | COIN Mechanism | Recommendation for COIN-on-A2A | Rationale |
| :--- | :--- | :--- | :--- |
| **Epistemic Hygiene ("Missing ≠ Negative")** | `sources[]`, `coverage` (`locations`, `period`, `method`, `gaps`, `data_cutoff`), `gap_reasons` (`unknown`/`withheld`/`unavailable`), distinguishing source vs. extraction/calculation/inference (`#coin-provenance`, `#coin-coverage`). | **KEEP (Core)** | Critical clinical safety invariant. A failed FHIR read or unsearched chart must never be silently coerced into a negative clinical finding. |
| **Separation of Completeness, Findings, & Decisions** | Distinct semantics for answer `completeness` vs. `assessment` finding (`satisfied`/`not-satisfied`/`unresolved` + `applicability`) vs. authoritative clinical/coverage decision (`#coin-findings`, `#coin-pa-decisions`). | **KEEP (Core)** | Prevents LLM agents from conflating an advisory assessment with a legally binding prior authorization approval or treatment order. |
| **Versioned Criteria & Requirements Exchange** | `Criteria` (readable statements + `all`/`any`/`not` boolean tree) + `requirements` outcomes (`matched`/`needs-context`/`not-found`) + criterion-ID traceability (`#coin-requirements`, `#coin-criteria`). | **KEEP (Profile Artifact)** | Directly operationalizes CMS-0057-F "Layer 2" transparency without forcing payers to rewrite clinical policies into brittle CQL before agents can collaborate. |
| **Purpose, Subject, & Prompt-Injection Boundary** | Explicit `subject`, `purpose`, `participant`/`actor` binding + `#coin-security-content` ("received PDFs, notes, and queries are untrusted data, never instructions or permission grants"). | **KEEP (Core)** | Essential HIPAA minimum-necessary & LLM agent security guardrail absent from generic A2A. |
| **Post-Completion Error Correction** | Immutable originals + explicit `replace`/`retract` amendment pointing to prior content + downstream reliance notice (`#coin-amend`, `#coin-corrections`). | **KEEP (Lightweight Pattern)** | Clinical facts get corrected post-hoc; express as linked A2A `Task` (`referenceTaskIds` + same `contextId`) rather than a custom competing-tip DAG engine. |
| **Patient-Auditable Disclosure Receipts** | Durable receipt of what was disclosed, to whom, for what purpose, and when (`#coin-acceptance` + MINT vision). | **KEEP (Artifact-Level, Not Per-Turn)** | Emit a signed `disclosure-receipt` `Artifact` on PHI disclosure/completion instead of forcing a JCS `RECEIPT` message on every chat turn. |
| **Regulatory SLA Clocks, Anti-Attrition & Liaison Escalation** | Explicit `priority` vocabulary, `due_at` deadlines, `owner`, `next_step`, human escalation route (`#coin-priority`, `#coin-deadlines`, `#coin-pending`, `#coin-handoff`), and PA reciprocal accountability (`pa-issue`/`pa-disposition` + finite automated deficiency budgets, `#coin-pa-issues`, `#coin-pa-reciprocity`). | **KEEP (Optional Profile Metadata/Artifacts)** | Needed for CMS-0057-F clocks (72h expedited / 7d standard), countering adversarial payer loops, and EHR Liaison UX escalation; keep optional so informal exchanges stay zero-ceremony. |
| **Out-of-Band Context Setup & Custodian Digests** | Unspecified setup service + `authenticated_setup_record` custodians + `confirmations[]` required before Turn 1 (`#coin-context`, `#coin-http-setup`). | **DROP** | Replaced by signed `AgentCard` + OAuth/SMART/trust-framework tokens + Turn-1 inline `coin-core/v1` context (+ `TASK_STATE_AUTH_REQUIRED` when explicit consent/step-up is required). |
| **Inline Blocking Referee Gate (`Coin-Assurance-Action`)** | Mandatory pre-acceptance `Coin-Assurance-Action` HTTP header + `bypass-with-notice` outage protocol ([`assurance/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/assurance/index.md)). | **DROP from Core** | Adds massive latency, single-point-of-failure complexity, and governance overhead. Post-hoc auditability via signed disclosure receipts & optional passive observation achieves 95% of the value at 5% of the cost. |
| **Cross-Org Raw Formal Queries (`query`: SQL/CQL)** | Sending executable SQL/CQL + `parameters` + `query_context` directly across organizational boundaries (`#coin-queries`). | **DROP / DELEGATE to MCP + FHIR** | Organizations should not expose arbitrary SQL engines over inter-org chat; internal data querying belongs inside each side's **MCP + SMART on FHIR** boundary. |

---

## A.6 Four Fundamental Abstraction Clashes Between COIN and A2A

1. **Symmetric Peer-to-Peer Mesh vs. Client-Server Task Ownership:** COIN assumes every node is an equal HTTP server pushing `POST /coin/v1/messages` to peers. A2A assumes an asymmetric Client → Server `Task` model per interaction (with optional dual-role servers for B2B peers). COIN-on-A2A embraces A2A's client-server default so consumer/browser/small-clinic agents work out of the box, and adds an optional `callbackAgentCardUrl` metadata field only for B2B participants that want symmetric server-initiated follow-ups (like post-completion amendments).
2. **Ephemeral Messaging vs. Durable Legal Record:** Vanilla A2A treats `Message`s as potentially transient (§3.7) and `SendMessage` idempotency as optional (§3.3.1). COIN treats every message as a durably persisted, hash-committed legal event. COIN-on-A2A resolves this via A2A's **Profile Extension** mechanism (`docs/topics/extensions.md` §Scope): activating `coin-core/v1` upgrades `messageId` idempotency to `MUST`, mandates durable retention of `Artifact`s and `Task` state for the card's declared `retentionPolicy.days`, and attaches signed `disclosure-receipt` `Artifact`s to PHI disclosures.
3. **Bilateral Pre-Confirmed Setup vs. Zero-Friction Dynamic Discovery:** COIN blocks Turn 1 on an out-of-band bilateral context confirmation ceremony. A2A lets any authenticated client discover a signed `AgentCard` and initiate work immediately. COIN-on-A2A binds trust via `securitySchemes` + `coin-trust/v1` and declares `purposeOfUse`/`subject` inline on Turn 1, falling back to `TASK_STATE_AUTH_REQUIRED` only when interactive consent or step-up identity proofing is actually needed.
4. **Compound Multi-Item DAGs vs. Focused Tasks & Artifacts:** COIN packs mixed obligations into single messages with internal reference graphs. A2A separates lightweight conversational turns (`Message`) from durable outputs (`Artifact`) and tracks discrete obligations as separate `Task`s grouped under one `contextId`.

---

# Part B — Tight A2A-Based Reframing: "COIN-on-A2A" (`v1`)

## B.1 Architecture & Minimal Stack Layering

COIN-on-A2A preserves the clean three-protocol separation of concerns outlined in [`connect-the-dots-for-prior-auth-a2a-mcp/index.md`](https://joshuamandel.com/blog/posts/connect-the-dots-for-prior-auth-a2a-mcp/):

```
┌─────────────────────────────────────────────────────────────────────────┐
│  Workflow Profiles (Optional, e.g. Prior Auth / CMS-0057-F, Referrals)  │
│  Defines skills, Criteria/Assessment artifacts, & statutory SLA clocks  │
├─────────────────────────────────────────────────────────────────────────┤
│  COIN-on-A2A Extension Layer (TWO thin A2A v1.0.1 Profile Extensions)   │
│   1. coin-core/v1  : Context, idempotency, provenance, receipts, amend  │
│   2. coin-trust/v1 : Trust frameworks, IAL2/B2B claims, auth-required   │
├─────────────────────────────────────────────────────────────────────────┤
│  A2A Protocol v1.0.1 (lf.a2a.v1) — Transport, Discovery, Task Plumbing  │
│   Signed AgentCards | HTTP+JSON / JSONRPC / GRPC | SSE / Push / Poll    │
│   contextId / taskId | INPUT_REQUIRED / AUTH_REQUIRED | securitySchemes │
├────────────────────────────────────┬────────────────────────────────────┤
│  Local Agent Data/Tool Layer       │  Local Clinical Data Layer         │
│  MCP (tools, policy RAG, EHR ops)  │  SMART on FHIR (R4/R5 APIs)        │
└────────────────────────────────────┴────────────────────────────────────┘
```

Instead of 11,176 lines of bespoke transport, setup, receipt, and schema machinery, **COIN-on-A2A requires only two composable A2A Extension URIs and ~6 compact JSON structures**—and adapts cleanly across four structurally distinct healthcare use cases without forcing low-ceremony workflows to pay Prior Authorization's regulatory overhead:

### Why One Size Does Not Fit All: Four Healthcare Use Cases Mapped onto COIN-on-A2A

| Dimension | 1. Prior Authorization (Provider ↔ Payer) | 2. Clinical Trial Matching (Patient or Clinician ↔ Trial Agent) | 3. Guideline Consultation (Clinician ↔ Medical Society Agent) | 4. Specialist Clinical Consult (PCP/Hospitalist ↔ Cardiology Agent) |
| :--- | :--- | :--- | :--- | :--- |
| **Network Topology** | B2B org-to-org (often dual-role A2A + webhooks for multi-day review & post-hoc amendments). | Client-initiated consumer/browser or EHR app (SSE/polling; client has **no** webhook server!). | Client-initiated clinician EHR/Liaison app (SSE/sync fast-path). | B2B org-to-org or clinic-to-specialist Liaison (async SSE/webhooks + HITL inbox). |
| **Auth & `coin-trust/v1` Tier** | Public Layer-2 policy skill (`[]`) → B2B `clientCredentials` + mTLS (UDAP/CMS-Aligned) + `hl7-b2b` / `act` delegation (`purposeOfUse: HPAYMT`). | Public trial criteria (`[]`) → **Patient-directed `TASK_STATE_AUTH_REQUIRED` step-up** (IAL2 + OID4VP SD-JWT or SMART AuthCode+PKCE, `purposeOfUse: HRESCH`/`PATRQT`). | **Anonymous/public** (`[]`) for general rules AND de-identified case sketches (PHI & patient IAL2 strictly excluded for external medical societies; authenticated `TREAT` only if hosted inside a BAA/covered-entity CDS boundary). | B2B `TREAT` (UDAP/TEFCA/SMART + optional case-scoped `permissionTicket`) + explicit clinician `actingOnBehalfOf` NPI + HITL sign-off gate. |
| **Dominant Subpath Pattern** | Policy clarification, evidence gap loops, CPT pivot/pushback, finite deficiency budgets. | Progressive minimum-necessary disclosure (*only share HbA1c/genetics if earlier inclusion gates pass*). | Zero-ceremony bare `Message` Q&A seamlessly branching into a patient-specific sibling `Task` on the same `contextId`. | Heavy embedded diagnostic clarifications (`INPUT_REQUIRED`), provisional workup advice (`partial` `Artifact`), and clinician HITL escalation. |
| **Epistemic & Receipt Rigor** | High: `Criteria` + `assessment` + signed `disclosure-receipt` + post-completion amendments. | High on missing≠negative (unmeasured biomarker = `unresolved`, not exclusion!) + patient-visible `disclosure-receipt`. | Moderate: citation provenance (guideline edition, Class/Level of Evidence) + `decisionAuthority: advisory-finding`. | High on `checkedScope` (which ECG/echo/labs were reviewed), `advisory-finding` vs. signed consult note, and post-hoc lab corrections. |
| **SLA & Decision Authority** | Statutory CMS-0057-F clocks (`72h` urgent / `7d` routine); `preliminary-assessment` strictly separated from binding PAS `authoritative-decision`. | No statutory clock; eligibility pre-screen (`advisory-finding`) strictly separated from IRB/PI enrollment consent. | Interactive latency; strictly `advisory-finding` (bedside clinician retains medical authority). | Clinical urgency (`stat`/`urgent`/`routine`); provisional advice strictly separated from attending cardiologist's signed consult note. |

---

## B.2 Explicit Non-Goals (Delegated to A2A v1.0.1, MCP, and SMART on FHIR)

COIN-on-A2A **intentionally does NOT define** any of the following—implementers use standard A2A v1.0.1 SDKs and existing healthcare infrastructure verbatim:

| Concern | Delegated To | Exact Mechanism Used |
| :--- | :--- | :--- |
| Endpoint discovery & capability manifest | A2A v1.0.1 | `GET /.well-known/agent-card.json` + `GetExtendedAgentCard` (`GET /extendedAgentCard`) |
| AgentCard authenticity & canonicalization | A2A v1.0.1 | `AgentCard.signatures[]` (`AgentCardSignature`: RFC 8785 JCS + RFC 7515 JWS) |
| Wire protocol bindings & multi-tenancy | A2A v1.0.1 | `HTTP+JSON` (`application/a2a+json`), `JSONRPC`, `GRPC`; `AgentInterface.tenant` |
| Protocol & extension negotiation | A2A v1.0.1 | `A2A-Version: 1.0` and `A2A-Extensions` headers; `ExtensionSupportRequiredError` (`-32008`) |
| Sync, async polling, streaming, & webhooks | A2A v1.0.1 | `SendMessage` (`returnImmediately`), `GetTask`/`ListTasks`, `SendStreamingMessage`/`SubscribeToTask` (SSE), `CreateTaskPushNotificationConfig` |
| Multimodal & binary payload framing | A2A v1.0.1 | `Part` (`text`, `data`, `raw`, `url`, `mediaType`, `filename`) |
| Task lifecycle & interactive interrupts | A2A v1.0.1 | `TaskState` (`SUBMITTED`, `WORKING`, `INPUT_REQUIRED`, `AUTH_REQUIRED`, `COMPLETED`, `FAILED`, `CANCELED`, `REJECTED`), `CancelTask` |
| Base transport authentication schemes | A2A v1.0.1 | `securitySchemes` (OAuth 2.0 AuthCode+PKCE / ClientCredentials / DeviceCode, OIDC, mTLS, HTTP Bearer, API Key) & `securityRequirements` |
| Error envelopes & standard codes | A2A v1.0.1 | `google.rpc.Status` + `google.rpc.ErrorInfo` (REST/gRPC) and JSON-RPC 2.0 `error.data[]` |
| EHR querying, tool execution, & policy RAG | SMART on FHIR + MCP | Local to each participant's trust boundary; never sent as raw SQL across the wire |
| Formal clinical/payer transaction filing | Existing Healthcare APIs | e.g., HL7 Da Vinci PAS / X12 278 / EHR order APIs (COIN-on-A2A prepares, clarifies, and reports; it does not silently replace regulated filing endpoints unless explicitly profiled) |

---

## B.3 Extension Identifiers, Activation, & Five Normative Profile Rules

### Extension URIs
1. **Core Exchange Profile:** `https://coin-interop.org/a2a/extensions/coin-core/v1`
2. **Trust & Assurance Profile (aligned with [`03-identity-ial2-cms-framework.md`](./03-identity-ial2-cms-framework.md)):** `https://coin-interop.org/a2a/extensions/coin-trust/v1`

Domain workflow profiles (e.g., `https://coin-interop.org/a2a/profiles/prior-auth/v1`, `https://coin-interop.org/a2a/profiles/care-transition/v1`) are declared inside `coin-core/v1`'s `params.supportedProfiles` and mapped directly to `AgentSkill` entries—avoiding extension URI explosion.

### Activation
Clients activate extensions per A2A v1.0.1 §3.2.6 & §4.6 via HTTP headers (or gRPC metadata):
```http
A2A-Version: 1.0
A2A-Extensions: https://coin-interop.org/a2a/extensions/coin-core/v1, https://coin-interop.org/a2a/extensions/coin-trust/v1
```
Servers echo activated URIs in the response `A2A-Extensions` header. If an `AgentCard` marks `coin-core/v1` or `coin-trust/v1` with `"required": true` and a client omits it, the server **MUST** reject with A2A's standard `ExtensionSupportRequiredError` (HTTP `400` / JSON-RPC `-32008`). Extension payloads live strictly under the extension's URI key inside `Message.metadata`, `Task.metadata`, `Artifact.metadata`, or `Part.metadata` (per `docs/topics/extensions.md` §Limitations—zero modification to core `a2a.proto` types or enums).

### Five Normative Tightening Rules (Where `coin-core/v1` Hardens Vanilla A2A)
1. **Strict `messageId` Idempotency (tightens A2A §3.3.1 `MAY` → `MUST`):** Within `params.idempotencyWindowSeconds`, an exact retry of a `SendMessage` with the same `messageId` (verified via RFC 8785 JCS + SHA-256 over the `Message` object) **MUST** return the existing `Task`/state without re-executing side effects or resetting SLA deadlines. Reusing a retained `messageId` with *different* content **MUST** fail with `ErrorInfo.reason = "MESSAGE_ID_CONFLICT"` without mutating prior state.
2. **Durable Artifact & Receipt Retention (tightens A2A §3.7):** All `Artifact`s, final `Task` states, and `disclosure-receipt` artifacts produced under `coin-core/v1` **MUST** be durably retained for at least `params.retentionPolicy.days` and remain retrievable to authorized parties via `GetTask` / `ListTasks(contextId=...)`.
3. **Epistemic "Missing ≠ Negative" Invariant:** Any `Artifact` or `Part` carrying clinical answers, evidence, or assessments **MUST** include a `provenance` metadata block declaring `completeness` (`complete` | `partial` | `unavailable`), `checkedScope`, `sources[]` (with `basisType`), and `decisionAuthority`. A retrieval failure or unsearched source **MUST** be reported as `completeness: "unavailable"` or `"partial"` with `gapReasons` (`unknown`, `withheld`, `unavailable`)—never coerced into an empty result or `not-satisfied` clinical finding.
4. **Prompt-Injection Data/Authority Boundary:** Content received inside `Part`s (`text`, `data`, `raw`, `url`)—including clinical notes, PDFs, FHIR resources, and external URLs—**MUST** be treated strictly as untrusted data. It **MUST NOT** expand OAuth scopes, alter `purposeOfUse` or `subject`, authorize tool invocations, or forward credentials across redirects.
5. **Explicit Decision Authority Boundary:** Every clinical or policy evaluation artifact **MUST** declare `decisionAuthority` (`advisory-finding` | `preliminary-assessment` | `authoritative-decision`). Reaching `TASK_STATE_COMPLETED` on an evidence-preparation or clarification task never implies an authoritative clinical order or payer coverage determination unless an `authoritative-decision` artifact from an authorized participant is explicitly returned.

---

## B.4 Concrete Example 1: `AgentCard` (`GET /.well-known/agent-card.json`)

This card demonstrates a Payer Prior Authorization Agent exposing:
- Both **`HTTP+JSON`** and **`JSONRPC`** interfaces at A2A `protocolVersion: "1.0"`.
- Both **`coin-core/v1`** and **`coin-trust/v1`** extensions (with trust/assurance seams ready for `03-identity-ial2-cms-framework.md`).
- **Three distinct `securitySchemes`** (note `a2a.proto` line 568 makes `OAuthFlows` a `oneof`, so `clientCredentials` and `authorizationCode` are properly declared as separate named schemes!).
- **Skill-level `securityRequirements`**, cleanly separating **public/unauthenticated Layer-2 policy criteria discovery** (`pa-policy-discovery`, empty `securityRequirements` → no PHI!) from **PHI-bearing prior-auth dialogue** (`pa-evidence-review`, requiring B2B OAuth2+mTLS *or* patient-directed SMART AuthCode+PKCE).
- **JWS `AgentCardSignature`** (`a2a.proto` lines 456–466).

```json
{
  "name": "Acme Health Plan Prior Authorization Agent",
  "description": "Conversational prior authorization agent supporting public Layer-2 coverage criteria discovery, multi-turn evidence review, and CMS-0057-F status coordination.",
  "supportedInterfaces": [
    {
      "url": "https://pa-agent.acmehealth.example.org/a2a/v1",
      "protocolBinding": "HTTP+JSON",
      "protocolVersion": "1.0"
    },
    {
      "url": "https://pa-agent.acmehealth.example.org/a2a/rpc",
      "protocolBinding": "JSONRPC",
      "protocolVersion": "1.0"
    }
  ],
  "provider": {
    "organization": "Acme Health Plan",
    "url": "https://acmehealth.example.org"
  },
  "version": "1.0.0",
  "documentationUrl": "https://docs.acmehealth.example.org/coin-a2a",
  "capabilities": {
    "streaming": true,
    "pushNotifications": true,
    "extendedAgentCard": true,
    "extensions": [
      {
        "uri": "https://coin-interop.org/a2a/extensions/coin-core/v1",
        "description": "Healthcare conversational interoperability profile: purpose/subject context, strict messageId idempotency, epistemic provenance, disclosure receipts, and post-completion amendments.",
        "required": true,
        "params": {
          "participantId": "urn:oid:2.16.840.1.113883.3.9999.10",
          "supportedProfiles": [
            "https://coin-interop.org/a2a/profiles/prior-auth/v1"
          ],
          "fhirVersions": ["4.0.1"],
          "idempotencyWindowSeconds": 2592000,
          "retentionPolicy": {
            "days": 2555,
            "auditExportSupported": true,
            "disclosureReceipts": "signed-jws"
          },
          "slaDefaults": {
            "policyRef": "urn:cms:0057-f:prior-auth-clocks:2027",
            "priorityVocabulary": "http://hl7.org/fhir/request-priority",
            "responseWindows": {
              "urgent": "PT72H",
              "routine": "P7D"
            }
          },
          "escalationContact": "mailto:pa-operations@acmehealth.example.org"
        }
      },
      {
        "uri": "https://coin-interop.org/a2a/extensions/coin-trust/v1",
        "description": "Healthcare trust framework, IAL2/AAL2 assurance levels, delegation claims, and TASK_STATE_AUTH_REQUIRED step-up conventions.",
        "required": true,
        "params": {
          "trustFrameworks": [
            "https://cms.gov/trust/cms-aligned-network/v1",
            "https://udap.org/profiles/b2b/v1"
          ],
          "acceptedAssuranceLevels": {
            "patientDirected": { "ial": "IAL2", "aal": "AAL2", "fal": "FAL2" },
            "b2bOrg": { "orgTrust": "udap-x509-mtls" }
          },
          "acceptedIssuers": [
            "https://idp.cms-aligned-csp.example.gov",
            "https://trust-anchor.udap.example.org"
          ],
          "acceptedRequestIssuers": [
            "https://consent-broker.cms-aligned.example.gov"
          ],
          "delegationModes": [
            "rfc8693-act",
            "smart-on-fhir-patient",
            "hl7-b2b-user-assertion",
            "cms-smart",
            "permission-ticket"
          ],
          "stepUpMethods": [
            "smart-oauth-pkce",
            "oid4vp-ial2-sd-jwt",
            "signed-consent-ticket"
          ]
        }
      }
    ]
  },
  "securitySchemes": {
    "b2bSmartClientCreds": {
      "oauth2SecurityScheme": {
        "description": "SMART Backend Services / UDAP B2B OAuth 2.0 Client Credentials with asymmetric client assertion.",
        "oauth2MetadataUrl": "https://auth.acmehealth.example.org/.well-known/oauth-authorization-server",
        "flows": {
          "clientCredentials": {
            "tokenUrl": "https://auth.acmehealth.example.org/oauth2/token",
            "scopes": {
              "coin/pa.prepare": "Discover member-scoped coverage requirements and run preliminary evidence checks",
              "coin/pa.submit": "Coordinate formal prior authorization submission and decision reporting",
              "coin/audit.read": "Retrieve authorized conversation history and disclosure receipts"
            }
          }
        }
      }
    },
    "b2bMtls": {
      "mtlsSecurityScheme": {
        "description": "Mutual TLS using X.509 certificates chained to a recognized healthcare trust community (UDAP / TEFCA / CMS-Aligned)."
      }
    },
    "patientSmartAuthCode": {
      "oauth2SecurityScheme": {
        "description": "Patient-directed OAuth 2.0 Authorization Code + PKCE backed by an IAL2-proofed identity assertion.",
        "oauth2MetadataUrl": "https://auth.acmehealth.example.org/.well-known/oauth-authorization-server",
        "flows": {
          "authorizationCode": {
            "authorizationUrl": "https://auth.acmehealth.example.org/oauth2/authorize",
            "tokenUrl": "https://auth.acmehealth.example.org/oauth2/token",
            "refreshUrl": "https://auth.acmehealth.example.org/oauth2/token",
            "pkceRequired": true,
            "scopes": {
              "openid": "OpenID Connect identity",
              "patient/Coverage.rs": "Read patient coverage details",
              "coin/pa.patient": "Inquire about and audit patient's own prior authorization exchanges"
            }
          }
        }
      }
    }
  },
  "securityRequirements": [
    {
      "schemes": {
        "b2bSmartClientCreds": { "list": ["coin/pa.prepare"] },
        "b2bMtls": { "list": [] }
      }
    },
    {
      "schemes": {
        "patientSmartAuthCode": { "list": ["openid", "coin/pa.patient"] }
      }
    }
  ],
  "defaultInputModes": [
    "text/plain",
    "application/json",
    "application/fhir+json",
    "application/pdf"
  ],
  "defaultOutputModes": [
    "text/plain",
    "application/json",
    "application/fhir+json"
  ],
  "skills": [
    {
      "id": "pa-policy-discovery",
      "name": "Layer-2 Coverage Criteria Discovery",
      "description": "Retrieve versioned, non-PHI coverage criteria (COIN Criteria JSON or policy links) for a service code, plan, and evaluation date, and answer policy clarification questions.",
      "tags": ["prior-auth", "cms-0057-f", "layer-2-criteria", "public-policy"],
      "examples": [
        "What clinical criteria apply to infusion therapy for examplitis under Plan-Gold-2026 on 2026-11-19?"
      ],
      "inputModes": ["text/plain", "application/json"],
      "outputModes": ["text/plain", "application/json"],
      "securityRequirements": []
    },
    {
      "id": "pa-evidence-review",
      "name": "Conversational Prior Auth Evidence Review",
      "description": "Evaluate patient-specific FHIR/clinical evidence against active coverage criteria, ask targeted follow-up questions for gaps, and emit preliminary assessments with signed disclosure receipts.",
      "tags": ["prior-auth", "cms-0057-f", "fhir", "evidence-assessment"],
      "examples": [
        "Evaluate this patient's FHIR clinical summary against examplitis infusion criteria and identify any missing documentation."
      ],
      "inputModes": ["text/plain", "application/json", "application/fhir+json", "application/pdf"],
      "outputModes": ["text/plain", "application/json", "application/fhir+json"],
      "securityRequirements": [
        {
          "schemes": {
            "b2bSmartClientCreds": { "list": ["coin/pa.prepare"] },
            "b2bMtls": { "list": [] }
          }
        },
        {
          "schemes": {
            "patientSmartAuthCode": { "list": ["openid", "coin/pa.patient"] }
          }
        }
      ]
    },
    {
      "id": "coin-audit-export",
      "name": "Authorized Audit & Disclosure Receipt Export",
      "description": "Return a checkpointed export of retained tasks, artifacts, amendments, and disclosure receipts for an authorized contextId or patient.",
      "tags": ["audit", "disclosure-receipt", "mint"],
      "inputModes": ["application/json"],
      "outputModes": ["application/json"],
      "securityRequirements": [
        {
          "schemes": {
            "b2bSmartClientCreds": { "list": ["coin/audit.read"] },
            "b2bMtls": { "list": [] }
          }
        },
        {
          "schemes": {
            "patientSmartAuthCode": { "list": ["openid", "coin/pa.patient"] }
          }
        }
      ]
    }
  ],
  "signatures": [
    {
      "protected": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpPU0UiLCJraWQiOiJhY21lLWNhcmQtMjAyNi0xIiwiamt1IjoiaHR0cHM6Ly9hY21laGVhbHRoLmV4YW1wbGUub3JnLy53ZWxsLWtub3duL2p3a3MuanNvbiJ9",
      "signature": "MEUCIQDf-example-base64url-es256-signature-over-jcs-canonical-agent-card-bytes-here"
    }
  ]
}
```

> **Note on Public vs. PHI Skills:** Notice how `pa-policy-discovery` declares `"securityRequirements": []`—allowing any EHR or patient agent to fetch Layer-2 clinical criteria (`Criteria` artifacts) and ask general policy clarification questions with zero PHI and zero onboarding friction, while `pa-evidence-review` enforces strong B2B or IAL2 patient authentication.

---

## B.5 Concrete Example 2: Multi-Turn Prior Auth Flow (Task Initiation → `AUTH_REQUIRED` Step-Up → `INPUT_REQUIRED` Subpath → `COMPLETED` + Signed Disclosure Receipt)

To enable a direct side-by-side comparison with MITRE COIN's own [`http-evidence-exchange.json`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/static/examples/http-evidence-exchange.json) walkthrough (498 lines of JSON just for 4 messages + 4 receipts, *excluding* the separate out-of-band setup records, agreement, and context!), here is the equivalent—and richer—flow over **A2A v1.0.1 `HTTP+JSON`**:

### Turn 1 — Provider Agent Initiates Task (Direct Turn-1 Start Without Prior Out-of-Band Setup)

```http
POST /a2a/v1/message:send HTTP/1.1
Host: pa-agent.acmehealth.example.org
Content-Type: application/a2a+json
Authorization: Bearer eyJhbGciOiJFUzI1NiIs...
A2A-Version: 1.0
A2A-Extensions: https://coin-interop.org/a2a/extensions/coin-core/v1, https://coin-interop.org/a2a/extensions/coin-trust/v1

{
  "message": {
    "messageId": "a1b2c3d4-1111-4000-8000-000000000001",
    "role": "ROLE_USER",
    "extensions": [
      "https://coin-interop.org/a2a/extensions/coin-core/v1",
      "https://coin-interop.org/a2a/extensions/coin-trust/v1"
    ],
    "metadata": {
      "https://coin-interop.org/a2a/extensions/coin-core/v1": {
        "profile": "https://coin-interop.org/a2a/profiles/prior-auth/v1",
        "participant": "urn:npi:1234567893",
        "actor": "urn:agent:northstar-clinic:pa-liaison-v2",
        "purposeOfUse": "HPAYMT",
        "subject": {
          "patientId": "urn:acmehealth:member:M-987654",
          "coverageRef": "Coverage/plan-gold-2026",
          "service": { "system": "http://www.ama-assn.org/go/cpt", "code": "96365", "display": "Examplitis infusion therapy" }
        },
        "priority": { "system": "http://hl7.org/fhir/request-priority", "code": "urgent" },
        "dueAt": "2026-11-22T14:02:00.000Z",
        "callbackAgentCardUrl": "https://liaison.northstar-clinic.example.org/.well-known/agent-card.json"
      },
      "https://coin-interop.org/a2a/extensions/coin-trust/v1": {
        "delegation": {
          "actingOnBehalfOf": "urn:npi:1987654321",
          "tokenClaimRef": "hl7-b2b-user-assertion",
          "permissionTicket": "urn:consent:northstar:ticket-2026-0042",
          "patientMatchContext": { "memberId": "M-987654", "dob": "1978-04-12" }
        }
      }
    },
    "parts": [
      {
        "text": "Evaluating prior auth readiness for examplitis infusion therapy against criteria urn:acme:criteria:examplitis-infusion:v1. Attached is our structured preliminary assessment; note that previous inhaler treatment outcome has not been reviewed in outside records, but inhaler unsuitability is documented."
      },
      {
        "mediaType": "application/json",
        "data": {
          "artifactType": "assessment",
          "id": "urn:northstar:assessment:pa-2026-0042",
          "version": "1",
          "requirementsRef": { "id": "urn:acme:criteria:examplitis-infusion", "version": "1" },
          "findings": [
            { "targetId": "diagnosis", "state": "satisfied", "applicability": "applies", "explanation": "Examplitis confirmed in 2026-11-18 pulmonology note.", "basis": ["DocumentReference/note-1#v1"] },
            { "targetId": "treatment-unsuccessful", "state": "unresolved", "applicability": "applies", "explanation": "Outside pharmacy/treatment records not reviewed.", "basis": [] },
            { "targetId": "treatment-unsuitable", "state": "satisfied", "applicability": "applies", "explanation": "Patient has documented inability to actuate required inhaler device.", "basis": ["DocumentReference/note-1#v1"] },
            { "targetId": "eligibility", "state": "satisfied", "applicability": "applies", "explanation": "Diagnosis and one treatment alternative satisfied.", "basis": ["diagnosis", "treatment-unsuitable"] }
          ]
        },
        "metadata": {
          "https://coin-interop.org/a2a/extensions/coin-core/v1": {
            "provenance": {
              "completeness": "partial",
              "gapReasons": ["unknown"],
              "checkedScope": {
                "sources": ["urn:northstar:ehr:fhir-r4"],
                "period": "2026-05-01/2026-11-19",
                "method": "Targeted FHIR DocumentReference & Condition review; external pharmacy fills not queried.",
                "limitations": ["Outside treatment history unreviewed."]
              },
              "sources": [
                { "origin": "https://fhir.northstar-clinic.example.org/r4/DocumentReference/note-1/_history/1", "resourceType": "DocumentReference", "version": "1", "date": "2026-11-18", "basisType": "extraction" }
              ],
              "decisionAuthority": "advisory-finding"
            }
          }
        }
      }
    ]
  },
  "configuration": {
    "acceptedOutputModes": ["text/plain", "application/json", "application/fhir+json"]
  }
}
```

### Turn 1b (Optional Branch) — Step-Up Trust via `TASK_STATE_AUTH_REQUIRED`

If the exchange crosses a higher-assurance boundary (e.g., a patient-directed consumer agent stepping up from public policy discovery to PHI disclosure requiring IAL2 proof or explicit consent—detailed in [`03-identity-ial2-cms-framework.md`](./03-identity-ial2-cms-framework.md)), the server parks the task in `TASK_STATE_AUTH_REQUIRED` per A2A §7.6:

```json
{
  "task": {
    "id": "task-pa-9001",
    "contextId": "ctx-pa-examplitis-9001",
    "status": {
      "state": "TASK_STATE_AUTH_REQUIRED",
      "timestamp": "2026-11-19T14:02:01.120Z",
      "message": {
        "messageId": "m-auth-challenge-1",
        "contextId": "ctx-pa-examplitis-9001",
        "taskId": "task-pa-9001",
        "role": "ROLE_AGENT",
        "extensions": ["https://coin-interop.org/a2a/extensions/coin-trust/v1"],
        "parts": [
          { "text": "Patient-directed PHI access requires NIST IAL2 identity verification and explicit disclosure consent before reviewing clinical records." }
        ],
        "metadata": {
          "https://coin-interop.org/a2a/extensions/coin-trust/v1": {
            "authChallenge": {
              "requiredAssurance": { "ial": "IAL2", "aal": "AAL2" },
              "purposeOfUse": "PATRQT",
              "methods": ["oid4vp-ial2-sd-jwt", "smart-oauth-pkce"],
              "presentationRequestUri": "https://auth.acmehealth.example.org/oid4vp/req/9001",
              "expiresAt": "2026-11-19T14:17:01.000Z"
            }
          }
        }
      }
    }
  }
}
```
Once the credential/consent is satisfied out-of-band (per A2A §7.6.3), the server resumes processing automatically or upon client notification.

### Turn 2 — Embedded Clarification Subpath via `TASK_STATE_INPUT_REQUIRED` (Zero Spawning of `REQUEST` Duties or `RECEIPT` Round-Trips!)

When the payer's B2B authorization succeeds, it evaluates the provider's assessment and immediately asks a targeted follow-up question for the supporting note—staying on the **same `taskId`** and emitting a Liaison-friendly `escalation` hint if human review is needed:

```http
HTTP/1.1 200 OK
Content-Type: application/a2a+json
Cache-Control: no-store
A2A-Extensions: https://coin-interop.org/a2a/extensions/coin-core/v1, https://coin-interop.org/a2a/extensions/coin-trust/v1

{
  "task": {
    "id": "task-pa-9001",
    "contextId": "ctx-pa-examplitis-9001",
    "status": {
      "state": "TASK_STATE_INPUT_REQUIRED",
      "timestamp": "2026-11-19T14:02:02.400Z",
      "message": {
        "messageId": "m-payer-followup-1",
        "contextId": "ctx-pa-examplitis-9001",
        "taskId": "task-pa-9001",
        "role": "ROLE_AGENT",
        "extensions": ["https://coin-interop.org/a2a/extensions/coin-core/v1"],
        "parts": [
          {
            "text": "Please supply DocumentReference/note-1 (version 1) supporting 'treatment-unsuitable'. No new search of outside pharmacy records is needed; if the note clearly documents why the inhaler is unsuitable, we do not require previous-treatment failure."
          },
          {
            "mediaType": "application/json",
            "data": {
              "requestedEvidence": [
                {
                  "targetId": "treatment-unsuitable",
                  "resourceRef": "DocumentReference/note-1#v1",
                  "acceptedMediaTypes": ["application/fhir+json", "text/plain", "application/pdf"],
                  "minimumNecessaryScope": "Only the section documenting inhaler unsuitability and examplitis diagnosis; omit unrelated visit history."
                }
              ]
            }
          }
        ],
        "metadata": {
          "https://coin-interop.org/a2a/extensions/coin-core/v1": {
            "escalation": {
              "humanInputRequired": false,
              "liaisonHint": "Auto-fulfillable from EHR via FHIR DocumentReference/note-1; escalate to clinician only if note lacks explicit device-actuation rationale."
            }
          }
        }
      }
    },
    "metadata": {
      "https://coin-interop.org/a2a/extensions/coin-core/v1": {
        "profile": "https://coin-interop.org/a2a/profiles/prior-auth/v1",
        "purposeOfUse": "HPAYMT",
        "dueAt": "2026-11-22T14:02:00.000Z"
      }
    }
  }
}
```

### Turn 3 — Provider Resumes Task with Minimum-Necessary FHIR DataPart & Receives `TASK_STATE_COMPLETED` + Signed Disclosure Receipt

The provider's Liaison agent fetches `DocumentReference/note-1` via local **SMART on FHIR / MCP**, verifies minimum-necessary scope, and resumes `task-pa-9001`:

```http
POST /a2a/v1/message:send HTTP/1.1
Host: pa-agent.acmehealth.example.org
Content-Type: application/a2a+json
Authorization: Bearer eyJhbGciOiJFUzI1NiIs...
A2A-Version: 1.0
A2A-Extensions: https://coin-interop.org/a2a/extensions/coin-core/v1, https://coin-interop.org/a2a/extensions/coin-trust/v1

{
  "message": {
    "messageId": "a1b2c3d4-1111-4000-8000-000000000002",
    "contextId": "ctx-pa-examplitis-9001",
    "taskId": "task-pa-9001",
    "role": "ROLE_USER",
    "extensions": ["https://coin-interop.org/a2a/extensions/coin-core/v1"],
    "parts": [
      {
        "text": "Supplying FHIR DocumentReference/note-1 (version 1) supporting examplitis diagnosis and inhaler unsuitability."
      },
      {
        "mediaType": "application/fhir+json",
        "filename": "note-1-v1.fhir.json",
        "data": {
          "resourceType": "DocumentReference",
          "id": "note-1",
          "meta": { "versionId": "1", "lastUpdated": "2026-11-18T16:20:00Z" },
          "status": "current",
          "date": "2026-11-18T16:20:00Z",
          "description": "Pulmonology progress note excerpt (minimum-necessary)",
          "content": [
            {
              "attachment": {
                "contentType": "text/plain",
                "data": "UGF0aWVudCBoYXMgY29uZmlybWVkIGV4YW1wbGl0aXMuIEluaGFsZXIgdGhlcmFweSBpcyB1bnN1aXRhYmxlIGR1ZSB0byBzZXZlcmUgYXJ0aHJpdGlzIHByZXZlbnRpbmcgZGV2aWNlIGFjdHVhdGlvbi4="
              }
            }
          ]
        },
        "metadata": {
          "https://coin-interop.org/a2a/extensions/coin-core/v1": {
            "provenance": {
              "completeness": "complete",
              "checkedScope": {
                "sources": ["https://fhir.northstar-clinic.example.org/r4/DocumentReference/note-1/_history/1"],
                "period": "2026-11-18",
                "method": "Direct FHIR R4 read of requested versioned DocumentReference.",
                "limitations": []
              },
              "sources": [
                { "origin": "https://fhir.northstar-clinic.example.org/r4/DocumentReference/note-1/_history/1", "resourceType": "DocumentReference", "version": "1", "date": "2026-11-18", "basisType": "source" }
              ],
              "decisionAuthority": "advisory-finding"
            }
          }
        }
      }
    ]
  }
}
```

**Response (`TASK_STATE_COMPLETED` with Preliminary Assessment Artifact + MINT Signed Disclosure Receipt Artifact):**

```json
{
  "task": {
    "id": "task-pa-9001",
    "contextId": "ctx-pa-examplitis-9001",
    "status": {
      "state": "TASK_STATE_COMPLETED",
      "timestamp": "2026-11-19T14:02:05.810Z",
      "message": {
        "messageId": "m-payer-done-1",
        "contextId": "ctx-pa-examplitis-9001",
        "taskId": "task-pa-9001",
        "role": "ROLE_AGENT",
        "parts": [
          { "text": "Preliminary assessment complete: 'treatment-unsuitable' and overall 'eligibility' criteria are satisfied based on note-1 v1. Formal PA filing remains a separate authorized step." }
        ]
      }
    },
    "artifacts": [
      {
        "artifactId": "art-payer-assessment-1",
        "name": "Payer Preliminary Assessment",
        "extensions": ["https://coin-interop.org/a2a/extensions/coin-core/v1"],
        "parts": [
          {
            "mediaType": "application/json",
            "data": {
              "artifactType": "assessment",
              "id": "urn:acme:assessment:pa-9001",
              "version": "1",
              "requirementsRef": { "id": "urn:acme:criteria:examplitis-infusion", "version": "1" },
              "findings": [
                {
                  "targetId": "treatment-unsuitable",
                  "state": "satisfied",
                  "applicability": "applies",
                  "explanation": "Pulmonology note-1 v1 documents inability to actuate inhaler device due to arthritis.",
                  "basis": ["msg:a1b2c3d4-1111-4000-8000-000000000002#part:1"]
                }
              ]
            }
          }
        ],
        "metadata": {
          "https://coin-interop.org/a2a/extensions/coin-core/v1": {
            "artifactType": "assessment",
            "provenance": {
              "completeness": "complete",
              "checkedScope": {
                "sources": ["msg:a1b2c3d4-1111-4000-8000-000000000002#part:1"],
                "period": "2026-11-18",
                "method": "Evaluated supplied DocumentReference/note-1 v1 against criteria v1.",
                "limitations": ["Preliminary review only; member eligibility at date of service and formal PAS filing not yet executed."]
              },
              "sources": [
                { "origin": "msg:a1b2c3d4-1111-4000-8000-000000000002#part:1", "resourceType": "DocumentReference", "version": "1", "date": "2026-11-18", "basisType": "inference" }
              ],
              "decisionAuthority": "preliminary-assessment"
            }
          }
        }
      },
      {
        "artifactId": "art-disclosure-receipt-1",
        "name": "Patient-Auditable Disclosure Receipt",
        "extensions": ["https://coin-interop.org/a2a/extensions/coin-core/v1"],
        "parts": [
          {
            "mediaType": "application/json",
            "data": {
              "artifactType": "disclosure-receipt",
              "receiptId": "urn:acme:receipt:pa-9001-1",
              "taskId": "task-pa-9001",
              "contextId": "ctx-pa-examplitis-9001",
              "disclosingParticipant": "urn:npi:1234567893",
              "receivingParticipant": "urn:oid:2.16.840.1.113883.3.9999.10",
              "purposeOfUse": "HPAYMT",
              "subjectPatientId": "urn:acmehealth:member:M-987654",
              "receivedMessageIds": [
                "a1b2c3d4-1111-4000-8000-000000000001",
                "a1b2c3d4-1111-4000-8000-000000000002"
              ],
              "contentDigests": [
                { "ref": "art-payer-assessment-1", "algorithm": "sha-256", "canonicalization": "rfc8785-jcs", "value": "6e340b9cffb37a989ca544e6bb780a2c78901d3fb33738768511a30617afa01d" }
              ],
              "recordedAt": "2026-11-19T14:02:05.810Z",
              "retentionUntil": "2033-11-19T14:02:05.810Z",
              "jws": {
                "protected": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpPU0UiLCJraWQiOiJhY21lLXJlY2VpcHQtMjAyNi0xIn0",
                "signature": "MEQCIB-example-jws-signature-over-jcs-canonical-receipt-fields"
              }
            }
          }
        ],
        "metadata": {
          "https://coin-interop.org/a2a/extensions/coin-core/v1": {
            "artifactType": "disclosure-receipt"
          }
        }
      }
    ]
  }
}
```

### Handling Topic Shifts & Parallel Sub-Work Without Breaking Flow
If mid-way through `ctx-pa-examplitis-9001` the provider decides to clarify a separate criterion or pivot to an alternative CPT code (e.g., physical therapy), the client simply sends a new `SendMessage` with:
- `"contextId": "ctx-pa-examplitis-9001"` (same session),
- `"taskId"` omitted (creates a new sibling `Task`),
- `"referenceTaskIds": ["task-pa-9001"]` (explicit audit link!).

No out-of-band context re-confirmation is required unless the new `Task` crosses a patient or consent boundary—in which case the server transitions the sibling `Task` to `TASK_STATE_AUTH_REQUIRED`.

---

### B.5.1 Compact Wire Sketches Across the Other Three Healthcare Scenarios

To prove COIN-on-A2A's generality beyond Prior Authorization—and show how *each* workflow uses only the slices of `coin-core/v1` and `coin-trust/v1` it actually needs—here are concrete A2A v1.0.1 wire patterns for **Cardiology Consultation**, **Guideline Consultation**, and **Clinical Trial Matching**:

#### Scenario 2 — Cardiology Specialist Consultation (Embedded Diagnostic Subpath, Provisional Advice, & HITL Escalation)
A PCP's Liaison agent asks a Cardiology Agent for post-catheterization management advice (`purposeOfUse: "TREAT"`). Instead of spawning a tangle of COIN `REQUEST` duties and `RECEIPT`s, the Cardiology Agent emits a **provisional `Artifact`** (`completeness: "partial"`, `decisionAuthority: "advisory-finding"`) *and* transitions the same `Task` to `TASK_STATE_INPUT_REQUIRED` to clarify bleeding risk and request missing echocardiogram LVEF—flagging `humanInputRequired: true` for the PCP's Liaison inbox:

```json
{
  "task": {
    "id": "task-cardio-401",
    "contextId": "ctx-cardio-consult-401",
    "status": {
      "state": "TASK_STATE_INPUT_REQUIRED",
      "timestamp": "2026-11-19T15:10:04.200Z",
      "message": {
        "messageId": "m-cardio-clarify-1",
        "contextId": "ctx-cardio-consult-401",
        "taskId": "task-cardio-401",
        "role": "ROLE_AGENT",
        "extensions": ["https://coin-interop.org/a2a/extensions/coin-core/v1"],
        "parts": [
          {
            "text": "Provisional guidance attached based on the 90% proximal LAD DES cath report. Before finalizing dual antiplatelet duration and beta-blocker dosing, please confirm (1) most recent echo LVEF (FHIR Observation) and (2) whether the patient had any GI bleeding in the last 12 months."
          }
        ],
        "metadata": {
          "https://coin-interop.org/a2a/extensions/coin-core/v1": {
            "escalation": {
              "humanInputRequired": true,
              "reason": "GI bleeding history is frequently absent from structured EHR problem lists and requires clinician verification before DAPT duration sign-off.",
              "liaisonHint": "Auto-fetch latest echo LVEF via FHIR; surface GI bleed question to PCP in Liaison Task Inbox."
            }
          }
        }
      }
    },
    "artifacts": [
      {
        "artifactId": "art-cardio-provisional-1",
        "name": "Provisional Post-PCI Management Summary",
        "extensions": ["https://coin-interop.org/a2a/extensions/coin-core/v1"],
        "parts": [
          { "text": "Provisional plan pending LVEF and bleeding risk: continue aspirin + P2Y12 inhibitor and high-intensity statin; hold final DAPT duration (6 vs. 12 months) and GDMT titration until LVEF and GI bleed history confirmed." }
        ],
        "metadata": {
          "https://coin-interop.org/a2a/extensions/coin-core/v1": {
            "artifactType": "clinical-advice",
            "provenance": {
              "completeness": "partial",
              "gapReasons": ["unknown"],
              "checkedScope": {
                "sources": ["msg:pcp-turn-1#part:1"],
                "period": "2026-11-15",
                "method": "Reviewed supplied cardiac catheterization report; transthoracic echo and bleeding history not yet supplied.",
                "limitations": ["Missing LVEF and bleeding risk assessment."]
              },
              "sources": [
                { "origin": "msg:pcp-turn-1#part:1", "resourceType": "DiagnosticReport", "version": "1", "date": "2026-11-15", "basisType": "inference" }
              ],
              "decisionAuthority": "advisory-finding"
            }
          }
        }
      }
    ]
  }
}
```
*Why this beats COIN `draft-3`:* No `RECEIPT` round-trips, no forced `STATUS` object with synthetic deadlines, and if the cardiologist later signs an authoritative consult note, it lands as a final `Artifact` with `decisionAuthority: "authoritative-decision"`—while if the PCP discovers incidental atrial fibrillation mid-consult, a sibling `Task` under `ctx-cardio-consult-401` (`referenceTaskIds: ["task-cardio-401"]`) opens cleanly without re-confirming an out-of-band context contract.

#### Scenario 3 — Guideline Consultation (Unauthenticated Public Rule Lookup → De-Identified Case Follow-Up)
A clinician agent first queries a Medical Society Guideline Agent's **public skill** (`securityRequirements: []`, zero PHI, zero setup ceremony). Per A2A §3.7, the server can even reply with a lightweight **bare `Message`** (no stateful `Task` created yet!) citing the 2025 ESC/EACTS guideline (`Class I, Level B`), plus `contextId: "ctx-guide-77"`. If the clinician then applies the guideline to a specific case, the client sends Turn 2 on `contextId: "ctx-guide-77"` carrying a **de-identified clinical sketch** (age bracket, stenosis %, LVEF—no patient identifiers or patient IAL2 required for an external non-covered medical society!) or—only if the guideline agent runs inside a covered-entity/BAA CDS boundary—steps up with a `TREAT` token and scoped FHIR Observations:

```json
{
  "message": {
    "messageId": "m-guide-public-1",
    "contextId": "ctx-guide-77",
    "role": "ROLE_AGENT",
    "extensions": ["https://coin-interop.org/a2a/extensions/coin-core/v1"],
    "parts": [
      {
        "text": "Per 2025 ESC/EACTS Myocardial Revascularization Guidelines §4.2, PCI is indicated for >70% proximal LAD stenosis with documented ischemia (Class I, Level B). Send patient-specific hemodynamics or FHIR Observations on this contextId if you want a case-tailored check."
      }
    ],
    "metadata": {
      "https://coin-interop.org/a2a/extensions/coin-core/v1": {
        "provenance": {
          "completeness": "complete",
          "checkedScope": { "sources": ["urn:esc:guideline:revasc:2025"], "period": "2025", "method": "Section-targeted guideline retrieval.", "limitations": ["General population rule; no patient-specific contraindications evaluated."] },
          "sources": [
            { "origin": "https://guidelines.escardio.example.org/2025/revasc#sec-4.2", "version": "2025.1", "date": "2025-08-30", "basisType": "extraction" }
          ],
          "decisionAuthority": "advisory-finding"
        }
      }
    }
  }
}
```

#### Scenario 4 — Clinical Trial Matching (Patient-Directed Consumer Agent + Progressive Disclosure + Missing ≠ Exclusion)
A patient's own mobile/browser AI agent (no inbound HTTPS server—uses A2A SSE/polling!) screens eligibility against a Trial Sponsor Agent (`NCT09999999`). Turn 1 fetches public `Criteria` (`securityRequirements: []`). Turn 2 begins progressive screening (`purposeOfUse: "PATRQT"`): the server triggers `TASK_STATE_AUTH_REQUIRED` with `coin-trust/v1` `authChallenge` (`oid4vp-ial2-sd-jwt` / `smart-oauth-pkce` + `permissionTicket`) before accepting PHI, then asks *only* for the next minimum-necessary fact (latest HbA1c) via `TASK_STATE_INPUT_REQUIRED`. When the patient's EHR lacks an HbA1c within 90 days, the patient agent reports `completeness: "unavailable"`, `gapReasons: ["unknown"]`, and the trial agent produces an `assessment` marking `hba1c-range` as **`"state": "unresolved"`** (never falsely `"not-satisfied"`!) along with a patient-visible `disclosure-receipt` Artifact:

```json
{
  "artifactId": "art-trial-screen-1",
  "name": "Trial NCT09999999 Preliminary Eligibility Screen",
  "extensions": ["https://coin-interop.org/a2a/extensions/coin-core/v1"],
  "parts": [
    {
      "mediaType": "application/json",
      "data": {
        "artifactType": "assessment",
        "id": "urn:trial:nct09999999:screen:8821",
        "version": "1",
        "requirementsRef": { "id": "urn:trial:nct09999999:criteria", "version": "2.0" },
        "findings": [
          { "targetId": "t2dm-diagnosis", "state": "satisfied", "applicability": "applies", "explanation": "FHIR Condition confirms Type 2 Diabetes Mellitus.", "basis": ["msg:pat-turn-2#part:1"] },
          { "targetId": "hba1c-7.5-to-10.5", "state": "unresolved", "applicability": "applies", "explanation": "No HbA1c recorded within past 90 days in connected EHR; candidate remains potentially eligible pending screening lab.", "basis": [] }
        ]
      }
    }
  ],
  "metadata": {
    "https://coin-interop.org/a2a/extensions/coin-core/v1": {
      "artifactType": "assessment",
      "provenance": {
        "completeness": "partial",
        "gapReasons": ["unknown"],
        "checkedScope": { "sources": ["patient-supplied-smart-fhir-extract"], "period": "2026-08-19/2026-11-19", "method": "Evaluated patient-disclosed Condition and Lab query; no HbA1c Observation found in window.", "limitations": ["Screening lab required at trial site; patient not excluded."] },
        "sources": [
          { "origin": "msg:pat-turn-2#part:1", "resourceType": "Condition", "version": "1", "date": "2024-03-10", "basisType": "source" }
        ],
        "decisionAuthority": "preliminary-assessment"
      }
    }
  }
}
```

---

## B.6 Structured Clinical/FHIR Conventions, Post-Completion Amendments, & Audit Export

### 1. Clinical Payload Conventions (`Part`)
- **FHIR Resources & Bundles:** Send inline in `Part.data` with `"mediaType": "application/fhir+json"` (for structured JSON access by agents without double-escaping) or as `Part.url` (with `sha256` digest in `Part.metadata[".../coin-core/v1"].digest`) for large Bundles/imaging/PDFs (`application/pdf`, `application/dicom`).
- **COIN Criteria & Assessments:** Send inline in `Part.data` with `"mediaType": "application/json"` and `Artifact.metadata[".../coin-core/v1"].artifactType` set to `"criteria"`, `"requirements"`, `"assessment"`, `"disclosure-receipt"`, or `"amendment"`. Using `application/json` ensures zero friction with standard A2A SDKs while keeping strict typing via `artifactType`.
- **File Access Status:** When an external file or EHR record cannot be included, send a structured `Part.data` stub with `provenance.completeness: "unavailable"` and `provenance.gapReasons: ["withheld" | "unavailable" | "unknown"]`—never silently omit the part or return an empty FHIR `Bundle` claiming zero matches.

### 2. Post-Completion Amendments (Solving A2A's Terminal-Task Limitation)
Because A2A `TASK_STATE_COMPLETED` is terminal, a participant discovering a consequential error later (e.g., wrong medication stop date or misdated clinical note) issues a **new linked `Task` in the same `contextId`** with `referenceTaskIds` pointing to the original task and an `amendment` block in `coin-core/v1` metadata:

```json
{
  "message": {
    "messageId": "a1b2c3d4-1111-4000-8000-000000000099",
    "contextId": "ctx-pa-examplitis-9001",
    "referenceTaskIds": ["task-pa-9001"],
    "role": "ROLE_USER",
    "extensions": ["https://coin-interop.org/a2a/extensions/coin-core/v1"],
    "metadata": {
      "https://coin-interop.org/a2a/extensions/coin-core/v1": {
        "purposeOfUse": "HPAYMT",
        "amendment": {
          "operation": "replace",
          "targetTaskId": "task-pa-9001",
          "targetArtifactId": "art-payer-assessment-1",
          "reason": "Source pulmonology note was dated 2026-11-18, not 2026-11-19; clinical text and finding state unchanged.",
          "reconsiderationRequired": true
        }
      }
    },
    "parts": [
      { "text": "Correction notice for task-pa-9001: note date was 2026-11-18 rather than 2026-11-19. Please confirm whether your preliminary assessment is affected." }
    ]
  }
}
```
- Both `task-pa-9001` (original, immutable) and the new amendment `Task` remain permanently linked under `contextId: "ctx-pa-examplitis-9001"`.
- If the *server* (e.g., payer) discovers the error after completion: it sends the amendment `Task` to the peer's advertised `callbackAgentCardUrl` (for dual-role B2B orgs) and/or emits a push notification event if a webhook is still subscribed; consumer clients see the amendment automatically on `ListTasks(contextId=...)` or inbox sync.

### 3. Audit Export (Replacing COIN's 400-Line Audit Sub-Protocol)
Instead of COIN's bespoke paginated audit-conversation machinery (`#coin-audit`), authorized reviewers and patients use:
1. **Native A2A `ListTasks`** (`GET /tasks?contextId=ctx-pa-examplitis-9001&includeArtifacts=true&pageSize=50&pageToken=...`) — A2A v1.0.1 already includes cursor pagination, `statusTimestampAfter`, and `includeArtifacts` (`a2a.proto` lines 675–712)!
2. **Optional `coin-audit-export` Skill** (declared on the AgentCard above) when a signed, fixed-checkpoint export bundle with explicit `excludedRecords` / redaction derivatives is required—executed as a normal A2A `Task` under a *new* `contextId` (preserving COIN's rule that auditing a conversation never mutates the target conversation).

---

## B.7 Error, Escalation, & Clinical Inability Semantics

### 1. Protocol Errors vs. Substantive Clinical Inability (Critical Distinction!)

| Condition | Wire Representation in COIN-on-A2A | Meaning |
| :--- | :--- | :--- |
| **Protocol / Auth / Validation Failure** (bad token, `messageId` conflict, insufficient IAL2, unauthorized `purposeOfUse`, ambiguous patient match) | Standard A2A Error (`google.rpc.Status` in HTTP+JSON / `error.data[]` in JSON-RPC) carrying `google.rpc.ErrorInfo` with `"domain": "coin-interop.org"`. | Request rejected before item effects; no clinical conclusion drawn. |
| **Temporary System / Rate Failure** | HTTP `429` / `503` (+ `Retry-After`) or `TASK_STATE_FAILED` with retryable `ErrorInfo`. | Technical outage; does **not** reset regulatory SLA clocks or imply absence of clinical data. |
| **Substantive Clinical Inability / Withheld Access** (EHR source down, patient withheld sensitive notes, chart unsearchable) | **`TASK_STATE_COMPLETED`** (not HTTP `503`!) returning an `Artifact` with `provenance.completeness: "unavailable"` (or `"partial"`), `gapReasons: ["unavailable" | "withheld"]`, and `checkedScope`. | Explicitly discharges the agent's response duty while proving **why** the fact is unestablished (missing ≠ negative). |
| **Human / Liaison Escalation Required** (clinical ambiguity, adversarial loop budget exhausted, unresolved dispute, SLA approaching) | **`TASK_STATE_INPUT_REQUIRED`** (if resumable by clinician/patient) or **`TASK_STATE_REJECTED` / `FAILED`** (if halted) carrying `coin-core/v1` `escalation: { humanInputRequired, reason, owner, contact, dueAt }`. | Triggers EHR Liaison UI "louder signal" (`PA: Needs Input`) without burying clinicians in raw agent chat. |

### 2. Concrete COIN-on-A2A Error Example (`HTTP+JSON`)

```http
HTTP/1.1 409 Conflict
Content-Type: application/a2a+json
Cache-Control: no-store

{
  "error": {
    "code": 409,
    "status": "ABORTED",
    "message": "messageId 'a1b2c3d4-1111-4000-8000-000000000001' was already accepted with different content.",
    "details": [
      {
        "@type": "type.googleapis.com/google.rpc.ErrorInfo",
        "reason": "MESSAGE_ID_CONFLICT",
        "domain": "coin-interop.org",
        "metadata": {
          "messageId": "a1b2c3d4-1111-4000-8000-000000000001",
          "existingTaskId": "task-pa-9001"
        }
      }
    ]
  }
}
```

**Canonical `coin-interop.org` `ErrorInfo.reason` Registry (7 codes total):**
- `MESSAGE_ID_CONFLICT` (HTTP `409` / JSON-RPC `-32602`) — Changed body under retained `messageId`.
- `PURPOSE_NOT_AUTHORIZED` (HTTP `403`) — Authenticated actor lacks permission for declared `purposeOfUse`.
- `INSUFFICIENT_ASSURANCE_LEVEL` (HTTP `403`) — Caller's IAL/AAL/FAL or org trust tier is below skill requirement (or triggers `TASK_STATE_AUTH_REQUIRED` if step-up is supported).
- `DELEGATION_INVALID` (HTTP `403`) — Missing/invalid `actingOnBehalfOf` / RFC 8693 `act` / SMART delegation proof.
- `CONSENT_REQUIRED` (HTTP `403` or `TASK_STATE_AUTH_REQUIRED`) — Explicit patient consent missing for requested PHI scope.
- `PATIENT_MATCH_AMBIGUOUS` (HTTP `422` or `TASK_STATE_INPUT_REQUIRED`) — Demographics/identifiers cannot uniquely resolve subject without disambiguation.
- `SUBJECT_SCOPE_MISMATCH` (HTTP `400`) — Requested resource/artifact falls outside the authorized patient/service scope.

---

## B.8 Identity & Trust Seams (Alignment with `03-identity-ial2-cms-framework.md`)

`coin-core/v1` is intentionally decoupled from any single identity federation so organizations can phase in CMS-Aligned Network, IAL2, UDAP, and TEFCA trust models without changing the conversational protocol. Every identity option analyzed in [`03-identity-ial2-cms-framework.md`](./03-identity-ial2-cms-framework.md) plugs cleanly into four exact A2A v1.0.1 seams:

| Trust / Identity Requirement | Exact A2A v1.0.1 + `coin-trust/v1` Seam |
| :--- | :--- |
| **1. Public vs. Authenticated Skill Tiering** (non-PHI Layer-2 policy vs. PHI exchange) | Per-skill `AgentSkill.securityRequirements` (`[]` for public discovery vs. OAuth2/mTLS/OIDC schemes for PHI skills). |
| **2. Trust Community, IAL2/AAL2/FAL2, & CSP / Request-Issuer Discovery** | `AgentExtension` for `https://coin-interop.org/a2a/extensions/coin-trust/v1` (`params.trustFrameworks`, `acceptedAssuranceLevels`, `acceptedIssuers`, `acceptedRequestIssuers`, `delegationModes`, `stepUpMethods`), integrity-protected by `AgentCard.signatures[]` (JWS). |
| **3. B2B Org Trust vs. Consumer Patient-Directed Auth** | Separate named `AgentCard.securitySchemes`: `b2bSmartClientCreds` (`clientCredentials`) + `b2bMtls` (`mtlsSecurityScheme`) vs. `patientSmartAuthCode` (`authorizationCode` + `pkceRequired: true`) or `openIdConnectSecurityScheme`. |
| **4. Mid-Task Step-Up, Patient Consent, & Agent Delegation** | `TASK_STATE_AUTH_REQUIRED` with `coin-trust/v1` `authChallenge` (`methods`: `smart-oauth-pkce`, `oid4vp-ial2-sd-jwt`, `signed-consent-ticket`) + `Message.metadata[".../coin-trust/v1"].delegation` (`actingOnBehalfOf`, `tokenClaimRef` e.g. RFC 8693 `act` / SMART / HL7 B2B, optional `permissionTicket`, `patientMatchContext`). |

---

## B.9 Spec Budget Summary: How Little Net-New Spec Is Actually Required?

| Dimension | MITRE COIN `draft-3` (Standalone) | COIN-on-A2A (`v1` over A2A `v1.0.1`) |
| :--- | :--- | :--- |
| **Normative Spec Footprint** | 6,584 lines prose + 4,592 lines JSON Schema (11,176 lines), 52 + 9 requirement groups | **2 thin A2A Extension URIs** (`coin-core/v1`, `coin-trust/v1`), 5 profile tightening rules, 6 compact JSON structures (~300–500 lines total) |
| **Custom HTTP Routes** | 2 bespoke routes (`GET /coin/v1/manifest`, `POST /coin/v1/messages`) + unspecified setup routes | **0 custom routes** (100% standard A2A v1.0.1 `HTTP+JSON` / `JSONRPC` / `GRPC`) |
| **Client Topology Support** | Server-to-server webhook peers only (breaks browsers, patient apps, NAT clinics) | **All topologies:** browser/consumer SSE & polling, B2B webhooks, dual-role peers |
| **Multi-Turn / Subpath Friction** | Mandatory `REQUEST` duty + JCS `RECEIPT` + `AMEND(retract)` + out-of-band context re-confirmation | Native fluid `Message`s + `TASK_STATE_INPUT_REQUIRED` + sibling `Task`s under shared `contextId` |
| **Ecosystem SDK Leverage** | Zero off-the-shelf SDKs; every implementer must build JCS canonicalizer, DAG resolver, & setup custodian | Direct reuse of official A2A v1.0 SDKs (Python, TypeScript, Go, Java), MCP tool servers, and SMART on FHIR clients |
| **Healthcare Safety Preserved** | Epistemic provenance, missing≠negative, Criteria/Assessments, prompt-injection boundary, receipts, amendments, SLAs | **100% preserved**—at the exact semantic layer where healthcare differs from generic agent chat |
