// Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.03 (beta). Built: 2026-12-19.
// Status: static checks of the SHIPPED page, the Java source and the manifest for 3.03. Always in beta. Show the work.
// Carries the 3.02 checks forward (amend, never erase), with the /get/ in-app checks following commit 3ec9c39
// (intent buttons removed after they failed on a real phone; one Copy the link button instead).
// Run: node fixes-3.03.test.js <index.html> <her_rig.jpg> <get/index.html> <java src dir> <AndroidManifest.xml> [extra files to hash-check...]
const fs=require("fs"),crypto=require("crypto"),path=require("path");
const [,,P,RIG,GET,SRC,MAN,...EXTRA]=process.argv;
const page=fs.readFileSync(P,"utf8"),rig=fs.readFileSync(RIG),get=fs.readFileSync(GET,"utf8"),man=fs.readFileSync(MAN,"utf8");
const java=Object.fromEntries(fs.readdirSync(SRC).filter(f=>f.endsWith(".java")).map(f=>[f,fs.readFileSync(path.join(SRC,f),"utf8")]));
const MA=java["MainActivity.java"],VIS=java["RvlxnxVoiceInteractionService.java"],SES=java["RvlxnxSession.java"],RS=java["RvlxnxRecognitionService.java"];
const js=page.slice(page.indexOf("<script>"),page.lastIndexOf("</script>")),css=page.slice(page.indexOf("<style>"),page.indexOf("</style>"));
let pass=0,fail=0;const t=(n,ok,info)=>{console.log((ok?"PASS ":"FAIL ")+n+(info?"  — "+info:""));ok?pass++:fail++};

