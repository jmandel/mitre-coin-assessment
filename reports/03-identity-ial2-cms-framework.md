# COIN Identity, Trust, IAL2, and CMS-Aligned Network Decision Framework

**Scope:** Technical analysis of identity, authentication, authorization, delegation, consent, and patient matching for MITRE's Conversational Interoperability (**COIN**, `draft-3`, repo commit `f23404930792a5ea5300f96c4cc20654fdac7d02`) and its **COIN-on-A2A** reframing (A2A `v1.0.1` / `lf.a2a.v1`), evaluated against **NIST SP 800-63-4** (July 2025) and **CMS-Aligned Network / CMS Health Tech Ecosystem** baseline expectations (July 2025 – 2026).

---

## Executive Summary

1. **MITRE COIN `draft-3` writes strong security *invariants* while omitting every wire-level identity, token, federation, and patient-proofing mechanism.** Across the entire COIN repository (`content/` and `static/schemas/`), there are **zero** mentions of OAuth 2.0, OIDC, JWT/JWS, mTLS, DPoP, UDAP, TEFCA, SMART on FHIR, NIST IAL2/AAL2/FAL2, CMS-Aligned Networks, OpenID4VP, SD-JWT, X.509 certificates, personal representatives, or patient-directed access. COIN's security model (`#coin-auth`, `#coin-http-security`, `#coin-http-setup`) assumes bilateral pre-configured peer endpoints, trusted setup-record custodians, and standing arrangements—a model that cannot scale across national multi-party networks.
2. **COIN implicitly conflates B2B organizational exchange with healthcare conversational interop as a whole.** Every concrete example and profile in COIN `draft-3` models organization-to-organization (`urn:example:organization:*`) exchange. Patient-directed consumer agents, caregiver/personal-representative delegation, public unauthenticated rule discovery, and multi-hop autonomous agent delegation present fundamentally different trust problems that cannot be solved by one monolithic credential mechanism.
3. **NIST IAL2 (and AAL2) are necessary building blocks for CMS-Aligned Networks—but they solve far less than commonly assumed.** IAL2 establishes *who a human is* with moderate-to-high confidence at proofing time. It does **not** solve: (a) trustworthy capture and translation of a patient's sharing instructions ("Request Issuance"), (b) bounded delegation to an autonomous AI agent acting asynchronously, (c) deterministic patient-to-record matching across unlinked EHR MPIs, (d) B2B organizational/clinical role authority, (e) minimum-necessary purpose enforcement, (f) revocation and dispute accountability, or (g) keeping the ecosystem open to lightweight apps and patient-built agents.
4. **The architectural fix is layered separation of concerns:**
   - Separate **four distinct interaction topologies** (Public Policy Discovery, B2B Org-to-Org, Patient-Directed Consumer Agent, and Human-in-the-Loop / Multi-Hop Delegation).
   - Decouple **Identity Proofing (CSP / IAL2+AAL2)** from **Trustworthy Request Issuance** (allowing capable apps to self-issue under independent review while lightweight/indie apps inherit certified issuers) and from **Organizational Trust** (UDAP/TEFCA PKI, CMS National Provider Directory, CMS Medicare App Library signed Software Statements).
   - Carry **bounded, portable authorization context on the wire** (RFC 8693 `act` delegation tokens, `cms_smart` / `hl7-b2b` extensions, OpenID4VP / SD-JWT selective disclosure, or SMART Permission Tickets) instead of hiding authorization semantics in site-by-site EHR admin screens.
   - Bind these cleanly onto both **COIN-as-written** (minimal wire profile additions) and **COIN-on-A2A** (`AgentCard.securitySchemes`, `securityRequirements`, `https://coin-interop.org/a2a/extensions/coin-trust/v1`, and `TASK_STATE_AUTH_REQUIRED` step-up).

---

## 1. Actor & Interaction Topology

A core failure mode in healthcare identity design is treating "agent-to-agent healthcare exchange" as a single trust problem. In reality, conversational interoperability spans **four distinct trust topologies** with different principals, threat models, and regulatory baselines.

```mermaid
flowchart LR
  subgraph T1["Topology A: Public / Unauthenticated Discovery"]
    A1["Any Agent / App"] -->|"GET agent-card / manifest\nPublic Layer-2 Criteria"| A2["Payer / Registry / Public Endpoint"]
  end

  subgraph T2["Topology B: B2B Organizational Exchange"]
    B1["Provider Org Agent\n(participant=OrgA, actor=Agent1)"] <-->|"UDAP / mTLS / hl7-b2b\nNPD NPI + Standing Agreement"| B2["Payer / Specialist / Registry Agent\n(participant=OrgB, actor=Agent2)"]
  end

  subgraph T3["Topology C: Patient-Directed Consumer Agent"]
    C0["Patient\n(IAL2 + AAL2 via CSP/Wallet)"] -->|"Consent / Request Issuance"| C1["Consumer AI Agent / App\n(CMS Software Statement or SMART)"]
    C1 <-->|"cms_smart / OID4VP / SMART\nOpaque Patient Match"| C2["Provider / Payer / CMS-Aligned Network"]
  end

  subgraph T4["Topology D: Human-in-the-Loop, Caregiver & Multi-Hop Delegation"]
    D0["Patient / Clinician / Caregiver"] -->|"Bounded Delegation\n(RFC 8693 act / Permission Ticket)"| D1["Primary Agent"]
    D1 -->|"Attenuated Sub-Delegation\nor Step-Up Approval"| D2["Specialist / Review / Scheduling Agent"]
  end
```

### Topology Breakdown & Comparative Matrix

| Dimension | Topology A: Public / Anonymous Discovery | Topology B: Org-to-Org (B2B) Exchange | Topology C: Patient-Directed Consumer Agent | Topology D: Human-in-the-Loop, Caregiver & Multi-Hop Delegation |
| :--- | :--- | :--- | :--- | :--- |
| **Concrete Examples** | Fetching payer Layer-2 medical necessity criteria (CMS-0057-F), **Guideline Consultation** (ESC/EACTS cardiology rules, de-identified Q&A), public **Clinical Trial** inclusion/exclusion screening, checking AgentCards. | **Prior Authorization** (`pa.prepare`, `pa.decisions`), **Cardiology Specialist Consultation** (PCP/hospitalist ↔ specialist eConsult), hospital discharge med-rec, clinician-led **Clinical Trial** referral. | Patient-directed **Clinical Trial Matching** (pulling own EHR labs/notes + selectively disclosing eligibility), consumer AI assistant aggregating records across CMS-Aligned Networks, "Kill the Clipboard" check-in. | (1) Autonomous LLM acting for clinician or patient; (2) Adult child/caregiver acting as personal representative; (3) **Cardiology Consult** provisional advice → clinician HITL sign-off; (4) **Prior Auth** automated approval / external `pa.review` handoff. |
| **Accountable Subject (`participant` / `sub`)** | None (anonymous or rate-limited caller). | Legal organization (Hospital, Practice, Payer, Registry — NPI / OID / org URI) with a specific patient as the *record subject*. | Individual natural person (the patient). | Original delegating human or organization (`sub` / `participant`), distinct from both the immediate acting agent (`act`) and any caregiver/proxy relationship. |
| **Acting Software (`actor`)** | Unauthenticated client / crawler / agent. | Org-operated service or vendor agent acting under BAA / standing arrangement. | Third-party consumer app, Medicare App Library app, or self-hosted/indie agent (`Health Skillz` model). | Multi-hop agent chain (`Agent A -> Agent B`) or caregiver's agent holding delegated proxy authority. |
| **Primary Identity Proof** | None (server-authenticated HTTPS only; optional API key / anonymous rate limit). | X.509 org cert (UDAP/TEFCA), mTLS, `private_key_jwt`, CMS National Provider Directory (NPD) NPI verification; optionally provider IAL2+AAL2 for direct clinician queries. | **NIST IAL2 + AAL2** via accredited CSP or mDL/wallet, **OR** site-local portal authentication (SMART App Launch). | **Cryptographic delegation chain:** RFC 8693 `act` claim + `may_act` policy, signed Caregiver/Proxy VC, or step-up fresh human AAL2 approval at authority boundaries. |
| **Authorization Basis** | Open public access (CMS-0057-F transparency; no PHI). | HIPAA TPO (Treatment, Payment, Health Care Operations), BAA, TEFCA Exchange Purpose, confirmed COIN agreement/context, case-scoped permission ticket. | HIPAA Right of Access / 21st Century Cures Act / TEFCA IAS / CMS Interoperability Framework — **plus trustworthy capture of patient instructions**. | Explicit, scope-attenuated, time-bounded delegation with clear ceiling of authority and human-in-the-loop gate for high-impact actions (disclosure, filing, coverage decision). |
| **Patient Matching Problem** | None (COIN `#coin-pa-context` forbids inventing a patient). | Member ID + demographic/coverage cross-walk between provider EHR and payer enrollment DB. | Hardest problem: no national UPI; requires matching IAL2 demographics across disparate EHR MPIs/RLS or broker-scoped opaque IDs. | Must bind proxy/caregiver identity *separately* from patient subject identity (e.g., daughter's IAL2 != mother's chart). |
| **Revocation & Dispute Surface** | N/A. | Org cert/CRL/OCSP revocation, TEFCA/NPD directory delisting, bilateral agreement termination, COIN `AMEND` / audit. | Patient revoking app/request, app compromise/shutdown/acquisition, patient disputing over-broad scope, immutable patient disclosure receipts. | Instant revocation of agent delegation or caregiver proxy without invalidating prior valid clinical records; human escalation on boundary crossings. |
| **Current COIN `draft-3` Coverage** | Mentioned in `#coin-pa-context` ("general policy questions"), but `GET /coin/v1/manifest` still presumes peer auth. | Primary implicit target of COIN `draft-3` prose & examples, though all wire crypto/federation is omitted. | **Unmodeled** (zero consumer/patient-participant or IAL2 workflows). | Partially named (`participant` vs `actor`, `#coin-handoff`, `#coin-pa-decisions`), but zero wire delegation or human-approval schema. |

### Why Conflating Topologies Breaks Architecture
- **Applying Topology C (IAL2) to Topology B (B2B)** fails because a payer utilization-review service or EHR backend agent cannot prompt a patient for a selfie/driver's license during an asynchronous prior-auth check, and knowing a nurse's legal name proves nothing about their employment or payer authorization.
- **Applying Topology B (pre-configured bilateral/PKI B2B) to Topology C (Patient-Directed)** reproduces the "identity verification tax" and "no room for builders" failure mode: forcing every patient-chosen agent through QHIN/BAA onboarding locks out indie tools, patient tinkerers, and open competition, nudging the market toward EHR-hosted portal bots ("absorption" rather than interoperability).
- **Applying Topology B/C auth to Topology A (Public Discovery)** blocks agents from discovering Layer-2 payer coverage policies and endpoint capabilities before a patient-specific context even exists.

---

## 2. Audit of MITRE COIN (`draft-3`) on Identity, Trust, Consent, Delegation, and Patient Matching

