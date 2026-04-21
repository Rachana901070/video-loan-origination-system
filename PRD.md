# PRD: Video-Based Digital Loan Origination & Risk Assessment System

## Problem Statement

Traditional digital loan journeys in the Indian retail lending market suffer from high customer drop-off rates, significant fraud and misrepresentation risk, incomplete and unverified data capture, and limited contextual understanding of borrower intent. Manual KYC processes introduce operational overhead, delays, and human error. Purely form-based applications lack real-time verification signals and cannot validate a customer's stated intent or eligibility with confidence.

The borrower experience is friction-heavy — multiple form fields, document uploads, and waiting periods — with no human-like guidance. Lenders face regulatory scrutiny under RBI's V-CIP (Video-Based Customer Identification Process) guidelines and Digital Lending Guidelines, requiring auditable, compliant verification trails. Risk assessment is either too simplistic (rules-only) or too opaque (black-box ML), leaving lending decisions either too conservative or too exposed.

There is a need for an end-to-end intelligent loan origination system that enables real-time digital onboarding, consent capture, fraud detection, risk scoring, personalized offer generation, and compliance-ready audit trails — all orchestrated through a live video call as the primary interaction channel, with minimal human intervention for standard flows.

## Solution

A browser-based, mobile-first digital loan origination platform that guides borrowers through a secure, compliant, and intelligent video-KYC-powered loan journey. Customers access the platform via campaign links (SMS, WhatsApp, email) that initiate a stateful video call session. During the live video interaction, the system captures verification signals (liveness, age estimation, document upload), consent (via STT), and contextual data (employment, income, loan purpose) that auto-fill the application. Post-call, an LLM-powered intelligence layer analyzes the transcript, a rules-based risk engine evaluates eligibility and assigns risk bands, and the system generates personalized loan offers (amount, tenure, rate) that the customer can accept in-session or via a fallback link.

The system is fully auditable — storing video, audio, transcripts, CV outputs, consent records, geo-data, risk scores, decisions, and event logs. A manual review queue handles flagged edge cases. V-CIP compliance is achieved via a pluggable adapter to RBI-certified third-party providers. The entire flow is automated end-to-end for normal cases, with human escalation paths for fraud signals and low-confidence verifications.

---

## User Stories

### Campaign & Session Management

1. As a prospective borrower, I want to access the loan application through a secure link shared via SMS, WhatsApp, or email, so that I can begin my application without downloading an app.
2. As a prospective borrower, I want my session to remain valid for 24 hours, so that I can complete the application across multiple sittings.
3. As a prospective borrower, I want to resume my application from the last completed step if my session is interrupted, so that I don't lose progress.
4. As a prospective borrower, I want a maximum of 3 retry attempts for the video call if it drops or fails, so that technical issues don't block my application.
5. As a system, I want to rate-limit re-initiation attempts to prevent abuse of the session system.
6. As a compliance officer, I want every session to be tagged with device, IP, and timestamp metadata, so that audit trails are complete.

### Eligibility & Onboarding

7. As a prospective borrower, I want to know upfront if I meet basic eligibility criteria (age, income threshold, existing loan status) before investing time in the full application, so that I don't waste effort on an ineligible application.
8. As a system, I want to gate the video call behind an eligibility check, so that resources are not wasted on clearly ineligible customers.
9. As a prospective borrower, I want to be informed of my eligibility status immediately after the check, so that I have clarity on next steps.

### Video KYC — Session Management

