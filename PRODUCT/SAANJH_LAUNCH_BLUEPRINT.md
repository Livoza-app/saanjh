# Saanjh — Launch Product & Engine Blueprint
**Working decision:** paid AI parenting companion grounded in practical parenting and optional, accurately sourced Gita or Bible wisdom.
**Status:** implementation blueprint; not a release approval.

## 1. Product identity
Saanjh is not a generic parenting chatbot and not a scripture lookup bot. It helps a parent work through a real family moment using:
1. A careful, non-diagnostic reading of the situation.
2. Two or three realistic, age-aware actions.
3. One sentence the parent can actually say.
4. A repair suggestion when the parent-child relationship has been strained.
5. An optional, source-grounded wisdom reflection from the parent's chosen tradition.

The parent chooses one of three modes: Practical guidance only, Bhagavad Gita, or Bible. Practical-only remains a complete product path; it is not a second-class experience. Scripture is not forced into urgent safety responses.

## 2. Launch experience
Keep one conversation and one consistent answer format. The first screen presents four entry prompts:
- My child isn't listening.
- My child gets upset very quickly.
- My children keep arguing or fighting.
- I lost my temper and shouted. What can I do now?

Onboarding asks only for parent language, approximate child age (or age band), and preferred guidance mode. Child nickname is optional. Do not request full name, school, address, photos, medical records, or other identifying details.

Answer structure:
- "What may be happening" — clearly labelled as a possibility, never diagnosis.
- "Try this next" — 2–3 specific, low-risk options.
- "Words you can use" — age-appropriate parent script.
- "A moment to repair" — only when relevant.
- "Wisdom reflection" — optional, attributed, context-faithful Gita/Bible passage and a separate modern application.
- One useful follow-up question.

## 3. Existing implementation facts to preserve and fix
The current v0.7 repository already contains:
- Gemini server-side adapter and a separate safety-triage call.
- Gita retrieval corpus and a 14-passage Bible pilot.
- Situation understanding, parenting playbooks, feedback and alternative-answer logic.
- Supabase Google sign-in / cloud-history integration and a server-side monthly reply quota in development.
- A local preview server and Windows launcher.

Current blockers documented in README, QA gate and cloud setup:
- Prototype is localhost-only; publicReady=false and paymentEnabled=false.
- No live Gemini safety-screen / response evaluation has been evidenced in the QA report.
- The documented UI/API contract currently accepts only faith='gita' or 'bible'; add an explicit practical-only mode without silently mapping it to either religion.
- The preview server claims one cloud quota unit before the safety-screen and guidance calls. The product must meter actual billable requests/tokens and failed attempts transparently, rather than treating a single reply as a fixed API cost.
- The cloud monthly allowance is a development limit, not a subscription/payment implementation.
- Gita translation commercial reuse permissions and Bible passage licensing/translation scope need documented clearance.
- Existing local work may be ahead of the public main branch. Do not overwrite, reset, merge or deploy over local work without a deliberate reconciliation.

## 4. Target engine architecture
Use one server-side orchestration pipeline. Keep provider keys off the client.

A. Input validation and privacy minimisation
- Validate parent text, selected mode, language and child age band.
- Strip or avoid persisting unnecessary identifiers.
- Limit message/context sizes and request frequency.
- Never include API secrets or raw sensitive chat in logs.

B. Safety gate (before ordinary guidance)
- Deterministic rules are a fast first pass, not the only safety mechanism.
- Model-based triage identifies urgent safety, abuse/exploitation, self-harm, violence, missing-child and medical-emergency categories, including indirect and multilingual paraphrases.
- If triage fails, timeouts, or is uncertain on a high-severity case: fail closed to a safe, reviewed signposting response; never fall back to ordinary advice.
- Never generate scripture reflection for crisis flows.
- Location-specific contact details must be verified for the user's locale; otherwise direct to local emergency services without inventing a number.

C. Situation understanding
- Extract only stated facts: age band, behaviour, context, what was tried and parent's goal.
- Mark hypotheses as uncertain.
- Ask one clarifying question only when necessary to avoid materially wrong advice.

D. Practical guidance generation
- Retrieve relevant, editorially reviewed parenting playbooks and reliable public resources.
- Generate concise, concrete options and a usable parent script.
- Prohibit diagnosis, medication instructions, physical punishment, humiliation, coercion, false certainty and high-stakes directives.
- Validate the response schema and content before delivery. One constrained retry maximum; otherwise return a safe temporary-unavailable response.

