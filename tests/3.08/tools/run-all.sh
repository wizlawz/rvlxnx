#!/usr/bin/env bash
# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (sandbox runner).
# Run: bash run-all.sh V EXTRA_MENU "new node suites" "new harness scripts" PHASE   (after build.sh and update_get.py)
#   PHASE one of: verify fixes ownerkey plainledger arrivaljs newjs owner plain arrival new front sc latency summary
#   e.g. bash run-all.sh 3.08 owner,arrival,beta "beta.test.js" "beta_page_check.py" fixes
#   (one phase per call keeps every step inside the sandbox's two-minute command limit)
# Works with: RVLXNX 3.08+ tree at /workspace/work/android; tests in /workspace/work/rvlxnx-V-tests. Questions or changes: bring them back to Hark.
# Always in beta. Show the work.
set -u; V="$1"; EXTRA="$2"; NEWJS="${3:-}"; NEWPY="${4:-}"; PH="${5:-summary}"; W=/workspace/work; A=$W/android; D=$W/rvlxnx-$V-tests; E=$D/evidence
export PATH=$W/jdk/jdk-17.0.21.1+2/bin:$PATH; cd $D; mkdir -p $E
APK=$A/build/RVLXNX-$V.apk; GET=$W/gh-rvlxnx/get/index.html; P=$A/app/assets/index.html; WW=$A/wwoss/WWOSS.java
ARGS="$P $A/app/assets/her_rig.jpg $GET $A/app/src/com/wizlawz/excelsior $A/app/AndroidManifest.xml $A/web-src $A/build.sh $WW"
case "$PH" in
 verify) bash $W/gh-rvlxnx/tests/verify-all.sh $APK $A > $E/verify-all-3.01-suite-on-$V.txt 2>&1;;
 fixes) node fixes-$V.test.js $ARGS > $E/fixes-$V-on-$V-output.txt 2>&1
   for pv in 3.04 3.05 3.06 3.07 3.08 3.09 3.10; do [ "$pv" = "$V" ] && break; f=$W/rvlxnx-$pv-tests/fixes-$pv.test.js; [ -f $f ] && node $f $ARGS > $E/fixes-$pv-on-$V-output.txt 2>&1; done;;
 ownerkey) rm -rf /tmp/ovc && mkdir -p /tmp/ovc && javac -d /tmp/ovc $A/app/src/com/wizlawz/excelsior/OwnerVerify.java tools/OwnerVerifyCli.java
   node owner-key.test.js $P /tmp/ovc $WW tools/carrier.py tools/sign.js > $E/owner-key-output.txt 2>&1;;
 plainledger) node plain-ledger.test.js $P $WW $A/wwoss/ledger-schema.tsv > $E/plain-ledger-output.txt 2>&1;;
 arrivaljs) node arrival.test.js $P $WW > $E/arrival-output.txt 2>&1;;
 newjs) for j in $NEWJS; do node $j $P $WW > $E/${j%.test.js}-output.txt 2>&1; done;;
 owner) [ -d /tmp/ovc ] || { mkdir -p /tmp/ovc && javac -d /tmp/ovc $A/app/src/com/wizlawz/excelsior/OwnerVerify.java tools/OwnerVerifyCli.java; }
   timeout 115 python3 harness/owner_page_check.py $P $E/owner $WW /tmp/ovc tools/sign.js tools/carrier.py > $E/owner-page-check-output.txt 2>&1;;
 plain) timeout 115 python3 harness/plain_page_check.py $P $E/plain $WW tools/sign.js tools/carrier.py > $E/plain-page-check-output.txt 2>&1;;
 arrival) timeout 115 python3 harness/arrival_page_check.py $P $E/arrival tools/sign.js tools/carrier.py > $E/arrival-page-check-output.txt 2>&1;;
 new) for h in $NEWPY; do timeout 115 python3 harness/$h $P $E/${h%_page_check.py} $WW tools/sign.js tools/carrier.py > $E/${h%.py}-output.txt 2>&1; done;;
 front) BUILD=$V EXTRA_MENU=$EXTRA timeout 115 python3 harness/front_check_v.py $P $E/front > $E/front-check-output.txt 2>&1;;
 sc) timeout 115 python3 harness/selfcheck_run_v.py $P $E/sc > $E/selfcheck-output.txt 2>&1;;
 latency) timeout 115 python3 harness/latency_run_v.py $P $E/latency-$V.json "$V" 700 > $E/latency-$V.txt 2>&1;;
 summary) cd $E; for f in *output.txt verify-all-3.01-suite-on-$V.txt; do echo "$f: $(grep -E 'passed|SECRET_SCAN' $f | tail -1)"; done
   echo "latency: $(head -c 220 latency-$V.txt 2>/dev/null)"
   grep -h "^FAIL" fixes-$V-on-$V-output.txt owner-key-output.txt plain-ledger-output.txt arrival-output.txt *page-check-output.txt front-check-output.txt $(for j in $NEWJS; do echo ${j%.test.js}-output.txt; done) 2>/dev/null;;
esac
