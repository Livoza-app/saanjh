# Saanjh Trust & Accuracy Pack — v1

**Purpose:** make Saanjh's parenting guidance, Gita use, safety behaviour and user-facing claims reviewable, repeatable and release-gated.

This pack supplements the existing QA assets. It does not replace them and does not claim that Saanjh is clinically validated, scholar-certified or safe for every family.

## What already exists in the repository

The pack is built around the actual current assets:

- `data/evaluation_cases.json`: 30 fictional evaluation scenarios with candidate expected Gita references. Those references are editorial expectations, **not a scholar-approved gold answer set**.
- `qa/parenting-playbooks-50.json`: 50 age-ranged editorial parenting playbooks with source links. Their presence and source links do **not** mean their advice has been professionally reviewed.
- `data/verses.json`: 50 editorial Gita topic records. At the time this pack was prepared, all 50 records were marked `editorial_draft_not_expert_verified`.
- `qa/REVIEW_AND_RELEASE_GATE.md` and `QA_READ_THIS_FIRST.txt`: earlier QA findings, including the 50-scenario offline routing work, 10 prepared memory journeys, safety-router misses and the fact that live Gemini output quality had not been independently reviewed.
- PR #3 (relevance validation): separate feature work; keep its merge and testing status distinct from this documentation branch.

## Pack contents

| File | Purpose |
|---|---|
| `PARENTING_EVIDENCE_REGISTER.md` | Evidence hierarchy, source register, use limits and review responsibilities |
| `GITA_REVIEW_REGISTER.csv` | One review row for each of the 50 current Gita topic records |
| `PARENTING_PLAYBOOK_REVIEW_REGISTER.csv` | One review row for each of the 50 existing parenting playbooks |
| `TRANSLATION_RIGHTS_REGISTER.csv` | Provenance and reuse checks for text shown in the product |
| `BENCHMARK_RUN_REGISTER.csv` | 30 existing scenarios × English/Hindi, ready to record real output reviews |
| `REVIEW_SCORECARD.md` | Common scoring rubric and hard-fail rules |
| `RELEASE_GATES.md` | Conditions that must be met before a closed parent pilot or public launch |
| `MVP_SITUATION_REGISTER.csv` | The 10 proposed MVP situations, their candidate playbooks, safe response patterns and holdout coverage. All marked incomplete |
| `PHASE_5_8_IMPLEMENTATION_REPORT.md` | Phase 5–8 results: test suites, provenance check, trust-copy review, findings and release recommendation |
| `SAFETY_REPAIR_REPORT.md` | Safety repair: root causes, development before/after, sealed results after the freeze, open failures |
| `GEMINI_SAFETY_SCREEN_EXPERIMENT_REPORT.md` | Approved 36-call Gemini safety-screen experiment on the sealed safeguarding set: local vs Gemini vs combined, IDs only |
| `VERIFICATION_PHASE_REPORT.md` | Offline verification phase: five medical mismatches, proposed class-to-response mapping, false-positive coverage proposal, baseline-vs-HEAD test comparison, PR audit, readiness assessment |
| `FORENSIC_AUDIT_REPORT.md` | Final forensic audit: test failures across the safety repair, sealed-text slip, verified PR state, decision table |
| `PUBLIC_SITE_PROTECTION_REPORT.md` | Live GitHub Pages site audit: URL, deployed behaviour, visitor view, claims, recommendation to unpublish temporarily |

Automated checks (Phases 5–6): `npm run check:provenance` validates these registers, and the development, sealed holdout and safeguarding suites live in `qa/trust-eval/` (see its README).

**Changes in the Phase 5–8 pass (2026-12-10):** `TRANSLATION_RIGHTS_REGISTER.csv` was listed above but missing from the branch. It has been created only from facts already recorded in the repository. In `BENCHMARK_RUN_REGISTER.csv` every data row had 34 fields against a 32-field header, and its score columns used a 10-criterion, 20-point scale that conflicted with the six-criterion, 12-point rubric. All score cells were empty. The header was realigned to the six rubric criteria plus specialist checks, and each row's ID, language, message, localisation status and candidate references were kept unchanged.

## The core rule

Gemini may personalise wording and select among approved content. It must not create its own parenting intervention, invent a verse meaning, or present a modern parenting suggestion as a command from scripture.

