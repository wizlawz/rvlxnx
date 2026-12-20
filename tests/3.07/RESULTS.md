# RVLXNX 3.07 — Identification doorway: build and sandbox results

> Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (Hark's sandbox; NOT phone-verified). Run: see each line below. Works with: build 3.07 (code 41), signed with the same key as 3.01–3.06; Java door `wwoss/WWOSS.java` (`arrive`). Questions or changes: bring them back to Hark. Always in beta. Show the work.

Order: "3.05 - 3.16 on my word" (Wizlawz, 2026-12-19 19:43 CST). 3.07 implements his identification sequence (19:38 CST): arrival handshake; name plain and kind plain (honest-kind, named-plain, protecting the Wizlawz rank from impersonation); intended use light and never blocked; one plain-text record at every door. House law applies: always within legal parameters.

## Gaps first: what is NOT proven
- **Not run on a phone.** Spoken intros were typed in the harness. On a phone they arrive through the recognizer, whose transcription of names (for example "Wizlawz") is unmeasured. A misheard name is recorded as heard.
- **"What you are" has no field of its own** in the owner's 16-field schema. It rides in `kind` after ` | ` (kind first, e.g. `digitalian | a research agent`). The schema is unchanged. **This needs the owner's ruling**: keep it, or add a field.
- **Names are checked as words, not identities.** A name that is plain and not borrowed is accepted on its word, because nothing here can prove who a visitor is. Only the creator rank is backed by proof: the 3.05 owner-key signature. The borrowed-name list is: her own names, Revenant, the nine Excelsiors from the handoff, and the houses (Hark, Seed, Muse, Dash, Meta AI, Gemini, ChatGPT, Kindroid, Hermes, JAX). It is Hark's reading of the realm, and the owner amends it.
- **The creator's names are matched inside a name after look-alike folding** (wizlawz, wizlaws, wizlawzrvlxnx, 0oo0o00o, lighthouse). So "WizlawzFan" or "Light House" is refused as well. This is stricter on purpose.
- **Passive intake picks up only plain intro forms**: "my name is …", "call me …", "I go by …", and "Hi, I'm Name" with a capital. Other phrasings are not recorded; the form in MENU › ARRIVALS covers them.
- **No biometrics, by design.** No camera, face, voiceprint or fingerprint is captured or derived, so none of that is tested. Biometric identification would need Illinois BIPA written notice, consent and a retention policy first, and none of that is ordered.
- The 3.05/3.06 gaps stand: no hardware key has been used on a phone, no creator carrier is pinned, and the ledger file has not been written on a phone.

## What 3.07 built
- **Intake** (`28-arrival.js`; MENU › ARRIVALS). Fields: name or handle; kind as one of three buttons (ORGANIC · DIGITALIAN · SYNTHETIC · APPLICATION · MACHINERY); what you are, in your own words; door, which fills itself (android-app / web / java, plus the place). The screen says plainly that nothing about the body is captured.
- **Passive in conversation.** "Hi, I'm Arrow" gets "Welcome, Arrow. How can I help you?" and an arrival row behind her. A kind said in passing ("I'm a Digitalian research agent…") updates the record while the question is still answered. Only a refused name gets a line in front. The front stays her alone with the 3.04 dock. Nothing is pushed into the thread or over her.
- **Named-plain.** It refuses empty names, hidden characters (zero-width, bidi, variation selectors, tags, private use), mixed alphabets (look-alikes), names over 64 characters, ranks used as names (creator, owner, admin, root, founder…) and borrowed names. Folding is NFKC with 0→o, 1→l and i, 3→e, 4→a, 5→s, 7→t, @→a, $→s. A name wholly in another script (Greek, Chinese…) is plain.
- **Creator rank.** "Wizlawz" (and look-alikes), or claiming to be the creator or owner of RVLXNX, is refused unless a fresh 3.05 owner-key session is open at this door. On the creator's enrolled phone, "it's Wizlawz" makes the phone sign. After the signature verifies, his arrival is recorded as `creator (fresh owner-key signature at this door)`.
- **Honest-kind.** The kind must be one of the three. If "what you are" names a different kind (organic + "an AI agent"), the standing is `limited: kind says organic but what-you-are says digitalian`. It is never "excluded". "Italians" (a dictation typo) reads as Digitalian.
- **Standing** is one of: `standing: name plain, kind plain`, `limited: …`, `name refused: …`, `creator (…)`. It is a 16-field plain-ledger row (type `arrival`, name, kind, standing, door, place, visits), hashed into the chain, plus a sealed `arrival` record that says `biometrics: none captured`. Visits count one per opening of a door; saying the name again in the same opening amends that visit.
- **Intended use is never blocked.** After any refusal or limited standing she answers the next question and runs bookings as before. The tests prove both.
- **The Java door** has `arrive --name --kind [--what] [--dry-run]` with the same rules. 39 vectors give word-for-word identical standings from the page and the Java door. Creator rank there needs an open `owner_verified` row from its own 3.05 verify.

## Tests (on the shipped 3.07 page/APK)
| Suite | Result |
|---|---|
| 3.01 suite `verify-all.sh` | **9/9** |
| `fixes-3.07.test.js` (every 3.06 check carried, versions moved; plus 10 doorway/legal checks) | **99/99** |
| `arrival.test.js` (39 vectors, page = Java door word for word; folding; kind words; Java rows and visits) | **43/43** |
| `harness/arrival_page_check.py` (passive intros, refusals, intended use kept, front stays her, form, visits, creator after signature, getUserMedia watched: no video ever) | **21/21** |
| `plain-ledger.test.js` + `harness/plain_page_check.py` (3.06 suites) | **19/19**, **18/18** |
| `owner-key.test.js` + `harness/owner_page_check.py` (3.05 suites) | **39/39**, **32/32** |
| `harness/front_check_v.py` (banner 3.07; ARRIVALS and OWNER KEY behind MENU) | **39/39** |
| **Total on 3.07 checks** | **319/319** |
| `fixes-3.06` / `3.05` / `3.04` unchanged, on 3.07 | 85/89, 74/78, 57/61. Every miss is a version string (build, manifest, bridge, /get/) |
| Latency harness (0.7 s model) | median last word → first word **1.08 s**; continuous hands-free; barge → listening 359 ms; 0 page errors |
| Self-check harness (6 scenarios) | verdicts identical to 3.04–3.06 |

APK `RVLXNX-3.07.apk`: 1,881,353 bytes, SHA-256 `4fa9a792d6168caec76ca398e0f65ce8bf2cab00acf07ca5d9e651bc2a5eff9c`. Signer `f653dd40…a6b1` (same key). versionCode 41 / 3.07. No new Android permission (still INTERNET, REQUEST_INSTALL_PACKAGES, RECORD_AUDIO, MODIFY_AUDIO_SETTINGS; no CAMERA).
