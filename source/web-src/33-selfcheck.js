/* =========================================================
   SELF-CHECK (3.03) — Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.03 (beta).
   Built: 2026-12-19. Status: Locally Tested (headless web path in Hark's sandbox); the phone run is its own proof.
   Always in beta. Show the work.
   3.04 stamp: Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (sandbox;
   not phone-verified). Run: Vitals › RUN SELF-CHECK. Works with: RVLXNX app 3.03-3.04 (3.00-3.02 report what they can).
   Questions or changes: bring them back to Hark. Always in beta. Show the work.
   3.04: the check also reports MEASURED voice latency on this device: how fast her voice starts on a line, how fast she
   is listening again after a stop, and (from real spoken turns this session) your last word -> her first word.
   The four core paths prove themselves on this device in about 20-30 s, with no instructions to the owner:
     EARS (recognizer hears and transcribes) · VOICE (she speaks aloud and her mouth moves)
     INTERRUPT (the mic listens while she speaks; the stop path stops her and she listens)
     ASSISTANT SEAT (Android's assistant role, and an assist session opened through Android).
   Each gets PASS / FAIL / NOT AVAILABLE with the exact reason. The result is sealed in the registry as self_check
   (device, Android version, build, time) and offered as one "Copy report". Nothing goes into the conversation.
   ========================================================= */
window.SC={active:false,last:null};
const SC_LINE1="Self-check. Can you hear me?";
const SC_LINE2="Now I'm testing the interrupt, so I'll stop partway through this sentence and listen.";
const SC_BUDGET=30000;
const SC_ACK="I heard you.";   /* 3.04: her answer to what the check heard - the measured turn (your last word -> her first word) */
function scNow(){return performance.now()}
function scWait(ms){return new Promise(r=>setTimeout(r,Math.max(0,ms)))}
function scLeft(){return SC.t0+SC_BUDGET-scNow()}
function scUntil(pred,ms){ms=Math.max(0,Math.min(ms,scLeft()));return new Promise(res=>{const t0=Date.now();const tick=()=>{let v=false;try{v=pred()}catch(e){}if(v)return res(true);if(Date.now()-t0>=ms)return res(false);setTimeout(tick,50)};tick()})}
function scHas(fn){return NATIVE&&typeof Native[fn]==="function"}
function scJSON(fn){try{if(scHas(fn))return JSON.parse(Native[fn]())}catch(e){}return null}
function scMs(a,b){return Math.max(0,Math.round(b-a))}
function scWhen(ms){if(!ms)return "never";try{return new Date(ms).toLocaleString()}catch(e){return String(ms)}}
SC.fault=f=>{SC.faults.push(f);if(f.stage==="ears")SC.earsErr=SC.earsErr||f.why;if(f.stage==="voice")SC.voiceErr=SC.voiceErr||f.why};
SC.mark=(k,v)=>{SC.ev.push({k,v:v===undefined?null:v,t:Math.round(scNow()-SC.t0)})};
SC.gotHeard=(t,how)=>{if(!SC.heard)SC.heard={text:String(t||"").trim(),how,at:scNow()};SC.mark("heard",t);
  if(NATIVE){try{Native.cancelListening()}catch(e){}}else{try{browserRec&&browserRec.abort()}catch(e){}}};

/* listen in on the same events the app already uses; during the check the reply never goes to the conversation */
function scWrap(name,before,swallow){const orig=window[name];window[name]=function(){const a=[].slice.call(arguments);
  if(SC.active){try{before&&before.apply(null,a)}catch(e){}if(swallow&&swallow.apply(null,a))return}
  return orig&&orig.apply(this,a)}}
