#!/usr/bin/env bash
# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (Hark's sandbox; not phone-verified). Run: KS_PASS=<keystore password> ./build.sh. Works with: JDK 17, Debian aapt/zipalign/apksigner, android-34 android.jar, r8.jar D8. Questions or changes: bring them back to Hark. Always in beta. Show the work.
# Stamp history (amend, never erase): 3.09 (2026-12-19) output RVLXNX-3.09.apk. 3.08 (2026-12-19) output RVLXNX-3.08.apk. 3.07 (2026-12-19) output RVLXNX-3.07.apk. 3.06 (2026-12-19) output RVLXNX-3.06.apk. 3.05 (2026-12-19) output RVLXNX-3.05.apk (adds OwnerKey.java, OwnerVerify.java). 3.04 (2026-12-19) output RVLXNX-3.04.apk. Prior stamp:
# Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.03 (beta).
# Built: 2026-12-19. Status: Locally Tested (builds and signs in Hark's sandbox); ears, voice, interrupt and assistant seat
# are proven only by the phone's own Vitals self-check, not yet run on the owner's phone.
# Run: KS_PASS=<keystore password> ./build.sh   (the password is never written in this file)
# Works with: Unified Bridge v0.5 header; Seed 3.01 spec. Questions or changes: bring them back to Hark.
# Always in beta. Show the work.
#
# Needs: Android platform android-34 (android.jar), aapt, javac (JDK 17), d8 (r8.jar), zipalign, apksigner,
# and the original Excelsior keystore (keys/excelsior.jks, alias "excelsior"). The keystore and its
# password are NOT in the public package; an APK only installs over hers when signed with that key.
set -euo pipefail
cd "$(dirname "$0")"
: "${KS_PASS:?Set KS_PASS in the environment (keystore password). It is never stored in this script.}"
KS="${KS_FILE:-keys/excelsior.jks}"
AJ="${ANDROID_JAR:-plat/android-34-ext12/android.jar}"
OUT="${OUT_APK:-build/RVLXNX-3.09.apk}"
rm -rf build && mkdir -p build/classes build/dex build/gen
python3 web-src/assemble.py   # since 3.02: the page is always re-assembled from web-src before packaging
(cd app && aapt package -f -m -J ../build/gen -M AndroidManifest.xml -S res -I "../$AJ")
javac --release 11 -nowarn -d build/classes -classpath "$AJ" build/gen/com/wizlawz/excelsior/R.java $(find app/src -name '*.java')
java -cp r8.jar com.android.tools.r8.D8 --release --min-api 24 --lib "$AJ" --output build/dex $(find build/classes -name '*.class')
(cd app && aapt package -f -M AndroidManifest.xml -S res -A assets -I "../$AJ" -F ../build/unsigned.apk -0 mp4)
(cd build && cp dex/classes.dex . && aapt add unsigned.apk classes.dex >/dev/null && zipalign -f -p 4 unsigned.apk aligned.apk)
apksigner sign --ks "$KS" --ks-pass env:KS_PASS --ks-key-alias excelsior --out "$OUT" build/aligned.apk
apksigner verify "$OUT" && echo "APK_OK $OUT"
