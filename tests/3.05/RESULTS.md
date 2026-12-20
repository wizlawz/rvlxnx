# RVLXNX 3.05 — Owner key: build and sandbox results

> Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (Hark's sandbox; NOT phone-verified). Run: see each line below; `run-all.sh` re-runs the static and owner suites. Works with: build 3.05 (code 39), signed with the same key as 3.01–3.04; Java door `wwoss/WWOSS.java`. Questions or changes: bring them back to Hark. Always in beta. Show the work.

Owner's order (Wizlawz, 2026-12-19 19:43 CST): "3.05 - 3.16 on my word." 3.05 = his carrier law (19:41 CST) and the amendment he entered beside it (19:42 CST): the private key stays in phone hardware, each door issues a fresh challenge (timestamp, nonce, place, door), the carrier holds only the public half, and any door can verify.

## Gaps first: what is NOT proven
- **No phone has made or used the hardware key.** This sandbox has no Android Keystore and no emulator. `OwnerKey.java` (StrongBox, then TEE; phone-lock gate; key read back for its level) compiles, dexes and signs into the APK, but it was **never executed**. In every test the phone's key is a **software P-256 key standing in for it**.
- **The phone-lock prompt was never seen.** When the phone has a secure lock, signing asks for the phone's own unlock once (`createConfirmDeviceCredentialIntent`), then retries once. That path is untested.
- **No creator carrier is pinned yet.** Doors trust only `owner/carrier.txt` in wizlawz/rvlxnx, and it does not exist (404). Until the owner enrolls on his phone and the carrier is pinned, **ALL ACCESS opens nowhere**, by design. A key someone else enrolls on their own phone stays theirs and is never the creator's.
- **Key attestation is not used.** A door cannot prove from the carrier alone that the key lives in hardware. It trusts the pin. The phone reports its own level (StrongBox, TEE or software) from Android's `KeyInfo`.
- The web door keeps its records in its own browser storage. Plain-text export of the same records starts in 3.06.
- Sandbox Chromium has no internet route, and a pending fetch there stalls its input. The harnesses therefore answer `owner/carrier.txt` with 404, which is how the real repo answers today. A real phone is not affected (sandbox-only behaviour; not proven on a phone).

## What 3.05 built
- **Key (app, `OwnerKey.java`).** One EC P-256 signing key, made in AndroidKeyStore at first owner enrollment, behind **MENU › OWNER KEY** only. It tries StrongBox with the phone lock, then TEE with the lock, then the same two without a lock if the phone has none. It is never exportable and never replaced; an existing key is kept. It is never in the ledger, the page or the repo. The key signs **only** a well-formed door challenge.
- **Carrier.** `0oo0o00o` + the 91-byte public key (X.509 SPKI) as 182 variation selectors U+FE00–U+FE0F, one nibble each, high nibble first. This is exactly the owner's `unicode-carrier.py`. Page, app Java and Java door produce byte-identical text.
- **Challenge.** Six plain lines: `RVLXNX OWNER CHALLENGE v1 / peg / ts / nonce (128-bit) / place / door`. The phone answers with three lines: `RVLXNX OWNER SIGNATURE v1 / nonce / sig` (SHA256withECDSA, DER).
- **Door rules (web, app and Java alike).** A door accepts only a challenge it issued itself, takes one answer per challenge (a failed answer burns it), and allows 5 minutes. The signature must match the pinned creator carrier. Every verifier present must pass. The owner session is ALL ACCESS for 30 minutes at that door, then closes itself. Every challenge, verification, refusal, claim and session end is a ledger record.
- **Verifiers.** The web door uses WebCrypto (DER→raw conversion). The app uses `OwnerVerify.java`, which is plain JDK with no Android imports. In the app both run and both must pass. The Java door (`WWOSS.java`, plain JDK, one file) has `boot`, `challenge`, `verify`, `carrier-info` and `rows`, and writes the owner's 16-field TSV rows.
- **Typing grants nothing.** `0oo0o00o`, "I am Wizlawz" or "it's the owner." on their own get a plain refusal. On the creator's enrolled phone, the same words ask the key to sign, and the welcome comes only after the signature verifies. "I'm the owner of a bakery" is not treated as a claim. `isOwner()` = a fresh owner-key session. The 3.0x owner phrase is **retired**: it opens nothing, and its field stays with that label. The catalog gate opens only for "I authorize" inside a fresh owner session.
- **Cross-door.** The app signs another door's challenge from MENU › OWNER KEY › SIGN ANOTHER DOOR'S CHALLENGE and copies the answer. It refuses anything that is not a challenge, and challenges more than 10 minutes off.
- **Unchanged:** the 3.04 real-time voice, front (her + dock MENU · mic · HANDS FREE · type), self-check, ledger, no red, no zoom/scale, static banner, keyless build, no new Android permission, no camera or biometric capture by the app.

## Tests (all on the shipped 3.05 page/APK)
| Suite | Result |
|---|---|
| 3.01 suite `verify-all.sh` (apksigner, aapt, page = source, JS parse, core 42/42, noise gate, secret scan 0, no spelling, no zoom, banner static) | **9/9** |
| `fixes-3.05.test.js` (every 3.04 check carried, versions moved; plus 17 owner-key, legal and permission checks) | **78/78** |
| `owner-key.test.js` (carrier identical in page, owner's python and app Java; 3 verifiers agree; door rules; Java door end to end) | **39/39** |
| `harness/owner_page_check.py` (headless Chromium, file://; web door, app door with the real plain-JDK verifier, cross-door to the Java door) | **32/32** |
| `harness/front_check_v.py` (3.04 front/back checks, banner 3.05, OWNER KEY behind MENU) | **38/38** |
| **Total on 3.05 checks** | **196/196** |
| `fixes-3.04.test.js` unchanged, on 3.05 | 57/61. All 4 misses are 3.04 version strings (build 304, manifest 38, bridge 3.04, /get/ 3.04) |
| Latency harness (0.7 s model, 5 turns) | last word → first word median **1.08 s** (3.04: 1.05 s), continuous hands-free, barge → listening 357 ms, 0 page errors |
| Self-check harness (6 scenarios) | Verdicts identical to 3.04 in every scenario |

APK `RVLXNX-3.05.apk`: 1,873,161 bytes, SHA-256 `3c68f699cea2f967455d2e6f785e52e484a0ca60bc1fcd9053fb5170aea3d5a1`. Signer cert SHA-256 `f653dd40…a6b1` (same key). `aapt`: versionCode 39, versionName 3.05.

## For the owner, when he chooses
Install 3.05. Open MENU › OWNER KEY › ENROLL OWNER KEY, then COPY CARRIER. Pin it as `owner/carrier.txt` in wizlawz/rvlxnx (or hand it to Hark to pin). From then on, PROVE OWNER AT THIS DOOR, or saying "it's Wizlawz" to her, opens ALL ACCESS after his phone signs.
