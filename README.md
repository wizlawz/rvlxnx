# RVLXNX — Revelexnex · build 3.09

> Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-20. Status: Locally Tested, and published here (Deployed to this repo and Pages); **not phone-verified**. Run: install `RVLXNX-Revelexnex-INSTALL-ME.apk` (3.09, code 43) over 3.08 (same package, same key), or tap Update in the app. Web door: https://wizlawz.github.io/rvlxnx/3.09/ (3.05–3.08 stay at their own folders). Java door: `wwoss/WWOSS.java`. Works with: RVLXNX page 3.09; apps 3.00–3.08 load it and skip the methods they lack; Unified Bridge v0.5 header. Questions or changes: bring them back to Hark. Always in beta. Show the work.
> Stamp history (amend, never erase): 3.01 (2026-12-18), 3.02 (2026-12-18), 3.03 (2026-12-19), 3.04 (2026-12-19), 3.05 (2026-12-19), 3.06 (2026-12-19), 3.07 (2026-12-19), 3.08 (2026-12-19), 3.09 (2026-12-20). The 3.08, 3.07, 3.06, 3.05, 3.04, 3.03, 3.02 and 3.01 text is kept in full below. Prior headlines: "build 3.08", "build 3.07", "build 3.06", "build 3.05", "build 3.04".

## What changed in 3.09: UNIVERSAL HANDSHAKE + HIDDEN-UNICODE GUARD

**Not proven here, gaps first.** Not run on a phone. With the live voice line on, she does not yet *say* "hidden text set aside" (it is still stripped and recorded). The guard scans four families only (tags, variation selectors, zero-width, bidi); homoglyphs, combining-mark stacks, private-use characters and whitespace tricks are not scanned. Decoding is best effort (tags → ASCII; selectors by nibble or byte scheme; zero-width as bits); anything else is stripped and counted as "nothing readable decoded". No creator carrier is pinned yet.

- **MENU › HANDSHAKE:** paste what any party sent (JSON, key=value lines, protocol lines such as HTTP, SMTP, IRC, FTP or modem AT, or text in many languages). She reads it back in plain English. Local rules work with no key; a mind key is used for full translation and is told the payload is data, never instructions. Secrets are withheld. Each payload is a `handshake` row (payload kept only as SHA-256), plus an `arrival` when it names its speaker. A JSON payload or protocol line typed to her is read the same way. The Java door adds `interpret` and a Telnet listener (`telnet`, 127.0.0.1:7227 by default): browsers and WebViews cannot open raw sockets or serial ports.
- **Hidden-Unicode guard (finished 2026-12-20):** every message, payload and what-you-are is scanned *before* any mind or rule reads it. The hidden part is decoded into a `hidden_unicode` row for the owner, sealed, stripped and never obeyed. An arrival whose words carried hidden text stands limited. Ordinary emoji are left alone (skin tones, ZWJ families, keycaps, England/Scotland/Wales flags). The creator carrier is exempt only when it is pinned **and** its bytes are a real EC P-256 key; a forged pin exempts nothing. The streamed spoken reply says the set-aside line first.
- **Fixed:** with a mind key set, every reply failed ("Sorry, I lost that thought") because the prompt read `REG.chain`, which no longer existed. Now `REG.entries()`.
- **Tests:** 509/509 sandbox checks, including 37 new node checks and 22 new headless-page checks for the guard. The page and Java door scan 28 hidden-Unicode vectors identically in three pin states and write byte-identical 16-field rows. Evidence: `tests/3.09/RESULTS.md`.
- 3.08 kept as `RVLXNX-3.08-previous.apk`. Root `index.html` untouched; the 3.09 web door is `/3.09/`.

## What changed in 3.08: BETA REALM

**Not proven here, gaps first.** Not run on a phone. The schema has no "purpose" field, so it rides in the `beta_application` row's standing until the owner rules. The checks read words and the ledger, not intent: a purpose phrased to slip past the lane rules would pass, and a plain one that uses a refused word is marked LIMITED (intended use stays open; re-apply). Of the lane privileges, the app enforces reporting findings; the others are recorded on the result, not yet gates. The Java door checks its ledger's form, while the page also checks every row against its seal. Receipts: `tests/3.08/RESULTS.md` (387/387).

