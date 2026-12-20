# WWOSS Java door (and the owner's handoff files)

> Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX / REVENANT WWOSS. Built: 2026-12-19. Status: Locally Tested (Hark's sandbox, JDK 17; NOT phone-verified). Run: `java WWOSS.java <command>` (plain JDK 11+, one file, no libraries). Works with: RVLXNX 3.05+ (same carrier text, same 16-field TSV rows as the web door and the app). Questions or changes: bring them back to Hark. Always in beta. Show the work.

- `WWOSS.java`: the Java door. 3.05 commands: `boot`, `challenge [--place P]`, `verify [--answer FILE]` (stdin by default), `carrier-info`, `rows`. Options: `--ledger PATH` (default `wwoss-ledger.tsv`), `--carrier PATH` (default `owner-carrier.txt`), `--fetch-pin` (reads `https://wizlawz.github.io/rvlxnx/owner/carrier.txt`).
- `WWOSS-handoff-original.java`, `ledger-schema.tsv`, `unicode-carrier.py`: the owner's handoff files (2026-12-19 19:53 CST), kept verbatim.
- Owner key at this door: `challenge` prints six lines. Sign them on the owner's phone (RVLXNX app › MENU › OWNER KEY › SIGN ANOTHER DOOR'S CHALLENGE), then pipe the three-line answer into `verify`. The door gives one answer per challenge and a 5-minute window, and verifies against the pinned creator carrier. Typing `0oo0o00o` proves nothing.
