#!/usr/bin/env python3
# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: working script (sandbox).
# Run: python3 bump.py OLD NEW DATE "SUMMARY (page stamp)" "short (manifest/MainActivity)"   e.g. bump.py 3.07 3.08 2026-12-19 "..." "beta realm"
# Moves the version strings of the RVLXNX tree one build up and amends (never erases) the stamps. Works with: /workspace/work/android.
# Questions or changes: bring them back to Hark. Always in beta. Show the work.
import sys,re
O,N,D,SUM,SHORT=sys.argv[1:6]
A="/workspace/work/android/"
oc=int(round((float(O)-3.07)*100))+41; nc=oc+1; ob=O.replace(".",""); nb=N.replace(".","")
ob=str(int(ob)); nb=str(int(nb)); OP="3.%02d"%(int(O.split(".")[1])-1)
def ed(p,pairs):
    s=open(A+p,encoding="utf-8").read()
    for a,b in pairs:
        if a not in s: raise SystemExit("MISSING in %s: %s"%(p,a[:90]))
        s=s.replace(a,b,1)
    open(A+p,"w",encoding="utf-8").write(s)
# manifest
s=open(A+"app/AndroidManifest.xml").read()
first=[l for l in s.split("\n") if l.strip().startswith("Built by Hark")][0]
ed("app/AndroidManifest.xml",[
 (f'Run: install RVLXNX-Revelexnex-INSTALL-ME.apk ({O}, code {oc}) over {OP}',f'Run: install RVLXNX-Revelexnex-INSTALL-ME.apk ({N}, code {nc}) over {O}'),
 (f'Works with: RVLXNX page {O};',f'Works with: RVLXNX page {N};'),
 ('Stamp history (amend, never erase): ',f'Stamp history (amend, never erase): {N} ({D}) {SHORT} (no new permission). Prior {O} stamp: Run: install RVLXNX-Revelexnex-INSTALL-ME.apk ({O}, code {oc}). '),
 (f'android:versionCode="{oc}"',f'android:versionCode="{nc}"'),(f'android:versionName="{O}"',f'android:versionName="{N}"')])
# MainActivity
ed("app/src/com/wizlawz/excelsior/MainActivity.java",[
 (f'RVLXNX-Revelexnex-INSTALL-ME.apk ({O}, code {oc}) over {OP}',f'RVLXNX-Revelexnex-INSTALL-ME.apk ({N}, code {nc}) over {O}'),
 (f'the RVLXNX page {O} (older pages',f'the RVLXNX page {N} (older pages'),
 (' * Questions or changes: bring them back to Hark. Always in beta. Show the work.\n *\n',f' * Questions or changes: bring them back to Hark. Always in beta. Show the work.\n *\n * {N} amendments in this file (amend, never erase): versionCode {nc} / {N} only ({SHORT} lives in the page and the Java door;\n *  no new permission, no camera or biometric API). Prior stamp ({O}): Run: install ... ({O}, code {oc}).\n *\n'),
 (f'appVersion() {{ return "{O}"; }}',f'appVersion() {{ return "{N}"; }}'),
 (f'appBuild() {{ return {ob}; }}   // {O} (',f'appBuild() {{ return {nb}; }}   // {N} ({O} answered {ob}; '),
 (f'o.put("appVersion", "{O}")',f'o.put("appVersion", "{N}")')])
# build.sh
ed("build.sh",[('# Stamp history (amend, never erase): ',f'# Stamp history (amend, never erase): {N} ({D}) output RVLXNX-{N}.apk. '),(f'build/RVLXNX-{O}.apk',f'build/RVLXNX-{N}.apk')])
# 05-head.html
h=open(A+"web-src/05-head.html").read();lines=h.split("\n");cur=lines[2]
prior=f"  Prior stamp ({O}, kept): Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: {D if O!='3.07' else '2026-12-19'}. Status: Locally Tested (NOT phone-verified). Run: https://wizlawz.github.io/rvlxnx/{O}/ or RVLXNX-Revelexnex-INSTALL-ME.apk ({O}, code {oc})."
new=cur.replace(f"rvlxnx/{O}/",f"rvlxnx/{N}/").replace(f"({O}, code {oc})",f"({N}, code {nc})").replace(f"RVLXNX app 3.00-{O}",f"RVLXNX app 3.00-{N}").replace("Built: 2026-12-19.",f"Built: {D}.")
lines[2]=new+"\n  "+N+" ("+D+"), on the owner's word: "+SUM+"\n"+prior
h="\n".join(lines)
for a,b in [(f"RVLXNX_BUILD={ob} (the app",f"RVLXNX_BUILD={nb} (the app"),(f"BUILD {O} · BETA",f"BUILD {N} · BETA"),(f"<span>{O} (beta)</span>",f"<span>{N} (beta)</span>")]:
    assert a in h,a; h=h.replace(a,b,1)
h=re.sub(r"(Stamp history \(amend, never erase\): 3\.01 \(2026-12-18\)[^\n]*?)(\n  RVLXNX_BUILD)",lambda m:m.group(1)+f" {N} ({D}) {SHORT}."+m.group(2),h,1)
open(A+"web-src/05-head.html","w").write(h)
# 30-app-a.js
t=open(A+"web-src/30-app-a.js").read();t=re.sub(r"RVLXNX "+re.escape(O)+r" app \(amended from ([^)]*)\)",lambda m:"RVLXNX "+N+" app (amended from "+m.group(1)+", "+O+")",t,1);open(A+"web-src/30-app-a.js","w").write(t)
ed("web-src/30-app-a.js",[
 (f"(code {oc}) or at wizlawz.github.io/rvlxnx/{O}/. Works with: RVLXNX app 3.00-{O}",f"(code {nc}) or at wizlawz.github.io/rvlxnx/{N}/. Works with: RVLXNX app 3.00-{N}"),
 ("   Questions or changes: bring them back to Hark. Always in beta. Show the work.\n",f"   Questions or changes: bring them back to Hark. Always in beta. Show the work.\n   {N}: build constant {nb}; {SHORT}. Prior stamp ({O}): Run inside the RVLXNX app (code {oc}) or /{O}/.\n"),
 (f'const RVLXNX_BUILD={ob}, BUILD="{O}"',f'const RVLXNX_BUILD={nb}, BUILD="{N}"')])
# 50-screens-boot.js
ed("web-src/50-screens-boot.js",[(f"Works with: RVLXNX app 3.00-{O}.\n",f"Works with: RVLXNX app 3.00-{N}.\n"),("   Questions or changes: bring them back to Hark. Always in beta. Show the work.\n",f"   Questions or changes: bring them back to Hark. Always in beta. Show the work.\n   {N}: {SHORT} bound at boot (behind MENU).\n")])
print("bumped",O,"->",N,"code",oc,"->",nc,"build",ob,"->",nb)
