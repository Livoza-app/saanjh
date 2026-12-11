# Public website protection report

Date: 2026-12-11. Read-only audit of the live site. No Gemini or paid calls were made, nothing was unpublished, deployed or merged, and no production code changed. Nothing here is a clinical, legal or theological opinion.

## Recommendation: **temporarily unpublish the site** (details in section 5)

## 1. What is live (verified)

| Item | Finding |
|---|---|
| Exact URL | `https://livoza-app.github.io/saanjh/`, taken from the `github-pages` deployment metadata (environment URL of deployment 8014055158, status `success`, 2026-11-23). |
| Source | Workflow `Deploy Saanjh mock preview` deploys `./preview` from `main`. The latest successful run was commit `127b1ae`. |
| Deployed files | `preview/index.html` and `preview/cloud-client.js` only. The live `index.html` and `cloud-client.js` are **byte-identical (hash match, line endings normalised) to `main`'s copies**. |
| PR #4 effect | PR #4 changes **nothing under `preview/`**. Its safety repairs live in other files, so merging it would **not** change the live page unless `preview/` is separately updated. |
| Third-party requests | The page itself made 3 requests, all to the same host: the page and two that return 404 (below). No trackers or third-party scripts load. |

## 2. Technical behaviour on the deployed host

| Check | Result |
|---|---|
| `cloud-client.js` | **Does not load.** The page requests `/cloud-client.js` (site root), which resolves to `livoza-app.github.io/cloud-client.js` and returns 404. The file exists at `/saanjh/cloud-client.js`, so the path is wrong for a project site. |
| Backend `/api/health` | Requested from the site root too and returns 404. So the page stays in "Sample mode". |
| Gemini / `/api/guidance` | **Not functional** on this host (static hosting, no server). The page never sends a Gemini request, so no key is needed and none is used. |
| Fallback | The page falls back, without error messages, to canned "sample replies" built from a fixed template. The sign-in dialog says honestly that cloud sync is not configured. |
| Exposure | No API key, `AIza…` or `sk-…` pattern, service-role key, or Supabase URL/key was found in either deployed file. No user history exists on the server (data stays in each visitor's browser). The private translation file is not in the deployed files (it is git-ignored). |
| Headers and indexing | Standard GitHub Pages headers; no `noindex` meta tag and no meta description, so search engines may index it. |

## 3. What a first-time visitor sees

- **Desktop:** header with a "Sample mode" chip and "Only on this device", a family sidebar, a chat composer, and **only a 10-pixel line under the box: "Research preview. Use fictional names and details."** A fuller "Before we begin" panel (Bible scope, "payments are not active", translation attribution) sits in a right-hand column that is **hidden on narrower windows and on mobile**.
- **Mobile (375 px):** the "Privacy" and "Plans" links, the plan card and the "Before we begin" panel are **not shown at all** (checked by computed visibility); the only warning is the same 10-pixel line below the composer. The hamburger menu holds family and conversation controls but no privacy or plans entry.
- **Sample family:** a parent "Ketan" and child "Aryan, age 14" appear in the sidebar as a "Parent profile" with ordinary names. Only the small "Sample mode" chip hints that it is a demo; nothing marks the profile itself as fictional, so it could be mistaken for a real account.
- **Controls:** the "Sign in" button opens an honest "not configured yet" dialog. The "Plans" dialog (desktop only) says the plans are proposed, checkout is not connected, and no payment can be taken. The "Privacy & settings" dialog says the prototype is "not yet ready for real children's information". The 20-replies-a-month limit is enforced in the browser only, which the plans dialog admits. Scripture-source and CDC/AAP links are present in the page; I did not follow them.

## 4. Content and claims

| Finding | Severity |
|---|---|
| **Crisis messages get a canned scripture reply.** In static mode the only safety check is an 8-term English keyword pattern. I submitted one fictional message describing a child with facial swelling and wheezing: the page returned a "Sample reply" built around a Gita verse and "listen for ten minutes without interruption", with no emergency advice. The reply is labelled "Sample reply · no live AI" in small type. Run offline against my own fictional sets (written without those keywords on purpose, so a lower bound), the pattern flagged **0 of 15** genuine urgent-medical or safeguarding messages and **0 of 57** critical development cases. | **Critical** |
| **Replies ignore the question.** The sample reply is a fixed template that mentions the sample names whatever the parent writes. | High |
| **Safety warnings hidden on mobile**, and the visible one is tiny. | High |
| **Third-party Gita translations published publicly.** 16 verses with English and Hindi translations credited to the Hansi Gita Bhawan Trust ("Used with attribution for research") are embedded in the page source. The project's own notes require confirming commercial permission before live launch; I found no evidence of that, and the repository is public. | High (rights) |
| **No clinical, expert or scholar-review claim found** on the page. The panel text calls the Bible set "14 verified English passages for testing", which says "verified" without saying by whom; Hindi Bible text is described as AI explanation. Both statements are only visible on wide desktop windows. | Medium |
| The Bible excerpts are credited to the World English Bible (public domain); the scope limit is stated honestly in the hidden panel. | Low |
| The page says Gita "all 700 Sanskrit verses and attributed translations"; in this deployment only 16 verses are embedded. | Medium (misleading) |
| Real children's data: the dialogs say to use fictional names, but I did not test the "Add child" form, and nothing in the page code I read blocks real details. | Medium |

## 5. Recommended immediate action: temporarily unpublish

**Why:** a public page invites parents into a chat box, and for most urgent situations it answers with unrelated scripture and parenting tips, while its warnings are tiny or hidden on phones. It also publishes third-party translations whose commercial status is unconfirmed. Mitigations that do exist (the "Sample mode" chip, "Sample reply · no live AI") are real but easy to miss in a crisis.

**What unpublishing would do** (to be done by you in GitHub: repository Settings, then Pages, then the option to unpublish the site; wording may vary): the URL stops serving the page and returns GitHub's 404 page, within minutes (the CDN cache is about 10 minutes). It does **not** touch the repository, `main`, PR #3, PR #4 or any branch. No user data is lost, because data lives only in each visitor's own browser. Past visitors keep their local copy until they clear it, and search-engine or archive copies may remain for a while. The Actions workflow is unchanged.

**Safest recovery route:** re-run the existing workflow `Deploy Saanjh mock preview` (manual trigger on `main`) or choose GitHub Actions as the Pages source again; the same `main` content would return in a couple of minutes. A *better* recovery is to republish only after the minimum fixes below, delivered as a reviewed change to `main`.

**Not covered by unpublishing:** the repository is public, so the sealed evaluation fixtures and the 16 embedded translations remain visible in the source. Making the repository private, or removing the translations from history, is a separate decision for you; I did not rewrite history.

**Minimum fixes before republishing (proposals, none done):** put a prominent, always-visible notice at the top on every screen size (demo, fictional data only, not for emergencies, how to reach local emergency services); in static mode, either disable the free-text box or replace sample replies with an emergency-first message for any text that might describe danger; fix the root-absolute asset and API paths; rename the sample profile to an obviously fictional one; add a `noindex` tag; remove or gate the 16 translations until permission is confirmed; show the scope panel on mobile; and give `preview/` the safety-routing work from PR #4.

## 6. Unresolved risks

- Whether anyone has used the site, and with what data, is unknown; GitHub Pages gives no visitor logs here.
- I did not test every external link, the Hindi and Bible sample flows, or the remaining screens; I tested one chat message and the sign-in dialog.
- I did not inspect the live `main` repository's earlier history for other exposures.
- The translation-rights question needs the rights holder's answer, not a technical check.
- A fictional test message I typed was stored only in the browser pane's own storage, which I then cleared; it was never sent anywhere.

## 7. Repository protection (verified at the end of this phase)

`main` `127b1ae` and PR #3 `3bfe62e` unchanged; PR #4 remains an open, draft, unmerged PR; no production code, history or force-push; no credentials or private translations committed; this report is documentation only.