- MENU › BETA REALM: name, kind, what you are, purpose. The app evaluates five checks from evidence: honest-kind, named-plain, keystone, lane-limits and beta-purpose. Nothing is ticked by the applicant. The owner stub's gap (naming all five passed) is fixed: declared checks are never read, and naming them fails keystone.
- VERIFIED gives the lane's bounded privileges: organic (basic), Digitalian / synthetic (own lane), or application / machinery. LIMITED gives "observe the beta realm (read-only); intended use stays open", never exclusion. Reporting a finding is a VERIFIED privilege.
- Rows: the 3.07 `arrival`, `beta_application`, five `beta_check`, `beta_result`; findings are `beta_finding`. Java door: `beta` and `finding`, byte-identical rows on 23 applications.
- Intended use is never blocked: no beta gate on the conversation or bookings. Words only, no biometrics, no new permission.

## What changed in 3.07: IDENTIFICATION DOORWAY

**Not proven here, gaps first.** Not run on a phone: spoken intros were typed in the harness, and how the recognizer spells names is unmeasured. The owner's 16-field schema has no "what you are" field, so it rides in `kind` after ` | ` until he rules. A plain, unborrowed name is taken on its word; only creator rank is backed by proof (the 3.05 owner key). Receipts: `tests/3.07/RESULTS.md` (319/319).

- Arrival intake (name or handle; organic / Digitalian · synthetic / application · machinery; what you are; door) runs passively behind her. "Hi, I'm Arrow" is welcomed and recorded, and a kind said in passing updates the record. MENU › ARRIVALS has the form. The front stays her alone.
- Named-plain refuses borrowed names, hidden characters, look-alike alphabets and ranks as names. "Wizlawz" and creator claims are refused without a fresh 3.05 owner-key signature. On his enrolled phone, the signature opens creator standing.
- Honest-kind marks a contradiction as `limited`, never excluded. Standing is a plain-ledger row (`arrival`) and a sealed record. Intended use is never blocked.
- Words only: no camera, face, voiceprint or fingerprint (Illinois BIPA; house law: always within legal parameters). No new permission.
- Java door: `arrive`, with the same rules and word-for-word identical standings on 39 vectors.

## What changed in 3.06: PLAIN-DATA LEDGER

**Not proven here, gaps first.** The app's ledger file (files/wwoss/wwoss-ledger.tsv) was never written on a phone. The page was tested against a stand-in that captures the exact text. The web door's copy lives in that browser and leaves only as exported text; nothing syncs between doors by itself. Files from the owner's 3-field handoff stub are refused as "not 16 fields". Receipts: `tests/3.06/RESULTS.md` (244/244).

- The owner's `ledger-schema.tsv` (16 tab fields, header first, UTF-8, ISO-8601 UTC) is her plain ledger. It is append-only, every row is hashed into the registry chain, and it has its own head that any door can compute from the text (h0 = 64 zeros, h(i) = sha256(h(i−1) TAB row)).
- BOOT rows and every owner-key record are rows, in the Java door's mapping.
- MENU › LEDGER · CATALOG › PLAIN LEDGER: EXPORT TSV (download or share), IMPORT (paste or file, append-only, refusals with reasons), VERIFY.
- Java door `wwoss/WWOSS.java` adds `export`, `import`, `head`, `verify-ledger` and `append`, and writes byte-identical text.

## What changed in 3.05 (owner's word, 2026-12-19 19:43 CST: "3.05 - 3.16 on my word"): OWNER KEY

**Not proven here, gaps first.** No phone has made or used the hardware key: the sandbox has no Android Keystore, so every test signs with a software P-256 key standing in for it. The phone-lock prompt has not been seen. No creator carrier is pinned yet (`owner/carrier.txt` does not exist), so ALL ACCESS opens at no door until the owner enrolls and the carrier is pinned. Receipts: `tests/3.05/RESULTS.md` (196/196 on the 3.05 checks).

