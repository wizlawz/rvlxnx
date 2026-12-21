#!/usr/bin/env python3
# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (Hark's sandbox; not phone-verified). Run: python3 web-src/assemble.py (build.sh runs it). Works with: web-src/*.js + her_rig.jpg -> app/assets/index.html. Questions or changes: bring them back to Hark. Always in beta. Show the work.
# Stamp history (amend, never erase): 3.09 adds 2a-handshake.js after 29-beta-realm.js. 3.08 adds 29-beta-realm.js after 28-arrival.js. 3.07 adds 28-arrival.js after 27-plain-ledger.js. 3.06 adds 27-plain-ledger.js after 26-owner-key.js. 3.05 adds 26-owner-key.js after 25-identity.js. 3.04 unchanged file order. Prior stamp:
# Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.03 (beta). Built: 2026-12-19 (first 2026-12-18).
# 3.03: adds 33-selfcheck.js (Vitals self-check) before the boot script.
# Assembles app/assets/index.html from web-src/ (the page must be one file: the app can load it from GitHub).
import os
here=os.path.dirname(os.path.abspath(__file__))
order=["05-head.html","00-sha.js","10-core-modules.js","20-presence-rig.js","30-app-a.js","25-identity.js","26-owner-key.js","27-plain-ledger.js","28-arrival.js","29-beta-realm.js","2a-handshake.js","32-ears-browser.js","31-app-b.js","40-ground.js","41-bridge.js","42-live.js","33-selfcheck.js","50-screens-boot.js"]
import base64
rig=base64.b64encode(open(os.path.join(here,"..","app","assets","her_rig.jpg"),"rb").read()).decode()
# 3.02: her portrait travels INSIDE the page as a data URL, so the face rig never depends on a second file or origin
# (fixes 3.01 "portrait missing" on the web and the cross-origin texture taint in the app).
rigjs="/* her_rig.jpg, embedded (3.02). sha256 of the bytes is checked by the tests. */\nconst HER_RIG_DATA=\"data:image/jpeg;base64,"+rig+"\";\n"
parts=[open(os.path.join(here,f),encoding="utf-8").read().rstrip("\n")+"\n" for f in order]
parts.insert(order.index("20-presence-rig.js"),rigjs)
out="".join(parts)+"</script>\n</body>\n</html>\n"
dst=os.path.join(here,"..","app","assets","index.html")
open(dst,"w",encoding="utf-8").write(out);print("index.html",len(out),"bytes")
