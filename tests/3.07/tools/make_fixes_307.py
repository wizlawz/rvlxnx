# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: test generator (sandbox).
# Run: python3 make_fixes_307.py -> fixes-3.07.test.js from fixes-3.06.test.js (every check carried; versions moved to 3.07/307/41; 3.07 checks added).
# Works with: RVLXNX 3.07. Questions or changes: bring them back to Hark. Always in beta. Show the work.
s=open('/workspace/work/rvlxnx-3.06-tests/fixes-3.06.test.js').read()
rep=[('t("build 3.06: RVLXNX_BUILD=306','t("build 3.07: RVLXNX_BUILD=307'),('[1]==="306"&&/const RVLXNX_BUILD=306, BUILD="3\\.06"/.test(js)&&/BUILD 3\\.06 · BETA/.test(page)&&/<span>3\\.06 \\(beta\\)<\\/span>/','[1]==="307"&&/const RVLXNX_BUILD=307, BUILD="3\\.07"/.test(js)&&/BUILD 3\\.07 · BETA/.test(page)&&/<span>3\\.07 \\(beta\\)<\\/span>/'),
 ('t("manifest versionCode 40 / versionName 3.06",/android:versionCode="40"/.test(man)&&/android:versionName="3\\.06"/','t("manifest versionCode 41 / versionName 3.07",/android:versionCode="41"/.test(man)&&/android:versionName="3\\.07"/'),
 ('t("bridge reports 3.06 / 306 (appVersion, appBuild, deviceInfo)",/appVersion\\(\\) \\{ return "3\\.06"; \\}/.test(MA)&&/appBuild\\(\\) \\{ return 306; \\}/.test(MA)&&/o\\.put\\("appVersion", "3\\.06"\\)/','t("bridge reports 3.07 / 307 (appVersion, appBuild, deviceInfo)",/appVersion\\(\\) \\{ return "3\\.07"; \\}/.test(MA)&&/appBuild\\(\\) \\{ return 307; \\}/.test(MA)&&/o\\.put\\("appVersion", "3\\.07"\\)/'),
 ('t("/get/ says Version 3.06 and (3.06, code 40)",/Version 3\\.06 · beta/.test(get)&&/\\(3\\.06, code 40\\)/','t("/get/ says Version 3.07 and (3.07, code 41)",/Version 3\\.07 · beta/.test(get)&&/\\(3\\.07, code 41\\)/'),
 ('"27-plain-ledger.js","30-app-a.js"','"27-plain-ledger.js","28-arrival.js","30-app-a.js"'),
 ('t("prior stamps kept (amend, never erase; 3.03, 3.04, 3.05)",','t("prior stamps kept (amend, never erase; 3.03, 3.04, 3.05, 3.06)",/Prior stamp \\(3\\.06, kept\\)/.test(page)&&'),
 ('// 3.06: carries every 3.05 check','// 3.07: carries every 3.06 check (versions moved to 3.07/307/41) and adds the identification-doorway checks.\n// 3.06: carries every 3.05 check'),
]
for a,b in rep:
    assert a in s,a[:70]; s=s.replace(a,b)
s=s.replace('\nconsole.log("\\n"+pass+" passed, "+fail+" failed");',"\n"+open('/workspace/work/rvlxnx-3.07-tests/tools/checks-3.07.js').read()+'\nconsole.log("\\n"+pass+" passed, "+fail+" failed");')
open('/workspace/work/rvlxnx-3.07-tests/fixes-3.07.test.js','w').write(s)