E. Optional scripture layer
- If mode=practical, skip scripture retrieval and scripture-generation calls.
- If mode=gita or bible, retrieve exact source passages from the local curated corpus; do not ask the model to invent a verse or citation.
- Generate a clearly separated explanation and parenting application using the retrieved source text and metadata.
- Validate reference identity against the retrieved set. If no suitable passage exists, say no close passage was found; do not force a weak match.
- Keep translation display rights separate from citation accuracy. Commercial use requires documented permission or an appropriately licensed/public-domain text.

F. Output gate
- Enforce a typed response schema.
- Check that any displayed citation is in the retrieved set.
- Check forbidden advice, diagnosis claims, unsupported certainty and safety-routing consistency.
- On failure, block the answer rather than silently displaying a local simulation.

## 5. Cost and subscription controls
The product must not offer unlimited free Gemini usage.
- Keep internal development/test accounts separate from customer entitlements.
- Use a short, clearly disclosed free trial or tightly capped starter allowance; final allowance is set only after measuring real cost per successful answer.
- Paid plans have monthly included credits/replies with a hard server-side limit and clear reset date.
- Maintain a cost ledger per account: model, request type (triage / generation / optional scripture), input/output tokens, estimated provider cost, success/failure, and entitlement debit. Do not store full message content in the cost ledger.
- Apply per-account rate limits, abuse limits, maximum context length and a global spend ceiling.
- Avoid duplicate retries and unnecessary model calls. Practical-only should bypass scripture retrieval and scripture-specific generation.
- If a safety call fails, do not charge for an ordinary answer that was never returned; define transparent policy for failed provider calls and reconcile actual provider spend.
- Select models by measured quality and price, not assumptions. Never downgrade safety quality solely to reduce cost.
- Add payments only after entitlements, webhook signature verification, cancellation, failed-payment grace period, refunds, taxes and account deletion flows are specified and tested. Never trust client-side plan flags.

## 6. Trust, privacy and operations
Before accepting paid real-family conversations:
- HTTPS production deployment, server-side secrets, authentication, verified ownership and database row-level security.
- Parent consent, privacy notice, retention/deletion/export, account deletion and incident response.
- Clear statement that Saanjh is informational support, not therapy, diagnosis, crisis care or a substitute for qualified professionals.
- Age confirmation that the account holder is an adult; avoid collecting child identifiers.
- Independently authored safety evaluation, multilingual and indirect-phrasing tests, multi-turn and cross-child isolation tests.
- Independent parenting and scripture review; retain documented reviewer findings.
- Human review is for evaluation, sampled quality assurance and adverse-event review — not approval of every customer answer.

## 7. Distinct Saanjh visual system
Do not reuse Livoza's green palette or screen templates.
- Base: warm ivory / parchment.
- Primary ink: deep midnight navy.
- Action accent: terracotta.
- Wisdom accent: soft lilac.
- Secondary surfaces: warm sand and muted neutral.
- Typography: DM Serif Display for editorial headings; Inter for UI/body.
- Visual character: calm, intimate, thoughtful, editorial, modern and inclusive — not clinical, not a generic SaaS dashboard, and not overly religious.
- Mobile-first single conversation. Keep Gita/Bible/practical mode clear but understated. Distinguish scripture source text, interpretation and practical application visually.

## 8. Build order and release gates
1. Reconcile this blueprint against the user's current local working tree; preserve every existing local change.
2. Implement practical-only mode and unify the answer schema across practical/Gita/Bible.
3. Refactor orchestration so scripture is an optional retrieval stage and safety always precedes ordinary guidance.
4. Add per-request token/cost accounting, account-level quotas and a global spend ceiling; verify with mocked calls first.
5. Run bounded live Gemini checks only after the owner confirms API budget. No batch of paid calls by default.
6. Independently evaluate safety, parenting usefulness, scripture fidelity, privacy and multi-user isolation.
7. Configure production identity, HTTPS, database, consent and payment provider.
8. Invite a small paid or clearly time-limited founding cohort only after the gates pass.

## 9. Explicit non-goals for first paid release
No community, courses, voice recording, social feed, co-parent access, elaborate dashboard, broad child profiles, diagnosis, or promises of clinical effectiveness. No mandatory human review of each answer. No unlimited free usage.
