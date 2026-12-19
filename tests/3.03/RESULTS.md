# RVLXNX 3.03 — sandbox results

> Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.03 (beta). Built 2026-12-19. Status: Locally Tested (Hark's sandbox). Ears, voice, interrupt and assistant seat are NOT yet proven on the owner's phone; the phone's own Vitals self-check is that proof. Run: see each line. Works with: build 3.03 (code 37). Questions or changes: bring them back to Hark. Always in beta. Show the work.

## Build
- `apksigner verify`: OK. Signer cert SHA-256 `f653dd40302c4ecf82e71ad65848dcfb6c8405699a31ed935d208e05becaa6b1`, the same key as 3.01 and 3.02.
- `aapt dump badging`: `versionCode='37' versionName='3.03'`, 4 assistant manifest entries (VoiceInteractionService, session service, RecognitionService, ASSIST).
- APK SHA-256: `aa9aca6a3d3960e213064a4b315e322096035ca478b1ee78e61e027a5d202fa6`. The 3.02 APK is kept byte-identical as `RVLXNX-3.02-previous.apk` (SHA-256 `c25f32ba…`).

## Existing tests (`verify-all.sh`, unchanged from 3.01 → `verify-all-output.txt`)
- The page in the APK is the same as the source. The JS parses. Core: 42/42. Noise gate: all pass. Secret scan: 0. No spelling script. No zoom, scale or keyframes. Banner: 0 animation terms, 0 JS references.
- `fixes-3.02.test.js` run on 3.03: 30/34. The 4 misses are expected. Two look for the 3.02 version strings. One looks for the `/get/` intent link, which commit 3ec9c39 removed on purpose after it failed on a real phone. One looks for "Version 3.02" on `/get/`. Output: `fixes-3.02-on-3.03-output.txt`.
- `fixes-3.03.test.js` (new): 46/46. It carries the 3.02 checks forward and adds the 3.03 version, stamps, self-check and four-path fixes. The legal-name hash check covers the page, `/get/`, the manifest and all Java.

## Headless self-check (`harness/selfcheck_run.py`, 412×804, `evidence/selfcheck-runs.json` + screenshots)
- **web** (the real web path, headless Chromium): finished in 10.2 s and sealed as a registry receipt (chain verifies). Results: EARS FAIL (the browser's recognizer never started; headless has no speech service). VOICE NOT AVAILABLE (synthesis-failed: no voices in headless). INTERRUPT NOT AVAILABLE (web page). ASSISTANT NOT AVAILABLE (web page). Chat bubbles stayed at 1 (the intro). 0 page errors.
- **native-*** (the same page with a scripted stand-in for the Android bridge). This proves the page's logic, **not** Android:
  - good: 4/4 PASS in 5.9 s.
  - real-barge (a voice over her first line): 4/4 PASS. INTERRUPT says "your voice stopped her".
  - denied (no mic, role not held): EARS FAIL with "microphone permission denied…". VOICE PASS. INTERRUPT FAIL. ASSISTANT FAIL with "role not held".
  - no-tts: VOICE FAIL with "text-to-speech has no usable voice: missing voice data". INTERRUPT FAIL ("her voice did not start").
  - old-app (3.02 app loading the 3.03 page): INTERRUPT and ASSISTANT NOT AVAILABLE with "needs app 3.03".
  - Every run: copy report = the sealed report, 0 new chat bubbles, 0 page errors.
- Layout (`harness/layout_compare.py`, file:// origin as in the app): the banner, stage, caption, orb, message box and thread have the same boxes in 3.02 and 3.03. The rig is "procedural (WebGL)" with 0 errors.

## Only the phone's self-check proves
- That Android's recognizer actually answers and transcribes his voice (EARS).
- That the TTS engine speaks aloud at an audible volume, and that the rig mouth moves on his GPU (VOICE).
- That the barge-in mic opens while she speaks, that her own echo doesn't trip it, and that stop→listen works (INTERRUPT).
- That RVLXNX holds ROLE_ASSISTANT, and that Android opens her session and brings her up (ASSISTANT SEAT). The assist *gesture* itself is recorded the first time he uses it ("last opened by the assist gesture …").

## Public side after push (commit 30f0e8c), fetched first-hand with cache-busting `?t=`
- `raw.githubusercontent.com/…/main/version.json` → 200, `versionCode 37`, `versionName 3.03` (what the app's updater reads). `wizlawz.github.io/rvlxnx/version.json` → 200, code 37.
- `RVLXNX-Revelexnex-INSTALL-ME.apk`: raw → 200 (1,848,585 B, SHA-256 aa9aca6a…), Pages → 200 `application/vnd.android.package-archive`, same SHA-256. `aapt` on the downloaded copy shows code 37 / 3.03. `apksigner` shows cert f653dd40…a6b1.
- `RVLXNX-3.02-previous.apk` on Pages → 200, SHA-256 c25f32ba… (the 3.02 bytes, unchanged).
- Raw `index.html` → 200, SHA-256 efe17e1a…, the same bytes as the APK's page. Pages `/` has RVLXNX_BUILD=303. `/get/` says "Version 3.03".
- Headless web self-check on the live site (412×804, through `harness/liveproxy.py`, which fetches every byte first-hand from Pages): page build 303, rig "procedural (WebGL)", finished in 10.2 s. EARS FAIL (no speech service in headless). VOICE, INTERRUPT and ASSISTANT NOT AVAILABLE with their reasons. Sealed #9, chain verifies. Copy report shown. Chat bubbles 1→1, 0 page errors. Output: `evidence/live-after-push-selfcheck.json` and `.png`.