scWrap("onPartial",t=>{if(SC.phase==="ears"&&t&&String(t).trim())SC.lastPartialAt=scNow()});
scWrap("onSpeakStart",id=>{SC.mark("speakStart",id);SC.speakStarts++;if(SC.phase==="ack"&&!SC.ackStart)SC.ackStart=scNow();if(!SC.spokeAt)SC.spokeAt=scNow();if(SC.phase==="interrupt"&&!SC.line2At)SC.line2At=scNow()});
scWrap("onSpeakEnd",id=>{SC.mark("speakEnd",id);SC.speakEnds++;SC.lastSpeakEnd=scNow()});
scWrap("onWordRange",()=>{SC.words++});
scWrap("onBargeIn",by=>{if(!SC.barge)SC.barge={by:by||"voice",at:scNow(),phase:SC.phase,readyAt:0};SC.mark("bargeIn",by)});
scWrap("onListenState",s=>{SC.mark("listen",s);if(s==="ready"){SC.readyCount++;if(!SC.readyAt)SC.readyAt=scNow();if(SC.barge&&!SC.barge.readyAt)SC.barge.readyAt=scNow()}});
scWrap("onHeard",t=>{if(t&&String(t).trim())SC.gotHeard(t,"recognizer")},()=>true);
scWrap("onRoomNoise",(t,c,db)=>{if(t&&String(t).trim())SC.gotHeard(t,"recognizer (the room filter would have set it aside: confidence "+c+", level "+db+" dB)");else SC.mark("room",c)},()=>true);
scWrap("onListenError",why=>{SC.mark("listenErr",why);if(why==="busy"&&!SC.busyRetried){SC.busyRetried=true;setTimeout(()=>{if(SC.active&&!SC.heard)listen()},600);return}SC.earsErr=SC.earsErr||why},()=>true);
scWrap("onLevel",l=>{if(SC.peak===null||l>SC.peak)SC.peak=l});
window.onSCMic=(ok,cancelled,askable)=>{SC.mic={ok:!!ok,cancelled:!!cancelled,askable:!!askable}};
window.onAssistProbe=()=>{if(SC.active&&!SC.probeAt)SC.probeAt=scNow();SC.mark&&SC.mark("assistProbe")};

function scDevice(){const d=scJSON("deviceInfo");
  if(d)return {kind:"app",model:(d.manufacturer||"")+" "+(d.model||""),android:"Android "+d.android+" (SDK "+d.sdk+")",app:"app "+d.appVersion+" (code "+d.versionCode+")",webview:d.webview||"",patch:d.patch||""};
  if(NATIVE){let v="";try{v=Native.appVersion()}catch(e){}return {kind:"app",model:"(this app build can't report the model)",android:(navigator.userAgent.match(/Android [\d.]+/)||["Android ?"])[0],app:"app "+(v||"older than 3.03")}}
  const ua=navigator.userAgent;return {kind:"web",model:"web page · "+((ua.match(/\(([^)]+)\)/)||["",""])[1]),android:(ua.match(/Android [\d.]+/)||["not Android"])[0],app:"web page",browser:(ua.match(/(HeadlessChrome|Chrome|Firefox|Safari)\/[\d.]+/)||[""])[0]}}

async function scMic(){
  if(!NATIVE){return {ok:true,why:"browser asks when it listens"}}
  if(Native.micGranted())return {ok:true,why:"already granted"};
  if(!scHas("requestMic"))return {ok:false,why:"microphone permission not granted (this app build can't ask from the self-check)"};
  SC.mic=null;const w0=scNow();Native.requestMic();
  const answered=await new Promise(res=>{const t=Date.now();const tick=()=>{if(SC.mic)return res(true);if(Date.now()-t>20000)return res(false);setTimeout(tick,100)};tick()});
  SC.micWait=scMs(w0,scNow());
  if(!answered)return {ok:false,why:"microphone permission prompt not answered within 20 s"};
  if(SC.mic.ok)return {ok:true,why:"granted just now"};
  return {ok:false,why:"microphone permission denied"+(SC.mic.askable?"":" (Android will not ask again; it is off under App info › Permissions)")}}

function scMouthSampler(){return setInterval(()=>{if(state==="speaking"){SC.speakingFrames++;if(RIG.ok&&RIG.shown){SC.rigFrames++;if(RIG.open>SC.mouthMax)SC.mouthMax=RIG.open}}},40)}

async function scStopEverything(){try{if(liveIsOn())liveEnd()}catch(e){}try{stopSpeaking()}catch(e){}
  if(state==="listening"){try{if(NATIVE)Native.cancelListening();else if(browserRec)browserRec.abort()}catch(e){}}setState("idle");await scWait(150)}