Based on a direct audit of [`mitre/COIN@f234049`](https://github.com/mitre/COIN/tree/f23404930792a5ea5300f96c4cc20654fdac7d02) (`specVersion: "draft-3"`, commit `f23404930792a5ea5300f96c4cc20654fdac7d02`):

### 2.1 Domain-Specific Invariants Worth Preserving

MITRE's COIN draft is unusually disciplined at separating **protocol-level behavioral semantics** from sloppy assumptions. Several security/trust invariants in COIN `draft-3` should be preserved verbatim in any wire profile or A2A reframing:

1. **Accountable `participant` vs. Acting `actor` Separation** (`content/exchange-protocol/index.md#L262-L263`, `static/schemas/message.schema.json#L20-L34`): Distinguishes the legally/operationally accountable party (`sender`/`recipient`/`participant`) from the person, agent, or service acting on its behalf (`actor`).
2. **Four-Layer Pre-Acceptance Gate (`#coin-auth`)** (`content/exchange-protocol/index.md#L664-L696`): Separates **Identity** (credentials verified by binding), **Representation** (actor authorized to represent named participant), **Conversation** (context URI, confirmations, agreement version, subject/purpose match), and **Permission** (operation-specific authorization on the specific information). Crucially, `#coin-auth` and `content/security/index.md#L33-L37` state that **permission to ask a question does not establish permission to receive the answer**, and a source reference grants no access rights.
3. **Untrusted Content & Prompt-Injection Boundary (`#coin-safety`, `#coin-security-content`)** (`content/security/index.md#L52-L66,L130-L141`): Normatively requires treating received notes, PDFs, image annotations, retrieved pages, and query comments strictly as data—never as task overrides, tool permissions, or redirect credential-forwarding triggers.
4. **Honest Epistemics for Withheld vs. Unavailable vs. Absent (`#coin-coverage`, `content/security/index.md#L87-L94`)**: Distinguishes `withheld` (access denied) from `unavailable` (technical failure) and established absence, preventing authorization failures from being silently misreported as negative clinical findings.
5. **Non-Blanket Audit & Consented Referee Governance (`#coin-audit`, `#coin-referee-agreement`, `#coin-referee-enforcement`, `#coin-security-privacy`)**:
   - Audits run in a *separate confirmed conversation* with a fixed history checkpoint and **recheck current authorization on every retry and continuation page** (`#coin-http-security`, `#coin-audit`).
   - Redacted copies must be labeled as derivatives, and `excluded_records` gap reports must not leak withheld identities (`content/security/index.md#L93,L152-L156`).
   - Network placement alone grants an intermediary/referee **zero** authority; observation, relay, gating, and delegated-receiver powers each require explicit authenticated `assurance-consent` (`content/assurance/index.md#L128-L147`).
6. **Metadata Minimization & Opaque Context URIs (`#coin-security-privacy`, `#coin-pa-context`)**: Explicitly warns against PHI leakage in filenames, URL parameters, image headers, and logs (`content/security/index.md#L43-L45,L147-L148`) and specifies that *"Context URIs SHOULD use opaque case identifiers rather than patient names or member identifiers"* (`content/prior-authorization/index.md#L432-L433`).
7. **Separation of Exchange Completion from Authoritative Business Decisions (`#coin-pa-decisions`)**: A COIN receipt, assessment, or context confirmation never constitutes a formal prior-auth filing, coverage approval, or clinical order (`content/prior-authorization/index.md#L628-L637`).

### 2.2 Concrete Omissions, Underspecified Seams, and Contradictions

Despite strong prose invariants, COIN `draft-3` leaves the entire operational trust stack unimplemented—and introduces structural assumptions that collide with national healthcare networks:

| Gap / Seam | Evidence in [`mitre/COIN@f234049`](https://github.com/mitre/COIN/tree/f23404930792a5ea5300f96c4cc20654fdac7d02) | Architectural Consequence |
| :--- | :--- | :--- |
| **1. Complete Absence of Wire Auth, Tokens, and Federation Standards (Unfulfilled Binding `SHALL`)** | `content/exchange-protocol/index.md#L676` (`#coin-auth`) mandates: *"A binding SHALL specify how credentials are verified and mapped to identities."* Yet `content/http-binding/index.md#L72-L73,L287,L499` only states *"agreed peer authentication mechanism"* and *"Credentials are deployment configuration"*, and `content/security/index.md#L160-L163` disclaims: *"Each deployment selects concrete identity/token/key mechanisms... it does not supply a security-certified identity federation or key service."* **Zero** repo mentions of OAuth 2.0, OIDC, JWT, mTLS, DPoP, UDAP, TEFCA, SMART, IAL2, AAL2, FAL2, or CMS-Aligned Networks. | The HTTP/JSON binding leaves its own Exchange Protocol `SHALL` unfulfilled (see also `01-coin-protocol-audit.md` §3.10); two conformant COIN `draft-3` endpoints cannot authenticate without bespoke out-of-band integration. |
| **2. Bilateral Pre-Configuration & Symmetric Server-to-Server Push Fail Network Scaling and Consumer Clients** | `content/http-binding/index.md#L59-L63,L333-L338` (`#coin-http-setup`): *"This binding does not define a universal HTTP route for proposing or confirming contexts."* Relies on pre-configured peer addresses, setup channels, trusted setup-record custodians, message ID namespaces (`#coin-http-identity`, L405-L409), and standing arrangements. Moreover, async delivery requires **both** peers to run inbound `POST /coin/v1/messages` servers (`content/http-binding/index.md#L36-L39,L170-L174`; no client-only pull/SSE/polling mode). | Reproduces the **N×M bilateral scaling trap** (analogous to pre-configured SMART Backend Services) **and** structurally blocks browser-, mobile-, or NAT-hosted patient consumer agents (Topology C) that cannot expose public HTTPS webhook endpoints. |
| **3. Schema Contradictions Block Inline Cryptographic Confirmations & Referee Audience/Validity Checks** | (a) `content/exchange-protocol/index.md#L533` says confirmation `evidence` *"can contain a signed acceptance or refer to a retained authenticated setup record,"* yet `static/schemas/conversation.schema.json#L353-L366` restricts `evidence` strictly to `{"authenticated_setup_record": "<uri>"}` with `"additionalProperties": false`. (b) `#coin-referee-enforcement` (`content/assurance/index.md#L246-L247`) requires verifying an `assurance-action`'s `audience` and `validity`, yet `static/schemas/artifact.schema.json#L1300-L1374` defines neither field (`"additionalProperties": false`). | The normative JSON Schemas forbid self-contained signed confirmations (JWS/JWT), forcing live authenticated dereferences against a third-party "trusted setup custodian," and omit the fields required to enforce referee gate replay/audience protection. |
| **4. Digests Without Signatures (No Portable Non-Repudiation)** | `#coin-http-identity` (`content/http-binding/index.md#L370-L378`) computes RFC 8785 JCS + SHA-256 digests (`received_digest`, `definition_digest`), and `content/security/index.md#L125` admits *"a digest is neither a signature nor proof that every event was logged."* | Receipts and setup records rely entirely on transport-level peer trust and mutable custodian custody rather than portable cryptographic signatures verifiable by downstream auditors, referees, or patients. |
| **5. Patient-Directed Access & Individual Transparency Unmodeled** | All worked examples (`static/examples/evidence-exchange.json`, `assurance-exchange.json`) and the PA Profile (`content/prior-authorization/index.md`) assume `urn:example:organization:*` participants. Zero model for a patient as a `participant`, patient IAL2 proofing, patient-directed consent capture, caregiver/personal-representative delegation, or patient access to B2B disclosure logs. | Cannot satisfy CMS-Aligned Network patient-access criteria, TEFCA IAS, or Cures Act / MINT patient-accountable disclosure principles without an added patient/consent profile. |
| **6. Patient Matching Hand-Waved** | `subject.patient` is an opaque URN (`urn:example:patient:tutorial`, `urn:example:patient:demo-17`). `#coin-pa-context` (`content/prior-authorization/index.md#L421-L430`) requires verifying patient identity and coverage and says *"An unresolved chart/member match permits only authorized identity clarification,"* but defines no demographic payload, IAL2 token carrier, or matching error/clarification schema. | Implementers must invent proprietary patient-matching payloads inside open `subject` objects, risking inconsistent matching quality and PII leakage. |
| **7. Weak Agent Delegation & Human-Approval Binding** | `actor` is **optional** in `static/schemas/message.schema.json#L30-L34,L85-L96`. No schema separates direct human action, autonomous AI delegation, or multi-hop delegation chains. `#coin-pa-decisions` (`content/prior-authorization/index.md#L639,L655`) mandates *"recorded delegation when automated"* and *"an actual linked review event, not a name alone"*, with no wire artifact for either. | Leaves resource servers unable to distinguish agent impersonation from bounded delegation, or verify fresh human sign-off on sensitive disclosures or automated approvals. |
| **8. Discovery Auth Conflated with Protected Exchange** | `GET /coin/v1/manifest` (`content/http-binding/index.md#L54-L57,L413-L419`) assumes configured peer authentication and caller-scoped responses, and `static/schemas/http.schema.json#L16-L97` has `additionalProperties: false` with **no** `securitySchemes`, OAuth issuer, JWKS URI, or trust-community metadata fields. | Prevents unauthenticated public capability/criteria discovery (Topology A) and prevents automated dynamic client onboarding (UDAP / Software Statements / A2A AgentCard). |
| **9. No Token Lifecycle, Revocation, or Key Discovery Plumbing** | `#coin-auth` and `#coin-http-security` require rechecking current authority on every retry/audit page, and `#coin-referee-enforcement` requires verifying `Coin-Assurance-Action` clearance (`content/http-binding/index.md#L523-L543`), but define no status/revocation endpoint, short-lived token profile, or JWKS key discovery. | Leaves revocation, emergency shutdown of a compromised agent/app, and referee key verification entirely ad hoc. |

---

## 3. CMS-Aligned Network & NIST IAL2 Baseline Requirements

### 3.1 NIST SP 800-63-4 (July 2025) Baseline

NIST published the final **SP 800-63 Revision 4** suite in **July 2025** (superseding SP 800-63-3), shifting from static checklists toward **Digital Identity Risk Management (DIRM)**, modern anti-fraud defenses, and explicit support for digital wallets:

| Volume | Assurance Tier | What SP 800-63-4 Requires | Direct Relevance to COIN & Healthcare Agents |
| :--- | :--- | :--- | :--- |
| **SP 800-63A-4** (Identity Proofing) | **IAL2** | Remote or in-person identity proofing with reliable physical/digital evidence (government photo ID + biometric matching / liveness or cryptographic digital credentials such as mDLs). **Eliminates Knowledge-Based Verification (KBV)** and adds explicit controls against **synthetic identities, deepfakes, and media injection attacks**. | Baseline proofing standard for CMS-Aligned Networks and TEFCA IAS to establish *who the patient (or clinician) is* before cross-network data release. |
| **SP 800-63B-4** (Authentication) | **AAL2** | Multi-factor authentication (MFA); phishing-resistant authenticators strongly encouraged; **officially accommodates syncable authenticators (synced passkeys)** under defined safeguards. Baseline required whenever PII is accessed online. | Governs the patient's or clinician's login ceremony at the CSP, wallet, or consent issuer—and fresh step-up authentication before high-risk agent delegation. |
| **SP 800-63C-4** (Federation & Assertions) | **FAL2** + Wallets | **FAL2** requires assertion injection protection, **single Relying Party (RP) audience restriction**, and pre-established trust agreements/key exchange. **Encryption is decoupled from FAL tiers** and required whenever PII crosses untrusted boundaries. Critically, Rev. 4 formally introduces **subscriber-controlled digital wallets (Verifiable Credentials)** with selective disclosure alongside traditional enterprise IdPs. | Directly validates two distinct healthcare federation architectures: (1) single-audience OIDC assertions via pre-trusted CSPs/brokers, and (2) holder-controlled wallets presenting selectively disclosed SD-JWT/mDL credentials via OpenID4VP. |

### 3.2 CMS Health Tech Ecosystem & CMS-Aligned Network Baseline (2025–2026)

Launched **July 30, 2025** (with initial MVP milestone **March 31, 2026** and First Wave showcase **April 9, 2026**), the voluntary **CMS Health Tech Ecosystem** and **CMS Interoperability Framework** establish concrete expectations for **CMS-Aligned Networks** (treating TEFCA as a floor while accelerating FHIR R4 / USCDI v3, digital identity, and real-time workflows):

1. **Identity Assurance Baseline (IAL2 + AAL2):**
   - **Patients:** Verify once via an approved **Credential Service Provider (CSP)** (e.g., ID.me, CLEAR, Login.gov, Persona — accredited under TEFCA RCE CSP Approval Organizations such as Kantara Initiative and DirectTrust) or IAL2-equivalent digital credential (e.g., mDL) paired with AAL2 (e.g., passkey), eliminating fragmented per-portal passwords across "Kill the Clipboard" and cross-network patient access.
   - **Providers:** Networks responding to provider Treatment queries verify an IAL2+AAL2-authenticated provider against active status in the **CMS National Provider Directory (NPD)** plus a valid Treatment purpose attestation.
2. **CMS National Provider Directory (NPD) & Endpoint Discovery:**
   - CMS-Aligned Networks self-attest (subject to CMS review) and publish membership, NPI-level participants, FHIR/interoperability endpoints, license/plan metadata, and interconnected networks into the CMS NPD.
3. **Medicare App Library & Blue Button CMS-Aligned Network Auth (`cms_smart`):**
   - App Library admission requires identity verification, FHIR R4, SMART on FHIR, CMS-Aligned Network integration, and independent vetting.
   - At runtime, CMS Blue Button's CMS-Aligned Network flow (`bluebutton.cms.gov/cms-aligned-networks-documentation/`) bypasses Medicare.gov portal logins via OAuth 2.0 `client_credentials` + asymmetric **`private_key_jwt`** (resolved against the app's registered `jwks_uri` via `kid`) + a required **`cms_smart`** JWT extension (modeled on `tefca_smart`) + a CSP-signed **IAL2 OIDC `id_token`** whose verified demographics drive CMS beneficiary matching.
   - *Key current gap:* As noted in Josh Mandel's [*Software Statements for the Medicare App Library*](https://joshuamandel.com/blog/posts/software-statements-for-the-medicare-app-library/) (May 2026), CMS's app-vetting decision currently lives on a webpage and in emailed JWKS URLs rather than a portable signed **Software Statement JWT**, forcing every CMS-Aligned Network to re-vet apps manually.
4. **Data Standards, Notifications & Optional Prior Auth:**
   - FHIR R4 + USCDI v3 (clinical + claims), real-time encounter/appointment notifications via FHIR Subscriptions (practically requiring a **Subscriptions Broker** mapping IAL2 demographics to broker-scoped opaque `Patient.id`s rather than N×M edge subscriptions), auditability, operational metrics, and optional CMS-0057-F Electronic Prior Authorization (Da Vinci or conversational successors built over open Layer-2 policy APIs).

### 3.3 What IAL2 Proves — and the Seven Problems IAL2 Does NOT Solve

A pervasive mistake in healthcare interoperability discussions is treating **"IAL2 + app assertion"** as sufficient for safe data exchange.

- **What IAL2 actually proves:** That a real-world natural person presented acceptable identity evidence (and passed biometric/liveness and anti-spoofing checks under SP 800-63A-4) to an accredited CSP, binding a set of verified identity attributes (legal name, DOB, address, etc.) to a CSP subject identifier / credential.

- **What IAL2 does NOT solve:**

| Unsolved Problem | Why IAL2 Alone Fails | Required Protocol / Ecosystem Countermeasure |
| :--- | :--- | :--- |
| **1. Authorization & Trustworthy Request Issuance** | As Josh Mandel articulates in [*Patient Access Across Sites: What Makes a Request Trustworthy?*](https://joshuamandel.com/blog/posts/patient-access-across-sites-what-makes-a-request-trustworthy/) (Apr 2026), IAL2 proves *who the person is*, **not**: what sharing options the app displayed, what sites/date ranges/data classes the patient selected, whether defaults silently widened scope, whether the request was altered after issuance, or whether the app's signing keys/admin pipeline are secure. | Explicitly separate **Request Issuance** with 9 verifiable capabilities (accurate capture, fresh AAL2 binding at issuance, safe scope translation, tamper-evident issuance log, key/pipeline protection, revocation/status, patient visibility/dispute UI, ongoing governance, independent review). Allow capable apps to self-issue while lightweight/indie apps delegate to a **Certified Request Issuer**. |
| **2. Autonomous AI Agent Delegation** | IAL2 proofs a *human* once; an AI agent acts asynchronously hours or days later across multiple turns and downstream sub-agents. Passing raw user tokens turns the agent into an unbounded impersonator. | Explicit delegation tokens (**RFC 8693 `act` claim** + `may_act`), narrow task/conversation-scoped permissions, sender-constrained keys (**DPoP** / **mTLS**), and **step-up human approval** (`TASK_STATE_AUTH_REQUIRED`) for high-impact actions. |
| **3. Patient-to-Record Matching Across Sites** | IAL2 yields verified *demographics*, not a universal health ID. Real-world Record Locator Services (RLS) still return zero matches even with valid CLEAR/driver's license proofing (as documented in [*Health Skillz*](https://joshuamandel.com/blog/posts/health-skillz-why-i-built-my-own-health-record-connector-for-claude-ai-codex/), Jan 2026), or return ambiguous multi-matches. | Standardized demographic matching claims + **broker-scoped opaque `Patient.id`** + explicit `PATIENT_MATCH_AMBIGUOUS` / clarification flow + **direct SMART on FHIR portal fallback** when RLS fails. |
| **4. Organizational Identity, Clinical Role & Proxy Authority** | Knowing Jane Doe passed IAL2 does not prove she is an active cardiologist at Mercy General, an authorized PA reviewer at Acme Payer, or the legally recognized personal representative of her elderly mother. | B2B PKI/trust communities (**UDAP / TEFCA**) + **CMS NPD** NPI/affiliation lookup for clinicians/orgs; explicit **Delegation / Caregiver Verifiable Credentials** or Trust-Broker proxy artifacts for personal representatives. |
| **5. Purpose-of-Use & Minimum Necessary** | IAL2 carries zero workflow semantics—it cannot distinguish Treatment vs. Payment vs. Prior Auth vs. Research, nor stop a requester from pulling an entire chart when only one HbA1c or consultation note is needed. | Explicit `purposeOfUse` + task/conversation scope binding, selective disclosure (**RFC 9901 SD-JWT** for verifiable clinical extracts), and conversational minimum-necessary retrieval (COIN's core value proposition). |
| **6. Revocation, Continuity & Patient Auditability** | A past IAL2 proofing event provides no mechanism to invalidate a compromised app, handle app acquisition/shutdown in year five, freeze sharing, or let patients see who queried their data. | Short-lived tokens + status/revocation endpoints (e.g., OAuth Token Status List / short-lived Software Statements) + **patient-queryable disclosure logs** (FHIR `AuditEvent` / COIN Activity Record + immutable patient receipts + "freeze" control). |
| **7. Preserving Open Builder & Patient-Agent Choice** | Mandatory QHIN + App Library + CSP gating creates an "identity verification tax" that excludes solo builders, researchers, and patient-hosted agents, risking EHR-portal "absorption." | Dual-track design: CMS-Aligned Network federated path (with external Certified Request Issuers for lightweight apps) **plus** open direct SMART on FHIR escape hatch. |

### 3.4 Translating CMS-Aligned Network Criteria into Protocol Requirements

| CMS-Aligned Network / Ecosystem Expectation | Concrete Requirement for COIN-as-Written | Concrete Requirement for COIN-on-A2A (`v1.0.1`) |
| :--- | :--- | :--- |
| **Public Discovery & NPD Endpoint Publishing** | Allow unauthenticated (or public-tier) `GET /coin/v1/manifest` advertising auth schemes, trust communities, and public-criteria capability. | Serve signed `GET /.well-known/agent-card.json` (`AgentCard.signatures[]`, JCS+JWS) with `securitySchemes`, `securityRequirements`, and `coin-trust/v1` extension; register URL in CMS NPD. |
| **Patient IAL2 + AAL2 Access (No Portal-Password Wall)** | Define a standard OAuth2/OIDC profile on `POST /coin/v1/messages` accepting `cms_smart` / IAL2 claims token or OID4VP presentation + Request Issuer proof. | Declare `oauth2SecurityScheme` / `openIdConnectSecurityScheme` + `coin-trust/v1` `acceptedAssuranceLevels.patientDirected` (`ial: IAL2`, `aal: AAL2`, `fal: FAL2`), `acceptedIssuers`, and `acceptedRequestIssuers`; trigger `TASK_STATE_AUTH_REQUIRED` for step-up. |
| **Portable App Vetting (Medicare App Library)** | Support RFC 7591 DCR (or pre-ingest) consuming CMS-signed `software_statement` JWTs + runtime `private_key_jwt` + DPoP. | Reference CMS Software Statement registration endpoint / trust framework in `coin-trust/v1` `trustFrameworks`; enforce `private_key_jwt` + sender-constrained `DPoP` on A2A transport. |
| **Provider B2B Trust & NPD Verification** | Profile `#coin-http-security` & `#coin-http-setup` with HL7 UDAP X.509 trust communities, `hl7-b2b`, and inline JWS context confirmations. | Declare `mtlsSecurityScheme` and `oauth2SecurityScheme` (`clientCredentials` + UDAP/TEFCA `hl7-b2b`) on B2B skills; bind `participant` to verified org/NPI identity. |
| **Patient Matching Without Universal Patient ID** | Standardize `subject.patient` as opaque conversation/broker-scoped ID; carry verified demographics only in protected matching/token-exchange step. | Use opaque `subject` in `coin-core/v1`; pass `patientMatchContext` in `coin-trust/v1` or return `PATIENT_MATCH_AMBIGUOUS` (`google.rpc.ErrorInfo`) to trigger clarification or SMART fallback. |
| **Patient Transparency, Consent & Revocation** | Require short-lived tokens, per-request/per-audit-page re-authorization, and expose COIN Activity Records / disclosure receipts to the patient subject. | Enforce token revocation/expiry on every A2A `SendMessage`/`GetTask`; emit signed disclosure receipts in `coin-core/v1` artifacts; expose patient-scoped audit skill. |

---

## 4. Architectural Decision Framework (Six Axes)

An implementer or specification working group designing a production COIN (or COIN-on-A2A) deployment must make explicit, coherent decisions along **six architectural axes**:

### Axis 1: Trust Root & Federation Model
*Question:* How does Endpoint B verify that Caller A (an organization, an app, or an identity issuer) is legitimate without bespoke bilateral setup?
- **1a. Bilateral Pre-Configuration** (COIN `draft-3` implicit default): Manual key/endpoint exchange and standing arrangements. *Acceptable only for closed pilots or small payer-health-system pairs; fails at national scale.*
- **1b. X.509 PKI Trust Communities (HL7 UDAP / TEFCA / Carequality):** Dynamic Client Registration (DCR) and runtime auth anchored in community Certificate Authorities (CAs) with CRL/OCSP/directory checks. *Strong fit for B2B Topology B; heavy operational overhead for consumer apps.*
- **1c. Signed Software Statements & Trust Registries (CMS App Library JWTs / OpenID Federation):** A vetting authority (e.g., CMS) publishes short-lived signed JWTs asserting `software_id`, verified `jwks_uri`, and `library_status` (`active`/`suspended`/`delisted`). *No X.509 CA needed; fast revocation via short TTL; ideal for consumer apps & CMS-Aligned Networks.*
- **1d. Open / Direct Portal Registration (SMART on FHIR):** Per-EHR-vendor app registration with patient portal OAuth2 PKCE. *Essential escape hatch for solo builders and patient-owned agents.*
- **Recommendation:** Use **1b (UDAP/TEFCA + CMS NPD)** for B2B orgs, **1c (CMS Software Statements)** for vetted consumer apps, and retain **1d (SMART on FHIR)** as an open patient-controlled fallback.

### Axis 2: Credential Portability vs. Bilateral OAuth
*Question:* Does the patient/requester authenticate separately at each data holder, or carry a portable proof across the network?
- **2a. Site-Local OAuth (SMART App Launch):** Zero centralized trust broker needed; data holder runs its own login and consent UI, solving patient matching and request-capture trust locally—but breaks down when an agent must touch 5–20 health systems ("portalitis").
- **2b. Portable Network Credentials (OIDC IAL2 Claims Token / SD-JWT VC / SMART Permission Tickets):** Proof of identity and/or bounded authorization travels *with* the request (or via a broker), enabling one-ceremony cross-site access—but **shifts the burden of trustworthy request capture, patient matching, and revocation onto the credential/request issuer**.
- **Recommendation:** Support **portable credentials** for multi-site CMS-Aligned Network / brokered and B2B referral flows, paired with **site-local SMART OAuth** as a fallback when RLS/matching fails or a user prefers zero-intermediary access.

### Axis 3: Separating Identity Proofing (CSP) from Request Issuance & Agent Execution
*Question:* Where does IAL2 proofing happen, where are assertions verified, and who is accountable for capturing patient consent?
- **Monolithic App Model (Anti-Pattern for Small Apps):** Every consumer AI agent runs IAL2 via a CSP and then self-asserts patient consent/scope to data holders. *Result:* Data holders rationally distrust lightweight apps, setting ecosystem trust to the weakest implementation (the AHA / hospital pushback problem).
- **Three-Role Split (Recommended):**
  1. **Identity Proofer (CSP / Wallet):** Performs NIST IAL2 + AAL2 and signs verified identity claims (OIDC `id_token` or SD-JWT VC).
  2. **Request / Consent Issuer:** Operates the 9 trustworthy-issuance controls (captures exact choices, binds fresh AAL2, translates scope safely, maintains tamper-evident issuance log, enforces revocation/dispute UI, undergoes independent review). Large, mature platforms can self-certify as their own Request Issuer; lightweight/indie agents delegate the consent ceremony to a **Certified External Request Issuer** (e.g., a CMS-Aligned Network service or Patient Trust Authority).
  3. **Client Agent (Execution):** Receives a narrow, time-bounded, revocable delegated token/ticket and conducts the COIN/A2A conversation.

### Axis 4: Agent Delegation, Scope Binding & Human Step-Up
*Question:* How does a receiving endpoint distinguish an autonomous AI agent from a human user, bound its authority, and trigger human confirmation?
- **Never use raw impersonation** (replaying a user's unscoped session token without agent identity).
- **Always use explicit delegation:** Bind `sub` (patient or accountable clinician/org) + `act` (acting AI agent URI via **RFC 8693** Token Exchange, with nested `act` for multi-hop chains evaluated strictly per RFC 8693 §4.1: authorize only top-level `sub` + immediate `act`, log deeper hops for audit only) + sender-constrained key binding (**DPoP RFC 9449** or **mTLS RFC 8705**).
- **Narrow scope to the task/conversation:** Bind tokens to a specific `conversation_id` / `contextId`, `purposeOfUse`, and case/referral/patient scope—not wildcard `system/*.read` or perpetual `patient/*.*`.
- **Enforce Step-Up at Authority Boundaries:** Define explicit transitions where an agent *must* pause (`TASK_STATE_AUTH_REQUIRED` in A2A; explicit confirmation/review artifact in COIN) for fresh human AAL2 approval—e.g., crossing from public criteria lookup into PHI disclosure, authorizing sensitive data classes (42 CFR Part 2, behavioral health, reproductive health), filing a formal PA submission, or recording a coverage denial/approval.

### Axis 5: Bifurcating B2B Organizational Trust vs. Patient-Directed Assurance
*Question:* Should B2B exchanges (e.g., Prior Auth) and Patient-Directed exchanges share one identity mechanism?
- **No—share the *envelope and audit semantics*, bifurcate the *identity credential profile*.**
  - **B2B Profile:** Org identity via UDAP X.509 / mTLS / `private_key_jwt` + CMS NPD NPI check + `hl7-b2b` (or Tiered OAuth `udap_to` when a named clinician initiates) + cryptographic context confirmation. Patient identity is a *record-matching subject* (coverage/member ID + demographics), not an IAL2 login ceremony.
  - **Patient-Directed Profile:** Human identity via NIST IAL2+AAL2 (CSP OIDC or Wallet OpenID4VP/SD-JWT) + Certified Request Issuer proof + CMS App Library Software Statement (or direct SMART App Launch).
  - **Bridge (Caregiver / Personal Representative):** Combines a human caregiver's IAL2+AAL2 with a verifiable **Delegation / Proxy Credential** linking the caregiver to the dependent patient's subject scope.

### Axis 6: Privacy, Minimization, Anti-Correlation & Patient Auditability
*Question:* How do we prevent identity and conversational metadata from creating a surveillance graph while preserving auditability?
- **Opaque Context & Conversation Identifiers:** Never put patient names, MRNs, MBIs, or diagnostic codes into URLs, `context` URIs, `conversation_id`, or `contextId` (preserving COIN `#coin-pa-context` and `#coin-security-privacy`).
- **Selective Disclosure & Key Binding:** Use **RFC 9901 SD-JWT** with holder key binding (`cnf` / `kb-jwt`) when presenting verifiable identity or clinical extracts so only required attributes are disclosed (and enforce FHIR modifier-element non-redaction rules for clinical SD-JWTs). Acknowledge honestly that SD-JWT signatures remain linkable if the *same* credential is presented across colluding verifiers; where strong cross-verifier unlinkability is required, plan for batch-issued single-use SD-JWTs or future ZKP/BBS+ credentials.
- **FAL2 / SP 800-63C-4 Transport & Payload Confidentiality:** Encrypt any assertion carrying PII whenever it traverses an untrusted intermediary (such as a router, broker, or referee).
- **Patient-Queryable Audit & Controls (MINT Principle):** Avoid a single centralized national panopticon of all clinical conversations; instead, make every participating organization's COIN Activity Records / FHIR `AuditEvent` logs **queryable by the patient (or their authorized agent)**, return immutable disclosure receipts to the patient, and support enforceable patient sharing controls (including a network-level "freeze" with explicit break-glass/escalation rules).

---

## 5. Concrete Architectural Options to Consider

Below are **five well-defined architectural patterns** covering the full topology matrix. They are designed as composable building blocks rather than mutually exclusive silos.

### Option 1: Federated OAuth/OIDC + IAL2 CSP Assertion + Signed Software Statements (`cms_smart` Evolution)

**Target Topologies:** Topology C (Patient-Directed across CMS-Aligned Networks & Brokers); optional provider-directed IAL2 queries.
**Core Idea:** Generalize CMS Blue Button's live CMS-Aligned Network auth pattern (`client_credentials` + `private_key_jwt` + `cms_smart` + IAL2 OIDC `id_token`) by adding (a) **CMS-signed Software Statements** for zero-touch app onboarding, (b) **DPoP sender-constraining** (FAPI 2.0), and (c) an explicit **Request Issuer consent/instruction receipt** so data holders do not rely blindly on self-asserted app scope.

#### Wire-Level Sketch
```http
# Step 1: Automated Registration (once per CMS-Aligned Network / Data Holder, RFC 7591)
POST /oauth/register HTTP/1.1
Host: network-broker.example.org
Authorization: Bearer <short-lived self-signed JWT proving control of app jwks_uri>
Content-Type: application/json

{
  "software_statement": "<CMS-signed 24h JWT from https://library.medicare.gov/app-library/apps/{id}/software-statement.jwt>"
}

# Step 2: Token Exchange with IAL2 CSP Proof + Request Issuer Receipt
POST /oauth/token HTTP/1.1
Host: network-broker.example.org
DPoP: <RFC 9449 DPoP proof JWT bound to agent ephemeral key>
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials
&client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer
&client_assertion=<private_key_jwt signed by app kid with extensions.cms_smart={
    "version": "2",
    "purpose_of_use": "urn:oid:2.16.840.1.113883.5.8#PATRQT",
    "ial2_id_token": "<CSP-signed OIDC ID Token (acr=http://idmanagement.gov/ns/assurance/ial/2, aud=broker)>",
    "request_issuance_receipt": "<Certified Request Issuer signed JWT: scope, sites, expires_at, status_url, aal2_auth_time>"
  }>
&scope=coin.conversation.write patient/Observation.rs

# Step 3: Broker returns sender-constrained token + opaque broker-scoped patient ID
# { "access_token": "...", "token_type": "DPoP", "expires_in": 900, "patient": "urn:broker:patient:opaque-9f8a" }

# Step 4: COIN or COIN-on-A2A call using DPoP-bound token
POST /coin/v1/messages HTTP/1.1   # (or A2A POST /message:send)
Authorization: DPoP <access_token>
DPoP: <fresh DPoP proof with ath=sha256(access_token)>
```

- **Pros:** Directly extends shipping CMS Blue Button & TEFCA IAS production patterns; eliminates manual per-network app re-vetting without running an X.509 CA; cleanly separates CSP proofing from Request Issuance; avoids national UPI via broker-scoped opaque `patient` IDs.
- **Cons:** Requires CSPs to issue audience-restricted tokens (FAL2) or rely on a broker as RP; still relies on demographic matching at the broker/responder (RLS failure risk); requires CMS to publish signed Software Statements and establish Request Issuer accreditation.
- **Maturity (2026):** **High** (core `cms_smart` + `private_key_jwt` + IAL2 OIDC in production; DPoP RFC 9449 final; Software Statements & Request Issuer receipts are straightforward JWT extensions).
- **CMS-Alignment Fit:** **Excellent (Primary Fit for CMS-Aligned Networks).**

---

### Option 2: Verifiable Credential / OpenID4VP 1.0 + SD-JWT (RFC 9901) + RFC 8693 Agent Token Exchange

**Target Topologies:** Topology C (High-Privacy Patient-Directed) and Topology D (Caregiver/Personal Representative & Multi-Hop Autonomous Agent Delegation).
**Core Idea:** Align with **NIST SP 800-63C-4 subscriber-controlled wallets**. The patient (or caregiver) holds a reusable, holder-bound **SD-JWT Verifiable Credential** (issued by an IAL2 CSP, state mDL authority, or caregiver Trust Broker). When an AI agent needs access, the relying party issues an **OpenID4VP 1.0** request; the user selectively discloses *only* the minimum required claims (with a fresh AAL2 key-binding JWT `kb-jwt`), and an Authorization Server uses **RFC 8693 Token Exchange** to mint a short-lived, DPoP-bound, **explicitly delegated** agent token carrying both `sub` (patient) and `act` (AI agent).

#### Wire-Level Sketch
```json
// Step 1: Data Holder / A2A Server pauses with OpenID4VP 1.0 DCQL request (inside TASK_STATE_AUTH_REQUIRED)
{
  "protocol": "openid4vp-v1",
  "dcql_query": {
    "credentials": [
      {
        "id": "ial2_identity",
        "format": "dc+sd-jwt",
        "meta": { "vct_values": ["https://trust.cms.gov/vct/ial2-identity/v1"] },
        "claims": [
          { "path": ["given_name"] },
          { "path": ["family_name"] },
          { "path": ["birthdate"] },
          { "path": ["assurance_level"] }
        ]
      }
    ]
  },
  "nonce": "n-0S6_WzA2Mj",
  "response_uri": "https://provider.example.org/oid4vp/response"
}
```
```json
// Step 2: After Wallet returns SD-JWT + disclosures + fresh kb-jwt (proving AAL2 holder binding),
// STS mints an RFC 8693 Delegated Access Token for the AI Agent:
{
  "iss": "https://auth.provider.example.org",
  "sub": "urn:provider:patient:opaque-44b1",
  "aud": "https://agent.provider.example.org",
  "exp": 1795015000,
  "scope": "coin:conversation:read-write",
  "coin_conversation_id": "urn:example:conversation:medrec-99",
  "purpose_of_use": "PATRQT",
  "assurance": { "ial": "IAL2", "aal": "AAL2", "wallet_kb": true },
  "act": {
    "sub": "https://patient-agent.example.com/agents/care-coordinator",
    "may_act_verified": true
  },
  "cnf": {
    "jkt": "0ZcOCORZNYy-DWpqq30jZyJGHTN0d2HglBV3uiguA4I"
  }
}
```
*(For a caregiver/personal representative, `sub` remains the dependent patient, `act.sub` is the caregiver's agent, and a verified `proxy_principal` / delegation VC reference attests the caregiver's legal authority.)*

- **Pros:** Strongest privacy/minimization (user hides address/ID numbers via RFC 9901 SD-JWT); native support for **caregiver/proxy delegation** and **multi-hop agent accountability** (`act` claim); directly implements NIST SP 800-63C-4 subscriber-controlled wallets; supports verifiable clinical extracts (SD-JWT FHIR Bundles with modifier safety) inside COIN `SUPPLY` items.
- **Cons:** Wallet UX and cross-OS browser APIs (W3C Digital Credentials API) are still maturing (iOS mdoc constraints vs. Android flexibility, as Josh noted in *SMART Health Check-in Protocol*); SD-JWT reuse across colluding verifiers remains cryptographically linkable until batch issuance or ZKP/BBS+ matures; higher implementation lift for healthcare responders.
- **Maturity (2026):** **Moderate / Emerging** (RFC 9901 final, OpenID4VP 1.0 final, RFC 8693 mature; healthcare wallet/CSP issuance & verifier adoption ramping in 2026–2027).
- **CMS-Alignment Fit:** **High (Strategic Target for 2027–2028; explicitly anticipated by SP 800-63C-4 and CMS mDL/digital-credential references).**

---

### Option 3: TEFCA / HL7 UDAP Security IG (X.509 Trust Communities + `hl7-b2b` / Tiered OAuth)

**Target Topologies:** Topology B (B2B Provider ↔ Payer Prior Auth, Provider ↔ Provider Discharge Med-Rec/Referrals, Delegated Review Services) and Topology D (Clinician-in-the-Loop cross-org exchange).
**Core Idea:** Use the **HL7 FHIR UDAP Security IG (SSRAA)** and **TEFCA Facilitated FHIR** trust stack to eliminate COIN `draft-3`'s bilateral pre-configuration bottleneck for organizations, while upgrading COIN's fragile `authenticated_setup_record` URI to a **JWS-signed confirmation** chained to the organization's UDAP X.509 certificate (and verified against the **CMS National Provider Directory**).

#### Wire-Level Sketch
```http
# Step 1: Discover trust community & registration endpoint (or via A2A AgentCard coin-trust/v1)
GET /.well-known/udap HTTP/1.1
Host: payer.example.org

# Step 2: Dynamic Client Registration signed with org X.509 cert (x5c) from TEFCA / CMS-Aligned CA
POST /udap/register HTTP/1.1
# software_statement JWS signed by Provider Org cert -> verifies CA chain, CRL/OCSP, and CMS NPD NPI

# Step 3: B2B Token Request with hl7-b2b extension (or Tiered OAuth udap_to for named clinician)
POST /oauth/token HTTP/1.1
Host: payer.example.org
# (Over mTLS RFC 8705)
grant_type=client_credentials
&client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer
&client_assertion=<JWS signed by Provider Org cert, with extensions: {
  "hl7-b2b": {
    "version": "1",
    "organization_id": "urn:oid:2.16.840.1.113883.4.6#1234567890",
    "organization_name": "Mercy General Hospital",
    "purpose_of_use": ["urn:oid:2.16.840.1.113883.5.8#HPAYMT"],
    "subject_id": "urn:example:coverage:demo-17",
    "user_person": { "npi": "1987654321", "role": "ordering-clinician" }
  }
}>
&scope=coin.pa.prepare coin.conversation.write
```
```json
// Step 4: Upgraded portable COIN context confirmation (resolving conversation.schema.json gap)
{
  "participant": "urn:oid:2.16.840.1.113883.4.6#1234567890",
  "actor": "https://mercy.example.org/agents/pa-prep-v2",
  "confirmed_at": "2026-11-19T13:55:00Z",
  "basis": { "standing_arrangement": { "id": "urn:tefca:common-agreement", "standing-arrangement-version": "2.1" } },
  "evidence": {
    "jws_confirmation": "<RFC 7515 JWS over RFC 8785 JCS(context_without_confirmations) signed with UDAP x5c cert>"
  }
}
```

- **Pros:** Battle-tested in TEFCA Facilitated FHIR & HL7 FAST/UDAP; eliminates bilateral N×M org registration; maps cleanly to Provider ↔ Payer Prior Auth (CMS-0057-F) and Provider ↔ Provider care transitions; `udap_to` Tiered OAuth seamlessly brings in clinician home-IdP authentication without cross-site accounts; JWS confirmations eliminate COIN's fragile live-custodian dereference.
- **Cons:** Does **not** solve consumer/patient-facing IAL2 workflows or indie apps (X.509 CA onboarding is too heavy for consumer/solo builders); `hl7-b2b` alone still tends toward coarse organizational trust unless combined with case-scoped authorization artifacts (Option 5).
- **Maturity (2026):** **High** (HL7 UDAP Security IG STU2 + TEFCA Facilitated FHIR in active production rollout).
- **CMS-Alignment Fit:** **High for B2B / Provider-Payer & TEFCA QHIN alignment** (complemented by Option 1 for consumer access).

---

### Option 4: A2A-Native Layered Auth & `TASK_STATE_AUTH_REQUIRED` Step-Up Binding ("COIN-on-A2A Trust Profile")

**Target Topologies:** **All four topologies (A + B + C + D)** in a unified conversational agent protocol.
**Core Idea:** Instead of reinventing discovery, transport auth, and session handshakes inside a bespoke HTTP binding (as COIN `draft-3` attempts), run COIN's healthcare exchange semantics as a thin extension pair over **A2A `v1.0.1` (`lf.a2a.v1`)**—specifically `https://coin-interop.org/a2a/extensions/coin-core/v1` and `https://coin-interop.org/a2a/extensions/coin-trust/v1`. This lets a single agent seamlessly support **unauthenticated Topology A discovery** (public payer criteria) and **dynamically step up via `TASK_STATE_AUTH_REQUIRED`** into Topology B (UDAP B2B), Topology C (IAL2 / `cms_smart` / OID4VP / SMART launch), or Topology D (human approval / caregiver proxy) the moment a task crosses a PHI or decision boundary.

#### Wire-Level Sketch (Aligned Verbatim with `02-a2a-comparison-and-reframing.md`)
```json
// 1. Public, JWS-signed AgentCard at GET /.well-known/agent-card.json
//    (Abbreviated ProtoJSON excerpt; see 02-a2a-comparison-and-reframing.md §B.4 for complete AgentCard.)
{
  "name": "Acme Payer Prior-Auth & Coverage Agent",
  "description": "Public Layer-2 coverage criteria lookup and authenticated patient/provider prior authorization exchange.",
  "version": "1.0.0",
  "supportedInterfaces": [
    { "url": "https://pa-agent.acme-payer.example.org/a2a", "protocolBinding": "HTTP+JSON", "protocolVersion": "1.0" }
  ],
  "securitySchemes": {
    "udap_b2b": {
      "oauth2SecurityScheme": {
        "flows": {
          "clientCredentials": {
            "tokenUrl": "https://auth.acme-payer.example.org/oauth/token",
            "scopes": { "coin:pa:prepare": "Exchange PA evidence", "coin:pa:decisions": "Receive PA decisions" }
          }
        }
      }
    },
    "patient_smart": {
      "oauth2SecurityScheme": {
        "flows": {
          "authorizationCode": {
            "authorizationUrl": "https://auth.acme-payer.example.org/authorize",
            "tokenUrl": "https://auth.acme-payer.example.org/oauth/token",
            "pkceRequired": true,
            "scopes": { "patient/Coverage.rs": "Read coverage", "coin:patient:inquiry": "Patient PA/coverage dialogue" }
          }
        }
      }
    },
    "org_mtls": { "mtlsSecurityScheme": { "description": "TEFCA / CMS-Aligned UDAP mutual TLS" } }
  },
  "skills": [
    {
      "id": "public-coverage-criteria",
      "name": "Public Layer-2 Medical Necessity Criteria Lookup",
      "description": "Returns public, non-PHI medical necessity criteria and policy revisions under CMS-0057-F.",
      "tags": ["prior-authorization", "public-criteria", "no-phi"],
      "securityRequirements": []
    },
    {
      "id": "patient-specific-pa",
      "name": "Patient-Specific Prior Authorization Exchange",
      "description": "Authenticated evidence preparation, clarification, and decision reporting for a specific member.",
      "tags": ["prior-authorization", "phi", "cms-0057-f"],
      "securityRequirements": [
        { "schemes": { "udap_b2b": { "list": ["coin:pa:prepare"] }, "org_mtls": { "list": [] } } },
        { "schemes": { "patient_smart": { "list": ["coin:patient:inquiry"] } } }
      ]
    }
  ],
  "capabilities": {
    "extensions": [
      { "uri": "https://coin-interop.org/a2a/extensions/coin-core/v1", "required": true },
      {
        "uri": "https://coin-interop.org/a2a/extensions/coin-trust/v1",
        "required": true,
        "params": {
          "trustFrameworks": ["https://cms.gov/trust/cms-aligned-network/v1", "https://udap.org/profiles/b2b/v1"],
          "acceptedAssuranceLevels": {
            "patientDirected": { "ial": "IAL2", "aal": "AAL2", "fal": "FAL2" },
            "b2bOrg": { "orgTrust": "udap-x509-mtls" }
          },
          "acceptedIssuers": ["https://api.id.me/oidc", "https://auth.clearme.com", "https://secure.login.gov", "https://trust-anchor.udap.example.org"],
          "acceptedRequestIssuers": ["https://consent-broker.cms-aligned.example.gov"],
          "delegationModes": ["rfc8693-act", "smart-on-fhir-patient", "hl7-b2b-user-assertion", "cms-smart", "permission-ticket"],
          "stepUpMethods": ["smart-oauth-pkce", "oid4vp-ial2-sd-jwt", "signed-consent-ticket"]
        }
      }
    ]
  },
  "signatures": [ { "protected": "<JWS header>", "signature": "<RFC 7515 JWS over RFC 8785 JCS(AgentCard)>" } ]
}
```
```json
// 2. Dynamic Step-Up when conversation moves from public criteria to patient PHI
// Server transitions Task to TASK_STATE_AUTH_REQUIRED with structured challenge:
{
  "id": "task-pa-8821",
  "contextId": "ctx-opaque-7c31",
  "status": {
    "state": "TASK_STATE_AUTH_REQUIRED",
    "message": {
      "messageId": "msg-stepup-01",
      "role": "ROLE_AGENT",
      "extensions": ["https://coin-interop.org/a2a/extensions/coin-trust/v1"],
      "parts": [{ "text": "Public criteria retrieved. Patient-specific coverage check requires IAL2/AAL2 verification or SMART authorization." }],
      "metadata": {
        "https://coin-interop.org/a2a/extensions/coin-trust/v1": {
          "authChallenge": {
            "requiredAssurance": { "ial": "IAL2", "aal": "AAL2" },
            "purposeOfUse": "PATRQT",
            "methods": ["oid4vp-ial2-sd-jwt", "signed-consent-ticket", "smart-oauth-pkce"],
            "presentationRequestUri": "https://auth.acme-payer.example.org/oid4vp/req/991a",
            "redirectUri": "https://consent-broker.cms-aligned.example.gov/authorize?req=991a",
            "expiresAt": "2026-11-19T14:15:00Z"
          }
        }
      }
    }
  }
}
```
```json
// 3. Resumed Message carrying delegated trust metadata (transport carries DPoP/OAuth token)
{
  "messageId": "msg-resume-02",
  "contextId": "ctx-opaque-7c31",
  "role": "ROLE_USER",
  "extensions": ["https://coin-interop.org/a2a/extensions/coin-trust/v1"],
  "parts": [
    { "text": "IAL2/AAL2 verification and consent completed; proceed with member-specific coverage eligibility check." }
  ],
  "metadata": {
    "https://coin-interop.org/a2a/extensions/coin-trust/v1": {
      "delegation": {
        "actingOnBehalfOf": "urn:broker:patient:opaque-9f8a",
        "tokenClaimRef": "rfc8693:act",
        "permissionTicket": "urn:consent:cms-aligned:ticket-2026-0042",
        "patientMatchContext": { "matchScope": "broker-opaque-id", "issuer": "https://network-broker.example.org" }
      }
    }
  }
}
```
*(Failures return standard `google.rpc.ErrorInfo` with `domain: "coin-interop.org"` and reason codes `INSUFFICIENT_ASSURANCE_LEVEL`, `DELEGATION_INVALID`, `CONSENT_REQUIRED`, `PATIENT_MATCH_AMBIGUOUS`, `PURPOSE_NOT_AUTHORIZED`, or `MESSAGE_ID_CONFLICT`.)*

- **Pros:** Solves Topology A → B/C/D progressive trust natively on one wire protocol; eliminates COIN's manifest/setup/security omissions by inheriting A2A `v1.0.1` `securitySchemes`, per-skill `securityRequirements`, signed `AgentCard` (already using JCS+JWS!), and `TASK_STATE_AUTH_REQUIRED`; cleanly composes with Options 1, 2, 3, and 5 as pluggable auth backends.
- **Cons:** A2A `v1.0.1` deliberately delegates actual token issuance/verification to OAuth/OIDC/mTLS middleware—so `coin-trust/v1` still depends on selecting concrete token profiles (Options 1/2/3/5) and requires enforcing A2A's security isolation invariant (never harvesting or blindly forwarding credentials across chained tasks).
- **Maturity (2026):** **Moderate-High** (A2A `v1.0.1` released May 2026; `coin-trust/v1` is a clean, minimal profile extension ready for HL7 Connectathon / Argonaut piloting).
- **CMS-Alignment Fit:** **Very High (Best unified protocol container for CMS-0057-F + CMS-Aligned Networks).**

---

### Option 5: Dual-Track Patient-First Hybrid (Direct SMART Escape Hatch + Portable Permission Tickets)

**Target Topologies:** Topology C (Indie / Patient-Owned Agents & RLS-Failure Fallback) and Topology B/D (Fine-Grained Case-Scoped Authorization: Referrals, Public Health Loopback, Research, Caregivers).
**Core Idea:** Directly addresses two structural risks highlighted across Josh Mandel's work ([*Authorization as a Network Scaling Problem*](https://joshuamandel.com/blog/posts/authorization-as-a-network-scaling-problem/), *Health Skillz*, *Interoperability vs. Absorption*):
1. **Never make QHIN/CSP/App-Library intermediation the *only* door.** Every provider/payer COIN or A2A endpoint must retain a **direct SMART on FHIR (OAuth2 PKCE) escape hatch** so a patient running a local/indie agent—or hitting a zero-match RLS failure after CLEAR/ID.me proofing—can authenticate directly at their portal and talk to the endpoint without gatekeepers.
2. **Replace binary B2B/app trust with portable, case-scoped Permission Tickets (Argonaut / SMART Permission Tickets / Patient Trust Authorities).** When a referral is created, a reportable condition is filed, a prior-auth episode opens, or a patient enrolls in a study or designates a caregiver, the originating authority mints a short-lived, revocable, signed **Permission Ticket** scoped strictly to *that specific task/case/patient/time-window*. The recipient presents that ticket on COIN or A2A calls—eliminating both blanket "trust me for all patients" B2B queries and site-by-site admin configuration.

#### Wire-Level Sketch
```json
// Signed SMART Permission Ticket (carried via OAuth token exchange or coin-trust/v1 delegation.permissionTicket)
{
  "iss": "https://trust-issuer.example.org",
  "jti": "urn:uuid:7f21c3a0-91b4-4d6e-a12f-9083a2210b4c",
  "iat": 1795010000,
  "exp": 1795614800,
  "sub": "urn:issuer:patient:opaque-9f8a",
  "purpose_of_use": "REFERRAL",
  "authorized_scope": {
    "target_orgs": ["urn:oid:2.16.840.1.113883.4.6#1234567890"],
    "resources": ["ServiceRequest/ref-442", "DiagnosticReport?category=LAB&date=ge2026-05-01"],
    "actions": ["coin:request", "coin:supply"]
  },
  "delegated_to": {
    "participant": "urn:example:cbo:local-food-bank-or-specialist",
    "actor_jkt": "k9pL2...DPoP-thumbprint"
  },
  "issuance_evidence": {
    "captured_at": "2026-11-19T13:50:00Z",
    "aal": "AAL2",
    "patient_audit_uri": "https://trust-issuer.example.org/patient/disclosures/7f21c3a0",
    "status_list_uri": "https://trust-issuer.example.org/status/tickets#4091"
  }
}
```

- **Pros:** Solves the **network authorization scaling problem** (fine-grained, non-binary, case-scoped trust without bilateral admin screens); prevents vendor "absorption" and keeps indie/patient-owned agents viable; provides graceful degradation when IAL2+RLS matching fails; natively encodes revocation (`status_list_uri`) and patient audit visibility (`patient_audit_uri`).
- **Cons:** SMART Permission Tickets are still an emerging 2026 Argonaut / ecosystem design pattern (not yet a balloted HL7 normative standard); requires data holders to support both federated and direct OAuth paths.
- **Maturity (2026):** **Hybrid** (Direct SMART on FHIR PKCE is **Very High / Universal** via ONC HTI-1/Cures certification; portable Permission Tickets are **Early / 2026 Argonaut incubation**).
- **CMS-Alignment Fit:** **High (Directly complements CMS-Aligned Networks & Patient Preferences/Consent Workgroup).**

---

### Comparative Decision Matrix Across All Five Options

| Criterion | Opt 1: Federated `cms_smart` + IAL2 + Software Statements | Opt 2: OpenID4VP 1.0 + SD-JWT + RFC 8693 | Opt 3: TEFCA / HL7 UDAP (`hl7-b2b` / `udap_to`) | Opt 4: COIN-on-A2A Layered Auth + Step-Up | Opt 5: Direct SMART Fallback + Permission Tickets |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary Topologies** | C (Patient-Directed via Network/Broker) | C, D (Privacy-First Patient, Caregiver, Multi-Hop Agent) | B, D (B2B PA, Referrals, Clinician-in-Loop) | **A, B, C, D** (Unified Protocol Container) | C (Indie/Fallback), B/D (Case-Scoped Referrals/Research) |
| **Core Wire Standards** | OAuth2 `client_credentials`, `private_key_jwt`, DPoP, OIDC IAL2, RFC 7591 Software Statement | OpenID4VP 1.0, RFC 9901 SD-JWT, RFC 8693 (`act`), DPoP | HL7 UDAP Security IG, X.509, mTLS (RFC 8705), `hl7-b2b`, `udap_to`, JWS | A2A `v1.0.1` `securitySchemes`, signed `AgentCard`, `coin-trust/v1`, `TASK_STATE_AUTH_REQUIRED` | SMART App Launch (PKCE) + Signed Permission Tickets + Status List |
| **Satisfies NIST IAL2/AAL2?** | Yes (CSP OIDC `id_token`) | Yes (Wallet SD-JWT + `kb-jwt`; SP 800-63C-4) | Optional (Provider IAL2+AAL2 + NPD for Treatment) | Yes (negotiates Opt 1, 2, or 5 dynamically) | SMART uses portal login; Tickets bind fresh AAL2/IAL2 |
| **Solves Request Issuance Trust?** | Yes (when paired w/ Request Issuer receipt) | Strong (wallet displays exact DCQL claims) | N/A for B2B; policy-driven | Yes (exposes `acceptedRequestIssuers` & step-up) | Yes (portal consent locally; issuer audit URI in ticket) |
| **Solves Autonomous Agent Delegation?** | Partial (app-level; add RFC 8693 `act` for sub-agents) | **Strong** (native RFC 8693 `act` + `cnf` + caregiver VC) | Partial (org-level `hl7-b2b`; add `act` for agent identity) | **Strong** (carries `delegation` metadata + step-up gates) | **Strong** (ticket strictly bounds task/case/TTL) |
| **Solves Patient Matching?** | Broker/Responder matches IAL2 demographics → opaque ID | Responder matches selectively disclosed claims → opaque ID | Coverage/Member ID + demographic cross-walk | Supports opaque ID + `PATIENT_MATCH_AMBIGUOUS` clarification | Direct SMART solves natively (portal login); Tickets carry verified subject |
| **Solves B2B Org Trust?** | No (consumer app focus) | Partial (needs org issuer trust) | **Strong** (UDAP X.509 + TEFCA + CMS NPD) | **Strong** (delegates to Opt 3 per skill) | Partial (for non-clinical/CBO referrals without BAA) |
| **Open to Indie / Local Agents?** | Only via Certified Request Issuer | Yes (if wallet/verifier allows public clients) | No (X.509 CA + QHIN barrier) | Yes (supports multi-scheme skills incl. SMART) | **Yes (Core Design Goal)** |
| **2026 Maturity** | High | Moderate / Emerging | High | Moderate-High | High (SMART) / Early (Tickets) |
| **CMS-Alignment Fit** | **Primary (Consumer)** | **Strategic (2027+)** | **Primary (B2B/TEFCA)** | **Primary (Protocol Layer)** | **Critical Complement** |

---

## 6. Scenario Walkthrough: Why Prior Auth ≠ Trial Matching ≠ Guideline Consult ≠ Cardiology Consult

Abstract security matrices hide how sharply trust requirements diverge across real clinical workflows. Walking the four concrete healthcare scenarios through our topology and option set shows why **no single identity mechanism (and certainly not "just require IAL2") works across all four**:

### Comparative Summary Across the Four Use Cases

| Dimension | 1. Prior Authorization (Provider ↔ Payer) | 2. Clinical Trial Matching (Patient/Clinician ↔ Sponsor/Trial) | 3. Guideline Consultation (Clinician ↔ Medical Society Agent) | 4. Specialist Clinical Consult (PCP/Hospitalist ↔ Cardiology) |
| :--- | :--- | :--- | :--- | :--- |
| **Topology Path** | **A → B → D** (Public criteria → B2B PA exchange → HITL filing/decision) | **A → C → D** (Public criteria → Patient-directed EHR pull + minimal disclosure → explicit enrollment opt-in) | **A** (Public / subscription rules & de-identified Q&A; **no PHI**) | **B + D** (Cross-org Treatment eConsult + case-scoped pullback + HITL order sign-off) |
| **HIPAA / Legal Basis** | HIPAA Payment (`HPAYMT`) + CMS-0057-F | **Not HIPAA TPO** (sponsor often non-covered entity); HIPAA Right of Access + explicit patient authorization | Public clinical knowledge / society license (no PHI disclosure) | HIPAA Treatment (`TREAT`) + CMS-Aligned / TEFCA Treatment |
| **Where IAL2 Applies (and Where It Doesn't)** | **Does NOT apply** to patient (backend workflow); optional for individual clinician portal fallback. | Applies to **patient pulling own EHR records** (CMS-Aligned Network / TEFCA IAS); **must NOT** force identity disclosure to trial sponsor during screening. | **Must NOT** send patient IAL2 (privacy violation / over-collection). Optional clinician entitlement check only. | **Provider IAL2 + AAL2 + CMS NPD NPI** (for direct clinician cross-network access) rather than patient IAL2. |
| **Primary Options** | **Opt 4** (`coin-trust/v1` step-up) + **Opt 3** (UDAP `hl7-b2b` / mTLS / NPD) | **Opt 1** (`cms_smart` + Request Issuer) or **Opt 5** (SMART fallback) for EHR pull + **Opt 2** (SD-JWT selective disclosure) for sponsor | **Opt 4** (`securityRequirements: []` or subscription `httpAuthSecurityScheme`) | **Opt 3** (UDAP / `udap_to` + NPD) + **Opt 5** (Referral Permission Ticket) + **Opt 4** (HITL step-up) |
| **Hardest Trust Seam** | Proving org/payer authority, matching member coverage, binding automated approval / human review (`#coin-pa-decisions`). | Preventing sponsor over-collection & re-identification; trustworthy Request Issuance for longitudinal research consent. | Preventing accidental PHI leakage into a non-BAA external guideline agent. | Avoiding blanket cross-org chart fishing without bilateral BAA; ensuring provisional specialist agent advice never silently alters clinical orders. |

---

### 6.1 Scenario 1: Prior Authorization (Provider Agent ↔ Payer Agent)
*Workflow:* Provider prepares a lumbar MRI or specialty infusion PA under CMS-0057-F, clarifies ambiguous medical-necessity criteria, supplies targeted clinical notes, and receives a formal determination.

1. **Turn 1 — Public Policy Discovery (Topology A, Option 4):** Provider agent fetches payer's JWS-signed `/.well-known/agent-card.json` and calls `public-coverage-criteria` (`securityRequirements: []`) to retrieve Layer-2 clinical necessity criteria. **No patient identity, no IAL2, no bilateral setup.**
2. **Turn 2 — Patient-Specific Preparation & Evidence Exchange (Topology B, Option 3 + Option 4):** Crossing into patient-specific coverage verification and chart evidence triggers `TASK_STATE_AUTH_REQUIRED` (or upfront B2B auth). Provider agent authenticates via **HL7 UDAP `client_credentials` + mTLS + `hl7-b2b`** (`organization_id` NPI verified in CMS NPD, `purpose_of_use: HPAYMT`, `actor` URI of provider agent). Patient identity is resolved via **member/coverage ID + demographics** (`patientMatchContext`); an ambiguous match returns `PATIENT_MATCH_AMBIGUOUS` (`google.rpc.ErrorInfo`), limiting the turn strictly to identity clarification (preserving COIN `#coin-pa-context`).
3. **Turn 3 — Submission, Automated Approval, or Peer-to-Peer Escalation (Topology D):** Neither COIN receipts nor A2A task `completed` state constitutes a PA filing or coverage decision. Moving from `pa.prepare` to formal submission or recording a payer determination requires explicit `actor` delegation (`rfc8693:act`) and a linked human/delegated authority record (`#coin-pa-decisions`).
4. **Why IAL2 fails here:** Asking a patient to complete a live ID.me/CLEAR liveness ceremony so their oncologist's EHR can run a prior-auth check breaks clinical workflow; trust here is **organizational + NPI + coverage-scoped B2B**.

### 6.2 Scenario 2: Clinical Trial Matching (Patient-Directed or Clinician Agent ↔ Trial / Sponsor Agent)
*Workflow:* A patient with Type 2 diabetes (or rare disease) uses an AI agent of their choice to screen eligibility across multiple clinical trial agents and optionally share verified eligibility evidence with a trial site.

1. **Turn 1 — Anonymous Protocol Screening (Topology A, Option 4):** The patient's agent queries Trial Agent's public `trial-eligibility-screening` skill (`securityRequirements: []`) with **zero PII** (only non-identifying clinical predicates: *"T2DM, HbA1c 8.5%, age 50–55, no prior GLP-1 contraindication"*).
2. **Turn 2 — Patient-Directed Record Pull from EHRs (Topology C, Option 1 + Option 5 Fallback):** To confirm recent HbA1c, eGFR, and pathology from two hospitals, the patient's agent pulls records from a **CMS-Aligned Network** using **Option 1** (CMS Software Statement + `private_key_jwt` + DPoP + CSP **IAL2+AAL2** token + **Certified Request Issuer** consent receipt showing the patient authorized *"labs & diagnoses from last 12 months for trial screening"*). If RLS returns zero matches (the real-world *Health Skillz* failure mode) or the patient runs a self-hosted indie agent, the flow degrades cleanly to **Option 5 (direct SMART on FHIR PKCE)**.
3. **Turn 3 — Privacy-Preserving Verification to Sponsor (Topology C → D, Option 2 + Option 4 Step-Up):** Because the trial sponsor is typically *not* a HIPAA Covered Entity, the patient's agent should **not** dump a full C-CDA or patient IAL2 token to the sponsor. Instead, it presents a selectively disclosed **RFC 9901 SD-JWT** (verifying issuer-signed HbA1c = 8.5% and eGFR while redacting name, MRN, address, and unrelated notes, preserving FHIR modifier safety). Only if the patient matches and explicitly approves enrollment referral does the agent step through **`TASK_STATE_AUTH_REQUIRED`** (fresh AAL2) to release contact info or mint a longitudinal, revocable **Permission Ticket (Option 5)** for the trial site.
4. **Why Trial Matching ≠ Prior Auth:** There is no HIPAA TPO right for a sponsor to pull charts; **IAL2 belongs on the patient-to-EHR read leg**, paired with **Trustworthy Request Issuance** and **SD-JWT selective disclosure** on the patient-to-sponsor leg.

### 6.3 Scenario 3: Guideline Consultation (Clinician Agent ↔ Medical Society / Specialty Guideline Agent)
*Workflow:* A clinician's agent queries a specialty society RAG agent (e.g., 2025 ESC/EACTS Cardiology Guidelines) about post-catheterization PCI management for a complex lesion, going through multi-turn clarifying questions (*"What is the proximal LAD stenosis % and LVEF?"*).

1. **Turn 1–N — Public or Subscription Clinical Reasoning Without PHI (Topology A, Option 4):** The guideline agent advertises `securityRequirements: []` (open society guideline) or a simple institutional/clinician license token (`oauth2SecurityScheme` / `httpAuthSecurityScheme` verified via CMS NPD NPI for licensed-clinician tiers).
2. **Strict Data Minimization Boundary (Axis 6):** **Patient identity (IAL2, name, DOB, MRN) must NEVER cross the wire** in a standard guideline consult. The clinician's local harness/agent fetches FHIR data internally via SMART on FHIR/MCP, strips identifiers, and sends only de-identified clinical parameters (*"proximal LAD 90% stenosis, LVEF 55%, recent DES"*).
3. **Conditional Step-Up Only If Institutional BAA Applies:** If a health system deploys a private, BAA-covered guideline/CDS agent that *is* authorized to inspect identifiable charts directly, it advertises `udap_b2b` + `org_mtls` in `securitySchemes` and verifies explicit institutional scope—never relying on patient IAL2.
4. **Why Guideline Consult ≠ Cardiology Consult / PA:** Injecting patient identity or IAL2 into a medical-society guideline lookup actively *degrades* privacy and adds pointless friction.

### 6.4 Scenario 4: Specialist Clinical Consultation (PCP / Hospitalist Agent ↔ Cardiology Specialist Agent)
*Workflow:* A rural PCP's agent initiates an asynchronous eConsult with an academic medical center's Cardiology Specialist Agent for chest pain / post-discharge medication discrepancy; the specialist agent asks diagnostic sub-questions (ECG, troponin trend, echocardiogram), offers provisional clinical guidance, and escalates to a human cardiologist.

1. **Turn 1 — Cross-Org Treatment Authentication Without Bilateral BAA (Topology B, Option 3 + CMS NPD):** The PCP and academic cardiology center have no pre-configured bilateral integration. The PCP's agent authenticates via **HL7 UDAP (`hl7-b2b`, `purpose_of_use: TREAT`)** anchored in a TEFCA / CMS-Aligned Network trust community—or, for a solo/rural clinician without enterprise PKI, via **CMS-Aligned Provider IAL2 + AAL2 + CMS National Provider Directory (NPD) active-NPI verification** (`udap_to` Tiered OAuth).
2. **Turn 2 — Case-Scoped Clinical Pullback via Referral Permission Ticket (Topology B → D, Option 5):** When the Cardiology Agent needs clarifying sub-items (the prior echocardiogram and 6-month med list), blanket network-wide Treatment queries raise hospital over-access concerns. Instead, the PCP's opening consult carries a **Referral Permission Ticket (Option 5)** scoped strictly to *this patient*, *this consult `ServiceRequest`*, and *relevant cardiac data classes* with a 14-day TTL and revocation handle—giving the Cardiology Agent narrow, auditable pullback authority without local EHR accounts.
3. **Turn 3 — Provisional Advice & Mandatory Clinician HITL Boundary (Topology D, Option 4):** Throughout embedded diagnostic subpaths, every message carries `delegation` (`actingOnBehalfOf` = PCP / Cardiologist NPI, `tokenClaimRef = rfc8693:act`) so both sides know which statements are LLM-drafted synthesis vs. attending-cardiologist sign-off. When the consultation transitions from provisional advice to a concrete treatment/order recommendation or formal consult note, **`TASK_STATE_AUTH_REQUIRED` (or explicit HITL approval artifact)** requires fresh clinician AAL2 sign-off before committing to the patient's chart—and emits an immutable disclosure receipt visible in the patient's audit log.
4. **Why Cardiology Consult ≠ Prior Auth & ≠ Guideline Consult:** Unlike Guideline Consult, it carries live PHI requiring Treatment authority and cross-org patient matching; unlike Prior Auth, it relies on **Provider/Clinician identity (UDAP/NPD/Provider IAL2)** and **case-scoped Referral Permission Tickets** rather than payer coverage/HPAYMT contracts, and requires **clinician-in-the-loop accountability** across fluid diagnostic subpaths.

---

## 7. Concrete Mapping onto Both COIN-as-Written and COIN-on-A2A

### 7.1 Minimal Wire Additions Required for MITRE COIN `draft-3` (As Written)

If an ecosystem deploys MITRE's native HTTP/JSON binding (`urn:coin:binding:http-json`, `draft-3`) without rebasing on A2A, **six surgical changes** are required to close its identity and CMS-alignment gaps without breaking its core message semantics:

1. **Public/Layered `GET /coin/v1/manifest` (`static/schemas/http.schema.json#L16-L97`):** Allow unauthenticated discovery for public capabilities and add an optional `security` / `trust` object declaring supported OAuth/OIDC/UDAP/mTLS endpoints, `trust_frameworks`, `accepted_assurance_levels`, `csps`, and `accepted_request_issuers`.
2. **Concrete Transport Auth Profile on `POST /coin/v1/messages` (`#coin-http-security`):** Normatively profile two interoperable auth modes rather than leaving auth undefined:
   - *B2B Mode:* mTLS (RFC 8705) + UDAP `client_credentials` (`hl7-b2b`) / OAuth2 Bearer or DPoP access token.
   - *Patient-Directed Mode:* `Authorization: DPoP <access_token>` (RFC 9449) minted via Option 1 (`cms_smart` + IAL2 + Request Issuer receipt), Option 2 (OpenID4VP + RFC 8693 `act`), or Option 5 (SMART PKCE).
3. **Fix the `conversation.schema.json` Confirmation Contradiction (`static/schemas/conversation.schema.json#L353-L366`):** Expand `confirmation.evidence` (`oneOf`) to allow inline **RFC 7515 JWS signatures** over `JCS(context_without_confirmations)` alongside `authenticated_setup_record` URIs, matching `content/exchange-protocol/index.md#L533` and enabling offline/cross-network verification.
4. **Standardize a Context Setup Endpoint (or Embed Signed Contexts):** Close `#coin-http-setup`'s non-interoperable gap by defining `POST /coin/v1/contexts` (or allowing a UDAP/Permission-Ticket-signed context bundle to bootstrap a conversation without a bespoke bilateral setup channel).
5. **Make `actor` Required & Bind to Token `act` Claim (`static/schemas/message.schema.json#L30-L34,L85-L96`):** Require `actor` on every message, require the receiver to verify `message.actor` against the verified token's `act.sub` (or authenticated service principal), and add a structured `approval_evidence` reference for automated PA approvals and human reviews (`#coin-pa-decisions`).
6. **Add a Patient-Subject Matching & Audit Disclosure Profile:** Define a standard `subject_matching` clarification schema for unresolved matches (`#coin-pa-context`) and define a patient-authorized scope for `#coin-audit` so individuals can retrieve Activity Records and disclosure receipts for B2B conversations about their PHI.

### 7.2 Native Mapping onto COIN-on-A2A (`v1.0.1` / `lf.a2a.v1`)

In the A2A reframing (`02-a2a-comparison-and-reframing.md`), **none of the core transport or discovery plumbing needs to be reinvented**:

| Identity / Trust Need | COIN-on-A2A Mechanism (`v1.0.1`) |
| :--- | :--- |
| **Public Discovery & Signed Metadata** | `GET /.well-known/agent-card.json` (unauthenticated) with `AgentCard.signatures[]` (RFC 8785 JCS + RFC 7515 JWS); privileged capabilities behind `GET /extendedAgentCard`. |
| **Baseline Auth Schemes (Per-Agent & Per-Skill)** | `AgentCard.securitySchemes` (`oauth2SecurityScheme` [one per flow: `authorizationCode` w/ `pkceRequired`, `clientCredentials`, `deviceCode`], `openIdConnectSecurityScheme`, `mtlsSecurityScheme`, `httpAuthSecurityScheme`) + `securityRequirements` on `AgentCard` and each `AgentSkill` (allowing `securityRequirements: []` on public Layer-2 criteria skills). |
| **Trust Community, IAL2 & Request-Issuer Advertisement** | `AgentCard.capabilities.extensions[]` entry for `https://coin-interop.org/a2a/extensions/coin-trust/v1` declaring `trustFrameworks`, `acceptedAssuranceLevels`, `acceptedIssuers`, `acceptedRequestIssuers`, `delegationModes`, and `stepUpMethods`. Activated per call via HTTP header `A2A-Extensions`. |
| **Dynamic Step-Up (Public → PHI / Human Approval)** | Server transitions task to `TASK_STATE_AUTH_REQUIRED` with `TaskStatus.message.metadata["https://coin-interop.org/a2a/extensions/coin-trust/v1"].authChallenge` (`requiredAssurance`, `purposeOfUse`, `methods[]`, `redirectUri` / `presentationRequestUri`, `expiresAt`). |
| **Delegated Agent Context & Patient Matching** | Transport carries sender-constrained OAuth/DPoP/mTLS token (`sub`, `act`, `cnf`); `Message.metadata["https://coin-interop.org/a2a/extensions/coin-trust/v1"].delegation` carries `actingOnBehalfOf`, `tokenClaimRef`, optional `permissionTicket`, and `patientMatchContext`. |
| **Typed Identity / Auth / Matching Errors** | `google.rpc.ErrorInfo` with `domain: "coin-interop.org"` and machine-actionable reasons: `INSUFFICIENT_ASSURANCE_LEVEL`, `DELEGATION_INVALID`, `CONSENT_REQUIRED`, `PATIENT_MATCH_AMBIGUOUS`, `PURPOSE_NOT_AUTHORIZED`, `MESSAGE_ID_CONFLICT`. |
| **Patient Disclosure Receipts & Audit** | `https://coin-interop.org/a2a/extensions/coin-core/v1` emits signed disclosure receipts as `Artifact`s; patient-scoped `audit-history` skill protected by patient IAL2 / SMART `securityRequirements`. |

---

## 8. Phased Adoption Recommendations

Trying to deploy every cryptographic primitive on day one will stall adoption; deploying IAL2 without request-issuance or delegation guardrails will trigger provider pushback and privacy failures. A pragmatic three-phase rollout aligns directly with CMS-0057-F (Jan 2027) and the CMS Health Tech Ecosystem (2026–2028):

### Phase 1 — Immediate Foundation (2026 – Early 2027: CMS-0057-F & CMS Ecosystem Wave 1)
- **Adopt COIN-on-A2A (`v1.0.1`) with `coin-core/v1` + `coin-trust/v1`** (or apply the 6 minimal wire fixes if testing MITRE's native HTTP/JSON binding).
- **Topology A (Public Discovery):** Publish unauthenticated, JWS-signed `AgentCard`s and open Layer-2 payer coverage criteria endpoints—immediately unlocking agentic prior-auth preparation with zero PHI risk.
- **Topology B (B2B Prior Auth & Care Transitions):** Standardize on **Option 3 (HL7 UDAP Security IG + mTLS + `hl7-b2b` + CMS NPD NPI lookup)** and require JWS-signed context confirmations and mandatory `actor` attribution.
- **Topology C (Patient-Directed):** Ship **Option 1 (`cms_smart` + `private_key_jwt` + DPoP + IAL2 OIDC `id_token`)** for CMS-Aligned Networks **paired with Option 5's direct SMART on FHIR PKCE escape hatch** so RLS failures never dead-end patients and solo builders remain first-class participants. Advocate for CMS to publish **24-hour signed Software Statements** for the Medicare App Library immediately to stop manual per-network re-vetting.

### Phase 2 — Network-Scale Authorization & Accountable Delegation (2027)
- **Operationalize the Certified Request Issuer Role:** Separate identity proofing (CSP) from trustworthy request capture (9 capabilities) so hospitals gain verifiable, tamper-evident, revocable consent evidence without crushing small apps under compliance overhead.
- **Mandate Explicit Agent Delegation (`RFC 8693` `act` + `DPoP`):** Eliminate bearer-token impersonation across multi-hop agent workflows; bind `TASK_STATE_AUTH_REQUIRED` step-up flows for sensitive data classes and formal PA submissions/decisions.
- **Pilot Portable Permission Tickets (Argonaut / SMART Permission Tickets):** Replace blanket B2B and cross-site trust with case-scoped, revocable tickets for referrals, public health loopbacks, research, and caregiver/personal-representative delegation.
- **Turn On Patient-Queryable Audit Trails:** Expose standardized disclosure receipts and FHIR `AuditEvent` / COIN Activity Record queries to patients across CMS-Aligned Networks.

### Phase 3 — Wallet-Native Privacy & Full MINT Autonomy (2028+)
- **Adopt Option 2 (OpenID4VP 1.0 + RFC 9901 SD-JWT + Holder Binding)** aligned with **NIST SP 800-63C-4 subscriber-controlled wallets** and state mDLs, enabling selective disclosure for both identity attributes and verifiable clinical extracts (respecting FHIR modifier-element safety).
- **Harden Anti-Correlation & Individual Controls:** Introduce batch/single-use SD-JWT issuance (or ZKP/BBS+ as standards mature) to resist cross-verifier tracking, and enforce patient-level network "freeze" / revocation controls with auditable break-glass escalation.

---

## References & Primary Sources Inspected

- **MITRE COIN Specification (`draft-3`, commit `f23404930792a5ea5300f96c4cc20654fdac7d02`):** [`content/exchange-protocol/index.md`](https://github.com/mitre/COIN/blob/f23404930792a5ea5300f96c4cc20654fdac7d02/content/exchange-protocol/index.md), `http-binding/index.md`, `security/index.md`, `assurance/index.md`, `activity-record/index.md`, `prior-authorization/index.md`, `capability/index.md`, `profile/index.md`, `conformance/index.md`, `data/requirements.yaml`, and `static/schemas/{message,conversation,http}.schema.json`.
- **Google / Linux Foundation A2A Protocol `v1.0.1` (`lf.a2a.v1`):** Harmonized with [`02-a2a-comparison-and-reframing.md`](./02-a2a-comparison-and-reframing.md) (`AgentCard.securitySchemes`, `securityRequirements`, `AgentExtension`, `TASK_STATE_AUTH_REQUIRED`, `coin-core/v1`, `coin-trust/v1`).
- **NIST Digital Identity Guidelines:** NIST SP 800-63-4, SP 800-63A-4 (IAL2), SP 800-63B-4 (AAL2), SP 800-63C-4 (FAL2 & Subscriber-Controlled Wallets) (July 2025).
- **CMS Health Tech Ecosystem & Interoperability Framework (2025–2026):** CMS-Aligned Network criteria, CMS National Provider Directory, Medicare App Library, CMS Blue Button CMS-Aligned Networks Developer Documentation (`cms_smart`, `private_key_jwt`, IAL2 OIDC).
- **Healthcare & IETF/OpenID Security Standards:** TEFCA IAS SOP & Facilitated FHIR, HL7 FHIR UDAP Security IG (SSRAA / `hl7-b2b` / `udap_to`), SMART App Launch, OAuth 2.0 Token Exchange (RFC 8693), DPoP (RFC 9449), mTLS OAuth (RFC 8705), JCS (RFC 8785), SD-JWT (RFC 9901), OpenID4VP 1.0, FAPI 2.0.
- **Background Framing ([joshuamandel.com/blog](https://joshuamandel.com/blog/)):** *Patient Access Across Sites: What Makes a Request Trustworthy?* (2026-04-28); *Software Statements for the Medicare App Library* (2026-05-26); *Authorization as a Network Scaling Problem* (2025-11-19); [*Real-Time Notifications at Scale: A Brokered Approach for CMS-Aligned Networks*](https://joshuamandel.com/blog/posts/real-time-notifications-at-scale-a-brokered-approach-for-cms-aligned-networks/) (2026-01-31); *Health Skillz* (2026-01-13); [*Interoperability vs. Absorption: Who Gets to Be the Agent?*](https://joshuamandel.com/blog/posts/interoperability-vs-absorption/) (2026-10-21); [*Fulfilling the Cures Act: Conversational Interop as a "Successor Technology"*](https://joshuamandel.com/blog/posts/fulfilling-the-cures-act-conversational-interop-as-a-successor-technology/) (2025-10-17); [*Open Data, Agents, and the Next Era of Prior Authorization in CMS-0057-F*](https://joshuamandel.com/blog/posts/open-data-agents-and-the-next-era-of-prior-authorization-in-cms-0057-f/) (2026-01-16); [*Fixing the "All or Nothing" Problem in Health Data Sharing (SD-JWT)*](https://joshuamandel.com/blog/posts/fixing-the-all-or-nothing-problem-in-health-data-sharing-experiments-with-selective-disclosure-for-fhir-sd-jwt/) (2025-11-21); [*Real Trust in TEFCA*](https://joshuamandel.com/blog/posts/real-trust-in-tefca-why-individual-transparency-and-control-can-t-be-an-afterthought/) (2025-05-21); [*Privacy Reviews in Big Tech ... and TEFCA*](https://joshuamandel.com/blog/posts/privacy-reviews-in-big-tech-and-tefca/) (2025-10-07); [*Proposal: SMART Health Check-in Protocol*](https://joshuamandel.com/blog/posts/proposal-smart-health-check-in-protocol/) (2025-11-18).
