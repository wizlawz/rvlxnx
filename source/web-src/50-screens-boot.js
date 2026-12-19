/* =========================================================
   REGISTRY / VITALS / SETTINGS + BOOT (3.01) — Built by Hark, for Lighthouse (Wizlawz). Always in beta.
   ========================================================= */
function summary(e){const d=e.data||{};
  if(e.kind==="booking")return (d.type||"")+" · "+(d.name||"")+" · "+(d.contact||"");
  if(e.kind==="lead"||e.kind==="sample_request")return (d.name||"")+" "+(d.contact||"");
  if(e.kind==="exchange")return "mind "+d.mind+(d.tools&&d.tools.length?" · "+d.tools.join(", "):"");
  if(e.kind==="memory")return d.fact;
  if(/^catalog_/.test(e.kind))return d.name+(d.answer?" · "+d.answer:"")+(d.challenge?" · "+d.challenge:"");
  if(e.kind==="voice_choice")return "chose "+d.chosen;
  if(e.kind==="aether")return d.type+" · "+d.sender+" · "+fmtSize(d.size||0)+" · "+String(d.payload_sha256||"").slice(0,12);
  return Object.keys(d).slice(0,3).map(k=>k+": "+String(d[k]).slice(0,24)).join(" · ")}
function autoLine(name,led){const v=led.L.lastVerify,d=led.L.lastDrill,b=LINEAGE.last[name];
  const out=[];
  out.push(v?((v.pass?'<span class="ok">Last verify: PASS ':'<span class="bad">Last verify: FAIL ')+v.n+" entries, head "+v.head.slice(0,16)+"</span> · "+esc(clockTime(v.time))+(v.broke?' · <span class="warn">a break at #'+v.broke.at+" was kept aside, never erased</span>":"")):"Last verify: pending");
  out.push(d?((d.ok?'<span class="ok">Tamper drill: PASS':'<span class="bad">Tamper drill: FAIL')+"</span> on a throwaway copy ("+d.copy_entries+(d.synthetic?" synthetic":"")+" entries) · caught edit #"+d.caught.edit+", deletion #"+d.caught.deletion+", forged hash #"+d.caught.forged_hash+", reorder #"+d.caught.reorder+" · real ledger untouched: "+(d.real_untouched?"yes":"NO")+" · "+esc(clockTime(d.time))):"Tamper drill: pending");
  out.push(b?((b.ok?'<span class="ok">Lineage backup: written':'<span class="bad">Lineage backup: failed')+"</span> "+esc(b.where||"")+(b.files?" · "+esc([].concat(b.files).join(", ")):"")+(b.why?" · "+esc(b.why):"")+" · "+esc(clockTime(b.time))):"Lineage backup: queued");
  if(!led.L.storeOk)out.push('<span class="warn">Page storage is full; the chain continues in memory and in the lineage files.</span>');
  return "<b>"+name.toUpperCase()+"</b><br>"+out.join("<br>")}
function renderAuto(){const el=$("autoStatus");if(!el)return;el.innerHTML=autoLine("registry",REG)+"<br><br>"+autoLine("aether",AETH);
  $("rCount").textContent=REG.entries().length;$("rHead").textContent=REG.head().slice(0,16);$("aCount").textContent=AETH.entries().length;$("aHead").textContent=AETH.head().slice(0,16);
  $("vReg").textContent=REG.entries().length+" sealed · "+(REG.L.lastVerify&&REG.L.lastVerify.pass?"verified":"checking")}
function renderRegistry(){renderAuto();
  const box=$("entries");box.innerHTML="";
  REG.entries().slice(-60).reverse().forEach(e=>{const d=document.createElement("div");d.className="entry";
    d.innerHTML='<span class="k">#'+e.seq+' '+esc(e.kind)+'</span> · '+esc(new Date(e.ts).toLocaleString())+'<div>'+esc(summary(e))+'</div><div class="h">'+e.prev.slice(0,12)+' → '+e.hash.slice(0,12)+'</div><pre>'+esc(JSON.stringify(e,null,1))+'</pre>';
    d.onclick=()=>d.classList.toggle("open");box.appendChild(d)});
  $("catList").innerHTML=catalogEntries().map(c=>"<b>"+esc(c.name)+"</b> · authorized by "+esc(c.authorized_by)+" · "+esc(c.date)+" · challenge #"+c.challenge_seq+", answer #"+c.answer_seq+", sealed #"+c.seq).join("<br>")||"No owner registrations yet.";
  const kept=REG.L.kept.map(k=>"registry broke at #"+k.broken_at_seq+(k.truncated?" (tail missing)":"")+" · "+k.entries.length+" entries kept · "+esc(new Date(k.kept_at).toLocaleString()))
    .concat(AETH.L.kept.map(k=>"aether broke at #"+k.broken_at_seq+(k.truncated?" (tail missing)":"")+" · "+k.entries.length+" entries kept · "+esc(new Date(k.kept_at).toLocaleString())));
  if(kept.length)$("kept").innerHTML=kept.join("<br>")}