async function runSelfCheck(){
  if(SC.active)return;
  Object.assign(SC,{active:true,t0:scNow(),ev:[],faults:[],phase:"setup",spokeAt:0,speakStarts:0,speakEnds:0,lastSpeakEnd:0,words:0,barge:null,
    readyAt:0,readyCount:0,heard:null,lastPartialAt:0,ackStart:0,ackTurn:null,earsErr:null,voiceErr:null,peak:null,mouthMax:0,speakingFrames:0,rigFrames:0,line2At:0,probeAt:0,busyRetried:false,micWait:0});
  const R={ears:null,voice:null,interrupt:null,assistant:null};const started=new Date();
  const keep={handsFree:S.handsFree,speak:S.speak,bargeIn:S.bargeIn};S.handsFree=false;S.speak=true;S.bargeIn=true;
  scRender(R,"running");let sampler=null;
  try{
    await scStopEverything();
    const dev=scDevice();
    /* A. assistant seat: read the role first (no side effects) */
    const as0=scJSON("assistantState");
    /* B. microphone permission (Android's own prompt if needed; the wait is not counted in the 30 s) */
    const mic=await scMic();SC.t0+=SC.micWait;SC.mark("mic",mic.why);
    /* C. VOICE: a short line, with the barge-in monitor listening the whole time */
    SC.phase="voice";if(scHas("resetBargeStats"))Native.resetBargeStats();
    sampler=scMouthSampler();const v0=scNow();
    say(SC_LINE1);
    await scUntil(()=>SC.spokeAt||SC.voiceErr,6000);
    const b1=scJSON("bargeStats");                                   /* sampled while she speaks */
    await scUntil(()=>SC.barge||(SC.speakEnds>0&&!V.active)||(SC.voiceErr&&!V.active),SC.spokeAt?8000:2500);
    const b1end=scJSON("bargeStats")||b1;
    const voiceFacts={spoke:!!SC.spokeAt,startMs:SC.spokeAt?scMs(v0,SC.spokeAt):null,words:SC.words,mouthMax:+SC.mouthMax.toFixed(2),rigFrames:SC.rigFrames,
      rig:RIG.ok?"procedural (WebGL)":RIG.mode,vs:scJSON("voiceState"),err:SC.voiceErr};
    /* D. EARS: listen for any reply (or keep the listening that a real interrupt already started) */
    SC.phase="ears";
    if(mic.ok){if(!SC.barge){await scWait(250);listen()}
      await scUntil(()=>SC.heard||(SC.earsErr&&SC.earsErr!=="busy"),7000)}
    const earsFacts={ready:!!SC.readyAt,es:scJSON("earsState"),peak:SC.peak,err:SC.earsErr};
    if(state==="listening"&&!SC.heard){try{if(NATIVE)Native.cancelListening();else if(browserRec)browserRec.abort()}catch(e){}}
    setState("idle");
    /* D2 (3.04). LATENCY: she answers what she heard; the time from your last word to her first word is measured */
    if(SC.heard&&scLeft()>9000){SC.phase="ack";const lw=SC.lastPartialAt||SC.heard.at;say(SC_ACK);await scUntil(()=>SC.ackStart,4000);
      if(SC.ackStart)SC.ackTurn={lastWordToVoiceMs:scMs(lw,SC.ackStart),finalToVoiceMs:scMs(SC.heard.at,SC.ackStart),lastWordFrom:SC.lastPartialAt?"last partial words":"final words"};
      await scUntil(()=>!V.active,4000);voiceStop(true)}
    await scWait(200);
    /* E. INTERRUPT: if a real voice already stopped her in C, that is the proof; else trip the same stop path mid-line */
    SC.phase="interrupt";let b2=null,b2end=null;
    if(NATIVE&&mic.ok&&SC.spokeAt&&scHas("selfCheckFireBarge")){
      if(!SC.barge){Native.resetBargeStats();SC.readyAt=0;
        say(SC_LINE2);
        await scUntil(()=>SC.line2At,5000);
        if(SC.line2At){await scUntil(()=>{const b=scJSON("bargeStats");return b&&b.framesWhileSpeaking>=8},1600);
          b2=scJSON("bargeStats");
          if(!SC.barge)Native.selfCheckFireBarge()}}
      await scUntil(()=>SC.barge,1500);
      await scUntil(()=>SC.barge&&SC.barge.readyAt,3000);
      b2end=scJSON("bargeStats");
      /* a second chance for EARS, inside the budget, if nothing was heard yet */
      if(!SC.heard&&SC.barge&&SC.barge.readyAt&&scLeft()>6000){SC.earsErr=null;await scUntil(()=>SC.heard||(SC.earsErr&&SC.earsErr!=="busy"),5000);
        if(SC.heard)earsFacts.secondWindow=true;else if(SC.earsErr)earsFacts.err2=SC.earsErr}
      if(state==="listening"){try{Native.cancelListening()}catch(e){}}setState("idle")}
    /* F. ASSISTANT SEAT: if the role is held, ask Android to open her assist session (the assist gesture's road) */
    SC.phase="assistant";let probe=null;
    if(as0&&as0.roleHeld&&scHas("assistProbe")){const t=Date.now();SC.probeAt=0;const r=Native.assistProbe();probe={asked:r,at:t};
      if(r==="ok"){await scUntil(()=>{const a=scJSON("assistantState");return SC.probeAt||(a&&a.probeLandedAt>=t)},Math.max(4000,Math.min(6000,scLeft()+3000)));
        const a=scJSON("assistantState");probe.landed=!!(SC.probeAt||(a&&a.probeLandedAt>=t));probe.sessionOpened=!!(a&&a.probeSessionAt>=t);
        probe.ms=a&&a.probeLandedAt>=t?a.probeLandedAt-t:(SC.probeAt?null:null);probe.where=a&&a.probeLandedWhere;probe.how=a&&a.sessionLaunchHow;probe.after=a}}
    /* verdicts */
    R.voice=scVoiceVerdict(voiceFacts);
    R.ears=scEarsVerdict(mic,earsFacts);
    R.interrupt=scInterruptVerdict(mic,voiceFacts,b1,b1end,b2,b2end);
    R.assistant=scAssistantVerdict(as0,probe);
    const latency=scLatency(voiceFacts);
    const took=((scNow()-SC.t0)/1000).toFixed(1);
    const rec={device:dev,android:dev.android,build:BUILD+" (page "+RVLXNX_BUILD+")",app:dev.app,time:started.toISOString(),time_local:started.toString(),took_s:+took,
      mic_prompt_wait_s:SC.micWait?+(SC.micWait/1000).toFixed(1):0,results:R,latency};
    const e=seal("self_check",rec);
    SC.last={rec,entry:e,report:scReport(rec,e)};
    logReceipt(stampLine("Revelexnex"),"self-check sealed #"+e.seq+" · "+e.hash.slice(0,16)+" · "+["ears","voice","interrupt","assistant"].map(k=>k+" "+R[k].status).join(" · "));
    scRender(R,"done");
  }catch(err){
    stageFail("self-check","stopped: "+String(err&&err.message||err).slice(0,160));
    scRender(R,"error:"+String(err&&err.message||err).slice(0,120));
  }finally{
    clearInterval(sampler);SC.active=false;Object.assign(S,keep);try{voiceStop(true)}catch(e){}if(state!=="idle")setState("idle");try{bargeArm(false)}catch(e){}
  }
}

