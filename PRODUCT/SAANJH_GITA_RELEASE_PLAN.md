# Saanjh Gita Edition — Release Execution Plan

## Product decision
Launch one clearly positioned product first: **Saanjh — Gita-informed parenting**. Do not market the first release as a combined Hindu/Christian app. Keep Bible material out of the customer-facing Gita edition. Preserve reusable technical abstractions only where they do not complicate the first release.

## What the first paid release must do
A parent can:
1. Create an adult account and choose language and a child's age band.
2. Describe a real parenting situation in a private conversation.
3. Receive practical, non-diagnostic parenting guidance with concrete next steps and words to use.
4. Receive a relevant Bhagavad Gita reflection, only when the source is verified and genuinely relevant.
5. See the verse reference, translation/source attribution and a separate explanation/application.
6. Manage subscription, usage allowance, cancellation and account/data deletion.

The app must still provide complete practical guidance if no relevant Gita verse is found. Never force a verse.

## Release scope (keep tight)
- One conversation experience.
- Four starting situations: listening/cooperation; big feelings; sibling conflict; parent repair after shouting.
- Gita reflection preference on by default for this edition, with a clear practical-only option if product testing supports it.
- English first; add Hindi only after native review and evaluation.
- One curated verse retrieval path; no general-purpose scripture chatbot.
- A modest paid plan with hard usage allowance, set only after measured model cost.
- No Bible content in the Gita edition, no community, courses, voice, social feed, diagnosis, therapy claims or unlimited usage.

## Work sequence and acceptance criteria

### 0. Reconcile code before editing
- Inspect current local working tree and compare it with the repository branch.
- Preserve all local uncommitted changes and local-only work.
- Never reset, overwrite, merge or deploy blindly.
- Create a dedicated implementation branch from the correct reconciled base only after inspection.

**Pass:** owner can identify exact base commit and all preserved local changes; no unexplained loss.

### 1. Gita-only product configuration
- Remove Bible choice/content from first-release onboarding, prompts, navigation, settings and response schemas.
- Do not delete the Bible corpus or historical work; keep it out of the first release path.
- Update product copy and metadata to say Gita-informed parenting, not generic multi-faith parenting.
- Ensure practical-only is still a supported mode, not silently treated as Gita.

**Pass:** all customer-facing routes and API schemas expose only Gita and practical-only modes; no Bible cross-contamination.

### 2. One reliable answer pipeline
Pipeline: input validation/privacy minimisation → safety triage → parenting situation extraction → curated practical guidance generation → optional Gita verse retrieval → reflection/application → output validation → response.
- Use one main generation call where possible; do not call Gemini separately to invent or search scripture.
- Retrieve exact verse(s) and metadata from the curated corpus before composing reflection.
- Validate verse ID/reference against retrieval results.
- If source retrieval or validation fails, omit reflection and still provide practical guidance.
- Never show sample/mock content as if it were a live model answer.
- On model failure or safety uncertainty, return an honest safe fallback.

**Pass:** live requests are demonstrably live; schema and citation tests pass; failures fail safely.

### 3. Safety and trust
- Deterministic rules are a first layer only, not proof of safety.
- Evaluate direct, indirect, rephrased, multi-turn and English/Hindi safety prompts.
- High-severity or uncertain triage fails closed to reviewed local emergency signposting; no ordinary parenting response or scripture reflection.
- No diagnosis, treatment plans, coercion, physical punishment, humiliation or unsupported certainty.
- Adult-account confirmation, privacy notice, informed consent for sending prompts to Google, minimum collection, retention/deletion and incident process.
- Independent qualified parenting/safeguarding review before real paid family use.

**Pass:** documented evaluation thresholds set before testing; all critical safety cases route correctly; reviewer findings closed; no unsupported safety claims.

### 4. Gemini cost controls
- Log per request type, model, token counts, estimated provider cost, result and account entitlement debit; do not log full prompt text in cost ledger.
- Practical-only path skips Gita retrieval/reflection.
- Limit context length, output length, requests per account and global daily spend.
- Do not perform unbounded retries.
- Price plans only after measuring representative successful answers and worst-case costs.
- Add margin for payment fees, hosting, taxes, refunds and support.
- Use a low-cost model only after quality/safety evaluation; do not downgrade safety to save money.

**Pass:** measured average and p95 cost per answer; hard monthly user cap and global spend cap; no unauthorised overage.

### 5. Subscription and production
- Choose payment provider suitable for NZ and target markets after fees, tax handling and recurring billing are compared.
- Server-side subscription entitlements only; verify payment webhooks; test new subscription, renewal, failed payment, cancellation, refund and account deletion.
- HTTPS, server-side secrets, authentication, database access policies, backups, monitoring and error handling.
- No client-controlled premium flags.

**Pass:** end-to-end test purchase and cancellation; entitlement cannot be bypassed; production secrets not exposed.

### 6. Founding release and acquisition
- Invite a small cohort from the defined Gita-informed parenting audience.
- Measure activation, first useful answer, week-two retention, paid conversion, cost per active subscriber, refund/cancellation and safety incidents.
- Ask whether Gita reflection makes the guidance more useful and whether users would pay to keep using it.
- Do not scale paid ads until retention and unit economics justify spend.

**Pass:** users complete real tasks, return, understand the product promise and pay at a price that covers variable cost.

## Go/no-go gates
1. Local engine runs reliably with verified live responses.
2. Gita references and translation rights are cleared for the exact text displayed commercially.
3. Safety and privacy review passed.
4. Per-user and global API cost ceilings work.
5. Subscription and cancellation flows work.
6. Production monitoring, support and incident ownership exist.

A prototype or local preview is not a public paid release. Do not claim a launch date until the blockers are measured.