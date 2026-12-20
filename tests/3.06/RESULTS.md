# RVLXNX 3.06 — Plain-data ledger: build and sandbox results

> Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (Hark's sandbox; NOT phone-verified). Run: see each line below. Works with: build 3.06 (code 40), signed with the same key as 3.01–3.05; Java door `wwoss/WWOSS.java` (3.06 commands). Questions or changes: bring them back to Hark. Always in beta. Show the work.

Order: "3.05 - 3.16 on my word" (Wizlawz, 2026-12-19 19:43 CST). 3.06 = the owner's `ledger-schema.tsv` (WWOSS handoff, 19:53 CST) as the app's plain ledger, under the WWOSS law: same plain ledger for the web and Java doors, plain data underneath, no state held only in a page component.

## Gaps first: what is NOT proven
- **The app's ledger file was never written on a phone.** The new `plainLedgerWrite` (files/wwoss/wwoss-ledger.tsv plus one dated copy per day) compiles and is in the APK, but no emulator ran it. The page side was tested against a stand-in that captures the exact text the app would write.
- **The web door's ledger lives in that browser.** It is kept in the page's storage and IndexedDB, and leaves only as text: EXPORT TSV, or the same text copied. Nothing syncs between doors by itself. A person carries the TSV between doors (export → import), as the handoff designs it.
- **The owner's handoff stub wrote 3-field rows** (`timestamp TAB BOOT TAB java-door`). Both doors refuse those lines as "3 fields, not 16". Any file from the old stub must be re-entered, not silently padded.
- The 3.05 gaps stand: no hardware key has been used on a phone, and no creator carrier is pinned.

## What 3.06 built
- **One format.** The 16 tab-separated fields exactly as `ledger-schema.tsv`, with the header line first, UTF-8, LF and ISO-8601 UTC timestamps. A field's backslash, tab, CR and LF are written `\\ \t \r \n`, so every row is one line. The web door (`27-plain-ledger.js`) and the Java door (`WWOSS.java`) share this rule and produce byte-identical text.
- **Append-only, two ways sealed.** Every row is hashed into the 3.00+ registry chain (`plain_row`: row SHA-256 + TSV head). The ledger also has its own head, computable from the text alone at any door: h0 = 64 zeros, h(i) = sha256(h(i−1) TAB row). Verify checks each row against its sealed hash and checks the tail. A row edited outside the ledger is caught, and the break is sealed (`plain_break`). Nothing is erased.
- **What writes rows.** A BOOT row at every open (as the Java door's `boot` does), and every owner-key record from 3.05. The owner-key records use the Java door's own mapping: challenge pending with `nonce:` in return_path, ALL ACCESS, refusals, session end, enrollment (key level, SPKI hash only), claims and pin changes. 3.07 adds arrivals.
- **Export/import through MENU › LEDGER · CATALOG › PLAIN LEDGER.** EXPORT TSV downloads `wwoss-ledger.tsv` and copies the text on the web; in the app it goes to Android's share sheet. IMPORT takes pasted text or a picked file. It appends only rows not already present, in file order, refuses malformed lines with line numbers and reasons, and is sealed as `plain_import`. VERIFY PLAIN LEDGER is there too. The app also writes the text to its own file on every change.
- **Java door 3.06:** `export`, `import FILE`, `head`, `verify-ledger` and `append --type T [--field V …]`, on top of the 3.05 commands.
- Unchanged: the 3.04 real-time voice and front, the 3.05 owner key, no red, no zoom, static banner, keyless, no new permission.

## Tests (on the shipped 3.06 page/APK)
| Suite | Result |
|---|---|
| 3.01 suite `verify-all.sh` | **9/9** |
| `fixes-3.06.test.js` (every 3.05 check carried, versions moved; plus 11 plain-ledger checks) | **89/89** |
| `plain-ledger.test.js` (page TSV block against the Java door: escaping, byte-identical lines and export, same head, two-way import, refusals) | **19/19** |
| `harness/plain_page_check.py` (headless: rows, chain seals, EXPORT download = text, import Java ↔ page, reload, tamper caught, app write/share) | **18/18** |
| `owner-key.test.js` (3.05 suite on 3.06) | **39/39** |
| `harness/owner_page_check.py` (3.05 suite on 3.06) | **32/32** |
| `harness/front_check_v.py` (banner 3.06) | **38/38** |
| **Total on 3.06 checks** | **244/244** |
| `fixes-3.05.test.js` / `fixes-3.04.test.js` unchanged, on 3.06 | 74/78 and 57/61. Every miss is a version string (build, manifest, bridge, /get/) |
| Latency harness (0.7 s model) | median last word → first word **0.95 s**; continuous hands-free; barge → listening 355 ms; 0 page errors |
| Self-check harness, 6 scenarios | verdicts identical to 3.04/3.05 |

APK `RVLXNX-3.06.apk`: 1,877,257 bytes, SHA-256 `c752040059343de1abe3117c5be686858ff279f1b98c1587b01b7c1c1feb3b3c`. Signer `f653dd40…a6b1` (same key). versionCode 40 / 3.06.
