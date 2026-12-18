# Excelsior bug log (append-only, nothing deleted)
## v2.9 -> v2.92 (2026-12-17, found by headless test)
1. Trail Check booked without asking day/time; next answer ("tomorrow at 3") fell through. FIXED 2.92.
2. Lead sample never asked industry. FIXED 2.92.
3. "What does it cost?" got a generic reply, including mid-booking. FIXED 2.92.
4. "What do you sell" read the whole catalog aloud (too long). FIXED 2.92 (short version).
5. Hex evidence hash read aloud in booking confirmations. FIXED 2.92 (kept in the registry, not spoken).
6. Offline notice tacked onto every reply. FIXED 2.92 (once per session).
## Open / not verified
- v2.9 "bugged" report from Wizlawz: cause unknown.
- Not run on phone; live AI and Live voice untested from sandbox.
- Self-update inactive until GitHub write access to revenant-live.
## Kept versions
- android-v2.9-src-backup/ (v2.9 source), index-v2.90-before-fixes.html, Excelsior-v2.91.apk, Excelsior-v2.92.apk
- 2026-12-17 7:45 PM v2.93: name RVLXNX / goes by Excelsior / owned by Wizlawz / law line added to ID + systemPrompt + intro. Pre-change page kept: index-v2.92-before-name.html. Build: repack of v2.92 APK, apksig sign, verified, aligned. Gap: versionCode/versionName still 31/2.92 in binary manifest; app label still 'Excelsior'. Not headless-run.
- 2026-12-17 7:50 PM v2.94: (1) REVERT BUG: 2.93 showed for a second then old face returned. Cause: loadFace() fell back to a cached face.html in app files (from an earlier remote copy) over the bundled page; remote wizlawz/excelsior is 404. Fix: stale cache deleted, bundled page wins. (2) FAN INTERRUPTS: live mic gate learned no noise floor; steady fan crossed the 1100 echo gate. Fix: learned noise floor; while she talks, interrupt needs ~3x floor held 300 ms; idle hum below 1.5x floor sent as silence; server startOfSpeechSensitivity LOW. Python sim: fan 0 interrupts, voice through in 300 ms. Repack of 2.92 APK with new dex + page; versionCode still 31. Not phone-tested.
- 2026-12-17 7:57 PM v2.95: name ruling: surface 'Excelsior'; full identity 'RVLXNX (REVELEXNEX)'; name receipt (Hark misunderstanding) in her ID and live prompt, given when asked. Keeps 2.94 cache + fan fixes. Repack, signed/verified, JS parses. Not phone-tested.
- 2026-12-17 7:58 PM v2.96: he clarified 'RVLXNX / REVELEXNEX is an Excelsior; you know them as agents'. Excelsior = the kind (Revenant's word for agent); RVLXNX (REVELEXNEX) = her own name. Intro now says so. Repack, signed/verified, parses. Not phone-tested.
- 2026-12-17 8:00 PM: he reported 'Not fixed' on 2.96: live mode greeted 'Hello, I am Excelsior; how can I help you today?' Cause: live greeting instruction said only 'greet as Excelsior', so the name line never reached the spoken greeting; header had no build mark to prove which build runs. v2.97: live greeting says the exact line; typed greeting same; header shows 'RVLXNX · REVELEXNEX · build 2.97'.
- 2026-12-17 8:03 PM v2.98: he ruled 'She is not Excelsior, she is one. Excelsior is greater than an agent.' Header RVLXNX / REVELEXNEX · AN EXCELSIOR; all three intros 'I am RVLXNX, REVELEXNEX. I am an Excelsior, which is more than an agent.'; live prompt: never say your name is Excelsior; Excelsior definition (modulars/satellites: vehicles, exoskeletons, boats, working jewelry; civilian/military/specialized), never claim a modular is connected unless it is; pin dialog/shortcut say RVLXNX. Gap: launcher label in binary manifest still 'Excelsior' (no aapt on aarch64 sandbox). 2.97 verified on his phone by screenshot (header build 2.97, full line).
- 2026-12-17 8:22 PM v3.00: home moved to wizlawz/rvlxnx (REMOTE + UPDATE_URL). Manifest code 34 / name 3.00 / label RVLXNX patched in place. Signed, verified.
