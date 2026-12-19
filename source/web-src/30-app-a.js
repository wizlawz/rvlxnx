/* =========================================================
   RVLXNX 3.03 app (amended from 3.01, 3.02) — Built by Hark, for Lighthouse (Wizlawz). Always in beta. Show the work.
   3.03: the four core paths (ears, voice, interrupt, assistant seat) prove themselves in Vitals > Self-check.
   ========================================================= */
const RVLXNX_BUILD=303, BUILD="3.03", PROJECT="RVLXNX Excelsior", STATUS="beta";
const INTRO="I am Revelexnex, an Excelsior. How can I help you?";
const $=id=>document.getElementById(id);
const NATIVE=typeof window.Native!=="undefined";
const store={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch(e){return d}},
             set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
const nowISO=()=>new Date().toISOString();
const clockTime=iso=>{try{return new Date(iso).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch(e){return iso}};
const BAKED_KEYS={};/* always empty: keys live in this phone's storage (Settings), never in the build */

/* ---------- settings (voice tuning amended to 0.97 / 0.99 for 3.01) ---------- */
const S=Object.assign({speak:true,handsFree:false,bargeIn:true,live:true,rate:0.97,pitch:0.99,micSens:5,voiceName:"",keys:{},owner:"",showReceipts:false},store.get("ex.settings",{}));
if(S.tuned!=="3.01"){S.rate=0.97;S.pitch=0.99;S.tuned="3.01";store.set("ex.settings",S)}
for(const k in BAKED_KEYS){if(BAKED_KEYS[k]&&!(S.keys[k]||"").trim())S.keys[k]=BAKED_KEYS[k]}
function saveS(){store.set("ex.settings",S)}

/* ---------- failed-stage receipts: silence is not a receipt, and the public thread is not a log ----------
   3.02: every failure is sealed in the registry (stage_fail) and listed under Vitals > Stage failures.
   The conversation never shows a failure bubble. When a failure actually affects the person, they get at most
   one quiet, human line in the caption area (notice), never a raw error string. */
const FAULTS=[];
function stageFail(stage,why,notice){const f={stage,why:String(why||"unknown").slice(0,240),time:nowISO()};FAULTS.push(f);
  try{REG&&REG.append("stage_fail",f)}catch(e){}
  try{if(window.SC&&window.SC.active)window.SC.fault(f)}catch(e){}
  try{if(typeof renderFaults==="function")renderFaults()}catch(e){}
  if(notice)noticeOnce(stage,notice);
  return f}
const _noticed={};
function noticeOnce(key,text){const t=Date.now();if(_noticed[key]&&t-_noticed[key]<60000)return;_noticed[key]=t;notice(text)}
window.onStageFail=(stage,why)=>stageFail(stage,why);

/* ---------- lineage backup: JSONL to app-private storage on every change, rolling dated copies ---------- */
const LINEAGE={last:{},pending:{},timers:{}};
const idb=(function(){let dbp=null;function db(){if(dbp)return dbp;dbp=new Promise((res,rej)=>{try{const r=indexedDB.open("rvlxnx-aether",2);
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains("payloads"))d.createObjectStore("payloads");if(!d.objectStoreNames.contains("lineage"))d.createObjectStore("lineage")};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}});return dbp}
  /* a store that never answers is a failed stage, not silence: every call is bounded */
  const bounded=(p,ms)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error("storage did not answer in "+(ms/1000)+" s")),ms))]);
  return{put(store_,k,v){
           if(NATIVE&&Native.payloadWrite&&store_==="payloads"){const r=Native.payloadWrite(String(k).replace(/[^a-z0-9:._-]/gi,""),JSON.stringify(v));return r==="ok"?Promise.resolve(true):Promise.reject(new Error(r))}
           return bounded(db().then(d=>new Promise((res,rej)=>{const t=d.transaction(store_,"readwrite");t.objectStore(store_).put(v,k);t.oncomplete=()=>res(true);t.onerror=()=>rej(t.error)})),4000)},
         get(store_,k){return bounded(db().then(d=>new Promise((res,rej)=>{const t=d.transaction(store_,"readonly");const r=t.objectStore(store_).get(k);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})),4000)}}})();
function lineageBackup(name,jsonl,meta){LINEAGE.pending[name]={jsonl,meta};clearTimeout(LINEAGE.timers[name]);
  LINEAGE.timers[name]=setTimeout(()=>lineageFlush(name),350);return true}
