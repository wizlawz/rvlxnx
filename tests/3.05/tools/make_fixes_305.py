# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: test generator (sandbox).
# Run: python3 make_fixes_305.py  -> writes fixes-3.05.test.js from fixes-3.04.test.js (every 3.04 check carried; version strings moved; 3.05 checks added).
# Works with: RVLXNX 3.05. Questions or changes: bring them back to Hark. Always in beta. Show the work.
s=open('/workspace/work/rvlxnx-3.04-tests/fixes-3.04.test.js').read()
s=s.replace("""// Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (static checks only).""","""// Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (static checks only).
// 3.05: carries every 3.04 check (version strings moved to 3.05/305/39) and adds the owner-key checks. Prior header kept below.""",1)
s=s.replace("// Works with: RVLXNX 3.04 (code 38).","// Works with: RVLXNX 3.05 (code 39); 3.04 original: RVLXNX 3.04 (code 38).")
rep=[('t("build 3.04: RVLXNX_BUILD=304 first in the page, code constant, banner, Vitals",(page.match(/RVLXNX_BUILD\\s*=\\s*(\\d+)/)||[])[1]==="304"&&/const RVLXNX_BUILD=304, BUILD="3\\.04"/.test(js)&&/BUILD 3\\.04 · BETA/.test(page)&&/<span>3\\.04 \\(beta\\)<\\/span>/.test(page));',
      't("build 3.05: RVLXNX_BUILD=305 first in the page, code constant, banner, Vitals",(page.match(/RVLXNX_BUILD\\s*=\\s*(\\d+)/)||[])[1]==="305"&&/const RVLXNX_BUILD=305, BUILD="3\\.05"/.test(js)&&/BUILD 3\\.05 · BETA/.test(page)&&/<span>3\\.05 \\(beta\\)<\\/span>/.test(page));'),
     ('t("manifest versionCode 38 / versionName 3.04",/android:versionCode="38"/.test(man)&&/android:versionName="3\\.04"/.test(man));','t("manifest versionCode 39 / versionName 3.05",/android:versionCode="39"/.test(man)&&/android:versionName="3\\.05"/.test(man));'),
     ('t("bridge reports 3.04 / 304 (appVersion, appBuild, deviceInfo)",/appVersion\\(\\) \\{ return "3\\.04"; \\}/.test(MA)&&/appBuild\\(\\) \\{ return 304; \\}/.test(MA)&&/o\\.put\\("appVersion", "3\\.04"\\)/.test(MA));','t("bridge reports 3.05 / 305 (appVersion, appBuild, deviceInfo)",/appVersion\\(\\) \\{ return "3\\.05"; \\}/.test(MA)&&/appBuild\\(\\) \\{ return 305; \\}/.test(MA)&&/o\\.put\\("appVersion", "3\\.05"\\)/.test(MA));'),
     ('t("/get/ says Version 3.04 and (3.04, code 38)",/Version 3\\.04 · beta/.test(get)&&/\\(3\\.04, code 38\\)/.test(get));','t("/get/ says Version 3.05 and (3.05, code 39)",/Version 3\\.05 · beta/.test(get)&&/\\(3\\.05, code 39\\)/.test(get));'),
     ('for(const f of ["05-head.html","30-app-a.js","31-app-b.js","33-selfcheck.js","42-live.js","50-screens-boot.js","assemble.py"])stamped["web-src/"+f]=web[f];',
      'for(const f of ["05-head.html","26-owner-key.js","30-app-a.js","31-app-b.js","33-selfcheck.js","42-live.js","50-screens-boot.js","assemble.py"])stamped["web-src/"+f]=web[f];stamped["OwnerKey.java"]=java["OwnerKey.java"];stamped["OwnerVerify.java"]=java["OwnerVerify.java"];'),
     ('t("3.04 header stamp on every changed file','t("header stamp on every changed file'),
     ('t("prior stamps kept (amend, never erase)",/Project: RVLXNX Excelsior build 3\\.03 \\(beta\\)/.test(page)','t("prior stamps kept (amend, never erase; 3.03 and 3.04)",/Prior stamp \\(3\\.04, kept\\)/.test(page)&&/Prior stamp \\(3\\.04, kept\\)/.test(MA)&&/Project: RVLXNX Excelsior build 3\\.03 \\(beta\\)/.test(page)'),
]
for a,b in rep:
    assert a in s, a[:60]; s=s.replace(a,b)
new=open('/workspace/work/rvlxnx-3.05-tests/tools/checks-3.05.js').read()
s=s.replace('\nconsole.log("\\n"+pass+" passed, "+fail+" failed");',"\n"+new+'\nconsole.log("\\n"+pass+" passed, "+fail+" failed");')
open('/workspace/work/rvlxnx-3.05-tests/fixes-3.05.test.js','w').write(s)
