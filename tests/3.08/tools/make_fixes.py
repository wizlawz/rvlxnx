#!/usr/bin/env python3
# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: test generator (sandbox).
# Run: python3 make_fixes.py PREV NEW NEWFILE(s-to-stamp, comma) -> rvlxnx-NEW-tests/fixes-NEW.test.js from fixes-PREV.test.js
#   (every check carried; version strings moved to NEW; NEW's own checks appended from tools/checks-NEW.js).
# Works with: RVLXNX 3.08+. Questions or changes: bring them back to Hark. Always in beta. Show the work.
import sys
P,N,ADD=sys.argv[1],sys.argv[2],[x for x in sys.argv[3].split(",") if x]
W="/workspace/work"
pc=int(round((float(P)-3.07)*100))+41; nc=pc+1; pb=str(int(P.replace(".",""))); nb=str(int(N.replace(".","")))
pe=P.replace(".","\\\\."); ne=N.replace(".","\\\\.")
s=open(f"{W}/rvlxnx-{P}-tests/fixes-{P}.test.js").read()
rep=[(f't("build {P}: RVLXNX_BUILD={pb}',f't("build {N}: RVLXNX_BUILD={nb}'),
 (f'[1]==="{pb}"&&/const RVLXNX_BUILD={pb}, BUILD="{pe}"/.test(js)&&/BUILD {pe} · BETA/.test(page)&&/<span>{pe} \\\\(beta\\\\)<\\\\/span>/',f'[1]==="{nb}"&&/const RVLXNX_BUILD={nb}, BUILD="{ne}"/.test(js)&&/BUILD {ne} · BETA/.test(page)&&/<span>{ne} \\\\(beta\\\\)<\\\\/span>/'),
 (f't("manifest versionCode {pc} / versionName {P}",/android:versionCode="{pc}"/.test(man)&&/android:versionName="{pe}"/',f't("manifest versionCode {nc} / versionName {N}",/android:versionCode="{nc}"/.test(man)&&/android:versionName="{ne}"/'),
 (f't("bridge reports {P} / {pb} (appVersion, appBuild, deviceInfo)",/appVersion\\\\(\\\\) \\\\{{ return "{pe}"; \\\\}}/.test(MA)&&/appBuild\\\\(\\\\) \\\\{{ return {pb}; \\\\}}/.test(MA)&&/o\\\\.put\\\\("appVersion", "{pe}"\\\\)/',f't("bridge reports {N} / {nb} (appVersion, appBuild, deviceInfo)",/appVersion\\\\(\\\\) \\\\{{ return "{ne}"; \\\\}}/.test(MA)&&/appBuild\\\\(\\\\) \\\\{{ return {nb}; \\\\}}/.test(MA)&&/o\\\\.put\\\\("appVersion", "{ne}"\\\\)/'),
 (f't("/get/ says Version {P} and ({P}, code {pc})",/Version {pe} · beta/.test(get)&&/\\\\({pe}, code {pc}\\\\)/',f't("/get/ says Version {N} and ({N}, code {nc})",/Version {ne} · beta/.test(get)&&/\\\\({ne}, code {nc}\\\\)/'),
]
for a,b in rep:
    a=a.replace("\\\\","\\"); b=b.replace("\\\\","\\")
    assert a in s,("MISSING",a[:120]); s=s.replace(a,b)
# stamped-file list: add the new web-src files before 30-app-a.js
lst='"30-app-a.js","31-app-b.js","33-selfcheck.js"'
assert lst in s
s=s.replace(lst,"".join('"%s",'%f for f in ADD)+lst,1)
# prior stamps check: the previous build's stamp must be kept
import re
m=re.search(r't\("prior stamps kept \(amend, never erase; ([^)]*)\)",',s);assert m
s=s.replace(m.group(0),'t("prior stamps kept (amend, never erase; %s, %s)",/Prior stamp \\(%s, kept\\)/.test(page)&&'%(m.group(1),P,P.replace(".","\\.")),1)
s=s.replace("// Built by Hark, for Lighthouse (Wizlawz).","// Built by Hark, for Lighthouse (Wizlawz).",1)
first=s.index("\n")+1
s=s[:first]+f"// {N}: carries every {P} check (versions moved to {N}/{nb}/{nc}) and adds the {N} checks (tools/checks-{N}.js).\n"+s[first:]
s=s.replace('\nconsole.log("\\n"+pass+" passed, "+fail+" failed");',"\n"+open(f"{W}/rvlxnx-{N}-tests/tools/checks-{N}.js").read()+'\nconsole.log("\\n"+pass+" passed, "+fail+" failed");')
open(f"{W}/rvlxnx-{N}-tests/fixes-{N}.test.js","w").write(s);print("written fixes-"+N)
