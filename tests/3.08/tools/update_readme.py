#!/usr/bin/env python3
# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: working script (sandbox).
# Run: python3 update_readme.py PREV NEW DATE section.md — moves the repo README headline and header one build up and adds the NEW section
#   on top of the earlier ones (amend, never erase). Works with: /workspace/work/gh-rvlxnx/README.md. Questions or changes: bring them back to Hark.
# Always in beta. Show the work.
import sys,re
P,N,D,SEC=sys.argv[1:5];R="/workspace/work/gh-rvlxnx/README.md"
pc=int(round((float(P)-3.07)*100))+41; nc=pc+1; OP="3.%02d"%(int(P.split(".")[1])-1)
s=open(R).read();L=s.split("\n")
assert L[0]==f"# RVLXNX — Revelexnex · build {P}",L[0]
L[0]=f"# RVLXNX — Revelexnex · build {N}"
h=L[2]
h=h.replace(f"(`RVLXNX-Revelexnex-INSTALL-ME.apk` ({P}, code {pc}) over {OP}","(`RVLXNX-Revelexnex-INSTALL-ME.apk` ({N}, code {nc}) over {P}")
h=h.replace(f"`RVLXNX-Revelexnex-INSTALL-ME.apk` ({P}, code {pc}) over {OP}",f"`RVLXNX-Revelexnex-INSTALL-ME.apk` ({N}, code {nc}) over {P}")
h=re.sub(r"Web door: https://wizlawz\.github\.io/rvlxnx/"+re.escape(P)+r"/ \(([^)]*)\)",lambda m:f"Web door: https://wizlawz.github.io/rvlxnx/{N}/ (3.05–{P} stay at their own folders)",h)
h=h.replace(f"Works with: RVLXNX page {P}; apps 3.00–{OP} load it",f"Works with: RVLXNX page {N}; apps 3.00–{P} load it")
h=h.replace("Built: 2026-12-19.",f"Built: {D}.",1)
assert f"({N}, code {nc})" in h and f"/rvlxnx/{N}/" in h, h
L[2]=h
st=L[3]
st=re.sub(re.escape(P)+r" \(([0-9-]+)\)\. The ",lambda m:f"{P} ({m.group(1)}), {N} ({D}). The ",st,1)
st=st.replace(f"The {P}, ",f"The {P}, ",1)
m=re.search(r"The ([0-9., and]+) text is kept in full below\.",st)
if m: st=st.replace(m.group(0),f"The {P}, {m.group(1)} text is kept in full below.",1)
st=st.replace('Prior headlines: "build ',f'Prior headlines: "build {P}", "build ',1)
L[3]=st
s="\n".join(L)
i=s.index("\n## What changed in ")
s=s[:i]+"\n"+open(SEC).read().rstrip("\n")+"\n"+s[i:]
open(R,"w").write(s);print("README ->",N)