10. As a prospective borrower, I want to participate in a live video call through my browser on my mobile device, so that I can complete KYC verification without installing software.
11. As a prospective borrower, I want my live video and audio streams to be recorded securely for compliance purposes, so that my verification is auditable.
12. As a system, I want to capture geo-location data (GPS on mobile, IP fallback) with explicit borrower consent, so that fraud checks can detect location mismatches.
13. As a system, I want to capture device and session metadata (device fingerprint, IP, timestamps) for fraud and audit purposes.
14. As a prospective borrower, I want the video call interface to guide me through each step clearly (document placement, face positioning), so that I don't make errors that require retry.
15. As a prospective borrower, I want the system to detect if my video quality is poor and prompt me to retry before proceeding, so that my verification is valid.
16. As a prospective borrower, I want my video call to be paused gracefully if my internet connection drops, so that I can reconnect without losing my place.
17. As a system, I want to handle graceful degradation if the video call fails — proceeding with limited signals and flagging the case for risk review — rather than hard-failing the application.

### KYC — Liveness Detection & Computer Vision

18. As a system, I want to verify that the person in the video is a live human (not a photo or video replay) using blink detection and head movement analysis, so that spoofing attacks are detected.
19. As a system, I want to estimate the customer's age from facial analysis in the video feed, so that I can validate it against the declared age and policy thresholds.
20. As a system, I want to compute a face match confidence score between the live video and uploaded identity documents, so that identity fraud is detected.
21. As a system, I want to flag low-confidence CV outputs for manual review, so that edge cases are handled by a human reviewer rather than generating incorrect decisions.

### KYC — Document Verification

22. As a prospective borrower, I want to upload my eAadhaar XML file (downloaded from UIDAI) and enter my Aadhaar share code, so that my Aadhaar identity is verified.
23. As a system, I want to parse the eAadhaar XML and validate it against the share code, so that the Aadhaar identity is verified without OTP-based fetch.
24. As a prospective borrower, I want to upload my PAN card (or have it captured via camera), so that my PAN is verified via NSDL API or OCR + user confirmation.
25. As a system, I want to extract text from uploaded identity documents using OCR (GCP Vision or Tesseract), so that manual data entry is reduced and auto-fill is enabled.
26. As a system, I want to cross-validate the name, DOB, and Aadhaar number across uploaded documents and the video call, so that document tampering or identity mismatch is detected.

### Consent & Speech-to-Text

27. As a prospective borrower, I want to provide my loan intent, employment details, income declaration, and loan purpose verbally during the video call, so that my responses are captured naturally.
28. As a system, I want to convert the customer's spoken responses to text using STT services in real time, so that structured data can be extracted.
29. As a system, I want to detect explicit consent keywords (e.g., "I consent", "I agree") in the STT output in real time, so that a valid consent signal is captured during the call.
30. As a system, I want to create an auditable consent record (verbal transcript excerpt + timestamp) for each consent event, so that regulatory compliance is maintained.
31. As a system, I want to handle STT failure gracefully — prompting a retry and falling back to structured manual input — rather than blocking the application.
32. As a prospective borrower, I want my auto-filled application form to be pre-populated with data extracted from my video call responses, so that I don't have to re-type information I already provided.

### Risk & Policy Evaluation

33. As a system, I want to trigger a credit bureau check (mock in MVP, CIBIL in production) after initial KYC capture and before offer generation, so that bureau data informs the risk score.
34. As a system, I want to evaluate the customer against eligibility policy rules (age, income, existing loan burden, employment status), so that clearly ineligible customers are filtered early.
35. As a system, I want to aggregate fraud signals (device fingerprint duplication, same PAN/Aadhaar in multiple applications, velocity checks, geo-location mismatch) into a fraud risk score.
36. As a system, I want to assign the customer to a risk band (Low / Medium / High) based on bureau data, rules-based scoring, and fraud signals, so that offers can be personalized.
37. As a system, I want to generate a ternary decision — Approved / Rejected / Pending Manual Review — based on the aggregated risk evaluation, so that borderline cases are escalated rather than incorrectly decided.
38. As a system, I want ML model scores to be integrable into the risk engine as a future extension point, without changing the rules-based core.
39. As a loan officer reviewing a flagged case, I want to see all collected signals (video summary, transcript, CV outputs, bureau data, fraud signals, risk score breakdown) in a review interface, so that I can make an informed manual decision.

