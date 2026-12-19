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