/* ---- carried from 3.02 ---- */
const m=page.match(/const HER_RIG_DATA="data:image\/jpeg;base64,([A-Za-z0-9+/=]+)"/);
t("3.02 portrait embedded and byte-identical",m&&crypto.createHash("sha256").update(Buffer.from(m[1],"base64")).digest("hex")===crypto.createHash("sha256").update(rig).digest("hex"));
t("3.02 rig starts from the embedded portrait",/rigInit\(\$\("rig"\),HER_RIG_DATA\)/.test(js));
const sf=js.slice(js.indexOf("function stageFail("),js.indexOf("const _noticed"));
t("3.02 stageFail never posts a chat bubble",sf.length>0&&!/addMsg\(/.test(sf));
t("3.02 stageFail still seals stage_fail",/REG\.append\("stage_fail",f\)/.test(sf));
const bcss=(css.match(/#banner\{[^}]*\}/)||[""])[0];
t("banner: own row, opaque, no blur",/position:relative/.test(bcss)&&/background:#071226/.test(bcss)&&!/backdrop-filter/.test(bcss));
t("banner: no animation, transition or opacity",!/animation|transition|opacity/.test(bcss));
t("banner: nothing in script touches it",(js.match(/banner/g)||[]).length===0);
t("no zoom: viewport user-scalable=no, no scale()/zoom in CSS",/user-scalable=no/.test(page)&&!/scale\(|zoom:/.test(css));
t("no zoom in the app: WebView zoom off",/setSupportZoom\(false\)/.test(MA)&&/setBuiltInZoomControls\(false\)/.test(MA)&&/setTextZoom\(100\)/.test(MA));
const reds=[...css.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)].map(x=>x[1]).map(h=>h.length===3?h.split("").map(c=>c+c).join(""):h).filter(h=>{const r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);return r>120&&r>g*1.6&&r>b*1.6});
const rgbReds=[...css.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g)].filter(x=>+x[1]>120&&+x[1]>x[2]*1.6&&+x[1]>x[3]*1.6);
t("no red in the page's CSS colours",reds.length===0&&rgbReds.length===0,reds.concat(rgbReds.map(x=>x[0])).join(",")||"none");
const PRIVATE=new Set(["9d0c52ae7023170cf8437d8683aeee910389238e7792b12c08f04f15c305ca9a","4e1568bdaf79b70b40e65ed157a3100daf713a9544af4058a1d14b92a5a415cd"]);
const hasPrivate=txt=>(txt.toLowerCase().match(/[a-z]+/g)||[]).some(w=>PRIVATE.has(crypto.createHash("sha256").update(w).digest("hex")));
const pool=[["page",page],["get",get],["manifest",man]].concat(Object.entries(java)).concat(EXTRA.map(f=>[f,fs.readFileSync(f,"utf8")]));
const leaks=pool.filter(([n,x])=>hasPrivate(x)).map(([n])=>n);
t("legal name nowhere (by hash): page, /get/, manifest, Java"+(EXTRA.length?", +"+EXTRA.length+" files":""),leaks.length===0,leaks.join(",")||"0 hits");
t("no API key in page or Java",!pool.some(([n,x])=>/AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9]{20,}|gsk_[A-Za-z0-9]{20,}|github_pat_|ghp_[A-Za-z0-9]{20}/.test(x))&&/const BAKED_KEYS=\{\};/.test(js));
t("visitors stamped 'You'",/opt\.who\|\|"You"/.test(js));
t("layout unchanged: stage on top, dock below, thread behind a tap",/<main id="stage"|id="stage"/.test(page)&&page.indexOf('id="stage"')<page.indexOf('id="orb"')&&/id="thread"/.test(page));
/* ---- 3.03 version + stamps ---- */
t("build 3.03: RVLXNX_BUILD=303 in comment and code, banner, Vitals",/RVLXNX_BUILD=303 \(/.test(page)&&/const RVLXNX_BUILD=303, BUILD="3\.03"/.test(js)&&/BUILD 3\.03 · BETA/.test(page)&&/<span>3\.03 \(beta\)<\/span>/.test(page));
t("Java buildOf reads 303 first (comment carries the same number)",(page.match(/RVLXNX_BUILD\s*=\s*(\d+)/)||[])[1]==="303");
t("manifest versionCode 37 / versionName 3.03",/android:versionCode="37"/.test(man)&&/android:versionName="3\.03"/.test(man));
t("bridge reports 3.03 / 303",/appVersion\(\) \{ return "3\.03"; \}/.test(MA)&&/appBuild\(\) \{ return 303; \}/.test(MA));
const stampRe=/Built by Hark, for Lighthouse \(Wizlawz\)\. Project: RVLXNX Excelsior build 3\.03 \(beta\)\.\s*\*?\s*Built: 2026-12-19/;
t("header stamp 3.03 in page, manifest, MainActivity, VIS, Session, RecognitionService",[page,man,MA,VIS,SES,RS].every(x=>stampRe.test(x))&&/Always in beta/.test(page)&&/Status: /.test(page));
t("/get/ says Version 3.03 and code 37",/Version 3\.03 · beta/.test(get)&&/\(3\.03, code 37\)/.test(get));
t("/get/ in-app path: one Copy the link button (3ec9c39), plain download link kept",/id="copy"/.test(get)&&/<a class="btn" id="dl" href="https:\/\/wizlawz\.github\.io\/rvlxnx\/RVLXNX-Revelexnex-INSTALL-ME\.apk"/.test(get));
/* ---- 3.03 self-check ---- */
const sc=js.slice(js.indexOf("SELF-CHECK (3.03)"),js.indexOf("REGISTRY / VITALS / SETTINGS"));
t("self-check module present (runSelfCheck, 30 s budget)",/async function runSelfCheck\(\)/.test(sc)&&/SC_BUDGET=30000/.test(sc));
t("Vitals card: 4 rows (Ears, Voice, Interrupt, Assistant seat) + RUN + COPY REPORT",["scEars","scVoice","scInterrupt","scAssistant","bSelfCheck","bSCCopy"].every(id=>page.includes('id="'+id+'"')));
t("self-check card lives inside the Vitals screen",page.indexOf('id="selfcheck"')>page.indexOf('id="vitals"')&&page.indexOf('id="selfcheck"')<page.indexOf('id="settings"'));
t("verdicts are PASS / FAIL / NOT AVAILABLE only",(sc.match(/scV\("([A-Z ]+)"/g)||[]).every(x=>/"PASS"|"FAIL"|"NOT AVAILABLE"/.test(x)));
t("self-check never posts to the conversation (no addMsg / postUser / handle)",!/addMsg\(|postUser\(|handle\(/.test(sc));
t("a reply heard during the check is swallowed (never handled into the thread)",/scWrap\("onHeard",[^\n]*\(\)=>true\)/.test(sc)&&/scWrap\("onRoomNoise",[^\n]*\(\)=>true\)/.test(sc));
t("sealed as a ledger receipt: self_check with device, android, build, time",/seal\("self_check",rec\)/.test(sc)&&/device:dev,android:dev\.android,build:/.test(sc)&&/time:started\.toISOString\(\)/.test(sc));
t("report carries header stamp with an honest status and 'Always in beta'",/Built by Hark, for Lighthouse \(Wizlawz\)\. Project: RVLXNX Excelsior build "\+BUILD\+" \(beta\)\. Built: 2026-12-19\. Status: "\+status\+"\. Always in beta/.test(sc));
t("old app (3.02) loading this page: each native call guarded (scHas)",/function scHas\(fn\)\{return NATIVE&&typeof Native\[fn\]==="function"\}/.test(sc)&&/needs app 3\.03/.test(sc));
t("FAIL colour is violet/amber, never red (.bad uses --violet)",/\.bad\{color:var\(--violet\)/.test(css));
/* ---- 3.03 fixes in the four paths (Java) ---- */
t("EARS: confidence 0.0 no longer counts as room noise",/boolean knownConf = c > 0f;/.test(MA)&&/\(knownConf && c < minConf && words <= 2\)/.test(MA));
t("EARS: no level reports no longer counts as room noise",/rmsSeen && maxRmsDb < minDb/.test(MA));
t("EARS: denied mic ends listening (onListenError permission)",/if \(ok\) startListening\(\); else js\("onListenError\('permission'\)"\);/.test(MA));
t("EARS: refusing recognizer replaced by the next one",/recCandidate\+\+/.test(MA)&&/ERROR_CLIENT \|\| error == 11/.test(MA));
t("EARS: busy retries capped (native and page)",/busyRetries\+\+ < 2/.test(MA)&&/listen\.busyN<=2/.test(js));
t("EARS: barge mic released before the recognizer opens",/releaseBargeMic\(\);   \/\/ 3\.03/.test(MA));
t("EARS: recognizer ranking puts the Google app first, Private Compute last",/googlequicksearchbox"\)\) return 0/.test(RS)&&/com\.google\.android\.as"\)\) return 9/.test(RS));
t("VOICE: language fallback + named TTS errors + refused speak() ends the line",/setLanguage\(Locale\.getDefault\(\)\)/.test(MA)&&/static String ttsErrorName/.test(MA)&&/r != TextToSpeech\.SUCCESS/.test(MA));
t("VOICE: page watchdog ends a line the engine never starts (6 s)",/text-to-speech did not start the line in 6 s/.test(js));
t("INTERRUPT: one fireBarge path for voice and self-check",/private void fireBarge\(final String by\)/.test(MA)&&/fireBarge\("voice"\)/.test(MA)&&/fireBarge\("self-check"\)/.test(MA));
t("INTERRUPT: echo learned first, stop only for a louder voice (3 frames)",/bargeEchoRef \* 1\.6/.test(MA)&&/if \(loud >= 3\)/.test(MA));
t("ASSISTANT: RoleManager available/held read",/isRoleAvailable\(android\.app\.role\.RoleManager\.ROLE_ASSISTANT\)/.test(MA)&&/isRoleHeld\(android\.app\.role\.RoleManager\.ROLE_ASSISTANT\)/.test(MA));
t("ASSISTANT: probe through Android (showSession) and landing recorded",/s\.showSession\(b, 0\)/.test(VIS)&&/probeLandedAt/.test(MA)&&/probeSessionAt/.test(SES));
t("ASSISTANT: one copy of her (assist launch handed to the running copy)",/putExtra\("forwarded", true\)/.test(MA)&&/!getIntent\(\)\.getBooleanExtra\("forwarded", false\)/.test(MA));
t("manifest keeps VoiceInteractionService, session, recognizer, ASSIST",["RvlxnxVoiceInteractionService","RvlxnxSessionService","RvlxnxRecognitionService","android.intent.action.ASSIST","BIND_VOICE_INTERACTION"].every(x=>man.includes(x)));
console.log("\n"+pass+" passed, "+fail+" failed");process.exit(fail?1:0);