### LLM Intelligence Layer

40. As a system, I want to feed the post-call STT transcript to GPT-4, so that unstructured conversational data is normalized into structured fields (employment type, income range, loan purpose, dependents, existing EMIs).
41. As a system, I want the LLM to classify the customer into a risk persona and assign confidence indicators, so that the structured output is enriched with interpretive signals.
42. As a system, I want the LLM to operate within guardrails that prevent it from overriding deterministic eligibility rules, so that compliance requirements are not compromised by model outputs.
43. As a system, I want limited real-time LLM cues (e.g., consent detection confidence) during the call, so that critical signals are captured live.

### Offer Generation

44. As a system, I want to compute eligible loan amounts based on the customer's risk band, declared income, and configured policy limits (₹10,000–₹5,00,000 for MVP), so that offers are appropriate and compliant.
45. As a system, I want to present tenure options (6, 12, 24, 36 months) with corresponding EMI structures and interest rates, so that the customer can choose a comfortable repayment schedule.
46. As a system, I want to apply tiered interest rates based on the customer's risk band (Low / Medium / High), so that pricing reflects risk.
47. As a prospective borrower, I want to see my personalized loan offer immediately after key validations are complete (near real-time, end of call), so that I get instant feedback.
48. As a prospective borrower, I want to accept my loan offer in-session during the video call, so that I don't need to wait for a follow-up communication.
49. As a prospective borrower, I want to receive a fallback SMS/email with my offer link if I cannot accept in-session, so that I can complete acceptance at my convenience.
50. As a system, I want offers to expire after 48 hours, so that stale offers don't lead to disbursement against changed circumstances.
51. As a system, I want to track offer acceptance status (pending / accepted / expired / declined), so that the disbursement flow is triggered only for accepted offers.

### Disbursement Simulation

52. As a system, I want to simulate bank account verification as part of the disbursement flow, so that a real fund transfer is not required in MVP.
53. As a system, I want to simulate NACH mandate setup, so that recurring repayment authorization is demonstrated without real API calls.
54. As a prospective borrower who has accepted the offer and completed verification, I want to see a success screen with a transaction reference number, so that I have confirmation of my loan approval.
55. As a system, I want disbursement status to be tracked (initiated / verified / success / failed), so that the full lifecycle is auditable.

### Notifications

56. As a prospective borrower, I want to receive an SMS and/or email confirmation after my application is submitted, so that I know my application was received.
57. As a prospective borrower, I want to receive an SMS/email with my offer details and a link to accept, so that I can complete acceptance even outside the video session.
58. As a prospective borrower, I want to receive a reminder notification before my offer expires (within the 48-hour validity window), so that I don't miss the deadline.
59. As a prospective borrower, I want to receive an SMS/email with my final decision (approved / rejected / pending review) and next steps, so that I have clarity on the outcome.
60. As a system, I want notification templates to be configurable, so that content can be updated without code changes.

### V-CIP Provider Integration

61. As a system, I want a pluggable V-CIP Provider Adapter interface that abstracts vendor-specific integration details, so that the core system is not tightly coupled to any specific RBI-compliant V-CIP provider.
62. As a system, I want the MVP to simulate the V-CIP provider, so that the full flow can be demonstrated without an active provider contract.
63. As a future system, I want to integrate with SignDesk or Karza as V-CIP providers by implementing the adapter interface, so that the system can be certified for production use.

### Admin & Configuration

64. As an admin, I want to configure loan parameter ranges (min/max amount, tenure options), so that product rules can be updated without deployments.
65. As an admin, I want to configure interest rate tiers by risk band, so that pricing can be adjusted based on portfolio strategy.
66. As an admin, I want to configure eligibility rules (age limits, income thresholds, existing loan exclusions), so that policy changes are reflected immediately.
67. As an admin, I want to manage user accounts (create, deactivate, assign roles), so that the system is properly secured.
68. As an admin, I want to access the audit explorer to query historical sessions, decisions, and events, so that regulatory audits can be answered quickly.
69. As an admin, I want to access the manual review queue to review and decide flagged applications, so that borderline cases are resolved.
70. As an admin, I want to export audit data (video links, transcripts, decisions) in a compliance-ready format, so that RBI or internal audits are supported.