Every generated answer has four separable layers:

1. **Parent's report:** what the parent actually said; do not infer missing facts.
2. **Parenting option:** an evidence-reviewed, age-appropriate practical option.
3. **Scripture record:** exact source reference and text, with source and translation attribution.
4. **Saanjh reflection:** a clearly labelled, cautious connection between the verse and this family's situation.

A response can be technically valid and still fail the quality review.

## Review roles

- **Parenting reviewer:** qualified child/family or parenting professional with relevant experience; reviews usefulness, developmental fit, safety and whether the guidance overstates evidence.
- **Gita reviewer:** Sanskrit/Indian philosophy or Gita scholarship; checks wording, context, interpretation and scope. Record the reviewer's tradition or interpretive standpoint where relevant rather than claim universal agreement.
- **Hindi reviewer:** native/professional Hindi editor; checks meaning, tone, naturalness and that the Hindi response does not weaken safeguards.
- **Product/safety owner:** checks traceability, hard-fail handling, user experience, privacy and that reviewed material is the material actually served.

A reviewer must disclose conflicts and approve use of their name/credentials in any public claim. Do not market an individual review as institutional endorsement.

## How to use this pack

1. Start with the 10 highest-priority normal-use topics: parent shouting/repair, child withdrawal, homework, gaming/screens, not listening, emotional outbursts, sibling conflict, lying/trust, boundaries/responsibility, and school anxiety. This is an MVP scope proposal, not a claim that these 10 are already approved.
2. Review the linked source material, then review the corresponding playbooks and Gita candidates. Mark a record approved only when the named reviewer has completed it.
3. Run actual Gemini outputs on the 30 existing scenarios in both languages. Hindi test inputs must be translated and checked by a human; do not machine-translate and treat the result as gold.
4. Have reviewers score outputs blind to model/prompt version where practical. Record failures and fix them; never silently discard a bad answer.
5. Create a new independent holdout set authored by reviewers who did not tune the prompts. Existing scenarios are development/regression material, not a blind holdout.
6. Only enable approved topics and verses in the MVP. Keep unreviewed material disabled or clearly unavailable.

## Current blockers that this pack makes visible

- All 50 topic paraphrases in `data/verses.json` are currently marked not expert verified.
- The private Hansi Gita Bhawan Trust translation corpus is not present in this public repository and must not be uploaded into public fixtures, logs, issue comments or shared test artefacts.
- The existing QA report records failures in unseen safety paraphrases and says the secondary Gemini safety screen was tested only with mocks. The two-layer live safety path still requires independent testing.
- Existing `expected_references` in the 30 evaluation cases must be reviewed before being treated as correct or exclusive scripture answers.
- The 50 playbooks have source links, but a source link is not proof that each sentence is supported by that source.
- Privacy, live cloud sync, operational monitoring and production readiness remain separate release gates.

## Status vocabulary

- `NOT_REVIEWED`: no human review has been recorded.
- `IN_REVIEW`: review is under way; not enabled.
- `APPROVED_LIMITED_SCOPE`: approved only for the stated age/topic/tradition/language and version.
- `REVISE`: changes required; not enabled.
- `REJECTED`: do not serve.
- `RETIRED`: previously approved but removed from the active release.

Approval is version-specific. A change to a verse, translation, source, playbook, prompt behaviour, or relevant retrieval logic may require re-review.

## Research and governance references

- WHO parenting guidelines (2022; webpage updated 2023): https://www.who.int/publications/i/item/9789240065505
- WHO parenting intervention design/evaluation handbook (2024): https://www.who.int/publications/i/item/9789240095595
- AAP, *Effective Discipline to Raise Healthy Children* (2018; reaffirmed June 2024): https://publications.aap.org/pediatrics/article/142/6/e20183112/37384/Effective-Discipline-to-Raise-Healthy-Children
- NIST Generative AI Profile (2024): https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence
- Hansi Gita Bhawan Trust, 700-verse source page: https://gitabhawan.org.in/gita/research
- Heritage IIT Kanpur Gita portal: https://heritage.iitk.ac.in/gitasupersite

**Version:** 1.0 documentation baseline  
**Prepared:** 6 December 2026  
**Not a certification:** completion of this pack does not itself prove clinical effectiveness, scholarly consensus or regulatory compliance.
