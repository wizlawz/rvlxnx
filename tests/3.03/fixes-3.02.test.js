// Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.02 (beta). Built: 2026-12-18.
// Static checks for the 3.02 fixes, run against the SHIPPED page (and the /get/ page).
// Run: node fixes-3.02.test.js <index.html> <her_rig.jpg> <get/index.html>
const fs=require("fs"),crypto=require("crypto");
const page=fs.readFileSync(process.argv[2],"utf8"),rig=fs.readFileSync(process.argv[3]),get=fs.readFileSync(process.argv[4],"utf8");
const js=page.slice(page.indexOf("<script>"),page.lastIndexOf("</script>")),css=page.slice(page.indexOf("<style>"),page.indexOf("</style>"));
let pass=0,fail=0;const t=(n,ok,info)=>{console.log((ok?"PASS ":"FAIL ")+n+(info?"  — "+info:""));ok?pass++:fail++};
const m=page.match(/const HER_RIG_DATA="data:image\/jpeg;base64,([A-Za-z0-9+/=]+)"/);
t("1 portrait embedded in the page as a data URL",!!m);
t("1 embedded bytes equal her_rig.jpg (sha256)",m&&crypto.createHash("sha256").update(Buffer.from(m[1],"base64")).digest("hex")===crypto.createHash("sha256").update(rig).digest("hex"),crypto.createHash("sha256").update(rig).digest("hex").slice(0,16));
t("1 rig starts from the embedded portrait (no second file or origin)",/rigInit\(\$\("rig"\),HER_RIG_DATA\)/.test(js));
t("A rig image requests CORS (crossOrigin=anonymous) before src",/img\.crossOrigin="anonymous";img\.onload=/.test(js));
t("A no raw texture error string reaches the person",!/texture failed: "\+e\.message/.test(js));
const sf=js.slice(js.indexOf("function stageFail("),js.indexOf("const _noticed"));
t("3 stageFail never posts a chat bubble",sf.length>0&&!/addMsg\(/.test(sf));
t("3 stageFail still seals stage_fail in the registry",/REG\.append\("stage_fail",f\)/.test(sf));
for(const s of ["A stage failed","speech-to-text key in Settings","Failed stage: outside minds","add a free Gemini key in Settings","Opening a live line","The failed stage was"])t("3/4 public text removed: \""+s+"\"",!js.includes(s));
t("3 receipts go to Vitals (receipt list present)",page.includes('id="receiptList"')&&page.includes('id="faultList"'));
t("3 receipts in the conversation are off by default (owner toggle)",/showReceipts:false/.test(js)&&page.includes('id="swReceipts"'));
t("4 web voice notes use the browser's own recognition, NOTE hidden where nothing can transcribe",/function noteCapable\(\)/.test(js)&&/sr\.continuous=true/.test(js)&&/\$\("noteBtn"\)\.hidden=!noteCapable\(\)/.test(js));
t("4 web live talk uses the Web Speech API first",/window\.SpeechRecognition\|\|window\.webkitSpeechRecognition/.test(js));
const bcss=(css.match(/#banner\{[^}]*\}/)||[""])[0];
t("2 banner is its own row (not fixed over content)",/position:relative/.test(bcss)&&!/position:fixed/.test(bcss));
t("2 banner has an opaque background and no backdrop blur",/background:#071226/.test(bcss)&&!/backdrop-filter/.test(bcss));
t("2 banner has no animation, transition or opacity",!/animation|transition|opacity/.test(bcss));
t("2 nothing in script touches the banner",(js.match(/banner/g)||[]).length===0);
t("2 viewport: keyboard resizes content (banner can't scroll away), no zoom",/interactive-widget=resizes-content/.test(page)&&/user-scalable=no/.test(page));
t("2 idle video clip no longer loops on the page (the 8 s periodic jump)",!/<video/.test(page.slice(0,page.indexOf("<script>"))));
t("5 no scale()/zoom in CSS",!/scale\(|zoom:/.test(css));
const reds=[...css.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)].map(x=>x[1]).map(h=>h.length===3?h.split("").map(c=>c+c).join(""):h).filter(h=>{const r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);return r>120&&r>g*1.6&&r>b*1.6});
const rgbReds=[...css.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g)].filter(x=>+x[1]>120&&+x[1]>x[2]*1.6&&+x[1]>x[3]*1.6);
t("5 no red in the page's CSS colours",reds.length===0&&rgbReds.length===0,reds.concat(rgbReds.map(x=>x[0])).join(",")||"none");
/* the legal name is never written here either: words are compared by SHA-256 only */
const PRIVATE=new Set(["9d0c52ae7023170cf8437d8683aeee910389238e7792b12c08f04f15c305ca9a","4e1568bdaf79b70b40e65ed157a3100daf713a9544af4058a1d14b92a5a415cd"]);
const hasPrivate=txt=>(txt.toLowerCase().match(/[a-z]+/g)||[]).some(w=>PRIVATE.has(crypto.createHash("sha256").update(w).digest("hex")));
t("5 no legal name anywhere (checked by hash)",!hasPrivate(page)&&!hasPrivate(get));
t("5 the person's messages are stamped 'You', not a name",/opt\.who\|\|"You"/.test(js)&&!/"Chris \(voice\)"|\|\|"Chris"\)/.test(js));
t("5 no API key in the page",!/AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9]{20,}|gsk_[A-Za-z0-9]{20,}/.test(page));
t("C live line has an 8 s setup guard and a quiet fallback",/LV\.guard=setTimeout/.test(js)&&/function liveFallback\(\)/.test(js));
t("build stamp 3.02 (RVLXNX_BUILD=302)",/const RVLXNX_BUILD=302, BUILD="3\.02"/.test(js)&&/BUILD 3\.02/.test(page));
t("header stamp per house rules",/Built by Hark, for Lighthouse \(Wizlawz\)\. Project: RVLXNX Excelsior build 3\.02 \(beta\)\. Built: 2026-12-18\./.test(page)&&/Questions or changes: bring them back to Hark\. Always in beta\. Show the work\./.test(page));
t("B /get/ hands in-app viewers to Chrome with an intent link",get.includes("intent://wizlawz.github.io/rvlxnx/get/#Intent;scheme=https;package=com.android.chrome;end"));
t("B /get/ keeps a plain download link (works with JavaScript off)",/<a class="btn" id="dl" href="https:\/\/wizlawz\.github\.io\/rvlxnx\/RVLXNX-Revelexnex-INSTALL-ME\.apk"/.test(get));
t("B /get/ says version 3.02",/Version 3\.02/.test(get));
console.log("\n"+pass+" passed, "+fail+" failed");process.exit(fail?1:0);