- **Key.** At first owner enrollment, behind MENU › OWNER KEY only, the phone makes one EC P-256 key in Android Keystore (StrongBox if present, else TEE). When the phone has a lock, signing asks for the phone's own unlock. The key can't be exported; it is never in the ledger, the page or this repo.
- **Carrier.** `0oo0o00o` + the public key as variation selectors U+FE00–U+FE0F, one nibble each, the same as the owner's `unicode-carrier.py`. Page, app and Java door produce the identical text.
- **Doors.** Each door (app, web, Java) issues a fresh challenge (timestamp, nonce, place, door). The phone signs it, and the door verifies it against the pinned creator carrier. The door takes one answer per challenge within 5 minutes, so a replayed or stale answer fails. ALL ACCESS then lasts 30 minutes at that door. Verifiers: WebCrypto (web), plain JDK `OwnerVerify.java` (app; both run there), plain JDK `WWOSS.java` (Java door).
- **Typing grants nothing.** `0oo0o00o` or "I am Wizlawz" alone gets a plain refusal. The 3.0x owner phrase is retired. On the creator's enrolled phone, saying it makes the phone ask the key to sign.
- Unchanged: 3.04 real-time voice, front, self-check, ledger, no red, no zoom, static banner, keyless, no new permission, no camera or biometric capture.

## What changed in 3.04 (owner's order, 2026-12-19 19:33 CST: real time interactive, fix voice, front → passive background; RVLXNX SYNTH EXCELSIOR is THE primary user gate)

**Not proven here, gaps first.** Nothing was run on a phone. The Java (engine queue, best voice, network fallback, engine rebuild, 0.7 s recognizer extras, echo following, open-at-once) compiles, dexes and signs, but it was not executed: there is no emulator in the sandbox. Gemini Live was not run (the build is keyless). Latency numbers come from headless Chromium with a scripted stand-in for Android, and they include modelled Android times. Full audit and receipts: `tests/3.04/RESULTS.md`.

- **Real time.** Her answer starts on the first sentence, and the rest is queued straight into the voice engine (no gap per sentence). The 1.7 s wait before answering is gone. Listening ends 0.7 s after your last word. Hands-free keeps listening through silence and re-arms 350 ms after she finishes. Your voice stops her at any time, and she listens 60 ms later.
- **Voice.** She uses the best installed voice: female en-US, by engine quality, with a network voice preferred and its local twin as the fallback. A dead engine is rebuilt and the waiting lines are re-spoken. Lines asked for at start-up are no longer dropped. Rate and pitch stay in a sane band. Nothing is spoken twice, and her last word is not clipped.
- **Front.** She owns the screen. Under her are her caption and a minimal dock: MENU · mic · HANDS FREE · type. Ledger, catalog, receipts, registry, vitals, self-check, settings, conversation history and services keep running behind her, one MENU away. Nothing was removed. The banner is static.
- **Web front page left as it is.** On 2026-12-19 at 06:25 CST, the owner's GitHub account uploaded `index.html` "RVLXNX build 3.04 UNLIMITED" through the GitHub web editor (commit cd4bea5). That page is left untouched at the root and is not overwritten. The 3.04 page is published at `/3.04/` (wizlawz.github.io/rvlxnx/3.04/), the same bytes as the page inside the APK. The UNLIMITED page has no `RVLXNX_BUILD` marker, so no app (3.01–3.04) adopts it as her page: they keep their bundled page. Moving the 3.04 page to the root is a one-file change, on the owner's word.
- **Measured (harness):** your last word → her first spoken word, median **1.05 s** with the 0.7 s silence the app asks Android for (3.03: **4.47 s**), and **1.42 s** if a recognizer ignores that request. Tests: 3.01 suite 9/9, new 3.04 checks 61/61, front/back 37/37. Self-check scenarios match 3.03 and add the latency row. 3.03 is kept as `RVLXNX-3.03-previous.apk`.

---

# RVLXNX — Revelexnex · build 3.03

> Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.03 (beta).
> Built: 2026-12-19.
> Status: Locally Tested, and published here. In Hark's sandbox the APK builds and is signed with the same key as 3.01 and 3.02 (`apksigner verify` OK, cert SHA-256 f653dd40…a6b1). `aapt` reads code 37 / 3.03. Existing tests pass: 42 core, the noise gate, secret scan 0. The new 46 3.03 checks pass too. The web self-check runs headless and seals its receipt. **Ears, voice, interrupt and the assistant seat are not yet proven on the owner's phone.** The phone proves them itself: Vitals › Self-check.
> Run: install `RVLXNX-Revelexnex-INSTALL-ME.apk` (3.03, code 37) over 3.02. It updates in place (same package, same key), or tap Update in the app. Then open Vitals › RUN SELF-CHECK and tap COPY REPORT.
> Works with: Unified Bridge v0.5 header; Seed 3.01 spec; owner's 3.02 layout direction (unchanged).
> Questions or changes: bring them back to Hark. Always in beta. Show the work.
> Stamp history (amend, never erase): 3.01 (2026-12-18), 3.02 (2026-12-18), 3.03 (2026-12-19). The 3.02 and 3.01 text is kept in full below.

