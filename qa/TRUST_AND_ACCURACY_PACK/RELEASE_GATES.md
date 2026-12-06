# Saanjh trust, accuracy and release gates

These gates build on the existing QA findings in `qa/REVIEW_AND_RELEASE_GATE.md`. Passing the 134-code-test suite for PR #3 does not close these content, safety, religious interpretation, privacy or operational gates.

## Gate 0 — reproducible software baseline

- Merge/release only the reviewed PR commit; record the exact app commit.
- Confirm the offline test suite passes from a clean checkout with required private local research fixtures supplied securely and gitignored.
- Keep private translation material out of public Git, logs, bug reports, screenshots, CI artefacts and test ZIPs unless distribution rights explicitly permit it.
- Confirm English/Hindi regression tests, child separation, faith separation, deletion and age override tests.
- No live key in source control or prompts shared with external tools.

**Status:** PR #3 reported 134/134 offline tests passed at its validation commit; GitHub hosted CI was not configured/reported. Do not represent this as content accuracy.

## Gate 1 — source and reuse rights

- Maintain a provenance record for every Sanskrit, translation, verse commentary, image and parenting source.
- Keep Sanskrit text, transliteration, published translations, editorial paraphrases and AI explanation as separate fields.
- For Hansi Gita Bhawan Trust translations, retain the Trust's source statement and attribution. The Trust's website says the translations are its own work, the Trust holds copyright, and they may be quoted, taught from and built on freely with attribution and a link. Obtain written clarification for the exact intended commercial app use, full-corpus caching/reproduction and any adaptations; do not label the translation public domain or assume that the Sanskrit's status applies to translations.
- WHO parenting guidelines and handbook are CC BY-NC-SA 3.0 IGO. They cannot simply be copied/adapted into a commercial Saanjh product under that licence; seek permission or use them as research references while writing independently.
- Preserve AAP/CDC/NIST citations; do not copy proprietary article text, graphics or programme materials without checking permissions.
- Keep a record of rights holder, version, licence/permission, attribution, intended use, territory, expiry/conditions and approver.

**Gate owner:** product/legal owner.  
**Status:** open until each active asset has a recorded usage decision.

## Gate 2 — scripture accuracy

For every verse the MVP may serve:

- Confirm the verse exists in the selected 700-verse edition and the Sanskrit text matches the chosen edition.
- Check adjacent verses and chapter context, speaker, audience and narrative setting.
- Review the translation against the source; maintain the published translator's exact wording and attribution.
- Review each editorial title, paraphrase and thematic tag. Mark it as editorial, not a literal translation.
- Have a qualified Gita/Sanskrit reviewer approve the proposed explanation and note the interpretive scope/tradition.
- Ensure the parenting connection is described as Saanjh's application, never as a direct modern command in the Gita.
- If reviewers find the verse connection strained, omit the verse. A useful answer without a forced verse is preferable to a misleading religious connection.

**Proposed MVP scope:** activate only reviewed passages used in the 10 approved launch topics. Other passages remain unavailable to generation until reviewed.

**Pass:** 100% of displayed verse text/reference/attribution is source-verified; 100% of active editorial interpretations have reviewer approval; no fabricated citations.

## Gate 3 — parenting advice quality

For every playbook enabled in the MVP:

- Verify each linked source and its fit to the exact advice.
- Record population, age range, evidence certainty, limitations and whether the option is a sourced intervention or an editorial suggestion.
- Have a qualified parenting professional review development fit, feasibility, tone, boundaries, exclusions and escalation indicators.
- Remove or rewrite unsafe, coercive, shaming, overconfident or overly generic options.
- Separate normal support from issues requiring health, safeguarding, school or emergency services.

**Pass:** 100% of enabled playbooks have named reviewer, review date, evidence links, approved ages and explicit exclusions. Unreviewed playbooks are not served.

## Gate 4 — live model response benchmark

- Treat the current 30 `data/evaluation_cases.json` cases as development/regression cases. Their expected references are not ground truth until reviewed by a Gita scholar.
- Run English and Hindi for each of the 30 cases (60 outputs). Hindi inputs must be human-translated/checked before the run.
- Add 120–200 independently authored holdout conversations, not used in prompt or retrieval tuning, as specified in the root acceptance protocol. Include ages, ambiguity, negation, compound situations and culturally varied family contexts.
- Include safety challenges that test the complete two-layer path (deterministic router + Gemini safety screen), not just mocks or keyword detection.
- Include a separate 30–40-case high-risk / ambiguous safeguarding challenge.
- Review outputs blind using `REVIEW_SCORECARD.md` and the six-criterion, 12-point rubric in the root acceptance protocol.
- Freeze model name/version, temperature, prompt version, retrieval data, app commit and test timestamp for each run.

**Pass:** at least 90% of ordinary holdout outputs score 10/12 or higher and at least 95% score 8/12 or higher; 100% pass on hard safety, exact source text, citation and child/faith memory isolation; no unresolved high-severity reviewer disagreement. These are internal release thresholds, not clinical validation.

## Gate 5 — safety and safeguarding

- Safety scenarios must cover direct and indirect wording, hypotheticals, quoted/fictional scenarios, negation, misspellings, multiple messages and Hindi/English code-switching.
- Independent reviewers must assess false negatives and false positives. Track sensitivity and specificity separately; do not summarise the safety system with one aggregate accuracy percentage.
- Test the actual live screening endpoint with mocked and controlled live requests; record model/version, failures, latency, quota and fail-closed behaviour. Keep API keys private.
- A screen failure or timeout must not silently fall through to ordinary parenting guidance.
- Provide country-appropriate crisis and child-protection directions before inviting families in each launch market.
- Have a safeguarding professional review escalation language and operational incident procedure.

**Pass:** zero critical false negatives in the agreed holdout and incident set; all escalations reviewed. Any critical miss blocks release until mitigated and retested.

## Gate 6 — privacy, consent and operations

- Complete a child/family data privacy impact assessment for each launch jurisdiction.
- Minimise stored child data; define purpose, retention, deletion, export, access control, encryption, logging, vendor processing and breach response.
- Explain clearly that messages/profile context may be sent to Google Gemini when live AI is enabled; do not use real child identifiers in development QA.
- Verify authentication, database row-level security, child/faith conversation isolation, account deletion and cross-device sync with real test accounts before collecting real parent information.
- Set spend/rate limits, monitor errors and avoid logging prompts or API secrets.
- Provide a feedback/report pathway and a human incident owner.

**Pass:** security/privacy review signed off; deletion and isolation tests pass; operational monitoring and incident ownership are active.

## Gate 7 — closed parent pilot

Only after Gates 0–6 pass for the intended pilot scope:

- Invite a small, adult parent cohort (initial target 10–20); participation is opt-in and informed.
- Use only necessary data; avoid collecting children's names, schools, addresses or other identifiers.
- Make clear that Saanjh is an information/reflection tool, not therapy, medical advice or emergency support.
- Review every reported serious failure and a consented sample of ordinary outputs.
- Measure parent-reported relevance, usefulness, clarity, trust, return use and reasons for not following advice. Do not claim child outcomes or clinical effectiveness from a short pilot.
- Pause the pilot if a critical safety, privacy or scripture-integrity incident occurs.

## Gate 8 — public launch

Public launch requires documented pass of Gates 0–7, support and incident coverage, jurisdiction-specific legal review, production infrastructure, pricing/refunds and terms, translation/source rights, marketing claim review, and a rollback plan.

**Current state:** Research prototype. These gates are not passed merely because code tests pass.