function scV(status,reason,detail){return {status,reason,detail:detail||""}}

/* 3.04: measured numbers only, no verdict. Each says where it came from; a number that could not be taken says so. */
function scLatency(vf){const s=(typeof LAT!=="undefined")?LAT.summary():null;
  let app=0;try{app=NATIVE&&typeof Native.appBuild==="function"?Native.appBuild():0}catch(e){}
  const out={voiceStartMs:vf&&vf.spoke?vf.startMs:null,
    stopToListeningMs:SC.barge&&SC.barge.readyAt?scMs(SC.barge.at,SC.barge.readyAt):null,
    checkTurn:SC.ackTurn,
    turns:s?{n:s.n,lastWordToVoiceMedianMs:s.medianMs,bestMs:s.bestMs,worstMs:s.worstMs,lastMs:s.last.lastWordToVoiceMs,lastFinalToVoiceMs:s.last.finalToVoiceMs}:null,
    settings:{pageEndsListeningAfterMs:typeof EP!=="undefined"?EP.ms:null,androidSilenceAskedMs:app>=304?700:(NATIVE?2500:null),sentenceQueue:typeof nativeQueue==="function"&&nativeQueue()?"engine queue (app 3.04)":"one line at a time"}};
  const p=[];p.push("her voice starts "+(out.voiceStartMs!=null?out.voiceStartMs+" ms after a line":"— (no voice)"));
  if(out.stopToListeningMs!=null)p.push("stop → listening "+out.stopToListeningMs+" ms");
  p.push(out.checkTurn?"in this check: your last word → her first word "+out.checkTurn.lastWordToVoiceMs+" ms (final words → her first word "+out.checkTurn.finalToVoiceMs+" ms)":"in this check: no reply was heard, so no turn was timed");
  p.push(out.turns?"in conversation this session: median "+out.turns.lastWordToVoiceMedianMs+" ms over "+out.turns.n+" spoken turn"+(out.turns.n>1?"s":"")+" (best "+out.turns.bestMs+", worst "+out.turns.worstMs+")":"in conversation this session: no spoken turn yet");
  out.text=p.join(" · ");out.head=out.checkTurn?(out.checkTurn.lastWordToVoiceMs/1000).toFixed(2)+" s":out.turns?(out.turns.lastWordToVoiceMedianMs/1000).toFixed(2)+" s":out.voiceStartMs!=null?"voice "+out.voiceStartMs+" ms":"—";
  return out}