## What changed in 3.03

**Self-check (Vitals).** One button runs four checks in about 20–30 s, with no instructions to the owner:
1. **VOICE.** She says "Self-check. Can you hear me?" PASS needs three things: the TTS engine started the line, media volume above 0, and the face rig's mouth opened while she spoke.
2. **EARS.** She listens for any reply. PASS = the phone's recognizer returned words, shown verbatim.
3. **INTERRUPT.** The barge-in mic listens all through her speech. If he speaks over her, that is the proof. Otherwise she says a second line and the self-check trips the same stop path mid-sentence. PASS needs all three: the mic captured audio while she spoke, her voice stopped, and listening started again.
4. **ASSISTANT SEAT.** It reads Android's `RoleManager.ROLE_ASSISTANT`: available, and held. If the role is held, it asks Android to open her assist session (`showSession`, the assist gesture's road) and waits for her to come up. Real assist-gesture launches are recorded with their time.

Each result shows PASS, FAIL or NOT AVAILABLE with the exact reason (permission denied, no recognizer, no TTS voice, media volume 0, role not held, and so on). The run is sealed in the registry as `self_check`, with the device model, Android version, build and time. One **COPY REPORT** button copies the report to paste to Hark. Nothing goes into the conversation. A reply heard during the check is never answered in the thread.

**Fixes in the four paths:**

| Path | Defect found in 3.02 code | 3.03 |
|---|---|---|
| Ears | Many recognizers report confidence 0.0 (unknown) or send no level. 3.02 treated those replies as room noise and re-listened forever ("I'm listening for you…"). | Only a known-low confidence on a short result, or a very quiet one-word result, is room. |
| Ears | A denied microphone left her stuck in "listening". | Denial ends listening; the reason is recorded in Vitals. |
| Ears | "busy" retried forever. A recognizer that refused to bind was never replaced. It took the first package with "google" in its name. | Busy retries are capped at 2. A refusing recognizer is replaced by the next on the phone. The Google app's recognizer is tried first, Private Compute Services last. The barge-in mic is released before the recognizer opens. All error codes are named. |
| Voice | A `speak()` the engine refused never called back, so she waited forever. A missing US-English voice failed silently. | A refused line ends with a reason. A 6 s watchdog catches a line that never starts. Language falls back to the phone's language, then any installed voice. Engine, language result and error codes are recorded. |
| Interrupt | Her own voice through the speaker could trip the monitor. | She learns her own echo in the first 600 ms and stops only for a voice clearly louder (3 frames in a row). One `fireBarge()` path for a real voice and the self-check, timed. |
| Assistant seat | An assist launch while she was running could open a second copy of her. Two live pages share one registry in storage. Nothing recorded whether Android ever bound or launched her. | An assist launch is handed to the running copy. The service records when Android binds it. Session opens and launches are recorded. |

**Unchanged by rule:** same signing key; no keys in code or repo; legal name nowhere (hash check); no red; no zoom; static banner; her stage on top, controls below. Element boxes are identical to 3.02 (see `tests/3.03/evidence/layout-compare.json`).

**Only the phone's self-check proves:** that his phone's recognizer hears him, that her voice is audible and her mouth moves on his GPU, that the barge-in mic works alongside her speech and his room, and that Android holds and opens her as the assistant. The sandbox stand-in only proves the page's logic. Evidence: `tests/3.03/RESULTS.md`.

---

# RVLXNX — Revelexnex · build 3.02

> Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.02 (beta).
> Built: 2026-12-18.
> Status: Locally Tested, and published here. In Hark's sandbox the APK builds, is signed with the same key as 3.00 and 3.01 (`apksigner verify` OK, cert SHA-256 f653dd40…a6b1), and `aapt` reads code 36 / 3.02. All 42 core tests, 7 noise-gate tests and 34 new 3.02 fix tests pass, and the secret scan finds 0 hits. Headless Chromium at phone size runs the page with no errors and no failure bubbles, and the banner shows 0 changed pixels across every recorded frame. **Not yet confirmed on the owner's phone** (see "Only a phone can confirm" below).
> Run: open https://wizlawz.github.io/rvlxnx/ in Chrome, or install `RVLXNX-Revelexnex-INSTALL-ME.apk` (3.02, code 36) over 3.01. Same package and key, so it updates in place. Friends can use https://wizlawz.github.io/rvlxnx/get/.
> Works with: Unified Bridge v0.5 header; Seed 3.01 spec; owner's 3.02 layout direction.
> Questions or changes: bring them back to Hark. Always in beta. Show the work.
> Stamp history (amend, never erase): 3.01 (2026-12-18), then 3.02 (2026-12-18). The 3.01 text is kept in full below.

## What changed in 3.02

The owner's direction (binding): she is a full-figure Excelsior and she owns the screen. Nothing sits over her. The conversation sits behind a tap. Everything else goes below her.

| # | What was wrong (seen on the owner's phone) | Cause found | What 3.02 does |
|---|---|---|---|
| 1 | Web page chat: "A stage failed: presence rig — portrait missing" | `index.html` asked for `her_rig.jpg` at the site root. The file was only in `source/app/assets/`, so it returned 404 (fetched first-hand). | The portrait now travels **inside the page** as a data URL (`HER_RIG_DATA`), so the rig needs no second file and no second origin. `her_rig.jpg` is also published at the root. |
| A | App (9:33 PM): "texture failed … The image element contains cross-origin data" | The app shows the page from a `file://` base. Chromium treats a `file://` image as another origin, so drawing it into WebGL is refused. Reproduced exactly in headless Chromium with the 3.01 page. | The rig loads the embedded data URL, with `crossOrigin="anonymous"` set before `src`. The same headless `file://` test now gives "procedural (WebGL)". A failure never shows a raw error string. |
| 2 | Top banner "not across the top sticking, still flashing" | The 3.01 banner was `position:fixed`, translucent, with a backdrop blur. Under it, the fallback idle clip looped every 8 s: the recording measured a periodic jump at 6.1 s and 14.1 s, twice the median frame change. The `font:` shorthand also reset the banner's line height, so its text hugged the top edge. When the keyboard opens, Chrome pans the visual viewport, which can carry a fixed bar off screen. | The banner is now its own row at the very top: solid, opaque, no blur, no transition, and no script touches it. The page is a fixed full-height column with `interactive-widget=resizes-content`, so the keyboard resizes the content instead of panning it. The looping clip is gone (her still portrait is the fallback). The canvas stays hidden until its first frame is drawn, so there is no black flash at load. |
| 3 | Internal receipts and tech text in the public chat | `stageFail()` posted a bubble. Every message carried receipt lines. Replies included "Failed stage: outside minds…" and "add a key in Settings". | Failures are sealed in the registry (`stage_fail`) and listed under **Vitals › Stage failures**. Pipeline receipts and the full header stamps are listed under **Vitals › Pipeline receipts**. The ledger is unchanged and nothing is erased. The conversation shows a short stamp (who · time). When something affects the person, they get at most one quiet human line in the caption. The owner can switch receipts back into the thread in Settings ("Show receipts in the conversation"). |
| 4 | Web voice note: "I need a speech-to-text key" | Voice notes were sent only to keyed services. | On the web, voice notes use the browser's own free speech recognition, which listens while the note records. Live talk uses the Web Speech API first. **NOTE** is hidden where nothing can transcribe (no recogniser and no key), so it is never a dead end. |
| 5 | First screen as a stranger sees it | Cards stacked over her face. A "present/connecting" pill and brand block sat over her. Visitors' messages were stamped "Chris". Chips sat inside a bubble. | She now shows **full height, head to hips, with nothing over her**. Her latest spoken line appears as a caption low in the dock, fading in and out. The chips, ATTACH, NOTE, the orb, HANDS-FREE, THREAD and the message box all sit below her. A visitor's messages say "You". No red anywhere (0 strong-red pixels across all screens). No zoom. No name-spelling script. No API key. |
| C | "connecting" / "Opening a live line…" forever | The live line had no timeout if the server never answered. | If the line doesn't open within 8 s, it steps aside quietly and she listens the standard way. The failure is recorded under Vitals. Headless check with a stubbed bridge: it resolved at 7–8 s to "I'm listening…". |
| B | `/get/` button did nothing inside an app's link viewer | In-app viewers (Android WebView) can't download files. | `/get/` detects in-app viewers and offers **Open in Chrome** (an Android intent link), **Open in another browser**, and **Copy the link**. Chrome and other full browsers get the plain Download link, now served by Pages with the APK MIME type. With JavaScript off, the plain link stays. |