function lineageFlush(name){const p=LINEAGE.pending[name];if(!p)return;delete LINEAGE.pending[name];const day=localDay();
  if(NATIVE&&Native.lineageWrite){try{Native.lineageWrite(name,p.jsonl,p.meta.kept||"")}catch(e){LINEAGE.last[name]={ok:false,why:String(e),time:nowISO()};renderAuto()}return}
  Promise.all([idb.put("lineage",name+".jsonl",p.jsonl),idb.put("lineage",datedName(name,day),p.jsonl),p.meta.kept?idb.put("lineage",name+"-kept.jsonl",p.meta.kept):true])
    .then(()=>{LINEAGE.last[name]={ok:true,where:"browser storage",files:[name+".jsonl",datedName(name,day)],entries:p.meta.entries,time:nowISO()};renderAuto()})
    .catch(e=>{LINEAGE.last[name]={ok:false,why:String(e),time:nowISO()};renderAuto()})}
window.onLineage=(name,ok,info)=>{let j={};try{j=JSON.parse(info)}catch(e){j={why:info}}LINEAGE.last[name]=Object.assign({ok:!!ok,where:"app-private storage",time:nowISO()},j);renderAuto()};

/* ---------- the two ledgers: evidence registry (3.00 chain, continued) and AETHER thread ledger ---------- */
const ledgerOpts=(name,key)=>({name,key,sha256,canon,store,now:nowISO,backup:lineageBackup,onChange:()=>{if(typeof renderAuto==="function")renderAuto()}});
const REG=makeLedger(ledgerOpts("registry","ex.registry"));
const AETH=makeLedger(ledgerOpts("aether","ex.aether"));
function seal(kind,data){const e=REG.append(kind,data);if(typeof renderRegistry==="function"&&typeof current!=="undefined"&&current==="registry")renderRegistry();return e}
let appendsSinceDrill=0;
function autoDrill(){REG.drill();AETH.drill();appendsSinceDrill=0;renderAuto()}
const _regAppend=REG.append,_aAppend=AETH.append;
REG.append=(k,d)=>{const e=_regAppend(k,d);if(++appendsSinceDrill>=25)setTimeout(autoDrill,0);return e};
AETH.append=(k,d)=>{const e=_aAppend(k,d);if(++appendsSinceDrill>=25)setTimeout(autoDrill,0);return e};

/* ---------- the one voice: a single speech channel. Never two voices. ---------- */
let state="idle",voiceOK=false,browserRec=null;
const face=$("face"),orb=$("orb");
const V={q:[],active:false,streamOpen:false,curId:null,curText:"",n:0,gotWords:false};
function liveIsOn(){return typeof LV!=="undefined"&&LV.on}
function setState(s,label){state=s;rigState(s);face.classList.toggle("speaking",s==="speaking");face.classList.toggle("listening",s==="listening");if(s!=="speaking"&&s!=="listening")face.style.setProperty("--ga","0");
  orb.classList.toggle("listening",s==="listening");orb.classList.toggle("speaking",s==="speaking");
  if(s!=="speaking")setHint(({idle:S.handsFree?"Hands-free is on · tap the orb to start":"Tap the orb and talk to me",listening:"I'm listening…",thinking:"Thinking…",speaking:""})[s]||"")}
function voiceBegin(){voiceStop(true);V.streamOpen=true}
function voicePart(text){if(!S.speak||liveIsOn())return;const t=spokenText(text);if(!t)return;V.q.push(t);if(!V.active)voiceNext()}
function voiceEnd(){V.streamOpen=false;if(!V.active&&!V.q.length)voiceFinish()}
/* code is never read aloud, even when it streams in sentence by sentence */
function fenceAware(emit){let inF=false,said=false;return s=>{const n=(s.match(/```|~~~/g)||[]).length;
  if(inF||n){if(!said){emit("I've put the code in our thread.");said=true}const pieces=s.split(/```|~~~/);if(!inF&&pieces[0].trim())emit(pieces[0]);if(n%2)inF=!inF;if(!inF&&n&&pieces.length>1&&pieces[pieces.length-1].trim())emit(pieces[pieces.length-1]);return}
  emit(s)}}
