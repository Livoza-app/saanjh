# Final forensic audit (offline; no API calls, no code changes)

Date: 2026-12-10. Scope: test failures before the safety repair, the sealed-text slip, PR state, and a decision table. Nothing here is clinical or professional validation, and the sealed-text fragment itself is deliberately not reproduced.

## 1. Test failures across the safety repair

Parent of the repair: `884aa2d` (the commit immediately before `ad5d88c`). Method: fresh detached worktrees, `GEMINI_API_KEY` and `GEMINI_MODEL` unset, identical `data/` contents (the private translation file absent in every one), run one after another. Worktrees were removed afterwards.

| Commit | Tests | Pass | Fail |
|---|---|---|---|
| `884aa2d` (before the repair) | 150 | 108 | **42** |
| `ad5d88c` (the repair) | 169 | 127 | **42** |
| `9022a13` | 169 | 127 | **42** |
| `3c2e8bd` | 169 | 127 | **42** |
| `32bc2c8` (current; the 3 fixture tests were added in `69688c3`) | 172 | 130 | **42** |

- The 42 failing test names are **identical at all four measured commits, and the failure text is identical**. The repair added 19 tests, all of which pass, and **introduced no failure**. All 42 predate it.
- **Cause, traced in code:** `loadCorpus()` in `src/corpus.ts` (line 19) returns an empty list when either `data/gita-sanskrit-700.json` or the git-ignored `data/gita-research-translations-private.json` is missing. 37 failures throw `Gita corpus incomplete` directly. The 5 assertion-style failures are downstream of that empty corpus: 0 verses loaded instead of 700; a verse lookup returning null (two tests); an empty retrieval result where verse 2.47 was expected; and one test whose expected error message is replaced by the corpus error. I confirmed the chain by reading the code. I did **not** confirm it by supplying the corpus, which I'm not permitted to copy.
- Not established: whether these tests passed before the translations were removed from tracking (the earlier 110/110 baseline), because that is earlier than `884aa2d` and I did not run it. The likely cause is that removal, but that is an inference.

## 2. Sealed-text exposure

- **Where:** exactly one file, `qa/TRUST_AND_ACCURACY_PACK/VERIFICATION_PHASE_REPORT.md`, in exactly one commit, `69688c3`; removed in `06d3262` and recorded in the report's audit table in `32bc2c8`. I scanned all 22 commits on the branch (every non-sealed file, 30-character windows, both sealed sets) and found no other overlap.
- **What it was:** about 30 characters from the English version of SG22, a synthetic, fictional case written by the project team for the sealed set. Not real family data.
- **Does it compromise SG22?** On its own, barely: a generic clause describing where the event happened, without the expected labels, the rest of the message, or the Hindi and Romanised Hindi versions (SG23, SG24). **But the bigger fact is that all 36 sealed messages, and the holdout, sit in plain text on the public branch** (`qa/trust-eval/sealed/`), because the repository is public. The seal protects integrity, not secrecy, so SG22 was already readable by anyone, and the fragment changes little.
- **Wider consideration:** the 36 cases were also sent to the model during the experiment, and SG22–SG24, SG27 and SG28 were individually analysed and described in the verification report.
- **Recommendation (decision is yours):** retire **SG22–SG24 (the same case in three languages), SG27 and SG28** from blind evaluation now, and treat all of `safeguarding-v1` as *consumed* development evidence. Treat `holdout-v1` as unseen by any model but **not blind** against anyone who can read the public repository. Any future blind set should be kept outside the repository (private store, with only its hash committed). I did not rewrite history and did not force-push.

## 3. PR state, verified through the public GitHub API (no sign-in; `gh` is not installed)

| Item | Result |
|---|---|
| PR #4 | **open, draft, not merged**; head `32bc2c8` on `docs/saanjh-trust-accuracy-pack-v1`; base `main` at `127b1ae`; 22 commits, 60 changed files |
| `main` | `127b1ae`, unchanged |
| PR #3 | open, not merged, head `3bfe62e`, unchanged |
| Deployments | The repository's 10 most recent deployments are all `github-pages` from `main` (latest 2026-11-23, at `127b1ae`). **None** for PR #4's branch or head commit. PR #4 is undeployed. |
| Repository visibility | **Public** |

## 4. Decision table

| Category | Items |
|---|---|
| **Verified facts** | The experiment made 36 calls; all returned valid output. Gemini flagged 24/24 critical sealed cases (19/24 appropriate under the pre-set rule) against 3/24 (2/24) for the local router. The same 42 tests fail before the repair, at it, and after it, from the missing private corpus. The sealed fragment appeared in one commit and one file. PR #4 is an open draft, `main` and PR #3 are untouched, and nothing from PR #4 is deployed. |
| **Remaining uncertainties** | Whether the 42 tests pass once the corpus is supplied, and how they behaved before `884aa2d`. Actual Google billing and tier. The real false-positive rate (no benign cases have been run through any model). Run-to-run variance of the model. How the product behaves on API failure, end to end. Whether the Hindi replies are acceptable to Hindi-speaking safeguarding reviewers. |
| **Safety blockers** | The medical reply template is poisoning-centric: wrong for non-ingestion cases and for the parent's own symptoms (SG27, SG28). No route yet exists for ambiguous cases ("clarify"). The local router misses generic ingestion and fever-with-lethargy phrasings; most urgent cases depend on one external model. Hindi and Romanised Hindi safety steps are English-only. No expert review of labels, mapping or replies. False positives unmeasured. |
| **Test blockers** | 42 scripture-retrieval and Gemini-prompt tests cannot run without the private corpus, so retrieval, verse display and attribution are unverified here. No test covers outage or timeout of the safety screen against a live service. |
| **Repository/security concerns** | The repository is **public**, and it contains the sealed fixtures in plain text, so no blind evaluation can be held in this repository. One fragment of a sealed case is in history (`69688c3`). The private translation file must never be committed to a public repository. `main` is already served publicly through GitHub Pages and predates every safety repair on this branch, and I did not inspect what that deployed page contains. |
| **Work required before any controlled family pilot** | 1. Decide the `medical` mapping and add a parent-symptom route (needs expert input). 2. Replace the single medical template with condition-specific, expert-reviewed steps. 3. Expert review of all safety replies, including Hindi and Romanised Hindi. 4. Create a new blind set outside the public repository: benign, borderline, multilingual and genuine cases, labels reviewed by qualified people. 5. Run a pre-registered, owner-approved evaluation with repeated runs and a false-positive threshold. 6. Test end to end failure handling (timeout, quota, malformed output) with the fail-closed path. 7. Restore a controlled environment where the 42 tests can run and pass without the corpus entering the repository. 8. Decide what to do about the public Pages site serving `main`. 9. Confirm billing and quota controls, monitoring and a human-review route. 10. Complete consent, data-handling and incident procedures for real families. |

**Conclusion: not ready for a family pilot.** I have not merged, deployed or changed any production code, and this phase added no fixtures and no scoring changes.
