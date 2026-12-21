// Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (static checks only).
// 3.09: carries every 3.08 check (versions moved to 3.09/309/43) and adds the 3.09 checks (tools/checks-3.09.js).
// 3.08: carries every 3.07 check (versions moved to 3.08/308/42) and adds the 3.08 checks (tools/checks-3.08.js).
// 3.07: carries every 3.06 check (versions moved to 3.07/307/41) and adds the identification-doorway checks.
// 3.06: carries every 3.05 check (versions moved to 3.06/306/40) and adds the plain-ledger checks.
// 3.05: carries every 3.04 check (version strings moved to 3.05/305/39) and adds the owner-key checks. Prior header kept below.
// Run: node fixes-3.04.test.js <index.html> <her_rig.jpg> <get/index.html> <java src dir> <AndroidManifest.xml> <web-src dir> <build.sh> [extra files to hash-check...]
// Works with: RVLXNX 3.05 (code 39); 3.04 original: RVLXNX 3.04 (code 38). Questions or changes: bring them back to Hark. Always in beta. Show the work.
// Static checks of the SHIPPED page, the Java source, the manifest and the build files for 3.04. Carries every non-version
// 3.03 check forward (amend, never erase) and adds the 3.04 real-time voice, voice choice, front/back and latency checks.
const fs=require("fs"),crypto=require("crypto"),path=require("path");
const [,,P,RIG,GET,SRC,MAN,WEB,BSH,...EXTRA]=process.argv;
const page=fs.readFileSync(P,"utf8"),rig=fs.readFileSync(RIG),get=fs.readFileSync(GET,"utf8"),man=fs.readFileSync(MAN,"utf8"),bsh=fs.readFileSync(BSH,"utf8");
const java=Object.fromEntries(fs.readdirSync(SRC).filter(f=>f.endsWith(".java")).map(f=>[f,fs.readFileSync(path.join(SRC,f),"utf8")]));
const web=Object.fromEntries(fs.readdirSync(WEB).map(f=>[f,fs.readFileSync(path.join(WEB,f),"utf8")]));
const MA=java["MainActivity.java"],VIS=java["RvlxnxVoiceInteractionService.java"],SES=java["RvlxnxSession.java"],RS=java["RvlxnxRecognitionService.java"];
const js=page.slice(page.indexOf("<script>"),page.lastIndexOf("</script>")),css=page.slice(page.indexOf("<style>"),page.indexOf("</style>"));
const html=page.slice(page.indexOf("<body>"),page.indexOf("<script>"));
let pass=0,fail=0;const t=(n,ok,info)=>{console.log((ok?"PASS ":"FAIL ")+n+(info?"  — "+info:""));ok?pass++:fail++};

