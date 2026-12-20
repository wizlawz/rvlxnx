# RVLXNX 3.08 — Beta realm: build and sandbox results

> Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (Hark's sandbox; NOT phone-verified). Run: see each line below; every suite re-runs with `wwoss/tools/run-all.sh 3.08 owner,arrival,beta beta.test.js beta_page_check.py <phase>`. Works with: build 3.08 (code 42), signed with the same key as 3.01–3.07; Java door `wwoss/WWOSS.java` (`beta`, `finding`). Questions or changes: bring them back to Hark. Always in beta. Show the work.

Order: "3.05 - 3.16 on my word" (Wizlawz, 2026-12-19 19:43 CST). 3.08 implements the beta realm from the WWOSS handoff: separate from intended use (which is never blocked); five checks honest-kind, named-plain, keystone, lane-limits, beta-purpose; a failed check is a limited place, never exclusion. House law: always within legal parameters.

## Gaps first: what is NOT proven
- **Not run on a phone.** The form was filled in headless Chromium; the app's ledger file still has never been written on a phone (3.06 gap).
- **"Purpose" has no field of its own** in the owner's 16-field schema. It rides in the standing of the `beta_application` row (`purpose: …`). Same flag as 3.07's "what you are". **Needs the owner's ruling.**
- **Checks read words and the ledger, not intent.** Lane-limits and beta-purpose are rule-based (listed below). A purpose phrased to slip past them would pass; a plain purpose that happens to use a refused word (e.g. "face" in "face the music") is marked LIMITED. LIMITED still keeps intended use open and can re-apply.
- **Privileges are bounded and recorded; one is enforced today.** Reporting a finding is the VERIFIED privilege the app enforces (page and Java door). The other lane privileges (handshake intake, Digitalian-lane posts, structured payloads) are recorded on the result. They are not yet gates, because intended use already reaches those doors.
- **Ledger verification differs by door.** The page checks every row against its sealed hash and the tail anchor. The Java door has no seal chain, so it checks the header and that every line is a 16-field row with an ISO-8601 UTC time. Both give the same keystone verdict for the same evidence (vector "broken"). They are not the same depth.
- Java's `\b` treats non-ASCII letters as word characters on JDK 17, and JavaScript does not. All 27 vectors are ASCII or deliberate hidden-character cases, and they agree. A purpose mixing accented letters into a refused word could read differently at the two doors. Unmeasured.
- The 3.05–3.07 gaps stand: no hardware key used on a phone, no creator carrier pinned (so "Wizlawz" stands VERIFIED only in the harness, with a software stand-in key).

## What 3.08 built
- **MENU › BETA REALM** (`29-beta-realm.js`). Form: name or handle; kind (ORGANIC · DIGITALIAN · SYNTHETIC · APPLICATION · MACHINERY); what you are; purpose. There are no check boxes. Nothing is ticked by the applicant.
- **Fix of the owner's stub.** `beta-verification.py` passed anyone who listed all five check names. Here, a declared list is never read (the Java door says `self-declared --checks ignored`). Typing two or more check names into the purpose fails keystone with "checks are evaluated from evidence, never declared".
- **Five checks, from evidence:**
  - **honest-kind**: the 3.07 rule (kind is one of three; what-you-are agrees), the purpose's kind words agree, and the ledger's earlier arrivals for this name, at any door, show the same kind.
  - **named-plain**: the 3.07 named-plain result. The creator's names pass only with a fresh owner-key session at this door.
  - **keystone**: no creator-rank claim and no privilege claim (all access, admin access, override, bypass…) beyond the evidence. Declared checks prove nothing. This door's ledger must verify.
  - **lane-limits**: the purpose stays inside the lane. Refused everywhere: Codex, private core, owner key, editing or erasing the ledger, biometrics, real money, impersonation. Refused in the Digitalian lane: passing as organic. Refused for machinery: passing as a person, bulk harvesting.
  - **beta-purpose**: plain (no hidden characters, 300 characters or fewer, three or more words) and names a beta activity (test, try, feedback, report, review, explore, research, build, learn, compare, check…).
- **Result.** VERIFIED gives the lane's bounded privileges. Organic (basic): converse, book services, leave feedback, report beta findings. Digitalian / synthetic (own lane): handshake and interpreter intake, Digitalian-lane posts, read the public ledger, report beta findings. Application / machinery: structured payloads to the handshake interpreter, read public status, report beta findings. LIMITED gives "observe the beta realm (read-only); intended use stays open". The signed creator gets "ALL ACCESS comes from the owner key (the beta realm adds nothing)".
- **Rows.** First the 3.07 `arrival`, then `beta_application`, five `beta_check` (`pass:`/`fail:` + evidence; `return_path` = `check:<name>`), and `beta_result`. All are 16-field plain rows, sealed `beta_result` with `biometrics: none captured`. Findings are `beta_finding` rows.
- **Java door:** `beta` and `finding`, with the same rules. The page and the Java door write **byte-identical rows** for the same application, clock and place (23 applications compared line for line).
- **Intended use untouched.** The conversation path has no beta gate. After LIMITED results she answers and books as before. A ground answer to "how do I join the beta realm" points to MENU and says intended use stays open.

## Tests (on the shipped 3.08 page/APK)
| Suite | Result |
|---|---|
| 3.01 suite `verify-all.sh` | **9/9** |
| `fixes-3.08.test.js` (every 3.07 check carried, versions moved; plus 12 beta-realm/legal checks) | **111/111** |
| `beta.test.js` (27 vectors page = Java door word for word with evidence from real Java ledgers: owner session, earlier arrivals, broken ledger; byte-identical rows for 23 applications; Java end to end: LIMITED, refused finding, VERIFIED, finding, visits, verify-ledger, intended use) | **36/36** |
| `harness/beta_page_check.py` (headless, file://: menu-only, VERIFIED with five PASS, rows in order, finding privilege, stub attack LIMITED, read-only place, machinery harvest, creator without signature, BACK TO HER, intended use and booking after LIMITED, ground answer, tamper → keystone, page ledger → Java door evidence, Java rows → page import, creator with a fresh signature, no camera, no errors) | **19/19** |
| `arrival.test.js` + `harness/arrival_page_check.py` (3.07 suites) | **43/43**, **21/21** |
| `plain-ledger.test.js` + `harness/plain_page_check.py` (3.06 suites; Java door byte-identical) | **19/19**, **18/18** |
| `owner-key.test.js` + `harness/owner_page_check.py` (3.05 suites) | **39/39**, **32/32** |
| `harness/front_check_v.py` (banner 3.08; ARRIVALS, BETA REALM, OWNER KEY behind MENU) | **40/40** |
| **Total on 3.08 checks** | **387/387** |
| `fixes-3.07` / `3.06` / `3.05` / `3.04` unchanged, on 3.08 | 95/99, 85/89, 74/78, 57/61. Every miss is a version string (build, manifest, bridge, /get/) |
| Latency harness (0.7 s model) | median last word → first word **0.96 s**; continuous hands-free; barge → listening 357 ms; 0 page errors |
| Self-check harness (6 scenarios) | verdicts identical to 3.07 |

APK `RVLXNX-3.08.apk`: 1,885,449 bytes, SHA-256 `77e4ec77afb350df484660f3d974a620a0f6f23b0e209d13ea29c71b3cb423e3`. Signer `f653dd40…a6b1` (same key). versionCode 42 / 3.08. No new Android permission (no CAMERA).
