#!/usr/bin/env bash
# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (sandbox runner).
# Run: KS_PASS optional; bash run-all.sh  (after build.sh). Works with: RVLXNX 3.05 tree at /workspace/work/android.
# Questions or changes: bring them back to Hark. Always in beta. Show the work.
set -u; cd "$(dirname "$0")"; W=/workspace/work; A=$W/android; E=evidence; export PATH=$W/jdk/jdk-17.0.21.1+2/bin:$PATH
APK=$A/build/RVLXNX-3.05.apk; GET=$W/gh-rvlxnx/get/index.html
rm -rf /tmp/ovc && mkdir -p /tmp/ovc && javac -d /tmp/ovc $A/app/src/com/wizlawz/excelsior/OwnerVerify.java tools/OwnerVerifyCli.java
bash $W/gh-rvlxnx/tests/verify-all.sh $APK $A > $E/verify-all-3.01-suite-on-3.05.txt 2>&1
node fixes-3.05.test.js $A/app/assets/index.html $A/app/assets/her_rig.jpg $GET $A/app/src/com/wizlawz/excelsior $A/app/AndroidManifest.xml $A/web-src $A/build.sh $A/wwoss/WWOSS.java > $E/fixes-3.05-output.txt 2>&1
node $W/rvlxnx-3.04-tests/fixes-3.04.test.js $A/app/assets/index.html $A/app/assets/her_rig.jpg $GET $A/app/src/com/wizlawz/excelsior $A/app/AndroidManifest.xml $A/web-src $A/build.sh > $E/fixes-3.04-on-3.05-output.txt 2>&1
node owner-key.test.js $A/app/assets/index.html /tmp/ovc $A/wwoss/WWOSS.java tools/carrier.py tools/sign.js > $E/owner-key-output.txt 2>&1
timeout 900 python3 harness/owner_page_check.py $A/app/assets/index.html $E/owner $A/wwoss/WWOSS.java /tmp/ovc tools/sign.js tools/carrier.py > $E/owner-page-check-output.txt 2>&1
BUILD=3.05 EXTRA_MENU=owner timeout 300 python3 harness/front_check_v.py $A/app/assets/index.html $E/front > $E/front-check-output.txt 2>&1
for f in verify-all-3.01-suite-on-3.05 fixes-3.05-output fixes-3.04-on-3.05-output owner-key-output owner-page-check-output front-check-output; do echo "$f: $(grep -E 'passed|SECRET_SCAN|ALL NOISE' $E/$f.txt | tail -1)"; done
grep -h "^FAIL" $E/fixes-3.05-output.txt $E/owner-key-output.txt $E/owner-page-check-output.txt $E/front-check-output.txt