function say(text){voiceBegin();if(S.speak&&!liveIsOn()){const sp=makeSentenceStreamer(fenceAware(voicePart));sp.push(String(text));sp.flush()}voiceEnd()}
function voiceNext(){const t=V.q.shift();if(t===undefined){V.active=false;V.curId=null;if(!V.streamOpen)voiceFinish();return}
  V.active=true;V.curText=t;V.curId="v"+(++V.n);V.gotWords=false;captionHer(t);
  if(NATIVE){const id=V.curId;if(typeof Native.speakId==="function")Native.speakId(t,id);else Native.speak(t);
    /* 3.03: a line the engine never starts must not leave her waiting forever */
    clearTimeout(V.wd);V.wd=setTimeout(()=>{if(V.curId===id&&V.active&&V.startedId!==id){stageFail("voice","text-to-speech did not start the line in 6 s");onSpeakEnd(id)}},6000);return}  /* 3.00 apps load this page too: no speakId there */
  /* 3.02: Chrome lists its voices late; speak through the browser voice whenever speechSynthesis exists */
  if(window.speechSynthesis&&!window._noSound)synthSay(t,V.curId);else cloudSay(t,V.curId)}
function voiceFinish(){bargeArm(false);if(state==="speaking")setState("idle");captionFade(7000);afterSpeech()}
function voiceStop(silent){V.q=[];V.streamOpen=false;const was=V.active;V.active=false;V.curId=null;bargeArm(false);
  if(NATIVE){try{Native.stopSpeaking()}catch(e){}}else{ttsActive=false;speakToken++;try{audioEl.pause()}catch(e){}if(window.speechSynthesis)speechSynthesis.cancel()}
  if(was&&!silent&&state==="speaking")setState("idle")}
function stopSpeaking(){voiceStop(false);if(state==="speaking")setState("idle")}
window.onSpeakStart=id=>{if(id&&id!==V.curId)return;V.startedId=id||V.curId;setState("speaking");rigSpeakText(V.curText,S.rate);bargeArm(true)};
window.onSpeakEnd=id=>{if(id&&id!==V.curId)return;if(!V.active)return;voiceNext()};
/* word timing from the engine -> visemes for exactly the word being said */
window.onWordRange=(start,end)=>{if(state!=="speaking")return;const t=V.curText||"";const w=t.slice(start,end);if(!w)return;V.gotWords=true;
  const after=t.slice(end,end+2);rigWord(w,S.rate,/^[.!?]/.test(after));face.style.setProperty("--ga",(0.3+Math.min(w.length,10)/25).toFixed(2))};
window.onWord=n=>{};
function afterSpeech(){if(window.SC&&window.SC.active)return;if(S.handsFree&&state==="idle")setTimeout(()=>{if(state==="idle"&&!liveIsOn())listen()},900)}
/* barge-in: while she speaks, the gated mic listens for you; your voice stops her and she listens */
function bargeArm(on){if(!NATIVE||!Native.bargeArm)return;try{Native.bargeArm(!!(on&&S.bargeIn&&!liveIsOn()&&Native.micGranted()))}catch(e){}}
window.onBargeIn=by=>{V.q=[];V.streamOpen=false;V.active=false;V.curId=null;setState("idle");setHint("I'm listening…");rigNod(0.4);setTimeout(()=>{if(!liveIsOn())listen()},180)};

/* browser voices (preview outside the app) */
const SILENT="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
const audioEl=new Audio();audioEl.preload="auto";let audioUnlocked=false,ttsActive=false,speakToken=0;
function unlockAudio(){if(NATIVE||audioUnlocked)return;audioUnlocked=true;
  try{audioEl.src=SILENT;audioEl.play().catch(()=>{})}catch(e){}
  try{if(window.speechSynthesis){const u=new SpeechSynthesisUtterance(" ");u.volume=0;speechSynthesis.speak(u)}}catch(e){}}
document.addEventListener("pointerdown",unlockAudio,{capture:true});document.addEventListener("keydown",unlockAudio,{capture:true});
function hasSynthVoices(){try{return !!window.speechSynthesis&&speechSynthesis.getVoices().length>0}catch(e){return false}}
let meSpeak=null;
function loadMeSpeak(){return new Promise((res,rej)=>{if(meSpeak)return res(meSpeak);
  const go=()=>{try{meSpeak=window.meSpeakLoad();res(meSpeak)}catch(e){rej(e)}};
  if(window.meSpeakLoad)return go();const sc=document.createElement("script");sc.src="mespeak.js";sc.onload=go;sc.onerror=()=>rej(new Error("voice engine missing"));document.head.appendChild(sc)})}
function wavFromPCM(b64,rate){const pcm=b64ToBytes(b64);const h=new ArrayBuffer(44),v=new DataView(h);
  const w=(o,str)=>{for(let i=0;i<str.length;i++)v.setUint8(o+i,str.charCodeAt(i))};
  w(0,"RIFF");v.setUint32(4,36+pcm.length,true);w(8,"WAVE");w(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,"data");v.setUint32(40,pcm.length,true);
  return new Blob([h,pcm],{type:"audio/wav"})}
