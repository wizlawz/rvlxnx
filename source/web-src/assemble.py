#!/usr/bin/env python3
# Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.01 (beta). Built: 2026-12-18.
# Assembles app/assets/index.html from web-src/ (the page must be one file: the app can load it from GitHub).
import os
here=os.path.dirname(os.path.abspath(__file__))
order=["05-head.html","00-sha.js","10-core-modules.js","20-presence-rig.js","30-app-a.js","25-identity.js","32-ears-browser.js","31-app-b.js","40-ground.js","41-bridge.js","42-live.js","50-screens-boot.js"]
out="".join(open(os.path.join(here,f),encoding="utf-8").read().rstrip("\n")+"\n" for f in order)+"</script>\n</body>\n</html>\n"
dst=os.path.join(here,"..","app","assets","index.html")
open(dst,"w",encoding="utf-8").write(out);print("index.html",len(out),"bytes")
