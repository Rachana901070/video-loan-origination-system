# Plan: Video-Based Digital Loan Origination & Risk Assessment System

> Source PRD: [GitHub Issue #1](https://github.com/Rachana901070/video-loan-origination-system/issues/1)

## Architectural Decisions

Durable decisions that apply across all phases:

### Routes

- `/` — Public landing / campaign redirect
- `/apply/[sessionId]` — Borrower application journey (session-scoped)
- `/apply/[sessionId]/eligibility` — Eligibility check
- `/apply/[sessionId]/kyc` — KYC document upload
- `/apply/[sessionId]/video` — Video KYC call
- `/apply/[sessionId]/offer` — Offer display and acceptance
- `/apply/[sessionId]/disbursement` — Disbursement confirmation
- `/admin` — Admin dashboard
- `/admin/config` — Parameter configuration
- `/admin/review` — Manual review queue
- `/admin/audit` — Audit explorer
- `/api/sessions` — Session management API
- `/api/kyc` — KYC document upload API
- `/api/video` — Video session API (Agora signaling)
- `/api/risk` — Risk engine API
- `/api/offers` — Offer generation and acceptance API
- `/api/disbursement` — Disbursement simulation API
- `/api/notifications` — Notification dispatch API
- `/api/admin/*` — Admin APIs

### Schema

**Sessions table**
- `sessionId` (PK), `campaignId`, `status` (Active/Completed/Expired), `createdAt`, `expiresAt`, `lastCompletedStep`, `retryCount`, `currentStep`, `borrowerPhone`, `borrowerEmail`, `borrowerMetadata` (JSON — device, IP, geo)

**KycDocuments table**
- `documentId` (PK), `sessionId` (FK), `documentType` (AADHAAR_XML, PAN_IMAGE, PAN_NUMBER), `fileReference` (encrypted S3 path), `parsedData` (JSON), `verificationStatus`, `ocrConfidence`, `createdAt`

**VideoSessions table**
- `videoSessionId` (PK), `sessionId` (FK), `agoraChannelId`, `recordingReference`, `startedAt`, `endedAt`, `duration`, `geoLocation` (JSON), `livenessScore`, `ageEstimate`, `faceMatchConfidence`, `status`

**ConsentRecords table**
- `consentId` (PK), `sessionId` (FK), `consentType`, `transcriptExcerpt`, `timestamp`, `confidence`

**RiskDecisions table**
- `decisionId` (PK), `sessionId` (FK), `bureauScore`, `rulesScore`, `fraudScore`, `mlScore` (nullable), `combinedScore`, `riskBand` (LOW/MEDIUM/HIGH), `outcome` (APPROVED/REJECTED/PENDING_REVIEW), `reasons` (JSON), `decidedAt`

**BureauResponses table**
- `responseId` (PK), `sessionId` (FK), `bureauName`, `rawResponse` (JSON), `parsedScore`, `parsedData` (JSON), `fetchedAt`

**Offers table**
- `offerId` (PK), `sessionId` (FK), `loanAmount`, `tenureMonths`, `interestRate`, `emiAmount`, `validUntil`, `status` (PENDING/ACCEPTED/EXPIRED/DECLINED), `acceptedAt`

**Applications table**
- `applicationId` (PK), `sessionId` (FK), `offerId` (FK), `consentRecords` (JSON), `extractedData` (JSON — from LLM), `customerPersona`, `llmConfidence` (JSON), `disbursementStatus`, `disbursementReference`, `createdAt`, `updatedAt`

**EventLogs table**
- `eventId` (PK), `sessionId` (FK), `eventType`, `actor` (SYSTEM/BORROWER/ADMIN), `payload` (JSON), `timestamp`

**Configuration table**
- `configId` (PK), `key`, `value` (JSON), `updatedAt`, `updatedBy`

**Users table** (Admin)
- `userId` (PK), `email`, `passwordHash`, `role` (ADMIN/REVIEWER/VIEWER), `createdAt`

### Key Models

- `Session` — Aggregate root for the borrower journey
- `KycDocument` — Identity document with parsed and verified data
- `VideoSession` — Video call metadata and CV outputs
- `ConsentRecord` — Timestamped consent events from STT
- `RiskDecision` — Outcome of the risk engine
- `Offer` — Generated loan offer with validity window
- `Application` — Top-level application record linking all sub-records
- `EventLog` — Append-only audit trail of all system actions

### Authentication & Authorization

- Borrower-facing routes are session-scoped (no separate auth; sessionId in URL acts as bearer token)
- Campaign links contain a cryptographically signed, single-use token (HMAC-SHA256 with server secret, includes phone/email hash, expiry)
- Admin routes protected by session-cookie auth with role-based access control (ADMIN, REVIEWER, VIEWER)
- All admin actions are logged to EventLogs

### Third-Party Service Boundaries

- **Agora** — Video streaming and cloud recording (SDK client-side, REST for cloud recording)
- **OpenAI** — GPT-4 for transcript analysis (server-side API call)
- **Twilio / MSG91** — SMS dispatch (server-side API)
- **AWS SES** — Email dispatch (server-side API)
- **GCP Vision / Tesseract** — OCR for document extraction (server-side API)
- **STT Provider** (AssemblyAI / Deepgram) — Speech-to-text (server-side streaming)
- **VCIP Provider** — RBI-compliant video KYC compliance (pluggable adapter; mock in MVP)
- **Credit Bureau** — CIBIL / Experian (pluggable adapter; mock in MVP)

All third-party integrations are accessed through adapter interfaces, not directly from business logic.

---

## Phase 1: Project Infrastructure

**User stories**: 6 (partial — session metadata)

### What to build

Establish the foundational project structure that all subsequent phases build on top of. This includes the Next.js app shell with routing, database schema and ORM setup, session and artifact storage configuration, an API route scaffold for all planned endpoints, middleware for campaign link verification, an admin auth system with roles, and a structured event logging service.

### Acceptance Criteria

- [ ] Next.js project with all route paths scaffolded (borrower journey + admin)
- [ ] Database schema created and ORM migrations runnable
- [ ] Campaign link generation and verification middleware operational
- [ ] Admin authentication and role-based authorization in place
- [ ] All adapter interfaces (VCIP, LLM, Bureau, SMS, Email, STT, OCR) defined as TypeScript interfaces with mock implementations
- [ ] Structured event logging service that writes to EventLogs ta  ble
- [ ] Unit tests for campaign link signing/verification

---

## Phase 2: Campaign Link & Session Management

**User stories**: 1, 2, 3, 4, 5, 6, 56

### What to build

Implement the end-to-end session lifecycle from campaign link click to session completion. The borrower clicks a campaign link (SMS/WhatsApp/email), the system verifies the signed token, creates a session with 24-hour validity, and presents the borrower at their last completed step on re-join. Retry logic enforces a maximum of 3 video call retries. Device fingerprint, IP, and timestamp metadata are captured at session start. An SMS/email confirmation is sent after the session is created.

### Acceptance Criteria

- [ ] Campaign links are cryptographically signed and single-use per phone/email
- [ ] New session created and stored on valid campaign link click
- [ ] Session resume loads borrower at their last completed step within the 24-hour window
- [ ] Exceeding 3 video retries marks the session for review
- [ ] Rate-limiting prevents more than 3 session starts per phone in 1 hour
- [ ] Session metadata (device fingerprint, IP, OS, browser, geo) captured at session creation
- [ ] SMS/email confirmation sent on session creation
- [ ] All session lifecycle events logged to EventLogs

---

## Phase 3: KYC Document Collection

**User stories**: 22, 23, 24, 25, 26

### What to build

Build the KYC document upload and verification pipeline. The borrower uploads their eAadhaar XML file and enters their 8-character share code; the system parses and validates the XML and stores the extracted name, DOB, Aadhaar number, and photo reference. The borrower enters their PAN number and optionally uploads a PAN card image; OCR extracts the name and number, with user confirmation as the verification step. Parsed data auto-fills the application form for borrower confirmation. Document tampering or mismatch between Aadhaar and PAN names triggers a review flag.

### Acceptance Criteria

- [ ] Aadhaar XML file upload with share code entry; XML parsed and validated (share code checksum, data integrity)
- [ ] PAN number entry with optional card image upload; OCR extracts fields with user confirmation
- [ ] Parsed KYC data auto-fills the application form
- [ ] Name/DOB mismatch between Aadhaar and PAN is detected and flagged
- [ ] All document uploads are encrypted at rest
- [ ] KYC document events logged to EventLogs

---

## Phase 4: Video Call Shell

**User stories**: 10, 11, 12, 13, 14, 15, 16, 17, 61, 62, 63

### What to build

Integrate the Agora SDK to deliver a live video call experience entirely in the browser. The borrower enters a guided video session with prompts for face positioning and document placement. Live video and audio are streamed via Agora RTC, with cloud recording triggered automatically. Geo-location (GPS with IP fallback) is captured with explicit consent. Device fingerprint and session metadata are submitted. The video call gracefully handles connection drops by pausing and allowing resume. If video quality is poor, the system prompts retry. If retry fails 3 times, the session is flagged. The VCIP Provider Adapter wraps the video KYC compliance layer; in MVP this is a mock that returns compliance signals.

### Acceptance Criteria

- [ ] Live 1:1 video call runs in browser on mobile and desktop (no app install required)
- [ ] Borrower sees real-time guidance prompts (face position, document placement)
- [ ] Video and audio are recorded via Agora Cloud Recording; recording reference stored
- [ ] Geo-location captured (GPS on mobile, IP fallback) only after explicit consent
- [ ] Session metadata (device fingerprint, IP, timestamps) submitted from client
- [ ] Connection drop pauses session; rejoin resumes from current step
- [ ] Poor video quality triggers retry prompt
- [ ] Third retry failure marks session for review and disables further retries
- [ ] Video session events (start, end, errors, retries) logged to EventLogs

---

## Phase 5: STT & Consent Capture

**User stories**: 27, 28, 29, 30, 31, 32

### What to build

Wire up a real-time speech-to-text pipeline on the video call's audio stream. Customer responses during the call are transcribed as text. A consent detector monitors the STT output for explicit consent keywords and emits a consent event with the relevant transcript excerpt and timestamp. After the call, the full transcript is assembled and stored. If STT confidence drops below threshold, the system prompts retry or falls back to structured manual input. Extracted data auto-fills the application form for customer confirmation. The borrower's verbal responses (employment type, income range, loan purpose, existing EMIs) are surfaced as structured fields.

### Acceptance Criteria

- [ ] Real-time STT streams transcript text from the video call audio
- [ ] Consent keyword detection fires a consent event with transcript excerpt and timestamp
- [ ] Full transcript assembled and stored post-call
- [ ] STT confidence below threshold triggers retry prompt or structured manual input fallback
- [ ] Auto-fill application form with STT-extracted fields (employment, income, purpose, EMIs)
- [ ] Customer confirms or corrects auto-filled fields before submission
- [ ] All consent records stored in ConsentRecords table with audit timestamp

---

## Phase 6: CV & Liveness Detection

**User stories**: 18, 19, 20, 21

### What to build

Implement computer vision analysis on the video call's live frames. Liveness detection verifies the borrower is a live human (not a photo or replay) using blink detection and head movement analysis. Age estimation from facial analysis is compared against the declared age; high discrepancy triggers a flag. Face matching compares the live video face against the Aadhaar photo and PAN card photo with a confidence score. All CV outputs — liveness score, age estimate, face match confidence — are stored and passed to the risk engine. Low-confidence outputs automatically route the application to Pending Manual Review.

### Acceptance Criteria

- [ ] Liveness detection runs on live video frames; spoofing attempts (photo, replay) are detected and flagged
- [ ] Age estimation from facial analysis compared against declared age; discrepancy > threshold is flagged
- [ ] Face matching computes confidence between live video and Aadhaar/PAN photos
- [ ] CV outputs stored and available in risk engine and review dashboard
- [ ] Low-confidence CV outputs (liveness < threshold, face match < threshold) route to Pending Manual Review
- [ ] All CV analysis events logged to EventLogs

---

## Phase 7: LLM Intelligence Layer

**User stories**: 40, 41, 42, 43

### What to build

Integrate GPT-4 as a post-call intelligence layer that analyzes the full STT transcript, consent records, and captured form data to produce structured outputs: employment type, income range, loan purpose, dependents count, existing EMI burden, customer risk persona, and per-field confidence scores. The LLM operates strictly within guardrails — deterministic eligibility rules are enforced server-side and cannot be overridden by LLM outputs. Limited real-time LLM cues (e.g., consent detection confidence) supplement the rules-based consent detector during the call. The LLM client is accessed through a pluggable adapter interface.

### Acceptance Criteria

- [ ] Post-call: full STT transcript + consent records + form data sent to GPT-4
- [ ] Structured output extracted: employment type, income range, loan purpose, dependents, existing EMIs, customer persona, per-field confidence
- [ ] LLM outputs stored in Application record; advisory only — deterministic rules cannot be overridden by LLM
- [ ] Real-time consent detection confidence surfaced during the video call
- [ ] Graceful handling of LLM API errors (fallback to rules-only mode, no hard failure)
- [ ] LLM provider adapter allows swapping to alternate models (Claude, Azure OpenAI) without changing calling code

---

## Phase 8: Risk Engine & Fraud Detection

**User stories**: 7, 8, 9, 33, 34, 35, 36, 37, 38, 39, 59, 71, 72, 73, 74

### What to build

Build the core risk and policy evaluation engine. A credit bureau check (mock in MVP) is triggered after KYC capture. Eligibility policy rules evaluate hard filters (age, income threshold, existing loan burden). Fraud signals are aggregated: duplicate application detection (same PAN/Aadhaar), device fingerprint velocity checks, geo-location mismatch flags, and device fingerprint pattern matching. All signals feed into a weighted scoring function that assigns a risk band (Low / Medium / High). A ternary decision (Approved / Rejected / Pending Manual Review) is produced. The decision, score breakdown, and reasons are stored. ML model score is an extension point — in MVP it's a mock value. A notification is sent to the borrower with the decision and next steps. Flagged cases appear in the manual review queue.

### Acceptance Criteria

- [ ] Credit bureau check triggered post-KYC capture; mock returns realistic randomized data in MVP
- [ ] Eligibility rules (age, income, existing loans) produce correct pass/fail per applicant
- [ ] Duplicate application (same PAN or Aadhaar) detected and flagged immediately
- [ ] Velocity checks flag >2 application attempts per device in 1 hour
- [ ] Geo-location mismatch (IP city ≠ declared city) flagged
- [ ] Fraud signal aggregation produces a fraud score integrated into the risk decision
- [ ] Risk band assignment (Low / Medium / High) correct for all combinations of bureau score, income, employment, fraud signals
- [ ] Ternary decision (Approved / Rejected / Pending Manual Review) produced with full score breakdown
- [ ] ML score extension point accepts a score without crashing; no actual ML model in MVP
- [ ] SMS/email notification sent to borrower with decision outcome and next steps
- [ ] Manual review queue in admin dashboard shows full context (video link, transcript, CV outputs, bureau data, risk breakdown)
- [ ] Reviewer can approve, reject, or request re-verification
- [ ] All risk evaluation events logged to EventLogs

---

## Phase 9: Offer Generation & Acceptance

**User stories**: 44, 45, 46, 47, 48, 49, 50, 51, 57, 58

### What to build

After approval, generate a personalized loan offer. The offer engine computes eligible loan amounts within the configured range (₹10,000–₹5,00,000), selects tenure options (6/12/24/36 months), and assigns interest rates from the tiered rate matrix (configurable per risk band and tenure). The customer sees their offer immediately after the video call ends. They can accept in-session or via a fallback SMS/email link. Offers expire after 48 hours; a reminder notification is sent 6 hours before expiry. Accepted offers transition to "Offer Accepted" state and trigger the disbursement flow. Declined or expired offers are archived.

### Acceptance Criteria

- [ ] Offer computed: amount within policy limits, tenure from fixed options, rate from tier table
- [ ] Offer displayed immediately after video call completion for approved customers
- [ ] Customer can accept offer in-session with a single confirmation action
- [ ] Fallback SMS/email with offer link sent; link allows acceptance outside session
- [ ] Offer expires after 48 hours; expired offers cannot be accepted
- [ ] Reminder notification sent 6 hours before offer expiry
- [ ] Offer acceptance transitions Application to "Offer Accepted" and triggers disbursement
- [ ] Declined offers archived with timestamp
- [ ] All offer events (generation, expiry, acceptance, decline) logged to EventLogs

---

## Phase 10: Disbursement Simulation

**User stories**: 52, 53, 54, 55

### What to build

Simulate the disbursement flow for accepted offers. Mock bank account verification confirms the borrower's account details. Mock NACH mandate setup demonstrates recurring repayment authorization. A final success screen displays a transaction reference number. Disbursement status is tracked (Initiated / Verified / Success / Failed) throughout. No real fund transfers or payment API calls are made in MVP. SMS/email confirmation sent on disbursement success.

### Acceptance Criteria

- [ ] Bank account verification step runs and returns a mock success/failure
- [ ] NACH mandate setup step demonstrates mandate registration with a mock confirmation
- [ ] Success screen displayed with transaction reference ID
- [ ] Disbursement status tracked (Initiated → Verified → Success / Failed)
- [ ] SMS/email confirmation sent on disbursement completion
- [ ] Failed disbursement routes to review queue
- [ ] Disbursement events logged to EventLogs

---

## Phase 11: Admin & Review Dashboard

**User stories**: 64, 65, 66, 67, 68, 69, 70

### What to build

Build the admin-facing control plane. Admins can configure loan parameter ranges (min/max amount, tenure options), interest rate tiers by risk band and tenure, and eligibility rule thresholds — all changes take effect immediately without redeployment. User management allows creating, deactivating, and assigning roles (Admin, Reviewer, Viewer). The manual review queue displays flagged applications with full context and allows approval, rejection, or re-verification requests. The audit explorer provides a searchable, filterable interface for compliance officers to query sessions by date range, customer ID, decision outcome, or event type, with CSV/PDF export capability.

### Acceptance Criteria

- [ ] Admin can create, edit, and deactivate user accounts; assign roles
- [ ] Loan parameters (amount range, tenure options, rate tiers, eligibility thresholds) are editable via UI; changes stored in Configuration table and effective immediately
- [ ] Manual review queue lists all Pending Manual Review applications with full signal context
- [ ] Reviewer can approve, reject, or request re-verification; decision updates Application and RiskDecision
- [ ] Audit explorer supports search by date range, session ID, phone, PAN, decision outcome
- [ ] Audit data exportable to CSV/PDF
- [ ] Audit export includes: video recording reference, transcript, consent records, CV outputs, decision, offer details
- [ ] All admin actions logged to EventLogs with actor identity

---

## Appendix: Notification Distribution by Phase

Notifications are integrated into relevant phases rather than built as a standalone phase:

| Notification | Phase |
|---|---|
| Session created confirmation (SMS/email) | Phase 2 |
| Risk decision outcome (SMS/email) | Phase 8 |
| Offer generated with acceptance link (SMS/email) | Phase 9 |
| Offer expiry reminder (6h before) (SMS/email) | Phase 9 |
| Offer accepted confirmation | Phase 9 |
| Offer declined / expired | Phase 9 |
| Disbursement success confirmation (SMS/email) | Phase 10 |
| Disbursement failure notification | Phase 10 |
