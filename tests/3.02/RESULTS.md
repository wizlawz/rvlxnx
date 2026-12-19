# RVLXNX 3.02 — sandbox results

> Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.02 (beta). Built 2026-12-18. Status: Locally Tested (Hark's sandbox). Run: see each line. Works with: build 3.02. Questions or changes: bring them back to Hark. Always in beta. Show the work.

- `verify-all.sh` (unchanged from 3.01) against the 3.02 APK: apksigner OK (same cert f653dd40…a6b1 as 3.01), aapt code 36 / 3.02, 4 assistant entries, page in APK = source, JS parses, core 42/42, noise gate 7/7, secret scan 0, no spelling script, no zoom/scale/keyframes, banner static (0 animation terms, 0 JS refs). Output: `verify-all-output.txt`.
- `fixes-3.02.test.js` (new): 34/34 pass (portrait embedded and byte-identical, crossOrigin, no failure bubbles, removed tech strings, receipts in Vitals, voice note path, banner row/opaque/no blur, keyboard resize, no video loop, no red, no legal name, "You" stamps, no API key, live guard, build stamp, /get/ intent + plain link).
- Headless interaction at 412×804 (`harness/interact.py`, `evidence/interaction-run.json`): typed message, chip, pasted code (shown verbatim, not executed), image attach, a synthetic stage failure, orb tap with no mic. 0 failure or tech text in the thread, 3 failures recorded in Vitals and sealed, chains verify, 0 page errors.
- Cross-origin reproduction (`harness/fileorigin.py`): 3.01 page under file:// → "texture failed … cross-origin data" plus a failure bubble (the exact phone error). 3.02 page under file:// → rig "procedural (WebGL)", 0 bubbles.
- Live line guard (`harness/livetest.py`, stubbed bridge, server that never answers): "One moment…" for 7 s, then the live line closes quietly and she listens ("I'm listening…"). One fault is recorded, with 0 bubbles.
- Banner frame recordings (`harness/record_cast.py`, the DevTools screencast, every compositor frame Chrome produced, at a median of 167 ms):
  - 3.01 live: 180 frames. The banner was steady in headless, but the face region jumped every 8.0 s (the looping clip).
  - 3.02 idle: 68 frames. Banner max pixel change 0, no flash-size frames.
  - 3.02 while typing, sending and opening/closing the thread: 57 frames. Banner max pixel change 0. The only large page changes are the thread sheet the tester opened and closed.
- `/get/` (`harness/gettest.py`):
  - Android WebView UA and Facebook in-app UA → "Open in Chrome" with `intent://…package=com.android.chrome;end`.
  - Android Chrome UA → plain Download to the Pages APK URL.
  - Desktop → Android-only note plus the plain link.
  - Pressing the intent button inside a real in-app viewer can only be checked on a phone.
- Public side after push (commit 2584f2d), fetched first-hand once Pages rebuilt:
  - `/` returned 200 with RVLXNX_BUILD=302. `her_rig.jpg` returned 200 (image/jpeg, 158,350 B). `version.json` returned 200 with code 36.
  - `/get/` returned 200 and says "Version 3.02". The APK on Pages returned 200 as application/vnd.android.package-archive (1,832,201 B), and the raw URL serves the same SHA-256 (c25f32ba…).
  - Headless run of the live page at 412×804: rig "procedural (WebGL)", 0 failures, 0 failure bubbles, 0 page errors (`evidence/live-after-push-412x804.png`).
  - 15 s screencast of the live page: 72 frames. The banner changed 0 pixels in every frame, with no flash-size frames and one load (`evidence/banner-frames-3.02-live-after-push.json`).
