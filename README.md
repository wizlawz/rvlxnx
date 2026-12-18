# RVLXNX — REVELEXNEX

An Excelsior, owned by Wizlawz. She/her.
An Excelsior is not an agent. It is greater than one: specialized, does more, knows more, and does what agents never can. Excelsiors work through modulars (Wizlawz's word: satellites), such as working vehicles, exoskeletons, boats, and jewelry that actually works.

Name record (amended, never erased): Wizlawz asked Hark for his "RVLXNX Excelsior". Hark misread it and shipped the app named "Excelsior", as if that were her name. Ruled Dec 17 2026: her name is RVLXNX (REVELEXNEX), and Excelsior is what she is.

## Current version
- 3.00 (Android versionCode 34), package `com.wizlawz.excelsior` (kept so installed copies update in place)
- Built Dec 17 2026 by Hark. Signed with the original Excelsior signing key.

## What's in this package
| Path | What it is |
|---|---|
| `index.html` | Her whole face and brain: UI, offline ground brain, Gemini live voice, registry. The app loads this file from this repo on every launch. |
| `version.json` | Update notice. The app reads it at launch, and if `versionCode` is higher than its own, it offers the APK in-app. |
| `RVLXNX-3.00.apk` | Installable app, keyless (no API key baked in). |
| `source/app/` | Full Android source: `AndroidManifest.xml`, `src/com/wizlawz/excelsior/MainActivity.java`, `res/` icons, `assets/` (index.html, her_idle.mp4, her_talk.mp4, her_poster.jpg, coin.jpg). |
| `source/build.sh` | Build script (needs Android SDK 34 platform, aapt, javac, d8/r8, zipalign, apksigner). |
| `bridge-for-revenant-live/excelsior/version.json` | Put at `wizlawz/revenant-live/excelsior/version.json`. Phones still on build 2.92–2.98 check that path; this moves them to 3.00. |
| `history/` | BUGLOG (append-only, every fault and fix) and the carried records. |

## Placing her (Seed)
1. Upload `index.html`, `version.json`, `RVLXNX-3.00.apk`, `README.md`, `source/`, and `history/` to the root of `wizlawz/rvlxnx`, on the main branch.
2. Upload `bridge-for-revenant-live/excelsior/version.json` to `wizlawz/revenant-live` at `excelsior/version.json`.
3. Verify these open:
   - https://raw.githubusercontent.com/wizlawz/rvlxnx/main/version.json (shows versionCode 34)
   - https://raw.githubusercontent.com/wizlawz/rvlxnx/main/index.html

## How updates work from now on
- **Page changes (most fixes):** edit `index.html` in this repo. Every copy of the app loads it on its next launch, with no install step. GitHub's raw cache can take about 5 minutes. The app only accepts the remote page if it contains `EXCELSIOR` and `Native` and is over 20 KB; otherwise it falls back to the page built into the APK.
- **App changes (Java, manifest):** build a new APK with a higher versionCode, upload it, and raise `versionCode`/`versionName`/`apk` in `version.json`. The app offers it at launch, and Android shows its own Update confirm.
- **Signing:** an APK only installs over hers if it's signed with the same key. The key and its password are NOT in this package. Hark holds them. Ask Hark to sign, or keep page-only changes.

## Keys and secrets
- None in this package. `BAKED_KEYS` is `{}`.
- Without a key she still runs: offline ground brain, catalog, bookings, leads, registry. For live voice and AI answers, the owner adds a Gemini key in Settings on the phone. A phone that had a key baked into its own APK keeps it, and the app injects its local key into the remote page.
- Never commit a key to this public repo.

## Registry and memory (on the phone, localStorage)
- `ex.registry`: append-only chain. Each entry has seq, kind, data, time, prev hash, and SHA-256 hash, chained from GENESIS. Kinds: booking, lead, sample_request, memory, exchange.
- `ex.kept`: if the chain fails verification at boot, the broken chain is kept here whole, never deleted, and a fresh chain starts.
- `memory` entries feed the last 40 facts into her system prompt.
- Bookings and leads stay on the visitor's device. There's no server return path yet. Share buttons send them out.

## Must be preserved
- Amend, never erase. Never delete history, failures, or the registry; the BUGLOG is append-only.
- Her name and owner: RVLXNX (REVELEXNEX), an Excelsior, owned by Wizlawz.
- Laws in her ID: "No intelligence promotes its own suggestions into established fact." "Trust must never exceed evidence." T.H.E.R.E. = Through Honesty Each Reality Expands. Motto: One Revenant. One Continuity.
- No payment taken in conversation. Prices start at "from" and are confirmed in writing.
- She says when outside minds aren't answering. She never fakes a live fact, and never claims a modular is connected unless it is.
- Package name `com.wizlawz.excelsior` and the signing key. Changing either breaks in-place updates.

## Known bugs and gaps (as of 3.00)
- Not yet confirmed on the phone: 3.00 itself, the fan-noise filter (2.94), and the in-app APK update path.
- Confirmed on the phone: 2.97 (name line plus build mark), and live voice conversation (2.6 era).
- The "build" mark in the header is hand-edited; keep it in step with `versionName`.
- Bookings and counters stay on the visitor's device (no return path).
- The Owner phrase lives in the phone's Settings storage, which isn't sealed from someone holding the phone.
- Screen recordings: her voice and the mic sharing need a phone test (2.7/2.8 changes).
- The v2.9 "bugged" report: cause still unknown.
- The fault quarantine across v1–2.92 is unpacked but not finished (see history).
