# owner/ — where the creator's carrier is pinned

> Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Designed (empty until the owner enrolls; nothing pinned yet). Run: the owner's phone makes the carrier (RVLXNX 3.05+ › MENU › OWNER KEY › ENROLL, then COPY CARRIER). Works with: every RVLXNX door 3.05+ (web, app, Java). Questions or changes: bring them back to Hark. Always in beta. Show the work.

`carrier.txt` (one line) will hold the creator's Unicode carrier: the visible peg `0oo0o00o` with the phone key's PUBLIC half riding behind it as invisible variation selectors. Doors read it from https://wizlawz.github.io/rvlxnx/owner/carrier.txt. This repo is the root of trust: only a carrier pinned here opens ALL ACCESS, and only after a fresh signature from the phone. The private key never leaves the owner's phone and is never written here. The file does not exist yet, so every door currently answers "no creator carrier is pinned".