function playBlob(blob,token,id,onfail){if(token!==speakToken)return;const url=URL.createObjectURL(blob);ttsActive=true;
  audioEl.onended=()=>{URL.revokeObjectURL(url);if(ttsActive){ttsActive=false;onSpeakEnd(id)}};audioEl.onerror=()=>{ttsActive=false;onfail()};
  audioEl.src=url;audioEl.play().then(()=>onSpeakStart(id)).catch(()=>{ttsActive=false;onfail()})}
const TTS_MODELS=["gemini-3.8-flash-lite-tts","gemini-3.8-flash-tts","gemini-3.1-flash-tts-preview","gemini-2.5-flash-preview-tts"];
async function geminiSay(text,token,id){let last;
  for(const m of TTS_MODELS){if(token!==speakToken)return;
    try{const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+m+":generateContent",{method:"POST",
      headers:{"Content-Type":"application/json","x-goog-api-key":S.keys.gemini.trim()},
      body:JSON.stringify({contents:[{parts:[{text:"Say calmly and clearly: "+text}]}],generationConfig:{responseModalities:["AUDIO"],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:"Kore"}}}}})});
      const j=await r.json();if(!r.ok)throw new Error(r.status);const part=((((j.candidates||[])[0]||{}).content||{}).parts||[]).find(p=>p.inlineData);
      if(!part)throw new Error("no audio");const rate=+((part.inlineData.mimeType||"").match(/rate=(\d+)/)||[0,24000])[1];
      playBlob(wavFromPCM(part.inlineData.data,rate),token,id,()=>offlineSay(text,token,id));return}catch(e){last=e}}
  throw last||new Error("tts")}
async function offlineSay(text,token,id){try{const ms=await loadMeSpeak();if(token!==speakToken)return;
    const data=ms.speak(text,{rawdata:"array",variant:"f5",speed:Math.round(160*S.rate),pitch:Math.round(50*S.pitch)});
    playBlob(new Blob([new Uint8Array(data)],{type:"audio/wav"}),token,id,()=>{stageFail("voice","this viewer blocks sound","Sound is off here, so I'll answer in text.");onSpeakEnd(id)})}
  catch(e){stageFail("voice","voice engine failed: "+String(e).slice(0,60),"Sound is off here, so I'll answer in text.");onSpeakEnd(id)}}
function cloudSay(text,id){const token=++speakToken;
  /* 3.02: the 5.5 MB offline voice engine is not shipped on the web; without browser voices she answers in text */
  /* no sound here: record it once, then pace the caption at a reading speed so each line can be read */
  const noSound=()=>{if(!window._noSound){window._noSound=true;stageFail("voice","no browser voices here","Sound is off here, so I'll answer in text.")}
    setTimeout(()=>onSpeakEnd(id),Math.max(1400,Math.min(6000,text.length*55)))};
  if(window._noSound&&!(S.keys.gemini||"").trim()){noSound();return}
  if((S.keys.gemini||"").trim())geminiSay(text,token,id).catch(()=>window.meSpeakLoad?offlineSay(text,token,id):noSound());else if(window.meSpeakLoad)offlineSay(text,token,id);else noSound()}
const AUDITION=/\b(ava|aria|sonia|emma)\b/i;
function pickBrowserVoice(){const vs=speechSynthesis.getVoices();return vs.find(v=>v.name===S.voiceName)||vs.find(v=>/^en/i.test(v.lang)&&AUDITION.test(v.name))||vs.find(v=>/en(-|_)(US|GB)/i.test(v.lang)&&/female|samantha|zira|google us/i.test(v.name))||vs.find(v=>/^en/i.test(v.lang))}
function synthSay(text,id){if(!window.speechSynthesis){stageFail("voice","this browser has no voice output","Sound is off here, so I'll answer in text.");onSpeakEnd(id);return}
  const u=new SpeechSynthesisUtterance(text);u.rate=S.rate;u.pitch=S.pitch;const v=pickBrowserVoice();if(v)u.voice=v;
  let started=false;const pace=why=>{if(started)return;started=true;clearTimeout(wd);if(!window._noSound){window._noSound=true;stageFail("voice","browser voice did not start ("+why+")","Sound is off here, so I'll answer in text.")}
    setTimeout(()=>onSpeakEnd(id),Math.max(1400,Math.min(6000,text.length*55)))};
  const wd=setTimeout(()=>{try{speechSynthesis.cancel()}catch(e){}pace("no start in 4 s")},4000);
  u.onstart=()=>{if(started)return;started=true;clearTimeout(wd);onSpeakStart(id)};u.onend=()=>{clearTimeout(wd);if(started)onSpeakEnd(id);else pace("ended before start")};
  u.onerror=ev=>{clearTimeout(wd);const er=(ev&&ev.error)||"error";if(er==="interrupted"||er==="canceled"){if(started)onSpeakEnd(id);return}if(started)onSpeakEnd(id);else pace(er)};
  u.onboundary=e=>{if(e.name&&e.name!=="word")return;const len=e.charLength||((text.slice(e.charIndex).match(/^\S+/)||[""])[0].length);onWordRange(e.charIndex,e.charIndex+len)};
  speechSynthesis.cancel();speechSynthesis.speak(u)}