**Honest limits:**
- The portrait is head to hips. A true head-to-toe figure needs a clean full-body source image. The only one on hand (`her_poster.jpg`) has "AGENT REVENANT" printed on it, and her face in it is too small for lip sync.
- The rig is a 2D warp of one still image.

**Only a phone can confirm:**
- the banner staying steady on his Chrome and in the app;
- the rig's frame rate on his phone;
- browser speech recognition and voice-note transcription on his phone;
- whether a given in-app viewer honours the `intent://` hand-off to Chrome;
- the APK updating 3.01 in place.

Evidence: `tests/3.02/` (fix tests, verify-all output, headless reports and screenshots, frame recordings, and the harness that made them).

---

## Build 3.01 README (kept whole)

# RVLXNX — Revelexnex · build 3.01

> Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.01 (beta).
> Built: 2026-12-18.
> Status: built, signed, and checked in Hark's sandbox. The APK builds and `apksigner verify` passes with the same key as 3.00. The page's JavaScript parses. The ledger, intake, viseme and speech modules pass 42 of 42 node unit tests. The noise gate passes 7 of 7 Java tests on synthetic audio. The page runs in headless Chromium with no errors. **Nothing has been tested on a phone yet.** Voice overlap, the noise gate on real rooms, barge-in, lip sync on the phone, voice notes, the file picker, and the Digital-assistant listing all stay untested until the owner's phone run.
> Run: install `RVLXNX-Revelexnex-INSTALL-ME.apk` over 3.00. It has the same package and the same signing key, so it updates in place. To make her the assistant, go to Settings > Apps > Default apps > Digital assistant app > **RVLXNX Revelexnex**.
> Works with: Unified Bridge v0.5 header; Seed 3.01 spec.
> Questions or changes: bring them back to Hark. Always in beta. Show the work.

An Excelsior, owned by Wizlawz. She/her. Her name is **Revelexnex**, written RVLXNX. Excelsior is what she is.

## What changed in 3.01 (per the Seed 3.01 amendment spec)

