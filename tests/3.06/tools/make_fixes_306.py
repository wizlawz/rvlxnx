# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: test generator (sandbox).
# Run: python3 make_fixes_306.py -> fixes-3.06.test.js from fixes-3.05.test.js (every check carried; version strings moved to 3.06/306/40; 3.06 checks added).
# Works with: RVLXNX 3.06. Questions or changes: bring them back to Hark. Always in beta. Show the work.
s=open('/workspace/work/rvlxnx-3.05-tests/fixes-3.05.test.js').read()
rep=[('t("build 3.05: RVLXNX_BUILD=305','t("build 3.06: RVLXNX_BUILD=306'),('[1]==="305"&&/const RVLXNX_BUILD=305, BUILD="3\\.05"/.test(js)&&/BUILD 3\\.05 · BETA/.test(page)&&/<span>3\\.05 \\(beta\\)<\\/span>/','[1]==="306"&&/const RVLXNX_BUILD=306, BUILD="3\\.06"/.test(js)&&/BUILD 3\\.06 · BETA/.test(page)&&/<span>3\\.06 \\(beta\\)<\\/span>/'),
 ('t("manifest versionCode 39 / versionName 3.05",/android:versionCode="39"/.test(man)&&/android:versionName="3\\.05"/','t("manifest versionCode 40 / versionName 3.06",/android:versionCode="40"/.test(man)&&/android:versionName="3\\.06"/'),
 ('t("bridge reports 3.05 / 305 (appVersion, appBuild, deviceInfo)",/appVersion\\(\\) \\{ return "3\\.05"; \\}/.test(MA)&&/appBuild\\(\\) \\{ return 305; \\}/.test(MA)&&/o\\.put\\("appVersion", "3\\.05"\\)/','t("bridge reports 3.06 / 306 (appVersion, appBuild, deviceInfo)",/appVersion\\(\\) \\{ return "3\\.06"; \\}/.test(MA)&&/appBuild\\(\\) \\{ return 306; \\}/.test(MA)&&/o\\.put\\("appVersion", "3\\.06"\\)/'),
 ('t("/get/ says Version 3.05 and (3.05, code 39)",/Version 3\\.05 · beta/.test(get)&&/\\(3\\.05, code 39\\)/','t("/get/ says Version 3.06 and (3.06, code 40)",/Version 3\\.06 · beta/.test(get)&&/\\(3\\.06, code 40\\)/'),
 ('"26-owner-key.js","30-app-a.js"','"26-owner-key.js","27-plain-ledger.js","30-app-a.js"'),
 ('t("prior stamps kept (amend, never erase; 3.03 and 3.04)",','t("prior stamps kept (amend, never erase; 3.03, 3.04, 3.05)",/Prior stamp \\(3\\.05, kept\\)/.test(page)&&'),
 ('// 3.05: carries every 3.04 check','// 3.06: carries every 3.05 check (versions moved to 3.06/306/40) and adds the plain-ledger checks.\n// 3.05: carries every 3.04 check'),
]
for a,b in rep:
    assert a in s,a[:70]; s=s.replace(a,b)
s=s.replace('\nconsole.log("\\n"+pass+" passed, "+fail+" failed");',"\n"+open('/workspace/work/rvlxnx-3.06-tests/tools/checks-3.06.js').read()+'\nconsole.log("\\n"+pass+" passed, "+fail+" failed");')
open('/workspace/work/rvlxnx-3.06-tests/fixes-3.06.test.js','w').write(s)