/* ---------- her voice: she auditions (Ava / Aria / Sonia / Emma first, calm female en), chooses, the choice is sealed ---------- */
function scoreVoice(v){const n=(v.name||"").toLowerCase(),loc=(v.locale||v.lang||"").toLowerCase();let s=0;
  if(!/^en/.test(loc))return -1;if(v.notInstalled)s-=50;
  if(AUDITION.test(n))s+=100;
  if(/en-us-x-(sfg|tpf|iob|iog|tpc)/.test(n))s+=60;            /* Google's US female voices */
  if(/en-gb-x-(gba|gbc|gbg)/.test(n))s+=40;                     /* Google's UK female voices */
  if(/female|woman|samantha|zira|libby|jenny|michelle/.test(n))s+=30;
  if(/male|man\b|guy|david|mark|-iol|-iom|-tpd|-gbb|-gbd/.test(n)&&!/female/.test(n))s-=80;
  if(/en-us/.test(loc))s+=10;if(v.network===false)s+=8;if((v.quality||0)>=400)s+=5;return s}
function auditionVoices(force){
  let list=[];if(NATIVE&&Native.voices){try{list=JSON.parse(Native.voices())}catch(e){}}
  else if(window.speechSynthesis){list=speechSynthesis.getVoices().map(v=>({name:v.name,locale:v.lang,network:!v.localService}))}
  const sel=$("voiceSel");if(!list.length){$("vVoiceName").textContent=NATIVE?"no voices listed by this phone":"browser default";return}
  const ranked=list.map(v=>Object.assign({},v,{score:scoreVoice(v)})).filter(v=>v.score>=0).sort((a,b)=>b.score-a.score);
  sel.innerHTML=ranked.map(v=>'<option value="'+esc(v.name)+'">'+esc(v.name)+" · "+esc(v.locale||"")+'</option>').join("");
  if(!S.voiceName||force||!ranked.some(v=>v.name===S.voiceName)){
    const pick=ranked[0];if(!pick)return;const prev=S.voiceName;S.voiceName=pick.name;saveS();
    if(NATIVE&&Native.setVoiceName)Native.setVoiceName(pick.name);
    seal("voice_choice",{chosen:pick.name,locale:pick.locale||null,previous:prev||null,by:"seat (Revelexnex)",method:"audition: Ava/Aria/Sonia/Emma first, then calm female English voices",candidates:ranked.slice(0,5).map(v=>v.name),tuning:{rate:S.rate,pitch:S.pitch}})}
  else if(NATIVE&&Native.setVoiceName)Native.setVoiceName(S.voiceName);
  sel.value=S.voiceName;$("vVoiceName").textContent=S.voiceName;$("voiceNote").textContent="Chosen by her: "+S.voiceName+" · rate "+S.rate+" · pitch "+S.pitch+" · sealed in the registry"}
window.onVoiceReady=ok=>{voiceOK=ok;$("vVoice").textContent=ok?"ready (one channel)":"no text-to-speech engine";$("vVoice").className=ok?"ok":"warn";if(NATIVE)Native.setVoice(S.rate,S.pitch);if(ok)auditionVoices(false)};