function scVoiceVerdict(f){const vs=f.vs||{};
  if(!NATIVE){
    if(!f.spoke)return scV("NOT AVAILABLE","this browser has no working voice output ("+(f.err||"no voice started in 6 s")+")");
  }else if(!f.spoke){
    let why=f.err||"no voice started within 6 s";
    if(vs.engines&&vs.engines.length===0)why="no text-to-speech engine is installed on this phone";
    else if(vs.initStatus&&vs.initStatus!=="ready")why="text-to-speech engine "+vs.initStatus+(vs.lastError?" · "+vs.lastError:"");
    else if(vs.languageResult&&/missing|not supported/.test(vs.languageResult))why="text-to-speech has no usable voice: "+vs.languageResult+(vs.engine?" (engine "+vs.engine+")":"");
    return scV("FAIL",why,"engine "+(vs.engine||"?")+" · voices "+(vs.voices==null?"?":vs.voices))}
  const vol=vs.mediaVolume!=null?" · media volume "+vs.mediaVolume+"/"+vs.mediaVolumeMax:"";
  const said="spoke \u201C"+SC_LINE1+"\u201D (started in "+f.startMs+" ms"+(vs.engine?", engine "+vs.engine:"")+(vs.voice?", voice "+vs.voice:"")+vol+")";
  if(NATIVE&&vs.mediaVolume===0)return scV("FAIL","she spoke, but media volume is 0, so nothing was audible",said);
  if(!RIG.ok||!f.rigFrames)return scV("FAIL","she spoke aloud, but her face rig was not running ("+f.rig+(RIG.detail?": "+RIG.detail:"")+"), so the mouth could not move",said);
  if(f.mouthMax<0.12)return scV("FAIL","she spoke aloud, but her mouth stayed nearly closed (peak opening "+f.mouthMax+")",said);
  return scV("PASS",said+"; mouth opened to "+f.mouthMax+" over "+f.rigFrames+" frames; "+(f.words?f.words+" word timings from the engine":"mouth driven by the text timeline (the engine sent no word timing)"))}

function scEarsVerdict(mic,f){const es=f.es||{};
  if(!NATIVE&&!(window.SpeechRecognition||window.webkitSpeechRecognition)&&!sttKey())return scV("NOT AVAILABLE","this browser has no speech recognition");
  if(!mic.ok)return scV("FAIL",mic.why);
  if(SC.heard)return scV("PASS","heard and transcribed: \u201C"+SC.heard.text.slice(0,120)+"\u201D"+(f.secondWindow?" (in the second listening window)":"")+(SC.heard.how!=="recognizer"?" · "+SC.heard.how:"")+(es.using?" · recognizer "+es.using:""));
  if(NATIVE&&es.recognizers&&es.recognizers.length===0&&es.recognitionAvailable===false)return scV("NOT AVAILABLE","no speech recognizer on this phone (nothing answers android.speech.RecognitionService)");
  const err=f.err2||f.err||SC.earsErr;const lvl=f.peak!==null?" · peak input level "+(+f.peak).toFixed(1)+" dB":" · no input level reported";
  const where=es.using?" · recognizer "+es.using:"";
  if(err==="timeout"||err==="nomatch")return scV("FAIL","the recognizer was "+(f.ready?"ready":"started")+" but no words were heard"+lvl+where,es.lastError||"");
  if(err==="permission")return scV("FAIL","microphone permission denied to the recognizer"+where);
  if(err==="norecognizer")return scV("NOT AVAILABLE","no speech recognizer on this phone");
  if(err)return scV("FAIL","recognizer error: "+err+where,es.lastError||"");
  return scV("FAIL",(f.ready?"the recognizer was ready but returned nothing":"the recognizer never became ready")+" within the listening window"+lvl+where,es.lastError||"")}

