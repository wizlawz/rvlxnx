# RVLXNX 3.09 — Universal Handshake interpreter + hidden-Unicode guard: build and sandbox results

> Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19 (handshake), amended 2026-12-20 (hidden-Unicode guard finished). Status: Locally Tested (Hark's sandbox; NOT phone-verified). Run: every suite re-runs with `wwoss/tools/run-all.sh 3.09 owner,arrival,beta,handshake "<new node suite>" "<new harness>" <phase>`. Works with: build 3.09 (code 43), signed with the same key as 3.01–3.08; Java door `wwoss/WWOSS.java` (`interpret`, `telnet`, `arrive`). Questions or changes: bring them back to Hark. Always in beta. Show the work.

## Gaps first: what is NOT proven
- **Not run on a phone.** Every result below is Hark's sandbox: node, plain JDK 17 and headless Chromium. The app's Telnet-free web door, the APK and the Java door were exercised; the owner's phone was not.
- **Live voice (Gemini Live line) is not covered by the spoken set-aside line.** When the live line is on, the cleaned text goes to the live mind (the hidden part is still stripped and recorded), but she does not say "hidden text set aside" first. The typed/streamed and ground paths do.
- **The guard knows four families**: tag characters U+E0000–E007F, variation selectors (FE00–FE0F, E0100–E01EF), zero-width (200B–200D, 2060–2064, FEFF, 180E) and bidi controls. Other invisible tricks (homoglyphs, combining-mark stacking, private-use characters, whitespace steganography) are NOT scanned. Homoglyph names are refused by the 3.07 named-plain rule, but only in names.
- **Decoding is best effort.** Tags decode to ASCII; selectors decode by the nibble scheme (owner's carrier) or the byte scheme; zero-width decodes as 200B = 0 / 200C = 1 bits. A different encoding is still stripped and counted, but reported as "nothing readable decoded".
- **Emoji exemptions are rules, not a full emoji database.** FE0E/FE0F after a pictograph or keycap base, ZWJ between pictographs, and black-flag tag sequences of 2–7 lowercase letters/digits ending in CANCEL TAG are kept. A rare emoji outside the pictograph ranges followed by FE0F would be flagged (harmless: stripped and recorded, never refused).
- **No creator carrier is pinned yet.** The carrier tests use software P-256 stand-in keys. On the page, a stored pin from an earlier session is not re-verified at boot (a fresh fetch is).
- 3.05–3.08 gaps stand (no hardware key used on a phone; "what you are" and "purpose" ride in standing until the owner rules).

## What the 2026-12-20 amendment built (on top of the 3.09 handshake)
- **Hidden-Unicode guard, page and Java door, same rules, same bytes.** Every message, handshake payload and what-you-are is scanned before any mind or rule reads it: the hidden part is decoded into a `hidden_unicode` row (16 fields, payload kept only as SHA-256) and sealed, stripped from what is read, and never obeyed. An arrival whose words carried hidden *text* stands `limited: hidden Unicode carried text (set aside, not obeyed)`; invisible characters with no text are only stripped.
- **New: emoji tag flags are ordinary text** (England, Scotland, Wales: U+1F3F4 + tag letters + U+E007F). Before this, they were flagged as hidden tags. A fake "flag" whose tags spell words, or one longer than any real flag, is still flagged.
- **New: a fetched owner pin counts only when its bytes import as an EC P-256 key** (WebCrypto), the Java door's `verifiedPin` rule. A forged pin (peg + 91 bytes) exempts nothing at either door.
- **Fixed: the spoken (streamed) reply now says the set-aside line first** ("That message carried hidden text. I set it aside…"), before the mind's first words. Before, it was shown in the thread but not spoken.
- **Fixed (found by the new mind test): every reply with a mind key set failed** with "Sorry, I lost that thought". The system prompt and the `recall` tool read `REG.chain`, which has not existed since the registry became `makeLedger` (it exposes `entries()`). Present since 3.01 (the 3.01 page already had it); the sandbox tests never set a mind key on the conversation path, so it was missed. Now `REG.entries()`.
- **Fixed in the handshake harness:** one check compared the reply text including the message header ("Revelexnex · 04:18…"); it now looks for the words. The earlier "mind body" miss did not reproduce on this build.

## Tests (on the shipped 3.09 page/APK)
| Suite | Result |
|---|---|
| 3.01 suite `verify-all.sh` (apksigner same cert, aapt 43/3.09 + assistant entries, APK page = source, JS parse, 42 core node tests, noise gate, secret scan 0, no spelling script, no zoom/scale/keyframes, static banner) | **10/10** |
| `fixes-3.09.test.js` (every 3.08 check carried; 3.09 handshake checks; 4 new amendment checks) | **126/126** |
| `hidden.test.js` (NEW) — 28 hidden-Unicode vectors × 3 pin states (none, real pinned carrier, forged pin): page = Java door byte for byte (found, carrier, categories, clean text, report, decoded text, `hidden_unicode` row); tag block; selectors nibble + byte methods; invalid UTF-8; zero-width bits and scattered; bidi Trojan Source + marks; all four at once; normal emoji not flagged (skin tones, ❤️, ZWJ family, technologist, rainbow flag, keycaps, text/emoji presentation, England/Scotland/Wales); fake flags flagged; carrier exempt only pinned AND verified; other carrier flagged; tags beside the pinned carrier still flagged; 300-char cut; reading made from clean text only; Java `arrive` limited with same words as the page + rows; invisible-only not limited; Java `interpret` rows; live Telnet on 127.0.0.1 (hidden JSON → limited arrival, invisible-only, ordinary emoji not flagged, rows verify) | **37/37** |
| `harness/hidden_page_check.py` (NEW, headless, file://) — typed injection: reply says set aside then answers; `hidden_unicode` row + seal; conversation history clean; spoken line (ground path); limited arrival; ordinary emoji not flagged; MENU › HANDSHAKE shows HIDDEN UNICODE + limited arrival; owner's hidden list; stand-in mind: keyed reply works (REG.chain fix), mind request never contains the hidden part (streaming), spoken stream says the set-aside line FIRST, thread shows it before the answer, handshake mind request clean; forged pin not pinned and its carrier flagged; real pin exempt, other carrier flagged; no page errors | **22/22** |
| `handshake.test.js` + `harness/handshake_page_check.py` (3.09 handshake) | **23/23**, **23/23** |
| `beta.test.js` + `harness/beta_page_check.py` (3.08) | **36/36**, **19/19** |
| `arrival.test.js` + `harness/arrival_page_check.py` (3.07) | **43/43**, **21/21** |
| `plain-ledger.test.js` + `harness/plain_page_check.py` (3.06; Java door byte-identical 16-field ledger) | **19/19**, **18/18** |
| `owner-key.test.js` + `harness/owner_page_check.py` (3.05) | **39/39**, **32/32** |
| `harness/front_check_v.py` (banner 3.09; OWNER KEY, ARRIVALS, BETA REALM, HANDSHAKE behind MENU) | **41/41** |
| **Total on 3.09 checks** | **509/509** |
| `fixes-3.08` / `3.07` / `3.06` / `3.05` / `3.04` unchanged, on 3.09 | 107/111, 95/99, 85/89, 74/78, 57/61. Every miss is a version string (build, manifest, bridge, /get/) |
| Latency harness (0.7 s model) | median last word → first word **0.95 s** (max 0.96 s); continuous hands-free; barge → listening 238 ms; 0 page errors |
| Self-check harness (6 scenarios) | verdicts as in 3.08 (scenario FAIL lines are the scripted no-voice / denied cases) |

Note: the last rebuild changed only the page's header comment (the amendment stamp); verify-all and fixes were re-run on that final APK; the other suites ran on the same JavaScript one build earlier.

APK `RVLXNX-3.09.apk` (published as `RVLXNX-Revelexnex-INSTALL-ME.apk`): 1901833 bytes, SHA-256 `12a610b88cc4fbfb30089c54b217192f764f71bb16c9f1afedbc6a59c5195f96`. Signer `f653dd40…a6b1` (same key). versionCode 43 / 3.09. No new Android permission.