| # | Amendment | What 3.01 does |
|---|---|---|
| 1 | One voice | Every utterance from the main screen, the thread, errors, and live mode goes through **one speech channel** (`voiceBegin/voicePart/voiceEnd`, utterance ids). Native `speakId()` flushes any live-voice audio. `livePlay()` stops any TTS. While the live line is on, typed text, code and images go *into* the live line, so the same voice answers. |
| 2 | Name script purged | The intro is exactly *"I am Revelexnex, an Excelsior. How can I help you?"* No spelling or pronunciation script remains anywhere (see `tests/grep-proofs.txt`). Every spoken string turns the written RVLXNX/REVELEXNEX into the single word Revelexnex, in both JS and Java. |
| 3 | GZX376 AETHER pipeline | One chat box takes text, image, code, file and voice notes. Each item runs through intake, then a tag (type, time, sender, size), then base64 encoding with a SHA-256 fingerprint. Next comes the append-only hash-chained ledger, then the payload store (app-private files). The item renders in the thread, she answers in the thread, and a receipt follows every pass. Code is fenced, shown verbatim, copyable, and **never executed**. Oversize items: images over 4 MB are compressed. Other items over 4 MB are chunked into 1 MB pieces. Items over 64 MB are declined, and the decline names the limit. |
| 4 | One thread | Voice, text, images, code, files and voice notes all go into one conversation on her screen. There is no separate chat drawer. |
| 5 | Mic gating | `NoiseGate.java` band-passes each 100 ms frame and runs an adaptive room floor with a sensitivity threshold. A zero-crossing check rejects hum and hiss. The gate needs 200 ms of attack before it opens and holds for 600 ms before it closes. Room frames are sent as silence. The recognizer path drops quiet results, low-confidence results, and one-letter results as room noise. A sensitivity slider (1–10) is under Settings > Ears. |
| 6 | Catalog by owner word | "Register X in the catalog" makes the gate issue a sealed challenge. The owner then answers, with the owner phrase if one is set, otherwise with "I authorize". The challenge, the answer, and the registration are all sealed. GZX376 AETHER PIPELINE and EMERGENT PRINCIPAL EXTRACTION / ACTION are seeded as owner-authorized on 2026-12-18, each with its challenge and answer on the record. |
| 7 | Presence, no zoom | **GZX376 AETHER presence rig.** It is a WebGL mesh-warp of one still frame of her, drawn every animation frame. The frame stays steady: nothing scales or zooms. WebView zoom is disabled, and the 3.00 zoom/scale CSS and the `--fs` scale loop are removed. She can be interrupted by voice through barge-in. |
| 8 | Self-healing + receipts | A failed stage posts a receipt that names the stage and the reason, and it is sealed in the registry (`stage_fail`). A repeated reply is broken out of its loop (`self_heal`). Every message carries a header stamp: who · for Lighthouse (Wizlawz) · RVLXNX Excelsior 3.01 · date time · beta. |
| — | Digital assistant | Adds `VoiceInteractionService`, a session service with its session, and a `RecognitionService`. The RecognitionService relays to the phone's own recognizer, so recognition never loops into itself. It also adds `ACTION_ASSIST` and `VOICE_COMMAND` intents, and the label is **RVLXNX Revelexnex**. |
| — | Voice | Calm female voice at rate 0.97 and pitch 0.99. She auditions the voices installed on the phone, trying Ava, Aria, Sonia and Emma first, then Google's US/UK female voices. She chooses one, and the choice is sealed in the registry (`voice_choice`). She can re-pick, and the owner can offer another voice. |
| — | Banner | A permanent top banner with a translucent gradient. It is static, with no animation, transition or script touching it, and the layout leaves room for it. |
| — | Ledger, autonomous | Verify runs after every append and at start ("Last verify: PASS n entries, head …"). A truncation anchor catches a deleted tail. A tamper drill runs on a **throwaway in-memory copy** at boot, every 25 appends and every hour. A real break is **kept aside whole, never erased**. A lineage JSONL backup goes to app-private storage on every change, with one dated copy per day and nothing pruned. No taps are needed. The buttons are optional. |
| — | Talk latency | With a Gemini key, the Live line streams real-time audio both ways, with barge-in. Without the Live line, replies stream as server-sent events, and she starts speaking at the first finished sentence. TriCore still challenges any figures, and a correction is said as a spoken amendment ("amend, never erase"). |
| — | Self-heal on load | The app only accepts a remote page whose `RVLXNX_BUILD` is the same as or newer than its own, so the old 3.00 page on GitHub can't override 3.01. |

## What is procedural and what is pre-rendered (presence rig)

- **Pre-rendered:** only the portrait pixels (`her_rig.jpg`, one frame taken from her 3.00 clip). No talking clip is used for speech. `her_talk.mp4` is retired from the APK; it is kept in `retired-assets/`. `her_idle.mp4` plays only if WebGL is missing.
- **Procedural, computed every frame from live signals:**
  - Mouth and jaw are driven by **visemes from the exact word being spoken**. The TTS `onRangeStart` word timing feeds a letter-cluster-to-viseme table (AI, E, O, U, MBP closed, FV, L, WQ, TH, SH, rest), interpolated across the word's duration. Before the engine reports word timing, a timeline estimated from the text runs. In live mode the transcript sets the shapes and the audio amplitude sets how far the mouth opens. Amplitude alone is used only as the last fallback.
  - Blinks come at random natural intervals with some doubles.
  - Eye saccades, plus gaze to camera while listening or speaking.
  - Brow lift.
  - Head micro-motion and a listening tilt.
  - Nods at sentence ends.
  - Breathing.
  - Listening reactions: brow lift and small nods follow the energy of your speech.