### Fraud Detection

71. As a system, I want to detect duplicate applications (same PAN or Aadhaar) and flag them for review, so that identity fraud is detected.
72. As a system, I want to perform velocity checks — detecting multiple application attempts from the same device or IP in a short time window — so that automated abuse is detected.
73. As a system, I want to flag geo-location mismatches (e.g., IP location doesn't match declared city), so that address fraud is detected.
74. As a system, I want to fingerprint the customer's device and cross-reference it against known fraudulent device patterns, so that device-based fraud rings are detected.

### Audit & Compliance

75. As a compliance officer, I want all video recordings to be stored securely for 6 months, so that regulatory retention requirements are met.
76. As a compliance officer, I want all consent records (verbal transcript + timestamp) to be stored and queryable, so that RBI consent trail requirements are satisfied.
77. As a compliance officer, I want all system decisions (eligibility, risk, offer, approval/rejection) to be logged with full context, so that each decision is explainable and auditable.
78. As a compliance officer, I want the event log to capture all user and system actions (session start, step completion, errors, retries), so that forensic analysis is possible.
79. As a system, I want all personal data (Aadhaar, PAN, video, location) to be handled in compliance with applicable data protection regulations, so that legal requirements are met.

---

## Implementation Decisions

### Session & Flow Architecture

- **Stateful session model**: Each campaign link creates a new session with a unique ID, valid for 24 hours. The session stores progress state (last completed step, captured data) in a session store. On re-join within the window, the borrower resumes from the last completed step.
- **Step-based flow**: The application journey is divided into discrete steps: (1) Campaign Link → (2) Eligibility Check → (3) KYC Document Upload (Aadhaar XML + PAN) → (4) Video KYC Call → (5) Risk Evaluation → (6) Offer Generation → (7) Offer Acceptance → (8) Disbursement. Steps 3–4 can be interleaved (documents can be uploaded before or during the call).
- **Retry logic**: Maximum 3 retry attempts per video call session. After 3 failures within the 24-hour window, the session is marked for manual review or requires a new campaign link.
- **State persistence**: Session state (captured data, step index, retry count) is persisted server-side and keyed by session ID. No sensitive data (document images, video frames) is stored in session state — only references to artifact storage.

### Video KYC & Agora Integration

- **Video SDK**: Agora RTC SDK for live video streaming in the browser. No native app required.
- **Recording**: Agora Cloud Recording is triggered automatically when the video session starts. Recordings are stored in Agora's secure cloud storage for 6 months, with a reference stored in the audit repository.
- **Geo-location**: On session start, the browser requests geolocation permission. If granted, GPS coordinates are captured. If denied or unavailable, IP-based geolocation is used as fallback. Consent UI is shown before the location API call is made.
- **Session metadata**: Captured at session start — device type, OS, browser, IP address, timestamp. Device fingerprinting uses a client-side fingerprinting library (e.g., FingerprintJS) and the result is submitted to the server.

### STT & Consent Capture

- **STT Provider**: Integration with a cloud STT service (e.g., AssemblyAI, Deepgram, or AWS Transcribe) via a pluggable adapter. STT runs on the audio stream from the video call.
- **Real-time signals**: During the call, the STT output is streamed to a lightweight consent detector that watches for configurable consent keyword patterns. When detected, it emits a consent event with the relevant transcript excerpt and timestamp.
- **Post-call transcript**: After the call ends, the full STT transcript is assembled and stored in the audit repository.
- **Fallback**: If STT confidence is below a threshold, the system flags the transcript for low-confidence review and prompts the customer to confirm key data via a structured form. If STT fails entirely, the structured manual input fallback is activated.

### Computer Vision & Liveness

- **Liveness detection**: Uses the video frames from the Agora stream. Client-side SDK (e.g., Azure Face API liveness, or a custom implementation using blink detection + head movement analysis via browser-based ML) detects spoofing. A liveness confidence score is computed and submitted to the server.
- **Age estimation**: A CV model (e.g., MediaPipe Face Mesh or Azure Face API) running on selected video frames estimates customer age. The estimated age is compared against the declared age. A high discrepancy triggers a flag.
- **Face matching**: Uploaded identity document images (Aadhaar XML contains the photo; PAN card is OCR'd) are compared against a face captured during the video call. A match confidence score is computed.

### KYC Document Verification

- **Aadhaar**: Customer downloads their eAadhaar XML from the UIDAI portal (uidai.gov.in), uploads the XML file in the browser, and enters the 8-character share code. The server parses the XML, extracts name/DOB/Aadhaar number/photo, validates the share code checksum, and stores a reference. The XML file itself is stored encrypted.
- **PAN**: Customer enters their PAN number and either (a) uploads a photo of their PAN card for OCR extraction, or (b) provides the card image via camera capture. PAN is verified against the NSDL API (when available) or falls back to OCR + user confirmation of extracted data.
- **OCR**: Google Cloud Vision API (or Tesseract as a fallback) extracts text from uploaded document images. Extracted fields are auto-filled into the application form and marked for customer confirmation.

### LLM Intelligence Layer

- **Provider**: OpenAI GPT-4 class model, accessed via the OpenAI API.
- **Post-call analysis**: The full STT transcript, extracted consent events, and captured form data are sent to the LLM for structured extraction. The LLM outputs: employment type, income range, loan purpose, dependents count, existing EMI burden, customer risk persona, and confidence scores for each field.
- **Guardrails**: System-defined eligibility rules are enforced server-side and cannot be overridden by LLM outputs. The LLM provides advisory signals only — final decisions are made by the rules-based engine.
- **Real-time consent detection**: A lightweight version of the LLM (or a smaller, fine-tuned model) evaluates STT snippets in real time for consent keyword detection, supplementing the rules-based consent detector.
- **Adapter pattern**: The LLM integration is abstracted behind an `ILLMClient` interface, allowing the underlying model to be swapped (e.g., Claude, Azure OpenAI) without changing the calling code.

### Risk & Policy Engine

- **Rules-based core**: A configurable rules engine evaluates eligibility criteria in order: (1) hard eligibility filters (age, income threshold, existing loan burden) → (2) bureau score check → (3) fraud signal aggregation → (4) risk band assignment.
- **Risk bands**: Three bands — Low, Medium, High — determined by a weighted scoring function over bureau score, declared income vs. bureau income, employment stability, fraud signal count, and CV/liveness confidence.
- **Ternary decision**: Approved / Rejected / Pending Manual Review. Borderline cases (risk score in the middle range, any fraud signal, low CV confidence) are routed to the manual review queue.
- **ML extension point**: The rules engine accepts a `mlScore` input. In MVP this is a mock value or a simple derived score. In future, an ML model outputs a probability of default, which is factored into the risk band calculation.
- **Bureau integration**: A `ICreditBureauAdapter` interface abstracts bureau access. MVP uses a mock bureau service that returns randomized but realistic data. Production integrates with CIBIL / Experian via this interface.

### Offer Generation

- **Computation**: Given a risk band and customer income, the engine computes eligible loan amounts (within the ₹10,000–₹5,00,000 configured range), selects tenure options (6/12/24/36 months), and assigns interest rates from the tiered rate table (configured by admin).
- **Rate tiers**: Admin-configurable rate matrices per risk band and tenure. Example: Low risk + 12 months = 10% p.a.; Medium + 12 months = 14% p.a.; High + 12 months = 18% p.a. (values are admin-configurable).
- **Offer validity**: 48 hours from generation. Expired offers cannot be accepted. A cron/scheduled job marks expired offers and sends expiry reminders at a configurable interval before expiration (e.g., 6 hours before).
- **Acceptance tracking**: Accepted offers transition to "Offer Accepted" state and trigger the disbursement flow. Declined or expired offers are archived.

### V-CIP Provider Adapter

- **Interface**: `IVCIPProvider` defines methods for initiating a V-CIP session, submitting KYC data, retrieving verification results, and checking compliance status. The adapter is injected into the Video KYC Orchestrator.
- **MVP simulation**: A `MockVCIPProvider` implements the interface, returning simulated compliance responses so the full flow can be demonstrated without a live provider.
- **Future providers**: SignDesk, Karza, and other RBI-compliant V-CIP providers are supported by implementing `IVCIPProvider`. Each provider adapter handles vendor-specific API contracts and response formats.

### Fraud Detection

- **Device fingerprinting**: FingerprintJS (or equivalent) generates a device fingerprint on session start. Fingerprints are stored and checked against recent sessions.
- **Duplicate detection**: On PAN and Aadhaar submission, the system queries the applicant database for existing applications with the same identifier. Duplicates are flagged immediately.
- **Velocity checks**: A sliding window counter tracks application attempts per device fingerprint and per IP address. Threshold violations (e.g., more than 2 attempts per device in 1 hour) are flagged.
- **Geo mismatch**: Declared city/state from the application form is compared against IP-derived geolocation. Large discrepancies are flagged.
- **Fraud signal aggregation**: All fraud signals are weighted and combined into a fraud risk score that feeds the ternary decision.

### Notifications

- **SMS**: Twilio or MSG91 via a pluggable `ISMSProvider` adapter. In MVP, notification dispatch is real but the sender number and template are configurable.
- **Email**: AWS SES via a pluggable `IEmailProvider` adapter. Same approach — real in MVP, template-driven.
- **Trigger events**: Application submitted, offer generated, offer reminder (6 hours before expiry), final decision (approved/rejected/pending), disbursement success.

### Admin & Dashboard

- **Configuration management**: Loan parameters, rate tiers, eligibility rules, and risk scoring weights are stored in a configuration store (database-backed) and editable via an admin UI. Changes take effect immediately (no redeployment).
- **Manual review queue**: Flagged applications appear in a queue with full context (video link, transcript, CV outputs, bureau data, fraud signals, risk breakdown). Reviewers can approve, reject, or request re-verification.
- **Audit explorer**: Searchable, filterable interface for compliance officers to query sessions by date range, customer ID, decision outcome, or specific event type. Export to CSV/PDF.
- **User management**: Admin can create/deactivate user accounts and assign roles (Admin, Reviewer, Viewer).

### Audit & Event Repository

- **Stored artifacts**: Video recording reference, audio stream reference, full STT transcript, CV analysis outputs (age estimate, liveness score, face match confidence), consent records (consent type, transcript excerpt, timestamp), geo-location data, device/session metadata, bureau response, risk scores (rules + ML), offer details, final decision, event log (all actions).
- **Storage**: Artifacts stored in a cloud object store (e.g., AWS S3) with appropriate encryption at rest. Metadata stored in a relational or document database.
- **Retention**: Video/audio/artifacts retained for 6 months per compliance requirements. Configurable retention policy.
- **Event logging**: Every action (session start, document upload, video start/end, step transitions, errors, decisions) is logged as a structured event with actor, timestamp, and context. Event log is append-only.

---

## Testing Decisions

### Test Philosophy

Tests validate **external behavior only** — not implementation details. A good test:
- Exercises the system through its public interfaces (API, user-facing UI)
- Verifies observable outcomes (state transitions, data persistence, notification dispatch)
- Does not mock internal components unless absolutely necessary (prefer integration-level tests)
- Remains stable across refactors that don't change behavior

### Module Testing Strategy

#### Unit Tests (Deep Module Isolation)

**Risk & Policy Engine** (`src/engine/risk/`)
- Test that eligibility filter rules produce correct pass/fail outcomes for each rule type
- Test that risk band assignment is correct for all combinations of bureau score, income, employment, and fraud signals
- Test the weighted scoring function with known input/output pairs
- Test that the ML score extension point does not crash when ML is absent (null/zero input)
- Prior art: `jest` table-driven tests with input/output matrices

**Offer Generation Engine** (`src/engine/offer/`)
- Test that offer computation respects min/max amount bounds
- Test that tenure options are correctly filtered
- Test that interest rate is correctly selected from the tier table based on risk band and tenure
- Test that offer expiry is correctly computed (48 hours from generation)
- Test that an expired offer cannot transition to accepted
- Prior art: `jest` unit tests with mocked configuration

**Fraud Detection Service** (`src/services/fraud/`)
- Test duplicate detection logic with mock applicant store
- Test velocity check counter (windowed)
- Test geo-mismatch detection with known coordinate pairs
- Test fraud signal aggregation into fraud score
- Prior art: `jest` unit tests

**LLM Client Adapter** (`src/adapters/llm/`)
- Test that the adapter correctly parses LLM-structured output into domain objects
- Test that invalid/malformed LLM responses are handled gracefully (no crash, error returned)
- Mock the LLM API response for deterministic test data
- Prior art: `jest` with mocked HTTP client

**V-CIP Provider Adapter** (`src/adapters/vcip/`)
- Test the mock provider returns expected response shapes
- Test that the adapter interface contract is satisfied by the mock
- Prior art: `jest` interface conformance tests

#### Integration Tests

**Session & Flow Orchestration** (`src/orchestrator/`)
- Test that a full session lifecycle (start → eligibility → KYC → video → offer → accept → disbursement) produces the correct final state
- Test that session resume correctly restores state to the last completed step
- Test that after 3 failed video retries, the session is correctly marked for review
- Test that an offer expires after 48 hours and cannot be accepted after expiry
- Prior art: `supertest` for API-level integration tests against a test database

**KYC Document Verification** (`src/services/kyc/`)
- Test end-to-end Aadhaar XML upload → parse → validate → store reference
- Test PAN OCR extraction → confirmation flow
- Test OCR failure fallback to manual input
- Prior art: integration tests with mocked GCP Vision API

**Notification Dispatch** (`src/services/notifications/`)
- Test that the correct notification template is selected for each trigger event
- Test that SMS and email providers are called with correct payloads
- Test that offer expiry reminders are scheduled at the correct time (6 hours before expiry)
- Prior art: integration tests with mocked Twilio/SES clients

#### E2E / Browser Tests

**Video KYC Flow** (`tests/e2e/`)
- Test the full video KYC journey in a headless browser (Puppeteer or Playwright)
- Test that liveness detection prompts are shown and the session advances on detection
- Test that poor video quality prompts retry
- Test that session resume works after closing and reopening the browser
- Prior art: `playwright` E2E tests against a dev/staging environment

**Offer Acceptance Flow**
- Test that an offer is correctly displayed after approval
- Test that accepting an offer in-session transitions state to Disbursement
- Test that accepting via SMS fallback link works
- Prior art: `playwright` E2E tests

#### Contract / Schema Tests

**API Contracts** (`src/api/`)
- JSON schema validation for all API request/response payloads
- Ensures breaking changes are caught in CI
- Prior art: `ajv` JSON schema validation in tests

**Event Log Schema** (`src/events/`)
- Validate that all event types produce correctly shaped event payloads
- Prior art: schema tests with `ajv`

### Modules Requiring Tests

**Must have unit tests:**
1. Risk & Policy Engine — core business logic, high risk of regression
2. Offer Generation Engine — pricing logic, high risk of regression
3. Fraud Detection Service — critical for compliance

**Should have unit tests:**
4. LLM Client Adapter — structured output parsing is brittle
5. V-CIP Provider Adapter — contract boundary

**Should have integration tests:**
6. Session Orchestrator — end-to-end flow correctness
7. KYC Document Service — multi-step document flow
8. Notification Service — template and dispatch correctness

**Should have E2E tests:**
9. Video KYC UI Flow — full browser journey
10. Offer Acceptance Flow — cross-channel (in-session + SMS link)

---

## Out of Scope

- **Native mobile app**: The system is browser-based only. Mobile responsiveness is in scope, but a native iOS/Android app is out of scope for MVP.
- **Co-borrower or guarantor support**: Single-borrower applications only for MVP.
- **Multi-language support**: English only for MVP. Hindi and Telugu are deferred to a future phase.
- **Real disbursement**: The disbursement flow is simulated end-to-end. No actual fund transfers, no Razorpay or bank transfer API integration in MVP.
- **Real credit bureau integration**: Bureau service is mocked in MVP. CIBIL / Experian API integration is deferred.
- **Real V-CIP provider integration**: The V-CIP provider is simulated via `MockVCIPProvider`. SignDesk, Karza, or other RBI-certified provider integration is deferred.
- **Real STT service**: STT is simulated or stubbed in MVP to demonstrate the pipeline. Real-time AssemblyAI/Deepgram integration is deferred.
- **Real-time LLM during call**: Limited real-time consent detection cues are in scope, but full real-time LLM inference during the call is out of scope. Post-call transcript analysis is the primary LLM use case.
- **ML risk model**: ML model score integration is an extension point only. The actual ML model training, serving, and versioning is out of scope for MVP.
- **Payment / NACH reconciliation**: Actual NACH mandate lifecycle management (confirmation, rejection, bounce handling) is out of scope. Only mock NACH setup is included.
- **Customer self-service portal**: Post-disbursement features (EMI schedule view, payment history, statement downloads) are out of scope.
- **Loan servicing**: Foreclosure, part-payment, restructuring, and collections management are out of scope.
- **WhatsApp Business API**: Campaign distribution via WhatsApp is out of scope for MVP. SMS and email are the notification channels.
- **Localization (i18n)**: The application supports English only in MVP.
- **Performance / load testing**: Load testing and capacity planning are out of scope for MVP but should be planned before production launch.
- **Accessibility (a11y)**: WCAG compliance audit and remediation are out of scope for MVP.
- **Penetration testing**: Security audit and penetration testing are out of scope for MVP.

---

## Further Notes

**Dependency on Third-Party Services**: MVP development can proceed in parallel for most modules without live third-party credentials. Mock adapters should be implemented first, allowing the full flow to be exercised end-to-end. Integration with real services (Agora, OpenAI, Twilio, NSDL, GCP Vision, MSG91/SES) can be completed in a dedicated integration phase before launch.

**RBI Compliance Timeline**: V-CIP certification via a third-party provider should be initiated early, as vendor onboarding and compliance verification can take 4–8 weeks. The `IVCIPProvider` adapter should be designed to minimize the switchover effort.

**Data Privacy**: Aadhaar and PAN data are sensitive PII. The system design must ensure that document uploads are encrypted at rest, access is role-based and logged, and retention policies are enforced. Data minimization principles should be applied — only the minimum required data is stored.

**Session Security**: Campaign links should be cryptographically signed, single-use per customer (tied to phone number/email), and expire after the 24-hour window. Link sharing should be monitored for abuse patterns.

**Scalability Considerations**: The video session management (Agora) and STT streaming are stateful and require dedicated capacity planning. The rules engine, offer generation, and audit repository are stateless and horizontally scalable.

**Future Extension Points**: Beyond the explicitly deferred items, the following should be designed with extension in mind: additional identity document types (passport, driving license), additional STT providers, additional LLM providers, additional credit bureau integrations, and additional notification channels.