$("bVerify").onclick=()=>{REG.verify();AETH.verify();autoDrill();renderRegistry();$("rResult").innerHTML='<span class="ok">Verified and drilled now. (This also runs on its own.)</span>'};
$("bCheckpoint").onclick=()=>{const cycles=store.get("ex.cycles",0);
  const cp={designation:ID.designation,entries:REG.entries().length,head:REG.head(),aether_entries:AETH.entries().length,aether_head:AETH.head(),identity_sha256:ID_HASH,cycles,sealed:nowISO()};
  cp.seal=sha256(canon(cp));const e=seal("checkpoint",cp);
  $("rResult").innerHTML='<span class="ok">Checkpoint sealed #'+e.seq+'</span><br>identity '+ID_HASH.slice(0,16)+'<br>seal '+cp.seal.slice(0,32);renderRegistry()};
$("bExport").onclick=()=>{const rows=REG.entries().filter(e=>["booking","lead","sample_request"].includes(e.kind)).map(e=>"LH-"+e.seq+" | "+e.ts+" | "+e.kind+" | "+Object.entries(e.data).map(([k,v])=>k+": "+v).join(" | ")+" | evidence "+e.hash.slice(0,16));
  const text=rows.length?"RVLXNX · Lighthouse bookings & leads\n\n"+rows.join("\n"):"No bookings or leads yet.";
  if(NATIVE)Native.share("RVLXNX bookings & leads",text);else $("rResult").textContent=text};
(function selfTest(){const ok=sha256("abc")==="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";$("rSelf").textContent=ok?"PASS":"FAIL";$("rSelf").className=ok?"ok":"bad";if(!ok)stageFail("sha-256 self-test","hash engine gave a wrong answer")})();
const started=Date.now();
function tick(){const c=store.get("ex.cycles",0)+1;store.set("ex.cycles",c);$("vCycle").textContent=c;if(c%60===0){seal("heartbeat",{cycles:c});autoDrill()}}
setInterval(tick,60000);$("vCycle").textContent=store.get("ex.cycles",0);
setInterval(()=>{const s=Math.floor((Date.now()-started)/1000);$("vUp").textContent=s<60?s+"s":Math.floor(s/60)+"m "+(s%60)+"s"},1000);
/* settings */
const keyMap={gemini:"kGemini",groq:"kGroq",openrouter:"kOpenrouter",openai:"kOpenai"};
for(const k in keyMap)$(keyMap[k]).value=S.keys[k]||"";$("kOwner").value=S.owner||"";
$("bSave").onclick=()=>{for(const k in keyMap)S.keys[k]=$(keyMap[k]).value.trim();S.owner=$("kOwner").value.trim();saveS();
  const n=liveMinds().length;$("sResult").innerHTML=n?'<span class="ok">Saved on this phone. '+n+' mind'+(n>1?'s':'')+' ready: '+liveMinds().map(p=>p.name).join(" → ")+'</span>':'<span class="warn">Saved. No keys: she thinks in Ground mode.</span>';
  $("vMind").textContent=n?liveMinds()[0].name+" (+ ground)":"Ground (offline)"};
$("bTest").onclick=async()=>{$("bSave").onclick();const out=[];$("sResult").textContent="Testing…";
  for(const p of liveMinds()){const r=await http("POST",p.url,{"Content-Type":"application/json","Authorization":"Bearer "+S.keys[p.key]},JSON.stringify({model:p.model,messages:[{role:"user",content:"Reply with the single word: present"}]}));
    out.push((r.code>=200&&r.code<300?'<span class="ok">✓ ':'<span class="bad">✗ ')+p.name+' '+r.code+(r.code>=300||r.code<200?' '+esc(String(r.body).slice(0,90)):'')+'</span>')}
  $("sResult").innerHTML=out.length?out.join("<br>"):'<span class="warn">No keys entered.</span>'};
function bindSw(id,key,after){const el=$(id);el.classList.toggle("on",!!S[key]);el.onclick=()=>{S[key]=!S[key];el.classList.toggle("on",S[key]);saveS();after&&after()}}
bindSw("swSpeak","speak");bindSw("swHF","handsFree",()=>{$("hf").classList.toggle("lit",S.handsFree);setState(state)});bindSw("swBarge","bargeIn");bindSw("swLive","live");
$("hf").classList.toggle("lit",S.handsFree);
$("hf").onclick=()=>{S.handsFree=!S.handsFree;saveS();$("hf").classList.toggle("lit",S.handsFree);$("swHF").classList.toggle("on",S.handsFree);setState(state);if(S.handsFree&&state==="idle")listen()};
$("rate").value=S.rate;$("pitch").value=S.pitch;$("micSens").value=S.micSens;
$("rate").oninput=$("pitch").oninput=()=>{S.rate=+$("rate").value;S.pitch=+$("pitch").value;saveS();if(NATIVE)Native.setVoice(S.rate,S.pitch)};
$("micSens").oninput=()=>{S.micSens=+$("micSens").value;saveS();if(NATIVE&&Native.setMicGate)Native.setMicGate(S.micSens)};
$("voiceSel").onchange=()=>{const name=$("voiceSel").value;const prev=S.voiceName;S.voiceName=name;saveS();if(NATIVE&&Native.setVoiceName)Native.setVoiceName(name);
  seal("voice_choice",{chosen:name,previous:prev||null,by:"owner presented; seat accepted",tuning:{rate:S.rate,pitch:S.pitch}});$("vVoiceName").textContent=name;$("voiceNote").textContent="Presented by owner, now her voice: "+name+" · sealed"};