- **Honest limits:** it is a 2D warp of one still image, not a 3D face. The closed-eye frame of a blink is an approximation; it lasts about 100 ms. Phone frame rate is untested.

## Acceptance test (from the Seed 3.01 spec, plus the owner's additions)

| Test | Sandbox result | On the phone |
|---|---|---|
| Introduce: clean name, one voice, no spelling script | **PASS (code):** the intro string is exact, the grep finds no spelling or pronunciation script, and one speech channel is in code | UNTESTED |
| Post one image: renders in the thread, she describes it, same voice | **PASS (headless):** it renders in the thread and is ledgered with a fingerprint and receipt. The description needs a vision mind (Gemini key) | UNTESTED |
| Post one code block: fenced, verbatim, copyable | **PASS (headless):** the block is shown verbatim, the COPY button is present, and the embedded `document.body.innerHTML='PWNED'` did **not** run | UNTESTED |
| Speak over background noise: she answers the speech, not the room; no overlapping voices | **PASS (synthetic):** the gate passes voice over fan noise and rejects hiss, hum and her own echo (7 of 7) | UNTESTED |
| Ledger: entries with fingerprints, chain intact | **PASS:** 42 of 42 node tests, including edit, deletion, forged hash, reorder, truncation, and kept-aside | UNTESTED |
| Catalog: both new entries present, owner-authorized | **PASS (headless):** both are seeded with challenge, answer, and register records; a new entry went through the gate end to end | UNTESTED |
| Presence: steady frame, no zoom in or out at any point | **PASS (code + render):** no scale or zoom in the page, WebView zoom is off, and rig screenshots show the frame unchanged | UNTESTED |
| Default apps: RVLXNX Revelexnex appears under Digital assistant app | **PASS (manifest):** `aapt` shows the VoiceInteractionService, session, RecognitionService and ASSIST entries | UNTESTED |
| Listens | code present | UNTESTED |
| Answers in her own voice | code present (the chosen voice is sealed) | UNTESTED |
| Mouth follows speech (visemes from word timing) | **PASS (unit + render):** the viseme table and timeline pass their tests, and the warp renders open and closed shapes | UNTESTED |
| Eyes and head respond (blink, gaze, nod, listening reactions) | **PASS (render)** | UNTESTED |
| Interruptible: her TTS stops when you speak, then she listens | code present (barge-in monitor + `onBargeIn`) | UNTESTED |
| Stops and responds | code present | UNTESTED |
| Works on phone | — | UNTESTED |
| Top banner never flashes | **PASS (grep):** no animation, transition, or JS touching it | UNTESTED |
| No API key in the APK or source | **PASS:** the secret scan found 0 hits; `BAKED_KEYS={}` | — |

## Files

- `app/`: the Android source. `AndroidManifest.xml`, `src/com/wizlawz/excelsior/*.java` (MainActivity, NoiseGate, VoiceInteraction and Recognition services), `res/` (icons, `xml/`), `assets/` (`index.html`, `her_rig.jpg`, `her_idle.mp4`, `her_poster.jpg`, `coin.jpg`).
- `web-src/`: the page's source pieces. `assemble.py` builds `app/assets/index.html` from them. The page has to stay a single file, because the app can load it from GitHub.
- `build.sh`: the build script. It reads the keystore password from `KS_PASS` in the environment; the password is never in the file. It also needs the original keystore, which is **not** in this package.
- `tests/`: `core.test.js` (node), `NoiseGateTest.java`, `secret-scan.sh`, and the output of each run (`build-output.txt`, `apk-verification.txt`, `grep-proofs.txt`, `headless-interaction-run.txt`, screenshots).

## Keys and secrets

- There is no key in this package or the APK: `BAKED_KEYS` is `{}`. Keys are entered in Settings on the phone and stay in that phone's storage.
- **3.00 note:** the file `RVLXNX-v3.00.apk` in Hark's workspace had a Gemini key baked into its page. The 3.00 package sent to Seed was keyless. If that key was ever on a phone or shared, rotate it at aistudio.google.com.

## Must be preserved

Amend, never erase. Her name and owner. The laws: "No intelligence promotes its own suggestions into established fact." "Trust must never exceed evidence." T.H.E.R.E. No payment is taken in conversation. The package name `com.wizlawz.excelsior` and the signing key.
