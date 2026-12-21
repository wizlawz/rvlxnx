#!/usr/bin/env python3
# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: working script (sandbox).
# Run: python3 update_get.py PREV NEW DATE "version.json notes"  — moves /get/ version text and version.json one build up (amend, never erase).
# Works with: /workspace/work/gh-rvlxnx. Questions or changes: bring them back to Hark. Always in beta. Show the work.
import sys,json
P,N,D,NOTES=sys.argv[1:5];R="/workspace/work/gh-rvlxnx/"
pc=int(round((float(P)-3.07)*100))+41; nc=pc+1
s=open(R+"get/index.html").read()
for a,b in [(f"Works with: RVLXNX-Revelexnex-INSTALL-ME.apk ({P}, code {pc}) in this repo.",f"Works with: RVLXNX-Revelexnex-INSTALL-ME.apk ({N}, code {nc}) in this repo."),(f"Version {P} · beta.",f"Version {N} · beta.")]:
    assert a in s,a; s=s.replace(a,b,1)
last=f" {P}: version text {P} (code {pc}); nothing else on this page changed."
i=s.index(last); j=s.index("\n",i)
s=s[:j+1]+f"{D[:10]} {N}: version text {N} (code {nc}); nothing else on this page changed. Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: {D}. Status: Deployed (page); the {N} app is Locally Tested, not phone-verified. Run: open https://wizlawz.github.io/rvlxnx/get/ on an Android phone. Works with: RVLXNX-Revelexnex-INSTALL-ME.apk ({N}, code {nc}). Questions or changes: bring them back to Hark. Always in beta. Show the work.\n"+s[j+1:]
open(R+"get/index.html","w").write(s)
v={"versionCode":nc,"versionName":N,"apk":"https://raw.githubusercontent.com/wizlawz/rvlxnx/main/RVLXNX-Revelexnex-INSTALL-ME.apk","notes":NOTES}
open(R+"version.json","w").write(json.dumps(v,ensure_ascii=False))
print("get + version.json ->",N,nc)
