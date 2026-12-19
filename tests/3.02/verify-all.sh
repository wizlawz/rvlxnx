#!/usr/bin/env bash
# Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.01 (beta). Built: 2026-12-18.
# Re-runs every sandbox check on a built APK + source. Usage: verify-all.sh <apk> <android-project-dir> [jdk-bin]
set -uo pipefail
APK="$1"; PRJ="$2"; JB="${3:-}"; T="$(cd "$(dirname "$0")" && pwd)"; [ -n "$JB" ] && export PATH="$JB:$PATH"
X=$(mktemp -d); unzip -q "$APK" -d "$X"
echo "== apksigner"; apksigner verify --print-certs "$APK" | grep -E "SHA-256" ; apksigner verify "$APK" && echo "apksigner verify: OK"
echo "== aapt"; aapt dump badging "$APK" | head -1; aapt dump xmltree "$APK" AndroidManifest.xml | grep -cE 'RvlxnxVoiceInteractionService|RvlxnxSessionService|RvlxnxRecognitionService|intent.action.ASSIST' | sed 's/^/assistant manifest entries found: /'
echo "== page in APK equals source"; cmp "$X/assets/index.html" "$PRJ/app/assets/index.html" && echo same
echo "== JS parse"; python3 -c "import sys;s=open(sys.argv[1]).read();open(sys.argv[2],'w').write(s[s.index('<script>')+8:s.rindex('</script>')])" "$X/assets/index.html" "$X/page.js"; node --check "$X/page.js" && echo JS_PARSE_OK
echo "== core unit tests (node, from the APK's own page)"; node "$T/core.test.js" "$X/assets/index.html" | tail -1
echo "== noise gate tests (java)"; mkdir -p "$X/ng"; javac -d "$X/ng" "$PRJ/app/src/com/wizlawz/excelsior/NoiseGate.java" "$T/NoiseGateTest.java" && java -cp "$X/ng" NoiseGateTest | tail -1
echo "== secret scan"; "$T/secret-scan.sh" "$APK" "$PRJ/app" "$PRJ/web-src" "$PRJ/build.sh" | tail -1
echo "== no spelling script"; grep -rniE "v not b|not b,|no t\b|rebel|reh-?vell|R V L X N X|letter by letter|pronounc|R-V-L" "$X/assets/index.html" "$PRJ/app/src" "$PRJ/web-src" >/dev/null && echo FOUND || echo "none"
echo "== no zoom/scale/keyframes (non-comment)"; grep -noiE "scale\(|scale3d|--fs|@keyframes|animation:" "$X/assets/index.html" | grep -v "maximum-scale\|minimum-scale\|initial-scale" || echo "none"
echo "== banner static"; python3 -c "import re,sys;s=open(sys.argv[1]).read();c=re.search(r'#banner\{[^}]*\}',s).group(0);print('banner css animation terms:',[w for w in ['animation','transition','opacity','display:none','visibility'] if w in c] or 'none','| JS refs:',len(re.findall('banner',s[s.index('<script>'):])))" "$X/assets/index.html"
rm -rf "$X"
