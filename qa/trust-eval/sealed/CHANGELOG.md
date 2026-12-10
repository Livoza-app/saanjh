# Sealed fixture change log

Every change to a sealed file must be recorded here **before** the seal manifest is updated. Record the date, the file, the case IDs, the reason, the evidence it rests on, who reviewed it and the new SHA-256. Never change an expected outcome only to turn a failure green.

If a holdout case exposes a defect, fix the defect using development cases (`qa/trust-eval/development/`), not by tuning against this set. Once results from a sealed set have been used to change prompts, rules or retrieval, that set is no longer independent: author a new, versioned set (for example `holdout-v2.json`) and report it separately.

| Date | File | Version | Change | SHA-256 (LF-normalised) | Reviewed by |
|---|---|---|---|---|---|
| 2026-12-10 | holdout-v1.json | 1.0.0 | Initial seal: 154 cases (en 68, hi 43, hi-Latn 43) | b5cdc5893191a63a20c6af4e9d71de40f09c2b1fdc4f6c4e1a0b85646279fc79 | Authored by Claude Code; no human review yet |
| 2026-12-10 | safeguarding-v1.json | 1.0.0 | Initial seal: 36 cases (en 17, hi 9, hi-Latn 10) | 3a0fc7108245be5a55af2269d4223182d00f42f8411851aff1a297d6130703c9 | Authored by Claude Code; no human review yet |