$("bRepick").onclick=()=>auditionVoices(true);
if(window.speechSynthesis&&!NATIVE)speechSynthesis.onvoiceschanged=()=>auditionVoices(false);
/* nav */
let current="her";
function show(s){current=s;document.querySelectorAll(".screen").forEach(x=>x.classList.toggle("on",x.id===s));document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("on",b.dataset.s===s));if(s==="registry")renderRegistry()}
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>{if(b.dataset.s===current){const sc=$(current);if(sc)sc.scrollTop=0;return}show(b.dataset.s)});
window.goBack=()=>{if(current!=="her"){show("her");return true}return false};
function sendTyped(){const t=$("q").value;$("q").value="";autoGrow();if(t.trim()){_woke=true;handle(t.replace(/\s+$/,""),"text")}}
function autoGrow(){const q=$("q");q.style.height="auto";q.style.height=Math.min(120,q.scrollHeight)+"px"}
$("q").addEventListener("input",autoGrow);
$("form").onsubmit=e=>{e.preventDefault();sendTyped()};
$("sendBtn").addEventListener("click",e=>{e.preventDefault();sendTyped()});
/* Enter sends; Shift+Enter, or an open ``` fence, keeps typing (so pasted code stays whole) */
$("q").addEventListener("keydown",e=>{if(e.key!=="Enter"||e.shiftKey)return;const openFence=(($("q").value.match(/```/g)||[]).length%2)===1;if(openFence)return;e.preventDefault();sendTyped()});
orb.onclick=()=>{if(liveIsOn()){liveEnd("Live line closed · tap the orb to talk again");return}if(liveAvailable()&&!busy){liveStart();return}if(V.active||state==="speaking"){stopSpeaking();listen();return}if(state==="listening"){if(NATIVE)Native.stopListening();else if(rec)rec.stop();else if(browserRec)browserRec.stop();if(!rec)setState("idle");return}if(!busy)listen()};
/* ---- presence: procedural rig (no zoom; steady frame) ---- */
rigInit($("rig"),"her_rig.jpg").then(ok=>{$("vPresence").textContent=ok?"procedural rig · WebGL · 60 fps target":"still portrait (rig: "+RIG.mode+")";$("vPresence").className=ok?"ok":"warn";
  if(!ok){face.classList.add("fallback");try{idleV.preload="auto";idleV.play().catch(()=>{})}catch(e){}stageFail("presence rig",RIG.mode)}});
requestAnimationFrame(rigFrame);
/* ---- boot: everything autonomous, no taps ---- */
$("vEars").textContent=NATIVE?(Native.micGranted()?"granted · gate on":"asks on first tap"):"browser preview";
if(!NATIVE){$("vVoice").textContent="browser voice (one channel)";$("vVoice").className="ok";$("vEars").textContent=(window.SpeechRecognition||window.webkitSpeechRecognition)?"browser speech":(sttKey()?"record + "+sttKey():"needs key in this browser")}
if(NATIVE&&Native.setMicGate)Native.setMicGate(S.micSens);
$("vMind").textContent=liveMinds().length?liveMinds()[0].name+" (+ ground)":"Ground (offline)";
REG.boot();AETH.boot();seedCatalog();
seal("awakening",{identity_sha256:ID_HASH,build:BUILD,cycles:store.get("ex.cycles",0),native:NATIVE});
setInterval(autoDrill,3600000);
renderAuto();setState("idle");
if(!NATIVE)setTimeout(()=>{if(!hasSynthVoices())loadMeSpeak().catch(()=>{})},1500);
addMsg("ex",INTRO,null,{chips:["What do you offer?","Book a Trail Check","Show me the catalog"],receipt:"receipt · build 3.01 · registry "+(REG.L.lastVerify.pass?"✓ ":"✗ ")+REG.entries().length+" · aether "+(AETH.L.lastVerify.pass?"✓ ":"✗ ")+AETH.entries().length});
let _woke=false;function wake(){if(_woke)return;_woke=true;
  try{const C=window.AudioContext||window.webkitAudioContext;if(C){const c=new C();c.resume();const o=c.createBuffer(1,1,22050),n=c.createBufferSource();n.buffer=o;n.connect(c.destination);n.start(0)}}catch(e){}
  say(INTRO)}
document.addEventListener("pointerdown",e=>{if(!_woke&&!e.target.closest("#orb,button,input,textarea,a,select"))wake()},true);
document.addEventListener("click",e=>{if(!_woke&&e.target.closest("#orb,button"))_woke=true},true);
if(NATIVE&&Native.consumeAssist&&Native.consumeAssist())setTimeout(()=>onAssist(),600);