function scInterruptVerdict(mic,vf,b1,b1end,b2,b2end){
  if(!NATIVE)return scV("NOT AVAILABLE","interrupting her by voice uses the app's own microphone monitor; a web page can't listen while it speaks");
  if(!scHas("bargeStats"))return scV("NOT AVAILABLE","needs app 3.03 (this app can't report its interrupt monitor)");
  if(!mic.ok)return scV("FAIL","can't listen while she speaks: "+mic.why);
  if(!vf.spoke)return scV("FAIL","can't be tested: her voice did not start (see VOICE)");
  const real=SC.barge&&SC.barge.by==="voice";const B=real?(b1end||b1||{}):(b2end||b2||{});const during=real?(b1||{}):(b2||{});
  if(B.error)return scV("FAIL","the interrupt microphone could not open: "+B.error);
  const heardWhileSpeaking=Math.max(during.framesWhileSpeaking||0,B.framesWhileSpeaking||0);
  if(!B.opened&&!heardWhileSpeaking)return scV("FAIL","the microphone was not listening while she spoke (monitor never opened)");
  if(!heardWhileSpeaking)return scV("FAIL","the monitor opened but captured no audio while she spoke");
  if(!SC.barge)return scV("FAIL","the stop path did not answer within 1.5 s");
  if(B.stillSpeakingAfterStop)return scV("FAIL","her voice was still playing after the stop");
  if(!SC.barge.readyAt)return scV("FAIL","she stopped"+(B.stopMs>=0?" in "+B.stopMs+" ms":"")+", but listening did not start within 3 s"+(SC.earsErr?" (ears: "+SC.earsErr+")":""));
  const stats="mic listened during her speech ("+heardWhileSpeaking+" × 100 ms frames; her echo "+(B.echoRef||0)+", peak "+(B.peakRms||0)+")";
  const self=b1end&&!real&&b1end.longestLoudRun>=3?"; note: during her first line the monitor saw "+b1end.longestLoudRun+" loud frames in a row":"";
  return scV("PASS",(real?"your voice stopped her mid-line":"stop path tripped mid-sentence by the self-check")+": voice stopped in "+(B.stopMs>=0?B.stopMs:"?")+" ms, listening again "+scMs(SC.barge.at,SC.barge.readyAt)+" ms later; "+stats+self+(real?"":"; her own voice did not trip it during the first line"))}

function scAssistantVerdict(a,probe){
  if(!NATIVE)return scV("NOT AVAILABLE","a web page can't hold Android's assistant role; that seat belongs to the installed app");
  if(!a)return scV("NOT AVAILABLE","needs app 3.03 (this app can't read the assistant role)");
  if(a.error)return scV("FAIL","couldn't read the assistant role: "+a.error);
  const last=a.assistLaunchAt?" · last opened by the assist gesture "+scWhen(a.assistLaunchAt)+(a.assistLaunchHow?" ("+a.assistLaunchHow+")":""):" · no assist-gesture launch recorded yet on this install";
  if(!a.roleApi)return scV("NOT AVAILABLE","Android "+a.sdk+" has no assistant role to read (needs Android 10+)"+last);
  if(!a.roleAvailable)return scV("NOT AVAILABLE","this phone does not offer the assistant role to apps");
  if(!a.roleHeld)return scV("FAIL","role not held: RVLXNX is not this phone's default digital assistant · listed as a candidate: "+(a.candidateDeclared?"yes":"no")+last);
  if(!probe)return scV("FAIL","role held, but the assist session could not be probed"+last);
  if(probe.asked!=="ok")return scV("FAIL","role held, but Android would not open her assist session: "+probe.asked+last);
  if(!probe.landed)return scV("FAIL","role held; Android "+(probe.sessionOpened?"opened her assist session but she did not come up":"did not open her assist session")+" within the wait"+(probe.how?" ("+probe.how+")":"")+last);
  return scV("PASS","role held; Android opened her assist session and she came up"+(probe.ms!=null?" in "+probe.ms+" ms":"")+" ("+(probe.how||"session")+", "+(probe.where||"")+")"+last)}