/* ---------- ears ---------- */
let rec=null;
function sttKey(){return (S.keys.groq||"").trim()?"groq":(S.keys.gemini||"").trim()?"gemini":null}
function listen(){if(V.active||state==="speaking")stopSpeaking();
  setState("listening");
  if(NATIVE){Native.listen();return}
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!R&&!sttKey()){setState("idle");stageFail("ears","no speech recognition in this browser","Voice isn't available in this browser. Type to me below, or open this page in Chrome.");return}
  if(R&&!listen.noBuiltin){try{
    browserRec=new R();browserRec.lang="en-US";browserRec.interimResults=true;
    browserRec.onresult=ev=>{const r=ev.results[ev.results.length-1];const conf=r[0].confidence;
      if(r.isFinal){const t=(r[0].transcript||"").trim();if(t.length<2||(conf&&conf<0.2+(10-S.micSens)*0.03)){onRoomNoise(t,conf,0);return}onHeard(t)}else{rigHear(0.6);onPartial(r[0].transcript)}};
    browserRec.onerror=ev=>{const er=ev.error||"";browserRec._err=er;
      if(er==="no-speech"||er==="aborted"){onListenError("nomatch");return}
      if(/not-allowed|service-not-allowed|audio-capture/.test(er)){if(sttKey()){listen.noBuiltin=true;recordListen();return}onListenError("permission");return}
      if(er==="network"){if(sttKey()){listen.noBuiltin=true;recordListen();return}setState("idle");stageFail("ears","browser speech service: network","Voice needs a connection right now. You can type to me below.");return}
      onListenError(er)};
    browserRec.onend=()=>{if(state==="listening"&&!rec)setState("idle")};browserRec.onaudiostart=()=>{try{onListenState("ready")}catch(e){}};browserRec.start();return}catch(e){listen.noBuiltin=true}}
  recordListen()}
window.onListenState=s=>{if(s==="ready")listen.busyN=0;if(s==="processing")setHint("Got it…");if(s==="hearing")rigHear(0.7)};
window.onLevel=rms=>{const l=Math.max(0,Math.min(40,(rms+2)*3));orb.style.setProperty("--lvl",l+"px");if(state==="listening"){face.style.setProperty("--ga",(0.12+l/60).toFixed(2));rigHear(l/40)}};
window.onRoomNoise=(t,conf,db)=>{setHint("I'm listening for you…");if(state==="listening"&&NATIVE)setTimeout(()=>{if(state==="listening")Native.listen()},150)};
let heardBuf="",heardT=null;
window.onPartial=t=>{if(heardT){clearTimeout(heardT);heardT=null}if(heardBuf)t=heardBuf+" "+t;rigHear(0.6);captionYou(t+"…")};
function flushHeard(){clearTimeout(heardT);heardT=null;const t=heardBuf.trim();heardBuf="";if(!t){if(state==="listening")setState("idle");return}
  if(NATIVE){try{Native.cancelListening()}catch(e){}}handle(t,"voice")}
window.onHeard=t=>{orb.style.setProperty("--lvl","0px");if(state!=="listening")return;if(t)heardBuf+=(heardBuf?" ":"")+t;
  if(!heardBuf){if(state==="listening")setState("idle");return}
  if(!NATIVE){flushHeard();return}
  captionYou(heardBuf+"…");
  clearTimeout(heardT);heardT=setTimeout(flushHeard,1700);setTimeout(()=>{if(heardT&&state==="listening")Native.listen()},120)};
window.onListenError=why=>{orb.style.setProperty("--lvl","0px");
  if(heardBuf){if(why==="busy")return;flushHeard();return}
  if(state==="thinking"||state==="speaking")return;setState("idle");
  if(why==="nomatch"||why==="timeout"){setHint("I didn't catch that.");return}
  if(why==="permission"){stageFail("ears","microphone permission refused","My microphone is off.");return}
  if(why==="norecognizer"){stageFail("ears","no speech recognizer on this phone","I can't hear on this phone yet.");return}
  /* 3.03: busy is retried twice at most (3.02 retried forever) */
  if(why==="busy"){listen.busyN=(listen.busyN||0)+1;if(listen.busyN<=2){setTimeout(listen,600);return}listen.busyN=0}
  stageFail("ears",why,"I couldn't hear that.")};
window.onMicPermission=ok=>{$("vEars").textContent=ok?"granted · gate on":"off · Settings › Apps › RVLXNX › Permissions";$("vEars").className=ok?"ok":"warn"};
window.onAppPause=()=>{if(liveIsOn())liveEnd("Paused · tap the orb to talk again");if(state==="listening"&&NATIVE)Native.stopListening();stopSpeaking()};
window.onAppResume=()=>{};
window.onAssist=()=>{show("her");if(typeof liveAvailable==="function"&&liveAvailable()&&!busy){liveStart();return}if(!busy)listen()};
