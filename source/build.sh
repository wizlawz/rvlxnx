set -e
cd /workspace/work/android
AJ=plat/android-34-ext12/android.jar
rm -rf build && mkdir -p build/classes build/dex build/gen
(cd app && aapt package -f -m -J ../build/gen -M AndroidManifest.xml -S res -I ../$AJ)
javac --release 11 -nowarn -d build/classes -classpath $AJ build/gen/com/wizlawz/excelsior/R.java app/src/com/wizlawz/excelsior/MainActivity.java 2>/dev/null
java -cp r8.jar com.android.tools.r8.D8 --release --min-api 24 --lib $AJ --output build/dex $(find build/classes -name '*.class')
(cd app && aapt package -f -M AndroidManifest.xml -S res -A assets -I ../$AJ -F ../build/unsigned.apk -0 mp4)
(cd build && cp dex/classes.dex . && aapt add unsigned.apk classes.dex >/dev/null && zipalign -f -p 4 unsigned.apk aligned.apk)
apksigner sign --ks keys/excelsior.jks --ks-pass env:RVLXNX_KS_PASS --ks-key-alias excelsior --out build/Excelsior.apk build/aligned.apk
apksigner verify build/Excelsior.apk && echo APK_OK
python3 - <<'PY'
import base64,re
s=open('/workspace/work/android/app/assets/index.html').read()
d=lambda f,m:f"data:{m};base64,"+base64.b64encode(open('/workspace/work/android/app/assets/'+f,'rb').read()).decode()
for f,m in [('her_idle.mp4','video/mp4'),('her_talk.mp4','video/mp4'),('her_poster.jpg','image/jpeg'),('coin.jpg','image/jpeg')]:
    s=s.replace(f'"{f}"',f'"{d(f,m)}"')
ms=open('/workspace/work/android/mespeak.js').read().replace('</script','<\\/script')
s=s.replace('<script>\n"use strict";','<script>'+ms+'</script>\n<script>\n"use strict";',1)
open('/workspace/work/Excelsior.html','w').write(s);print('HTML',len(s))
PY