function scReport(rec,e){const R=rec.results,ok=["ears","voice","interrupt","assistant"].filter(k=>R[k].status==="PASS").length;
  const status=(rec.device.kind==="web"?"Self-checked in a web browser":"Self-checked on this phone")+": "+ok+" of 4 PASS";
  const L=["RVLXNX self-check report",
    "Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build "+BUILD+" (beta). Built: 2026-12-19. Status: "+status+". Always in beta. Show the work.",
    "Time: "+rec.time_local+" ("+rec.time+")",
    "Device: "+rec.device.model+" · "+rec.android+" · "+rec.app+" · page "+BUILD+" ("+RVLXNX_BUILD+")"+(rec.device.webview?" · WebView "+rec.device.webview:"")+(rec.device.browser?" · "+rec.device.browser:""),
    "Took: "+rec.took_s+" s"+(rec.mic_prompt_wait_s?" (+ "+rec.mic_prompt_wait_s+" s on Android's microphone prompt)":""),
    "",
    "EARS: "+R.ears.status+" — "+R.ears.reason+(R.ears.detail?" ["+R.ears.detail+"]":""),
    "VOICE: "+R.voice.status+" — "+R.voice.reason+(R.voice.detail?" ["+R.voice.detail+"]":""),
    "INTERRUPT: "+R.interrupt.status+" — "+R.interrupt.reason+(R.interrupt.detail?" ["+R.interrupt.detail+"]":""),
    "ASSISTANT SEAT: "+R.assistant.status+" — "+R.assistant.reason+(R.assistant.detail?" ["+R.assistant.detail+"]":""),
    "LATENCY (measured on this device): "+(rec.latency?rec.latency.text+" · settings: page ends listening "+rec.latency.settings.pageEndsListeningAfterMs+" ms after your last word, Android asked for "+rec.latency.settings.androidSilenceAskedMs+" ms of silence, "+rec.latency.settings.sentenceQueue:"not taken"),
    "",
    "Sealed: registry #"+e.seq+" · self_check · hash "+e.hash+" · prev "+e.prev.slice(0,16),
    "Events: "+SC.ev.map(x=>x.t+"ms "+x.k+(x.v!==null&&x.v!==undefined?"="+String(x.v).slice(0,40):"")).join(", ")];
  return L.join("\n")}

function scRender(R,phase){const map={ears:"scEars",voice:"scVoice",interrupt:"scInterrupt",assistant:"scAssistant"};
  for(const k in map){const row=$(map[k]);if(!row)continue;const r=R&&R[k];const st=row.querySelector(".scs"),why=row.querySelector(".scw");
    if(phase==="running"){st.textContent="…";st.className="scs";why.textContent=""}
    else if(r){st.textContent=r.status;st.className="scs "+(r.status==="PASS"?"ok":r.status==="FAIL"?"bad":"warn");why.textContent=r.reason+(r.detail?" ["+r.detail+"]":"")}}
  {const row=$("scLatency");if(row){const st=row.querySelector(".scs"),why=row.querySelector(".scw");const L=SC.last&&SC.last.rec&&SC.last.rec.latency;
    if(phase==="running"){st.textContent="…";st.className="scs";why.textContent=""}else if(phase==="done"&&L){st.textContent=L.head;st.className="scs ok";why.textContent=L.text}}}
  const b=$("bSelfCheck");if(b){b.disabled=phase==="running";b.textContent=phase==="running"?"CHECKING… (ABOUT 30 S)":"RUN SELF-CHECK"}
  const out=$("scResult"),cp=$("bSCCopy");
  if(phase==="done"&&SC.last){const e=SC.last.entry;out.innerHTML='<span class="ok">Sealed #'+e.seq+'</span> · '+esc(e.hash.slice(0,16))+' · '+esc(SC.last.rec.device.model)+' · '+esc(SC.last.rec.android)+' · '+esc(SC.last.rec.took_s+" s");cp.hidden=false}
  else if(/^error:/.test(phase)){out.innerHTML='<span class="bad">Self-check stopped: '+esc(phase.slice(6))+'</span>'}
  else if(phase==="running"){out.textContent="";cp.hidden=true}}

$("bSelfCheck").onclick=()=>runSelfCheck();
$("bSCCopy").onclick=()=>{if(SC.last)copyText(SC.last.report)};
window.runSelfCheck=runSelfCheck;
