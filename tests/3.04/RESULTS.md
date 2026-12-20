# RVLXNX 3.04 — audit, fixes and sandbox results

> Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (Hark's sandbox; not phone-verified). Run: see each line below. Works with: build 3.04 (code 38), signed with the same key as 3.01–3.03. Questions or changes: bring them back to Hark. Always in beta. Show the work.

Owner's order (Wizlawz, 2026-12-19 19:33 CST): "Take a look at RVLXNX, fix to real time interactive, fix voice, fix what is up front - transition to passive background operations. RVLXNX SYNTH EXCELSIOR is THE primary user gate."

## Gaps first: what is NOT proven
- **Nothing here was run on a phone.** Every number below comes from headless Chromium (Debian chromium 143, 412×804) running the shipped page against a scripted stand-in for the Android bridge. The stand-in is not Android.
- **The latency figures include modelled Android times.** The stand-in models how long the recognizer takes to hand over the final words after your last word (0.7 s or 2.5 s), a 150 ms stop→result delay, a 120 ms TTS start, and 230 ms per word. The page's own work between those events is real code and is what was measured. On a phone, partial words also lag the real voice by an unknown amount. That lag is not in these numbers.
- **The Java changes were compiled, dexed and signed, but never executed.** That covers the engine queue (QUEUE_ADD), best-voice choice, network→local fallback, engine rebuild, the 0.7 s recognizer extras, echo following and the open-at-once page load. There is no Android emulator in this sandbox.
- **Gemini Live was not run.** The build is keyless. The 3.04 Live setting (0.7 s silence, high end-of-speech sensitivity) is untested against the API.
- **Voice gender is chosen by name.** Android's `Voice` API has no gender field, so the female pick relies on known engine names (Google `sfg/tpf/iob/iog/tpc`, Samsung `SMTf`). An engine with other names falls back to quality, network and en-US order.
- **Recognizer extras.** Some recognizers (often Google's) ignore `EXTRA_SPEECH_INPUT_*_SILENCE_LENGTH_MILLIS`. The page's own 0.7 s early end covers that case. It is measured below under the "recognizer ignores extras" model.
- The phone's own proof is **Vitals › RUN SELF-CHECK**, which now also reports measured latency. It times its own spoken turn ("I heard you.").

## Publication note
- **Web front page left as it is.** On 2026-12-19 at 06:25 CST, the owner's GitHub account uploaded `index.html` "RVLXNX build 3.04 UNLIMITED" through the GitHub web editor (commit cd4bea5). That page is left untouched at the root and is not overwritten. The 3.04 page is published at `/3.04/` (wizlawz.github.io/rvlxnx/3.04/), the same bytes as the page inside the APK. The UNLIMITED page has no `RVLXNX_BUILD` marker, so no app (3.01–3.04) adopts it as her page: they keep their bundled page. Moving the 3.04 page to the root is a one-file change, on the owner's word.

## Audit: defects found in 3.03 (by reading and by the harness)
| # | Path | Defect in 3.03 | Evidence |
|---|---|---|---|
| 1 | latency | After the final words, the page waited **1.7 s** (merge window) and re-opened the recognizer before answering | `30-app-a.js` `setTimeout(flushHeard,1700)`. Harness: final words → first spoken word **1.99 s median** |
| 2 | latency | The app asked Android for **2.5 s** complete silence, 2.0 s possibly-complete silence and a 1.5 s minimum length before results | `MainActivity.startListening`. Harness (modelled): last word → first word **4.47 s median** |
| 3 | streaming | Each sentence was sent with QUEUE_FLUSH only after the previous one ended, so every sentence paid a page↔engine round trip plus a fresh engine start | Harness: 160–260 ms gaps between sentences, every call `speakId` |
| 4 | hands-free | One silent timeout ("I didn't catch that") **ended** the hands-free loop. It re-armed only after she spoke | Harness: 1 listen in 11.5 s, state idle after the first silence |
| 5 | re-arm | The mic re-armed **900 ms** after her last word | Harness: rearm ≈ 1,000 ms |
| 6 | barge-in | Listening re-opened 180 ms after a stop. The echo level was learned only in the first 600 ms of each armed stretch, so a louder later passage of her own voice could trip it | `startBarge` warm-up only |
| 7 | voice | No quality choice. The engine default for en-US was used unless the page audition picked one, and the audition **preferred local voices** (+8) | `scoreVoice` |
| 8 | voice | No network-voice fallback. A network voice error ended the line silently with a stage failure | `onError` |
| 9 | voice | **No engine-death recovery.** A dead TTS service (error −8), or a speak() the engine refused, ended the line. Later lines failed too until the app restarted | `speakId` |
| 10 | voice | A line asked for before the engine finished starting was **dropped** ("no text-to-speech engine ready") | `speak`/`speakId` |
| 11 | voice | The slider allowed rate 0.6–1.6 and pitch 0.7–1.5, which garble words at the ends | Settings |
| 12 | stuck | No watchdog for a recognizer that never calls back (listening forever). The voice watchdog covered only "never started", not "went quiet mid-line" | `listen()` |
| 13 | open | The app waited for GitHub (up to **3 s connect + 6 s read**) behind a black screen before showing her | `loadFace` |
| 14 | front | Under her: chips row, ATTACH, NOTE, orb, HANDS FREE, THREAD, type box, **plus a bottom nav bar** (HER/REGISTRY/VITALS/SETTINGS). That is nine controls in front | 3.03 layout |
| 15 | threads | `tts.isSpeaking()` was called from the barge and live-mic threads with no guard. A rebuilt or shut-down engine could throw and kill the barge monitor | `startBarge` |

## What 3.04 changed (nothing removed; only moved back or amended)
- **Real time.** Final words go straight to the answer (no 1.7 s wait). The page ends listening 0.7 s after your last new word (`stopListening`, which every recognizer honours). Android is asked for 0.7 s / 0.5 s silence with no minimum. Every sentence goes to the engine the moment it is complete (`speakQueue`, QUEUE_ADD), so she starts on sentence one and the engine runs on to the next with no page round trip. Hands-free re-arms 350 ms after her last word. Barge-in listens 60 ms after the stop and drops the rest of the old answer. With hands-free on, she is listening when she opens.
- **Continuous hands-free.** A silent timeout or no-match re-opens listening instead of ending the loop. A recognizer that fails instantly is backed off (0.6 s, 1.2 s) and pauses after 3 instant failures, with the reason recorded. A 12 s ears watchdog restarts a recognizer that goes silent.
- **Voice.** On start, the app uses her audition pick if it is installed; otherwise it scores voices: en-US, female by engine name, engine quality, network preferred when present. A failed network voice re-speaks the line on its local twin and stays local for 10 minutes. A dead or stuck engine is rebuilt (service error, refused speak, or the page's stall watchdog), and every waiting line is spoken again; this happens at most 2 times a minute, after which the lines end with a recorded reason. Lines asked for early wait and play when the engine is ready. Rate is held to 0.80–1.25 and pitch to 0.85–1.15; his 0.97/0.99 tuning is kept as the default. She never speaks into her own open recognizer. A stop, barge or new answer clears every waiting line, so nothing is spoken twice. Re-arming waits 350 ms after the engine's done signal, so her last word is not clipped. The page audition re-runs once for 3.04 with the new preference and seals `voice_choice`; it **never overrides a voice the owner chose**.
- **Interrupt.** Her echo level is followed through the whole answer.
- **Open.** The page shows at once, from the bundled copy or from a cached GitHub copy of the same or a newer build. The GitHub copy is fetched in the background for the next start.
- **Front vs background.** On open the screen is her (`aria-label="RVLXNX SYNTH EXCELSIOR"`), with nothing over her. Under her are only her fading caption and a minimal dock: **MENU · mic · HANDS FREE · type box · SEND**. Ledger/catalog, vitals/self-check (with receipts and stage failures), settings, conversation history, services, attach and voice note keep running behind her and open only from the one MENU. The menu sheet rises over the lower stage, below her face. Each back screen has BACK TO HER, and Android back closes the menu, then the thread, then the back screen. Unread replies light a dot on MENU. After more than a minute away, the app returns to her. The banner text is static and now reads BUILD 3.04.
- **Self-check.** Vitals › RUN SELF-CHECK is kept. It adds a **Voice latency (measured)** row, a report line and a sealed `latency` record: how fast her voice starts on a line, stop → listening, and **one timed turn**. When the check hears a reply, she answers "I heard you." and the time from your last word to her first word is measured. The row also shows the median over the session's real spoken turns. Vitals has a live "Voice latency" row as well.

## Measured (headless harness; Android parts modelled as stated above)
`harness/latency_run.py`, 5 spoken turns answered from Ground (keyless), hands-free on:

| Build | Android silence modelled | last word → first spoken word (median, range) | final words → first spoken word | gaps between sentences | hands-free through 2 silences | barge → listening |
|---|---|---|---|---|---|---|
| 3.03 | 2.5 s (what 3.03 asks for) | **4.47 s** (4.42–4.67) | 1.99 s | 160–260 ms, one `speakId` per sentence | **stopped** after 1 | 416 ms |
| 3.04 | 0.7 s (what 3.04 asks for) | **1.05 s** (0.83–1.09) | 0.37 s | engine queue (`speakId` + `speakQueue`) | continuous | 238 ms |
| 3.04 | 2.5 s (recognizer ignores the extra) | **1.42 s** (1.19–1.50) | 0.36 s | engine queue | continuous | 356 ms |

- In the harness, "final words → first spoken word" is mostly main-thread congestion in headless software WebGL. On the phone, sound starts in the native engine regardless of page work. The page hands the first line to the engine **6–11 ms** after the final words (`final_result_to_line_sent_to_tts_ms`).
- Other 3.04 runs on the two pages before this one gave medians of 0.92, 0.96 and 1.07 s (0.7 s model) and 1.49 and 1.64 s (2.5 s model). The machine was shared and under load (load average about 3.3 on 2 cores). The ~1.5 s target is met with the 0.7 s model. It is at the edge when a recognizer ignores the extra.
- In all three runs: no line was sent twice, no line was cut mid-word by a flush, the mic never opened while she spoke, and 0 page errors.

## Tests on the shipped APK/page (RVLXNX-3.04.apk, SHA-256 a0e552a8…144295, 1,856,777 B)
- `apksigner verify`: OK. Signer cert SHA-256 `f653dd40302c4ecf82e71ad65848dcfb6c8405699a31ed935d208e05becaa6b1` (same key as 3.01–3.03). `aapt`: `versionCode='38' versionName='3.04'`, 4 assistant manifest entries.
- 3.01 suite (`verify-all.sh`, unchanged): **9/9**. Page in the APK = source; JS parses; core **42/42**; noise gate all pass; secret scan 0; no spelling script; no zoom/scale/keyframes; banner 0 animation terms, 0 JS references. → `evidence/verify-all-3.01-suite-on-3.04.txt`
- `fixes-3.04.test.js` (new): **61/61**. It carries every non-version 3.03 check and adds the real-time, voice, latency, front/back, stamps, no red (hex, rgb and named colours), keyless and legal-name checks. → `evidence/fixes-3.04-output.txt`
- `fixes-3.03.test.js` (unchanged) on 3.04: **40/46**. All 6 misses are 3.03 version strings by design: the 3.03 build number, buildOf 303, manifest 37, bridge 3.03, the 3.03 stamp form, and /get/ 3.03.
- `fixes-3.02.test.js` (unchanged) on 3.04: **30/34**. These are the same 4 expected misses 3.03 had: 3.02 version ×2, the /get/ intent link removed in 3ec9c39, and /get/ 3.02.
- `harness/front_check.py` (new, file:// origin as in the app): **37/37**. → `evidence/front-check.json`, screenshots `front-on-open-412x804.png`, `front-menu-open-412x804.png`, `back-vitals-412x804.png`
- `harness/selfcheck_run_304.py` (3.03 harness; the only change is that it opens Vitals through MENU): 6 scenarios. Verdicts match 3.03's, plus the latency row. web: EARS FAIL (headless has no speech service), the others NOT AVAILABLE. native-good: 4/4 PASS, latency 0.13 s. native-real-barge: 4/4 PASS. native-denied: EARS FAIL, VOICE PASS, INTERRUPT FAIL, ASSISTANT FAIL. native-no-tts: VOICE FAIL, INTERRUPT FAIL. native-old-app: INTERRUPT and ASSISTANT NOT AVAILABLE. In every scenario: Copy report = the sealed report, chain verifies, 0 new chat bubbles, 0 page errors. → `evidence/sc1`, `evidence/sc2`
- Total: 9 + 61 + 37 = **107/107** on the 3.04 checks and the unchanged 3.01 suite. The unchanged 3.03 and 3.02 suites score 40/46 and 30/34, and every miss is a version string.