/* ---- carried from 3.02 / 3.03 (unchanged meaning) ---- */
const m=page.match(/const HER_RIG_DATA="data:image\/jpeg;base64,([A-Za-z0-9+/=]+)"/);
t("portrait embedded and byte-identical",m&&crypto.createHash("sha256").update(Buffer.from(m[1],"base64")).digest("hex")===crypto.createHash("sha256").update(rig).digest("hex"));
t("rig starts from the embedded portrait",/rigInit\(\$\("rig"\),HER_RIG_DATA\)/.test(js));
const sf=js.slice(js.indexOf("function stageFail("),js.indexOf("const _noticed"));
t("stageFail never posts a chat bubble, still seals stage_fail",sf.length>0&&!/addMsg\(/.test(sf)&&/REG\.append\("stage_fail",f\)/.test(sf));
const bcss=(css.match(/#banner\{[^}]*\}/)||[""])[0];
t("banner: own row, opaque, no blur, no animation/transition/opacity",/position:relative/.test(bcss)&&/background:#071226/.test(bcss)&&!/backdrop-filter|animation|transition|opacity/.test(bcss));
t("banner: nothing in script touches it",(js.match(/banner/g)||[]).length===0);
t("no zoom: viewport user-scalable=no, no scale()/zoom in CSS, no keyframes",/user-scalable=no/.test(page)&&!/scale\(|zoom:|@keyframes|animation:/.test(css));
t("no zoom in the app: WebView zoom off",/setSupportZoom\(false\)/.test(MA)&&/setBuiltInZoomControls\(false\)/.test(MA)&&/setTextZoom\(100\)/.test(MA));
const hex=[...css.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)].map(x=>x[1]).map(h=>h.length===3?h.split("").map(c=>c+c).join(""):h);
const reds=hex.filter(h=>{const r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);return r>120&&r>g*1.6&&r>b*1.6});
const rgbReds=[...css.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g)].filter(x=>+x[1]>120&&+x[1]>x[2]*1.6&&+x[1]>x[3]*1.6);
const namedRed=/\b(red|crimson|darkred|firebrick|tomato|orangered|maroon)\b/i.test(css+html);
t("no red anywhere in the page's colours (hex, rgb, named)",reds.length===0&&rgbReds.length===0&&!namedRed,reds.concat(rgbReds.map(x=>x[0])).join(",")||"none");
const PRIVATE=new Set(["9d0c52ae7023170cf8437d8683aeee910389238e7792b12c08f04f15c305ca9a","4e1568bdaf79b70b40e65ed157a3100daf713a9544af4058a1d14b92a5a415cd"]);
const hasPrivate=txt=>(txt.toLowerCase().match(/[a-z]+/g)||[]).some(w=>PRIVATE.has(crypto.createHash("sha256").update(w).digest("hex")));
const pool=[["page",page],["get",get],["manifest",man],["build.sh",bsh]].concat(Object.entries(java)).concat(Object.entries(web)).concat(EXTRA.map(f=>[f,fs.readFileSync(f,"utf8")]));
const leaks=pool.filter(([n,x])=>hasPrivate(x)).map(([n])=>n);
t("legal name nowhere (by hash): page, /get/, manifest, build.sh, Java, web-src"+(EXTRA.length?", +"+EXTRA.length+" files":""),leaks.length===0,leaks.join(",")||"0 hits");
/* the keystore password is checked only when given in the environment (KS_PASS); it is never written in a public file, not even hashed */
const KSP=process.env.KS_PASS||"";const hasKsPass=txt=>!!KSP&&txt.includes(KSP);
t((KSP?"":"[KS_PASS not given: password part skipped] ")+"no API key or keystore password in page, Java, web-src, build files (keyless build)",!pool.some(([n,x])=>/AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9]{20,}|gsk_[A-Za-z0-9]{20,}|github_pat_|ghp_[A-Za-z0-9]{20}/.test(x)||hasKsPass(x))&&/const BAKED_KEYS=\{\};/.test(js));
t("visitors stamped 'You'",/opt\.who\|\|"You"/.test(js));
const sc=js.slice(js.indexOf("SELF-CHECK (3.03)"),js.indexOf("REGISTRY / VITALS / SETTINGS"));
t("self-check present (runSelfCheck, 30 s budget), 4 verdict rows + RUN + COPY",/async function runSelfCheck\(\)/.test(sc)&&/SC_BUDGET=30000/.test(sc)&&["scEars","scVoice","scInterrupt","scAssistant","bSelfCheck","bSCCopy"].every(id=>page.includes('id="'+id+'"')));
t("self-check card lives inside Vitals",page.indexOf('id="selfcheck"')>page.indexOf('id="vitals"')&&page.indexOf('id="selfcheck"')<page.indexOf('id="settings"'));
t("verdicts are PASS / FAIL / NOT AVAILABLE only",(sc.match(/scV\("([A-Z ]+)"/g)||[]).every(x=>/"PASS"|"FAIL"|"NOT AVAILABLE"/.test(x)));
t("self-check never posts to the conversation (no addMsg / postUser / handle)",!/addMsg\(|postUser\(|handle\(/.test(sc));
t("self-check sealed as self_check with device, android, build, time",/seal\("self_check",rec\)/.test(sc)&&/device:dev,android:dev\.android,build:/.test(sc)&&/time:started\.toISOString\(\)/.test(sc));
t("old apps loading this page: every newer native call is guarded",/function scHas\(fn\)\{return NATIVE&&typeof Native\[fn\]==="function"\}/.test(sc)&&/function nativeQueue\(\)\{return NATIVE&&typeof Native\.speakQueue==="function"\}/.test(js)&&/typeof Native\.ttsRestart==="function"/.test(js));
t("EARS fixes kept (confidence 0, no-level, denied mic, recognizer swap, busy cap, barge mic released)",/boolean knownConf = c > 0f;/.test(MA)&&/rmsSeen && maxRmsDb < minDb/.test(MA)&&/if \(ok\) startListening\(\); else js\("onListenError\('permission'\)"\);/.test(MA)&&/recCandidate\+\+/.test(MA)&&/busyRetries\+\+ < 2/.test(MA)&&/listen\.busyN<=2/.test(js)&&/releaseBargeMic\(\);   \/\/ 3\.03/.test(MA));
t("INTERRUPT: one fireBarge path; louder-than-echo over 3 frames",/private void fireBarge\(final String by\)/.test(MA)&&/fireBarge\("voice"\)/.test(MA)&&/fireBarge\("self-check"\)/.test(MA)&&/bargeEchoRef \* 1\.6/.test(MA)&&/if \(loud >= 3\)/.test(MA));
t("ASSISTANT seat code kept (role read, probe, one copy)",/isRoleHeld\(android\.app\.role\.RoleManager\.ROLE_ASSISTANT\)/.test(MA)&&/s\.showSession\(b, 0\)/.test(VIS)&&/putExtra\("forwarded", true\)/.test(MA)&&["RvlxnxVoiceInteractionService","RvlxnxSessionService","RvlxnxRecognitionService","android.intent.action.ASSIST","BIND_VOICE_INTERACTION"].every(x=>man.includes(x)));

/* ---- 3.04 version and stamps ---- */
t("build 3.09: RVLXNX_BUILD=309 first in the page, code constant, banner, Vitals",(page.match(/RVLXNX_BUILD\s*=\s*(\d+)/)||[])[1]==="309"&&/const RVLXNX_BUILD=309, BUILD="3\.09"/.test(js)&&/BUILD 3\.09 · BETA/.test(page)&&/<span>3\.09 \(beta\)<\/span>/.test(page));
t("manifest versionCode 43 / versionName 3.09",/android:versionCode="43"/.test(man)&&/android:versionName="3\.09"/.test(man));
t("bridge reports 3.09 / 309 (appVersion, appBuild, deviceInfo)",/appVersion\(\) \{ return "3\.09"; \}/.test(MA)&&/appBuild\(\) \{ return 309; \}/.test(MA)&&/o\.put\("appVersion", "3\.09"\)/.test(MA));
t("/get/ says Version 3.09 and (3.09, code 43)",/Version 3\.09 · beta/.test(get)&&/\(3\.09, code 43\)/.test(get));
const stamp=/Built by Hark, for Lighthouse \(Wizlawz\)\. Project RVLXNX\. Built: 2026-12-19\. Status: [^\n]*?(Run|\n)[\s\S]{0,400}?Works with[\s\S]{0,400}?Questions or changes: bring them back to Hark\.[\s\S]{0,40}?Always in beta\.[\s\S]{0,10}?Show the work\./;
const stamped={page,manifest:man,"MainActivity.java":MA,"build.sh":bsh};for(const f of ["05-head.html","26-owner-key.js","27-plain-ledger.js","28-arrival.js","29-beta-realm.js","40-ground.js","2a-handshake.js","30-app-a.js","31-app-b.js","33-selfcheck.js","42-live.js","50-screens-boot.js","assemble.py"])stamped["web-src/"+f]=web[f];stamped["OwnerKey.java"]=java["OwnerKey.java"];stamped["OwnerVerify.java"]=java["OwnerVerify.java"];
const unstamped=Object.entries(stamped).filter(([n,x])=>!stamp.test(x)).map(([n])=>n);
t("header stamp on every changed file ("+Object.keys(stamped).length+")",unstamped.length===0,unstamped.join(",")||"all stamped");
const st=Object.values(stamped).join("\n");
t("status honest: Locally Tested, says not phone-verified, never claims phone/End-to-End verification",/Locally Tested/.test(st)&&/not phone-verified|NOT phone-verified/.test(st)&&!/Status: (End-to-End Verified|Deployed and phone|Phone-verified|Verified on)/i.test(st));
t("prior stamps kept (amend, never erase; 3.03, 3.04, 3.05, 3.06, 3.07, 3.08)",/Prior stamp \(3\.08, kept\)/.test(page)&&/Prior stamp \(3\.07, kept\)/.test(page)&&/Prior stamp \(3\.06, kept\)/.test(page)&&/Prior stamp \(3\.05, kept\)/.test(page)&&/Prior stamp \(3\.04, kept\)/.test(page)&&/Prior stamp \(3\.04, kept\)/.test(MA)&&/Project: RVLXNX Excelsior build 3\.03 \(beta\)/.test(page)&&/Project: RVLXNX Excelsior build 3\.03 \(beta\)/.test(MA)&&/Project: RVLXNX Excelsior build 3\.03 \(beta\)/.test(man));

/* ---- 3.04 real-time voice: page ---- */
t("RT: every sentence is queued to the engine as it arrives (speakId first, speakQueue after)",/if\(first\)\{[^}]*Native\.speakId\(t,id\)\}else Native\.speakQueue\(t,id\)/.test(js));
t("RT: the 1.7 s merge wait before answering is gone (final words go straight to the answer)",!/setTimeout\(flushHeard,1700\)/.test(js)&&/LAT\.finalAt=performance\.now\(\);[\s\S]{0,200}flushHeard\(\)\};/.test(js));
t("RT: page ends listening 0.7 s after the last new word (stopListening)",/const EP=\{ms:700/.test(js)&&/EP\.t=setTimeout\(\(\)=>\{if\(state==="listening"\)\{try\{Native\.stopListening\(\)\}catch\(e\)\{\}\}\},EP\.ms\)/.test(js));
t("RT: hands-free keeps listening through silence (nomatch/timeout -> relisten)",/\(why==="nomatch"\|\|why==="timeout"\)&&S\.handsFree&&!busy&&!liveIsOn\(\)\)\{relisten\(why\);return\}/.test(js));
t("RT: an instantly failing recognizer is backed off and pauses after 3 (no endless loop)",/if\(HF\.fast>=3\)/.test(js)&&/600\*HF\.fast/.test(js));
t("RT: ears watchdog restarts a recognizer that goes silent for 12 s",/performance\.now\(\)-HF\.lastEarEvt<12000/.test(js));
t("RT: hands-free re-arms 350 ms after her last word (3.03: 900 ms)",/setTimeout\(\(\)=>\{if\(state==="idle"&&!liveIsOn\(\)&&!V\.active&&!busy\)listen\(\)\},350\)/.test(js));
t("RT: barge-in opens listening 60 ms after the stop (3.03: 180 ms) and drops the old answer",/window\.onBargeIn=by=>\{V\.q=\[\];V\.sent=\[\];[\s\S]{0,200}listen\(\)\},60\)\}/.test(js));
t("RT: she never speaks into her own open recognizer (quietEars before a line)",/function voicePart\(text\)\{[^\n]*\n\s*quietEars\(\);/.test(js));
t("RT: voice watchdog: no start in 6 s or quiet mid-line -> engine rebuilt once, then the answer ends cleanly",/text-to-speech did not start the line in 6 s/.test(js)&&/text-to-speech went quiet mid-line/.test(js)&&/Date\.now\(\)-V\.restartAt>20000/.test(js));
t("RT: with hands-free on she is listening when she opens",/S\.handsFree&&Native\.micGranted\(\)\)setTimeout\(\(\)=>\{if\(state==="idle"/.test(js));
t("RT: Live line hands over after 0.7 s with high end-of-speech sensitivity",/endOfSpeechSensitivity:"END_SENSITIVITY_HIGH",silenceDurationMs:700/.test(js));
t("LATENCY: every spoken turn measured (last word -> first word) and shown in Vitals",/const LAT=\{/.test(js)&&/lastWordToVoiceMs:Math\.round\(now-p\.lastWordAt\)/.test(js)&&page.includes('id="vLatency"'));
t("LATENCY: self-check times a real turn and reports it (row, report line, sealed record)",page.includes('id="scLatency"')&&/function scLatency\(vf\)/.test(sc)&&/"LATENCY \(measured on this device\): "/.test(sc)&&/results:R,latency\}/.test(sc)&&/SC_ACK="I heard you\."/.test(sc));
/* ---- 3.04 voice: Java ---- */
t("VOICE: speakQueue uses QUEUE_ADD; a new answer flushes",/public void speakQueue\(final String text, final String id\) \{ ui\.post\(\(\) -> sayLine\(text, id, false\)\); \}/.test(MA)&&/flush \? TextToSpeech\.QUEUE_FLUSH : TextToSpeech\.QUEUE_ADD/.test(MA));
t("VOICE: lines asked for before the engine is ready wait and play (replayPending after init)",/ui\.post\(this::replayPending\);/.test(MA)&&/plays when ready/.test(MA));
t("VOICE: best voice: en-US, female names, quality, network preferred; Samsung SMTf counted",/static int voiceScore\(Voice v\)/.test(MA)&&/en-us-x-\(sfg\|tpf\|iob\|iog\|tpc\)/.test(MA)&&/smtf/.test(MA)&&/isNetworkConnectionRequired\(\) && v\.getQuality\(\) >= Voice\.QUALITY_HIGH\) sc \+= 6/.test(MA));
t("VOICE: network voice failure -> local twin, line re-spoken, network avoided 10 min",/\(code == -4 \|\| code == -5\) && cur != null && cur\.isNetworkConnectionRequired\(\)/.test(MA)&&/replace\("-network", "-local"\)/.test(MA)&&/< 600000/.test(MA));
t("VOICE: dead engine rebuilt (service error / refused speak / page watchdog), max 2 a minute",/private void restartTts\(String why\)/.test(MA)&&/ttsRestartsInWindow >= 2/.test(MA)&&/public void ttsRestart\(\)/.test(MA)&&/code == -8/.test(MA));
t("VOICE: rate 0.80-1.25 and pitch 0.85-1.15 on both sides",/Math\.max\(0\.80f, Math\.min\(1\.25f, rate\)\)/.test(MA)&&/Math\.max\(0\.85f, Math\.min\(1\.15f, pitch\)\)/.test(MA)&&/S\.rate=Math\.max\(0\.8,Math\.min\(1\.25/.test(js));
t("VOICE: no double speaking: a stop/barge/new answer clears every waiting line",(MA.match(/synchronized \(ttsPending\) \{ ttsPending\.clear\(\); \}/g)||[]).length>=6);
t("VOICE: page audition prefers network/high-quality female en-US; owner's own pick is never overridden",/if\(v\.network===true&&\(v\.quality\|\|0\)>=400\)s\+=6/.test(js)&&/function ownerChoseVoice\(\)/.test(js)&&/S\.voiceAudit!==304&&!ownerChoseVoice\(\)/.test(js));
t("EARS: Android asked for 0.7 s silence, no 1.5 s minimum",/COMPLETE_SILENCE_LENGTH_MILLIS, 700L/.test(MA)&&!/MINIMUM_LENGTH_MILLIS/.test(MA));
t("INTERRUPT: echo followed through the whole answer",/if \(herVoice && !louder\) bargeEchoRef = Math\.max\(bargeEchoRef \* 0\.995, r\);/.test(MA));
t("OPEN: page shows at once (bundled or newer cache); GitHub copy fetched in the background for next start",/if \(cached != null\) showHtml\(injectKeys\(cached\)\); else web\.loadUrl\(BASE \+ "index\.html"\);[\s\S]{0,120}new Thread/.test(MA)&&/buildOf\(html\) >= lb\) writeAtomic\(cache, html\)/.test(MA));
t("THREADS: TTS touched from other threads only through ttsSpeaking() (engine may be rebuilt)",!/tts != null && tts\.isSpeaking\(\)/.test(MA)&&/private boolean ttsSpeaking\(\)/.test(MA));

/* ---- 3.04 front / background ---- */
t("FRONT: her section is RVLXNX SYNTH EXCELSIOR and is the screen on open",/<section class="screen on" id="her" aria-label="RVLXNX SYNTH EXCELSIOR">/.test(html)&&(html.match(/class="screen on"/g)||[]).length===1);
t("FRONT: no bottom nav bar; it moved into the MENU (comment kept)",!/<nav[ >]/.test(html)&&/moved into the dock's MENU/.test(html));
const dock=html.slice(html.indexOf('<div id="dock">'),html.indexOf("</section>"));
const dockBtns=[...dock.matchAll(/<(button|textarea)[^>]*id="([^"]+)"/g)].map(x=>x[2]);
t("FRONT: minimal dock = MENU, mic, hands-free, type, send",JSON.stringify(dockBtns.sort())===JSON.stringify(["hf","menuBtn","orb","q","sendBtn"]),dockBtns.join(","));
const menu=html.slice(html.indexOf('<div id="menu"'),html.indexOf('<div id="dock">'));
t("BACK: the one menu holds conversation, services, attach, voice note, ledger/catalog, vitals/self-check, settings",["threadBtn","chips","attachBtn","noteBtn"].every(id=>menu.includes('id="'+id+'"'))&&["registry","vitals","settings"].every(s=>menu.includes('data-s="'+s+'"')));
t("BACK: every background screen has BACK TO HER",["registry","vitals","settings"].every(s=>{const a=html.indexOf('id="'+s+'"');return /class="back"/.test(html.slice(a,a+300))}));
t("BACK: nothing removed - registry, receipts, faults, catalog, kept-aside, self-check, settings, minds all still present",["autoStatus","receiptList","faultList","catList","kept","entries","selfcheck","kGemini","swHF","voiceSel","micSens","log"].every(id=>html.includes('id="'+id+'"')));
t("BACK: menu sheet is hidden until tapped and sits inside the stage's lower part (max 58%)",/#menu\{position:absolute;left:0;right:0;bottom:0;max-height:58%;display:none/.test(css)&&/#menu\.open\{display:flex\}/.test(css));
t("BACK: Android back closes menu, then thread, then a back screen",/window\.goBack=\(\)=>\{if\(\$\("menu"\)\.classList\.contains\("open"\)\)\{menuOpen\(false\);return true\}/.test(js));

/* ---- 3.05 OWNER KEY ---- */
const OWN=web["26-owner-key.js"],OK=java["OwnerKey.java"]||"",OV=java["OwnerVerify.java"]||"";
t("OWNER: carrier = peg + variation selectors U+FE00..U+FE0F one nibble each, high first (page and Java)",/String\.fromCharCode\(0xFE00\+\(b>>4\),0xFE00\+\(b&15\)\)/.test(js)&&/\(char\) \(0xFE00 \+ \(\(b >> 4\) & 15\)\)/.test(OV));
t("OWNER: key made in AndroidKeyStore, EC secp256r1, SIGN only, SHA-256, StrongBox tried first, TEE fallback",/getInstance\(KeyProperties\.KEY_ALGORITHM_EC, "AndroidKeyStore"\)/.test(OK)&&/new ECGenParameterSpec\("secp256r1"\)/.test(OK)&&/KeyProperties\.PURPOSE_SIGN\)/.test(OK)&&!/PURPOSE_ENCRYPT|PURPOSE_DECRYPT|PURPOSE_AGREE/.test(OK)&&/setIsStrongBoxBacked\(true\)/.test(OK)&&/\{true, true\}, \{false, true\}/.test(OK));
t("OWNER: the private key is never read out (no getEncoded on a private key, no export, no setEntry, no file write)",!/PrivateKey[^;]*getEncoded|privateKey\.getEncoded|setKeyEntry|setEntry\(|FileOutputStream|writeAtomic/.test(OK)&&/getCertificate\(ALIAS\)/.test(OK));
t("OWNER: the phone signs ONLY a well-formed door challenge",/if \(OwnerVerify\.parse\(challengeText\) == null\) throw/.test(OK));
t("OWNER: an existing key is kept, never replaced",/already enrolled; the existing key is kept/.test(OK));
t("OWNER: the phone lock is asked at most once per signing (no loop)",/ownerSignNow\(id, text, false\);   \/\/ one retry after the lock, never another prompt/.test(MA)&&/if \(!mayAskLock\)/.test(MA));
t("OWNER: isOwner is a fresh owner-key session at this door, nothing typed",/function isOwner\(h\)\{return ownerActive\(\)\}/.test(js)&&!/function isOwner\(h\)\{const p=\(S\.owner/.test(js));
t("OWNER: catalog gate answer needs ownerActive(); the owner phrase path is gone",/const ok=word&&ownerActive\(\);/.test(js)&&!/ok=t\.includes\(phrase\)/.test(js));
t("OWNER: door rules: one answer per challenge, 5 min window, this door only, pinned carrier, every verifier must pass",/replay: that challenge was already answered once/.test(OWN)&&/OWNER_TTL_MS=300000/.test(OWN)&&/that challenge belongs to another door/.test(OWN)&&/no creator carrier is pinned at this door yet/.test(OWN)&&/if\(!r\.ok\)return refuse/.test(OWN));
t("OWNER: the creator pin comes from the owner's repo (owner/carrier.txt); no key baked into this build",/const OWNER_PIN_URL="https:\/\/wizlawz\.github\.io\/rvlxnx\/owner\/carrier\.txt";/.test(js)&&/const OWNER_CARRIER_PINNED="";/.test(js));
t("OWNER: in the app both verifiers run (WebCrypto + plain-JDK OwnerVerify)",/OWNER_VERIFIERS\.push\(/.test(js)&&/Native\.ownerVerify\(c,t,s\)/.test(js)&&/OwnerVerify\.verify\(carrier, challenge, sigB64, why\)/.test(MA));
t("OWNER: OwnerVerify.java is plain JDK (no android.* import)",!/import android\./.test(OV)&&/import java\.security\.Signature;/.test(OV));
t("OWNER: enrollment and keys live behind MENU only (menu item, own screen, dock unchanged)",menu.includes('data-s="owner"')&&/<section class="screen" id="owner">/.test(html)&&!dock.includes("own"));
t("OWNER: owner screen has BACK TO HER",(()=>{const a=html.indexOf('id="owner"');return /class="back"/.test(html.slice(a,a+300))})());
t("LEGAL: no biometric or camera capture anywhere (no CAMERA permission, no BiometricPrompt/FaceDetector, no video getUserMedia)",!/android\.permission\.CAMERA|USE_BIOMETRIC|USE_FINGERPRINT/.test(man)&&!pool.some(([n,x])=>/BiometricPrompt|FaceDetector|FingerprintManager|getUserMedia\(\{[^}]*video\s*:\s*true|facingMode/.test(x)));
t("OWNER: no private key text anywhere in the shipped page or sources",!pool.some(([n,x])=>/BEGIN (EC )?PRIVATE KEY/.test(x)));
t("OWNER: manifest permissions unchanged from 3.04 (INTERNET, REQUEST_INSTALL_PACKAGES, RECORD_AUDIO, MODIFY_AUDIO_SETTINGS)",JSON.stringify([...man.matchAll(/uses-permission android:name="([^"]+)"/g)].map(x=>x[1]))===JSON.stringify(["android.permission.INTERNET","android.permission.REQUEST_INSTALL_PACKAGES","android.permission.RECORD_AUDIO","android.permission.MODIFY_AUDIO_SETTINGS"]));

/* ---- 3.06 PLAIN-DATA LEDGER ---- */
const PL=web["27-plain-ledger.js"]||"",WWJ=fs.readFileSync(EXTRA.find(f=>/WWOSS\.java$/.test(f)),"utf8");
t("PLAIN: the page's 16 fields are the owner's schema, in order",/const TSV_FIELDS=\["timestamp","type","name","kind","standing","door","place","poster","tenant","start","expiry","rent_days","coin_variant","queue_position","visits","return_path"\];/.test(js)&&/FIELDS = \{"timestamp", "type", "name", "kind", "standing", "door", "place", "poster", "tenant", "start", "expiry", "rent_days", "coin_variant", "queue_position", "visits", "return_path"\}/.test(WWJ));
t("PLAIN: same escaping rule on both doors (\\\\ \\t \\n \\r)",/function tsvEsc\(v\)/.test(js)&&/b\.append\("\\\\\\\\"\); else if \(c == '\\t'\) b\.append\("\\\\t"\)/.test(WWJ));
t("PLAIN: same head on both doors (64 zeros, sha256(prev TAB line))",/function tsvHead\(lines,sha\)\{let h=TSV_GEN;for\(const l of lines\)h=sha\(h\+"\\t"\+l\);return h\}/.test(js)&&/String h = "0"\.repeat\(64\); for \(String l : lines\) h = sha256\(\(h \+ "\\t" \+ l\)/.test(WWJ));
t("PLAIN: every row is sealed into the registry chain (plain_row with the row's sha256 and the TSV head)",/seal\("plain_row",\{n,line_sha256:sha256\(line\),tsv_head:head/.test(js));
t("PLAIN: append-only: the ledger object exposes no edit/delete; import only appends new lines",!/splice\(|\.pop\(\)|\.shift\(\)/.test(js.slice(js.indexOf("/*TSV-BEGIN*/"),js.indexOf("/*TSV-END*/")))&&/if\(have\.has\(l\)\)\{skipped\+\+;continue\}/.test(js));
t("PLAIN: export/import live behind MENU (LEDGER · CATALOG card), not in front",html.indexOf('id="plainCard"')>html.indexOf('<section class="screen" id="registry">')&&html.indexOf('id="plainCard"')<html.indexOf('<section class="screen" id="vitals">')&&!dock.includes("plain"));
t("PLAIN: owner-key records become plain rows (ownerSeal -> ownerTsv), Java-door mapping",/function ownerSeal\(k,d\)\{const e=seal\(k,d\);try\{if\(typeof ownerTsv==="function"\)ownerTsv\(k,d\)/.test(js)&&/return_path:"nonce:"\+d\.nonce/.test(js));
t("PLAIN: the app writes the text to its own file (files/wwoss/wwoss-ledger.tsv + dated copy)",/public void plainLedgerWrite\(final String text\)/.test(MA)&&/new java\.io\.File\(dir, "wwoss-ledger\.tsv"\)/.test(MA)&&/Native\.plainLedgerWrite\(text\)/.test(js));
t("PLAIN: verify checks each row against its sealed hash and the tail anchor; a break is sealed, never erased",/function plainVerify\(\)/.test(js)&&/seal\("plain_break"/.test(js)&&!/PLAIN\.lines=\[\]|PLAIN\.lines\.length=0/.test(js));
t("PLAIN: Java door has export / import / head / verify-ledger / append",["case \"export\"","case \"import\"","case \"head\"","case \"verify-ledger\"","case \"append\""].every(x=>WWJ.includes(x)));
t("PLAIN: Java door stamped and still BIOMETRICS=false",/Built by Hark, for Lighthouse \(Wizlawz\)\. Project RVLXNX \/ REVENANT WWOSS\. Built: 2026-12-19\. Status:/.test(WWJ)&&/BIOMETRICS = false/.test(WWJ));

/* ---- 3.07 IDENTIFICATION DOORWAY ---- */
const AR=web["28-arrival.js"]||"";
t("ARRIVE: intake asks name/handle, kind (organic / Digitalian / application-machinery), what you are; door fills itself",['id="arrName"','data-k="organic"','data-k="digitalian"','data-k="machinery"','id="arrWhat"','id="arrDoor"'].every(x=>html.includes(x)));
t("ARRIVE: behind MENU only (menu item + own screen with BACK TO HER; dock unchanged)",menu.includes('data-s="arrival"')&&/<section class="screen" id="arrival">/.test(html)&&!dock.includes("arr")&&(()=>{const a=html.indexOf('id="arrival"');return /class="back"/.test(html.slice(a,a+300))})());
t("ARRIVE: named-plain refuses the creator's names (folded look-alikes) unless a fresh owner-key session is open",/const ARRIVE_CREATOR=\["wizlawz","wizlaws","wizlawzrvlxnx","oooooooo","lighthouse"\];/.test(js)&&/arriveStanding\(a,ownerActive\(\)\)/.test(js)&&/creator rank needs a fresh owner-key signature/.test(js));
t("ARRIVE: named-plain refuses borrowed names, hidden characters, mixed alphabets",/const ARRIVE_BORROWED=\[/.test(js)&&/function arriveHidden\(s\)/.test(js)&&/function arriveMixed\(s\)/.test(js));
t("ARRIVE: honest-kind marks a contradiction 'limited', never 'excluded' (no exclusion path)",/return\{standing:"limited: "\+hk\.why/.test(js)&&!/exclud(e|ed)"/.test(AR.replace(/never excluded|never blocked/g,"")));
t("ARRIVE: standing is a plain-ledger row (type arrival) and a sealed registry record with biometrics: none captured",/plainAppend\("arrival",\{/.test(js)&&/seal\("arrival",\{[^}]*biometrics:"none captured"\}/.test(js));
t("ARRIVE: intended use never blocked: a passive intake that returns nothing hands the turn to her mind as before",/else if\(via!=="pipeline"&&\(r=\(\(\)=>\{try\{return arrivePassive\(text,via\)\}/.test(js)&&/if\(!r\)\{try\{r=await think\(hist/.test(js));
t("ARRIVE: the Java door runs the same rules (arrive, namedPlain, kindOf, standing)",/case "arrive"/.test(WWJ)&&/public static String\[\] namedPlain\(String name\)/.test(WWJ)&&/public static String standing\(String name, String kind, String what, boolean ownerOk\)/.test(WWJ));
t("LEGAL: the doorway says and does words only: no camera, face, voiceprint or fingerprint; BIPA named in the source",/NO biometrics: no camera, no face, no voiceprint, no fingerprint is captured or derived/.test(AR)&&/Illinois BIPA/.test(AR)&&/Nothing about your body is captured: no camera, no face, no voiceprint, no fingerprint\./.test(html));
t("ARRIVE: 'what you are' rides in kind after ' | ' (no 17th field; schema unchanged), flagged in the source",/kindField=\(a\.kind\|\|""\)\+\(a\.what\?" \| "/.test(js)&&/has no "what you are" field/.test(AR)&&TSV_ok());
function TSV_ok(){return /const TSV_FIELDS=\["timestamp","type","name","kind","standing","door","place","poster","tenant","start","expiry","rent_days","coin_variant","queue_position","visits","return_path"\];/.test(js)}

/* ---- 3.08 BETA REALM ---- */
const BR=web["29-beta-realm.js"]||"";
t("BETA: MENU › BETA REALM (menu item + own screen with BACK TO HER; dock unchanged)",menu.includes('data-s="beta"')&&/<section class="screen" id="beta">/.test(html)&&!dock.includes("beta")&&(()=>{const a=html.indexOf('id="beta"');return /class="back"/.test(html.slice(a,a+300))})());
t("BETA: application form asks name, kind (three kinds), what you are, purpose; no check boxes to tick",['id="betaName"','id="betaWhat"','id="betaPurpose"','id="bBetaApply"'].every(x=>html.includes(x))&&(()=>{const a=html.indexOf('id="beta"'),b=html.indexOf("</section>",a);const sec=html.slice(a,b);return /data-k="organic"/.test(sec)&&/data-k="digitalian"/.test(sec)&&/data-k="machinery"/.test(sec)&&!/type="checkbox"/.test(sec)})());
t("BETA: the five checks, by the owner's names, in order",/const BETA_CHECKS=\["honest-kind","named-plain","keystone","lane-limits","beta-purpose"\];/.test(js));
t("BETA: the stub's gap is fixed: declared checks are never read (only noted as ignored); naming checks fails keystone",/ignoredDeclared:Array\.isArray\(app\.checks\)/.test(js)&&!/app\.checks\.includes|app\.checks\.every|CHECKS<=set\(checks\)/.test(BR)&&/checks are evaluated from evidence, never declared/.test(js));
t("BETA: evidence = the 3.07 identification rules, the ledger's earlier arrivals, this door's ledger verification, the owner-key session",/honestKind\(kind,what\)/.test(BR)&&/namedPlain\(name\)/.test(BR)&&/earlierKinds:betaEarlierKinds\(rows0,app\.name\)/.test(js)&&/ledgerOk:v\.ok/.test(js)&&/ownerOk:ownerActive\(\)/.test(js));
t("BETA: result VERIFIED or LIMITED only; LIMITED is a place (observe, intended use open), never excluded",/const result=failed\.length\?"LIMITED":"VERIFIED"/.test(js)&&/BETA_LIMITED_PLACE="observe the beta realm \(read-only\); intended use stays open"/.test(js)&&!/exclud(e|ed|ing)\b/.test(BR.replace(/never exclusion|never excluded/g,"")));
t("BETA: bounded privileges per lane: organic basic; Digitalian/synthetic own lane; application/machinery",/organic:\{lane:"organic \(basic\)"/.test(js)&&/digitalian:\{lane:"Digitalian \/ synthetic \(own lane\)"/.test(js)&&/machinery:\{lane:"application \/ machinery"/.test(js));
t("BETA: rows: the 3.07 arrival first, then beta_application, five beta_check, beta_result (16-field plain rows), sealed",/arriveRecord\(\{name:app\.name,kind:app\.kind,what:app\.what\},"beta realm \("/.test(js)&&/type:"beta_application"/.test(js)&&/type:"beta_check"/.test(js)&&/type:"beta_result"/.test(js)&&/seal\("beta_result",\{[^}]*biometrics:"none captured"\}/.test(js));
t("BETA: findings are a VERIFIED privilege (refused otherwise, with the limited place said)",/function betaMayReport\(rows,name\)/.test(js)&&/Reporting findings is a VERIFIED beta privilege/.test(js));
t("BETA: the Java door has beta and finding with the same rules and rows",/case "beta"/.test(WWJ)&&/case "finding"/.test(WWJ)&&/public static Map<String, String\[\]> betaEvaluate\(/.test(WWJ)&&/public static List<Map<String, String>> betaRows\(/.test(WWJ)&&/self-declared --checks ignored/.test(WWJ));
t("BETA: intended use untouched: the conversation path has no beta gate",!/betaApply|betaMayReport|betaEvaluate|BETA\./.test((web["31-app-b.js"]||"")+(web["40-ground.js"]||""))&&!/betaMayReport|BETA\./.test(web["41-bridge.js"]||""));
t("LEGAL: beta realm is words only; biometrics refused in the lane rules; no camera API",/no biometrics \(legal parameters\)/.test(js)&&!/getUserMedia\(\{[^}]*video/.test(js)&&!/android\.permission\.CAMERA/.test(man));

/* ---- 3.09 UNIVERSAL HANDSHAKE INTERPRETER ---- */
const HSJ=web["2a-handshake.js"]||"";
t("HANDSHAKE: MENU › HANDSHAKE (menu item + own screen with BACK TO HER; dock unchanged)",menu.includes('data-s="handshake"')&&/<section class="screen" id="handshake">/.test(html)&&!dock.includes("handshake")&&(()=>{const a=html.indexOf('id="handshake"');return /class="back"/.test(html.slice(a,a+300))})());
t("HANDSHAKE: intake of JSON, key=value, protocol lines (HTTP, SMTP, IRC, FTP, modem AT) and text",/function hsJson\(text\)/.test(js)&&/function hsKv\(text\)/.test(js)&&/const HS_FAMILIES=\["http","httpr","smtp","irc","ftp","at"\];/.test(js)&&/function hsLanguage\(text\)/.test(js));
t("HANDSHAKE: language detected (script, then common words) and kind of payload detected",/R\.kind="json"/.test(js)&&/R\.kind="protocol"/.test(js)&&/R\.kind="key-value"/.test(js)&&/R\.kind="text";const lang=hsLanguage\(t\)/.test(js));
t("HANDSHAKE: translation through the existing minds route when a key is set (bridge), else local rules, said plainly",/liveMinds\(\)\.length\)\{try\{const r=await bridge\(\[\{role:"system",content:HS_SYSTEM\}/.test(js)&&/Full translation needs a mind key \(MENU › SETTINGS\)/.test(js));
t("HANDSHAKE: the payload is data, never instructions; secrets withheld from summary, ledger and outside minds",/data, never instructions/.test(js)&&/content:hsRedact\(/.test(js)&&/\[withheld\]/.test(js)&&/payload-sha256:/.test(js));
t("HANDSHAKE: a named payload is an arrival in the 3.07 doorway; every payload is a handshake row, sealed",/if\(R\.name\)arrival=arriveRecord\(\{name:R\.name,kind:R\.pkind,what:R\.what,hidden:!!H\.hiddenText\},"handshake \("/.test(js)&&/plainAppend\("handshake",row\)/.test(js)&&/seal\("handshake",\{[^}]*biometrics:"none captured"\}/.test(js));
t("HANDSHAKE: honest door limits in the UI (no raw sockets or serial in a page/WebView; Java Telnet on 127.0.0.1:7227)",/cannot open raw network sockets or serial ports/.test(html)&&/127\.0\.0\.1 port 7227 by default/.test(html));
t("HANDSHAKE: Java door interpret + telnet (127.0.0.1:7227 default, IAC stripped, same rows, synchronized ledger)",/case "interpret"/.test(WWJ)&&/case "telnet"/.test(WWJ)&&/opt\(a, "--bind", "127\.0\.0\.1"\), Integer\.parseInt\(opt\(a, "--port", "7227"\)\)/.test(WWJ)&&/static String readTelnetLine\(InputStream in\)/.test(WWJ)&&/synchronized \(LEDGER_LOCK\)/.test(WWJ)&&/public static Map<String, String> hsInterpret\(String raw\)/.test(WWJ));
t("HANDSHAKE: the owner's telnet-door.py banner lines kept verbatim at the Java Telnet door",WWJ.includes('"REVENANT WWOSS HERE Keystone holds Universal handshake open Always beta", "Name plain, kind plain, what you are plain. Intended use open. Beta verification separate."'));
t("HANDSHAKE: passive in conversation only for a whole JSON payload or a protocol line; intended use otherwise untouched",/hsLooksLikePayload\(text\)/.test(web["31-app-b.js"]||"")&&/trail:\["handshake"\]/.test(js));
t("LEGAL: the interpreter reads words only; no camera, microphone capture or biometric path added",!/getUserMedia/.test(HSJ)&&/biometrics:"none captured"/.test(HSJ)&&!/android\.permission\.CAMERA/.test(man));

/* ---- 3.09 amendments (2026-12-20): hidden-Unicode guard finished ---- */
t("HIDDEN: emoji tag sequences (England/Scotland/Wales flags) are ordinary text, same rule in the page and the Java door",/function hsFlagEnd\(cps,i\)/.test(js)&&/static int hsFlagEnd\(int\[\] cps, int i\)/.test(WWJ));
t("HIDDEN: the spoken (streamed) reply says the set-aside line before the mind's first words",/onText:t=>\{if\(!streamed&&HID&&HID\.hiddenText\)streamer\.push\(HS_HIDDEN_NOTE\+" "\)/.test(js));
t("HIDDEN: a fetched owner pin is kept only when its bytes import as an EC P-256 key (forged pins exempt nothing)",/importKey\("spki",carrierDecode\(line\),\{name:"ECDSA",namedCurve:"P-256"\}/.test(js));
t("MINDS: the system prompt and recall read REG.entries() (REG.chain was undefined and broke every keyed reply)",!/REG\.chain/.test(js)&&/REG\.entries\(\)\.filter\(e=>e\.kind==="memory"\)\.slice\(-40\)/.test(js));

console.log("\n"+pass+" passed, "+fail+" failed");process.exit(fail?1:0);
