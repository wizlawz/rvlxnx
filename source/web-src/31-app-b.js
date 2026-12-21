/* =========================================================
   ONE THREAD + GZX376 AETHER PIPELINE (3.01; amended 3.04)
   Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (sandbox; not phone-verified). Run: part of the RVLXNX page (web-src/assemble.py). Works with: RVLXNX app 3.00-3.04. Questions or changes: bring them back to Hark. Always in beta. Show the work.
   3.04: services (chips), attach and voice note live in the dock's MENU; unread replies light a dot on MENU.
   3.09: every message is scanned for hidden Unicode first (tags, selectors, zero-width, bidi); decoded for the owner, stripped, never obeyed.
   3.09: a whole JSON payload or a protocol line typed to her is read as a handshake (2a-handshake.js), answered in plain English and recorded.
   One door: text, image, code, file, voice note. intake → tag → encode → ledger → store → render → answer → receipt.
   ========================================================= */
/* ---- 3.02 caption: her latest spoken line, low on screen in the dock, fading in and out; never over her ---- */
const CAP={mode:"hint",hint:"Tap the orb and talk to me",t:null,n:null};
function capSpan(){return $("caption").firstElementChild}
function capPut(mode,text){const c=$("caption"),sp=capSpan();clearTimeout(CAP.t);CAP.mode=mode;
  if(sp.textContent===text&&sp.className===mode){c.classList.add("show");return}
  if(c.classList.contains("show")&&mode!=="hint"&&sp.className===mode){sp.textContent=text;return}
  c.classList.remove("show");sp.className=mode;sp.textContent=text;void sp.offsetWidth;c.classList.add("show")}
function captionHer(text){capPut("her",String(text||"").trim())}
function captionYou(text){capPut("you",String(text||"").trim())}
function setHint(text){if(text)CAP.hint=text;if(CAP.mode==="hint"||CAP.mode==="notice-done")capPut("hint",CAP.hint)}
function captionFade(ms){clearTimeout(CAP.t);CAP.t=setTimeout(()=>{$("caption").classList.remove("show");CAP.t=setTimeout(()=>{CAP.mode="hint";capPut("hint",CAP.hint)},500)},ms||6000)}
function notice(text){capPut("notice",text);captionFade(6500)}
/* ---- receipts and stamps go to Vitals (and the ledger), not into the public conversation ---- */
const RECEIPTS=[];
function logReceipt(stamp,text){if(!text)return;RECEIPTS.unshift({stamp,text,time:nowISO()});if(RECEIPTS.length>200)RECEIPTS.length=200;if(typeof renderReceipts==="function")renderReceipts()}
function setChips(list){const c=$("chips");c.innerHTML="";(list||[]).forEach(t=>{const b=document.createElement("button");b.className="chip";b.type="button";b.textContent=t;b.onclick=()=>{if(typeof menuOpen==="function")menuOpen(false);handle(t,"text")};c.appendChild(b)})}
let unread=0;function bumpUnread(){if($("thread").classList.contains("open"))return;unread++;$("threadBadge").textContent=unread>9?"9+":String(unread);const d=$("menuDot");if(d)d.textContent=" "}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c])}
function localDay(d){d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function stampLine(who){const d=new Date();return who+" · for Lighthouse (Wizlawz) · "+PROJECT+" "+BUILD+" · "+localDay(d)+" "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")+" · "+STATUS}
function copyText(t){if(NATIVE&&Native.copy){Native.copy(t);notice("Copied");return}try{navigator.clipboard.writeText(t).then(()=>notice("Copied"),()=>stageFail("copy","clipboard refused","Copy isn't allowed here. Press and hold the text to copy it."))}catch(e){stageFail("copy",e.message,"Copy isn't allowed here. Press and hold the text to copy it.")}}
function codeNode(text,lang,label){const w=document.createElement("div");w.className="code";
  const bar=document.createElement("div");bar.className="bar";const l=document.createElement("span");l.textContent=(label||lang||"code")+" · verbatim · never run";
  const b=document.createElement("button");b.type="button";b.textContent="COPY";b.onclick=()=>copyText(text);bar.appendChild(l);bar.appendChild(b);
  const pre=document.createElement("pre");pre.textContent=text;w.appendChild(bar);w.appendChild(pre);return w}
function renderBody(el,text){for(const p of splitFences(String(text||""))){if(p.code)el.appendChild(codeNode(p.text,p.lang));else if(p.text.trim()){const s=document.createElement("div");s.className="body";s.textContent=p.text.replace(/^\n+|\n+$/g,"");el.appendChild(s)}}}
function workLine(r){const b=[];if(r.trail&&r.trail.length)b.push("show your work: "+r.trail.join(" → "));
  if(r.tricore!=null)b.push("tricore: "+r.tricore+" challenged");b.push("mind: "+r.mind);if(r.sealed)b.push("sealed #"+r.sealed.seq+" "+r.sealed.hash.slice(0,12));
  if(r.failed&&r.failed.length)b.push("stage ✗ "+r.failed.join("; "));return b.join(" · ")}
/* every message carries its full header stamp (who, for Lighthouse, project, date, status) in the receipt record;
   the public conversation shows a short, clean stamp: who and the time */
function shortStamp(who){const d=new Date();return who+" · "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")}
function addMsg(cls,text,r,opt){opt=opt||{};const d=document.createElement("div");d.className="msg "+cls;
  const who=cls==="me"?(opt.who||"You"):"Revelexnex";d._stamp=stampLine(who);
  const st=document.createElement("span");st.className="stamp";st.textContent=shortStamp(who);d.appendChild(st);
  if(opt.node)d.appendChild(opt.node);if(text)renderBody(d,text);
  if(opt.chips)setChips(opt.chips);
  d._work=r?workLine(r):"";
  const rc=document.createElement("span");rc.className="rcpt";d.appendChild(rc);d._rcpt=rc;
  if(opt.receipt&&!/…$/.test(opt.receipt))setReceipt(d,opt.receipt);else if(!opt.receipt&&d._work)logReceipt(d._stamp,d._work);
  $("log").appendChild(d);$("log").scrollTop=$("log").scrollHeight;if(cls==="ex")bumpUnread();return d}
/* the receipt is recorded under Vitals; it shows in the conversation only when the owner turns that on in Settings */
function setReceipt(el,txt,failed){if(!el||!el._rcpt)return;const full=[txt,el._work].filter(Boolean).join(" · ");el._rcptText=full;
  logReceipt(el._stamp,full);el._rcpt.textContent=S.showReceipts?full:""}
function refreshReceiptView(){document.querySelectorAll("#log .msg").forEach(m=>{if(m._rcpt)m._rcpt.textContent=S.showReceipts?(m._rcptText||""):""})}

/* ---- intake: one function for every cargo ---- */
async function aetherIntake(item){
  const st=[],fail=[];const mark=(n,ok,why)=>{st.push(n+(ok?"✓":"✗"));if(!ok)fail.push(n+": "+why)};
  let bytes,size=0,type=item.type,chunks=[],plan;
  try{bytes=item.bytes||utf8(item.text||"");size=bytes.length;mark("intake",true)}catch(e){mark("intake",false,e.message);return{fail,st}}
  plan=aetherPlan(size,type);
  if(plan.refuse){mark("size",false,plan.why);return{fail,st,plan,refused:true}}
  if(plan.mode==="compress"){try{const c=await compressImage(bytes,item.mime,AETHER.LIMIT);bytes=c.bytes;item.mime=c.mime;mark("compress",true);plan.note+=" "+(size/1048576).toFixed(1)+" MB → "+(bytes.length/1048576).toFixed(1)+" MB."}
    catch(e){mark("compress",false,e.message);plan={mode:"chunk",chunks:Math.ceil(size/AETHER.CHUNK),note:"Compression failed; chunked instead (stated limit 4 MB per piece)."}}}
  const tag=aetherTag({type,time:nowISO(),sender:item.sender,size,name:item.name,mime:item.mime});mark("tag",true);
  let whole;try{whole=sha256(bytes);
    const n=plan.mode==="chunk"?plan.chunks:1,cs=plan.mode==="chunk"?AETHER.CHUNK:bytes.length;
    for(let i=0;i<n;i++){const part=bytes.subarray(i*cs,Math.min(bytes.length,(i+1)*cs));chunks.push({i,b64:bytesToB64(part),sha:n>1?sha256(part):whole})}
    mark("encode",true)}catch(e){mark("encode",false,e.message);return{fail,st,tag}}
  let entries=[];try{for(const c of chunks)entries.push(AETH.append("aether",Object.assign({},tag,{payload_sha256:c.sha,whole_sha256:whole,chunk:chunks.length>1?(c.i+1)+"/"+chunks.length:null,sent_as:plan.mode,
      text_inline:item.text!=null&&size<=4000&&!item.private?item.text:null})));
    const v=AETH.L.lastVerify;mark("ledger",v.pass,"chain verify failed")}catch(e){mark("ledger",false,e.message)}
  try{for(const c of chunks)await idb.put("payloads",c.sha+(chunks.length>1?":"+c.i:""),{b64:c.b64,mime:item.mime||null,tag});mark("store",true)}
  catch(e){mark("store",false,String(e&&e.message||e).slice(0,80))}
  return{tag,whole,chunks,entries,plan,st,fail,bytes}}
function receiptText(res,extra){const e=res.entries&&res.entries.length?res.entries[res.entries.length-1]:null;const v=AETH.L.lastVerify;
  return ["receipt",e?"ledger #"+e.seq+(res.entries.length>1?" (+"+(res.entries.length-1)+" chunks)":""):null,res.tag?res.tag.type:null,res.tag?fmtSize(res.tag.size):null,
    res.whole?"sha256 "+res.whole.slice(0,12):null,v?("chain "+(v.pass?"✓ "+v.n:"✗")):null,res.plan&&res.plan.note?res.plan.note:null,res.st.join(" "),extra||null,
    res.fail.length?"stage ✗ "+res.fail.join("; "):null].filter(Boolean).join(" · ")}
function fmtSize(n){return n<1024?n+" B":n<1048576?(n/1024).toFixed(1)+" KB":(n/1048576).toFixed(1)+" MB"}
function compressImage(bytes,mime,limit){return new Promise((res,rej)=>{const url=URL.createObjectURL(new Blob([bytes],{type:mime||"image/jpeg"}));const im=new Image();
  im.onload=()=>{let w=im.naturalWidth,h=im.naturalHeight,q=0.85;const cv=document.createElement("canvas");const ctx=cv.getContext("2d");
    const step=()=>{cv.width=w;cv.height=h;ctx.drawImage(im,0,0,w,h);cv.toBlob(b=>{if(!b)return rej(new Error("encode"));
      if(b.size<=limit||w<320){b.arrayBuffer().then(ab=>{URL.revokeObjectURL(url);res({bytes:new Uint8Array(ab),mime:"image/jpeg"})})}else{if(q>0.55)q-=0.1;else{w=Math.round(w*0.8);h=Math.round(h*0.8)}step()}},"image/jpeg",q)};step()};
  im.onerror=()=>rej(new Error("not a readable image"));im.src=url})}

/* ---- what the user posts ---- */
async function postUser(item,via){
  const who=via==="voice"?"You (voice)":"You";item.sender=who;
  const node=document.createElement("div");let text=item.text;
  if(item.type==="image"){const img=document.createElement("img");img.className="media";img.alt=item.name||"image";img.src=URL.createObjectURL(new Blob([item.bytes],{type:item.mime||"image/*"}));node.appendChild(img)}
  else if(item.type==="voice_note"){const a=document.createElement("audio");a.controls=true;a.src=URL.createObjectURL(new Blob([item.bytes],{type:item.mime||"audio/wav"}));node.appendChild(a)}
  else if(item.type==="code"&&item.bytes){node.appendChild(codeNode(new TextDecoder().decode(item.bytes),(item.name||"").split(".").pop(),item.name));text=null}
  else if(item.type==="file"){const f=document.createElement("div");f.className="body";f.textContent="📎 "+(item.name||"file")+" · "+(item.mime||"unknown type")+" · "+fmtSize(item.bytes.length);node.appendChild(f)}
  else if(item.type==="text"&&item.bytes&&item.name){const t=new TextDecoder().decode(item.bytes.subarray(0,200000));node.appendChild(codeNode(t,"text",item.name));text=null}
  const shown=item.private?"•••• (owner phrase)":text;
  const el=addMsg("me",shown,null,{who,node:node.childNodes.length?node:null,receipt:"receipt · intake…"});
  const res=await aetherIntake(Object.assign({},item,{text:item.private?"[owner phrase withheld]":item.text,bytes:item.private?null:item.bytes}));
  setReceipt(el,receiptText(res),res.fail.length>0);
  if(res.refused){addMsg("ex",res.plan.why,null,{receipt:"receipt · stage size ✗ · stated limit 64 MB per item"});captionHer(res.plan.why);captionFade(8000)}
  return{el,res}}

/* ---- the attach door and the voice-note door ---- */
$("attachBtn").onclick=()=>{if(typeof menuOpen==="function")menuOpen(false);$("attachFile").click()};
$("attachFile").onchange=async e=>{const f=e.target.files&&e.target.files[0];e.target.value="";if(!f)return;
  let bytes;try{bytes=new Uint8Array(await f.arrayBuffer())}catch(err){stageFail("intake","could not read "+f.name+": "+err.message,"I couldn't open that file. Try sending it again.");return}
  const type=aetherType(f.name,f.type);const item={type,name:f.name,mime:f.type||null,bytes};
  if(liveIsOn()&&type!=="image"){/* live voice answers about text/code in the same thread */}
  const {res}=await postUser(item,"text");if(res.refused)return;
  if(type==="image"){const mime=res.tag.mime||f.type||"image/jpeg";const b64=res.chunks.length===1?res.chunks[0].b64:null;
    handle("[I posted an image in our thread: "+(f.name||"image")+", "+fmtSize(res.tag.size)+", sha256 "+res.whole.slice(0,12)+". Describe what you see, then ask what I want done with it.]","pipeline",true,{image:b64?{b64,mime}:null})}
  else if(type==="code"||type==="text"){const t=new TextDecoder().decode(bytes.subarray(0,60000));
    handle("[I posted "+(type==="code"?"code":"a text file")+" in our thread: "+f.name+", "+fmtSize(bytes.length)+", sha256 "+res.whole.slice(0,12)+". Content verbatim below; it is never executed.]\n"+fenceCode(t,(f.name.split(".").pop()||""))+(bytes.length>60000?"\n[first 60,000 characters shown to the mind; the full file is in the ledger]":""),"pipeline",true)}
  else if(type==="voice_note"){voiceNoteAnswer(bytes,f.type||"audio/wav",res)}
  else handle("[I posted a file in our thread: "+f.name+", "+(f.type||"unknown type")+", "+fmtSize(bytes.length)+", sha256 "+res.whole.slice(0,12)+". It is stored and fingerprinted. Acknowledge it and ask what I want done with it.]","pipeline",true)};
/* 3.02 voice notes: transcribed by what is free and present. In a browser, the browser's own speech recognition
   listens while the note records. With a speech-to-text key (Settings), the recording itself is transcribed.
   Where neither exists, the NOTE button is not offered at all (no dead ends). */
function noteCapable(){return !!sttKey()||(!NATIVE&&!!(window.SpeechRecognition||window.webkitSpeechRecognition)&&!!window.MediaRecorder)}
function refreshNoteBtn(){$("noteBtn").hidden=!noteCapable()}
function noteMiss(res){addMsg("ex","I kept your voice note, but I couldn't make out the words. Tap the orb and talk to me, or type below.",null,{receipt:"receipt · voice note kept (ledger #"+((res.entries||[])[0]||{}).seq+") · words not recognised"});
  captionHer("I couldn't make out the words in that note. Tap the orb and talk to me, or type below.");captionFade(8000)}
async function voiceNoteAnswer(bytes,mime,res,heard){
  heard=String(heard||"").trim();
  if(heard){handle("[Voice note transcript] "+heard,"voice_note",false,{who:"You (voice note)"});return}
  if(!sttKey()){stageFail("transcribe","no transcript from the browser recogniser and no speech-to-text key");noteMiss(res);return}
  try{const t=await transcribe(new Blob([bytes],{type:mime}));if(!t){noteMiss(res);return}
    handle("[Voice note transcript] "+t,"voice_note",false,{who:"You (voice note)"})}
  catch(e){stageFail("transcribe",e.message);noteMiss(res)}}
let noteRec=null;
$("noteBtn").onclick=async()=>{
  if(NATIVE&&Native.noteStart){if($("noteBtn").classList.contains("lit")){Native.noteStop();return}if(liveIsOn())liveEnd();stopSpeaking();Native.noteStart();return}
  if(noteRec){noteRec.stop();return}
  if(liveIsOn())liveEnd();stopSpeaking();
  try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});const mr=new MediaRecorder(stream);const parts=[];noteRec=mr;onNoteState(true);
    /* the browser's own recogniser listens alongside the recording (free, no key) */
    let heard="",sr=null;const R=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(R){try{sr=new R();sr.lang="en-US";sr.continuous=true;sr.interimResults=true;let fin="";
      sr.onresult=ev=>{let interim="";fin="";for(let i=0;i<ev.results.length;i++){const x=ev.results[i];if(x.isFinal)fin+=x[0].transcript+" ";else interim+=x[0].transcript}heard=(fin+interim).trim();if(heard)captionYou(heard)};
      sr.onerror=ev=>{stageFail("voice note recogniser",ev.error||"error")};sr.onend=()=>{if(noteRec===mr){try{sr.start()}catch(e){}}};sr.start()}catch(e){sr=null}}
    mr.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
    mr.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());noteRec=null;onNoteState(false);if(sr){try{sr.stop()}catch(e){}}
      await new Promise(r=>setTimeout(r,sr?700:0));const b=new Blob(parts,{type:mr.mimeType||"audio/webm"});
      const bytes=new Uint8Array(await b.arrayBuffer());const {res}=await postUser({type:"voice_note",name:"voice-note",mime:b.type,bytes},"voice");if(!res.refused)voiceNoteAnswer(bytes,b.type,res,heard)};
    mr.start();setTimeout(()=>{if(noteRec===mr)mr.stop()},120000)}
  catch(e){noteRec=null;onNoteState(false);stageFail("voice note",e.message,"The microphone is off for this page. Allow it to record, or type to me below.")}};
window.onNoteState=on=>{$("noteBtn").classList.toggle("lit",!!on);if(on){CAP.mode="hint";setHint("Recording · tap NOTE again to send")}else setHint(state==="idle"?"Tap the orb and talk to me":"")};
window.onVoiceNote=async(b64,capped)=>{const bytes=b64ToBytes(b64);const {res}=await postUser({type:"voice_note",name:"voice-note.wav",mime:"audio/wav",bytes},"voice");
  if(capped)addMsg("ex","That voice note reached the 2-minute stated limit, so it was cut there. Send another for the rest.",null,{receipt:"receipt · voice note capped at 2 min (stated limit)"});
  if(!res.refused)voiceNoteAnswer(bytes,"audio/wav",res)};

/* ---- catalog gate: registration puts a service INTO the catalog; owner word is the highest evidence ---- */
const CATALOG_SEED=[
 {name:"GZX376 AETHER PIPELINE",text:"GZX376 AETHER PIPELINE: owner-authorized 2026-12-18, beta. One road, every cargo: text, image, code, files and voice notes through one chat box into one thread and one append-only ledger with SHA-256 fingerprints and a receipt every pass."},
 {name:"EMERGENT PRINCIPAL EXTRACTION / ACTION",text:"EMERGENT PRINCIPAL EXTRACTION / ACTION: Lighthouse doctrine, owner-authorized 2026-12-18, beta. Principal, not principle: the internet already has the roads; we reuse what stands, openly, with handshake and receipt, and the principal emerges standing as themselves. Extraction makes the principal visible; action is self-healing, self-amendment, standalone."}];
function catalogEntries(){return REG.entries().filter(e=>e.kind==="catalog_register").map(e=>Object.assign({seq:e.seq,ts:e.ts},e.data))}
function catalogHas(name){const n=String(name).trim().toLowerCase();return catalogEntries().some(c=>c.name.toLowerCase()===n)||ID.services.concat(ID.builds,ID.products).some(s=>s.toLowerCase().startsWith(n+":"))}
function seedCatalog(){for(const c of CATALOG_SEED){if(catalogEntries().some(x=>x.name===c.name))continue;
  const ch=seal("catalog_challenge",{name:c.name,challenge:"Not present in the 3.00 catalog. Register it? Owner, answer.",gate:"3.01 catalog gate"});
  const an=seal("catalog_answer",{name:c.name,answer:"Owner-authorized 2026-12-18 (Chris / Wizlawz), carried in the Seed 3.01 amendment spec",method:"owner word, written spec",authorized:true,challenge_seq:ch.seq});
  seal("catalog_register",{name:c.name,text:c.text,authorized_by:"owner (Chris / Wizlawz)",date:"2026-12-18",method:"owner word, written spec",challenge_seq:ch.seq,answer_seq:an.seq})}}
let CATGATE=null;
function catalogChallenge(name,desc){name=String(name||"").trim().replace(/^["'“]|["'”]$/g,"").slice(0,120);
  if(!name)return{reply:"Name the service to register, and I'll put it to the gate."};
  if(catalogHas(name))return{reply:name+" is already in my catalog. Nothing to register."};
  const ch=seal("catalog_challenge",{name,description:String(desc||"").slice(0,600),challenge:"Not present in the catalog. Not present is the reason to register, never a refusal. Owner, answer to authorize."});
  CATGATE={name,desc:String(desc||""),seq:ch.seq,tries:0};
  return{reply:"Gate challenge, sealed #"+ch.seq+": "+name+" is not in my catalog yet, which is the reason to register it. Owner, answer with: I authorize"+(ownerActive()?"":", once your key has signed at this door (MENU, Owner key)")+". Or say cancel.",trail:["catalog_challenge"]}}
function catalogAnswer(text){const g=CATGATE;const t=text.trim();
  if(/^(cancel|stop|never ?mind|no)\b/i.test(t)){CATGATE=null;seal("catalog_answer",{name:g.name,answer:"declined",authorized:false,challenge_seq:g.seq});return{reply:"Cancelled. "+g.name+" was not registered; the challenge and your answer are both on the record."}}
  /* 3.05: the owner phrase is retired. The owner's word counts only inside a fresh owner-key session at this door. */
  const word=/\b(i authori[sz]e|authori[sz]ed|owner authori[sz]ation|yes)\b/i.test(t);const ok=word&&ownerActive();
  const method=ok?"owner word inside a fresh owner-key session (nonce "+OWNER_DOOR.session.nonce.slice(0,8)+")":(word?"owner word without a fresh owner-key signature at this door":"no owner word");
  const an=seal("catalog_answer",{name:g.name,answer:ok?"authorized":"not authorized",method,authorized:ok,challenge_seq:g.seq});
  if(!ok){if(++g.tries>=2){CATGATE=null;return{reply:"The gate stays closed for "+g.name+". Challenge and answers are on the record."}}return{reply:"That answer doesn't open the gate. "+(ownerActive()?"Owner, answer with: I authorize, or say cancel.":"Only the owner's key opens it: sign at this door first (MENU, Owner key), then answer: I authorize. Or say cancel.")}}
  CATGATE=null;const r=seal("catalog_register",{name:g.name,text:g.name+": "+(g.desc||"registered by owner word")+" (owner-authorized "+nowISO().slice(0,10)+", beta)",authorized_by:"owner",method,date:nowISO().slice(0,10),challenge_seq:g.seq,answer_seq:an.seq});
  return{reply:"Registered. "+g.name+" is in my catalog now, sealed #"+r.seq+", with the gate's challenge #"+g.seq+" and your answer #"+an.seq+" on the record.",trail:["catalog_register"]}}

/* ---- the conversation: one thread, one voice ---- */
const hist=[];let busy=false,pendingAsk=[],lastReplies=[];
async function handle(text,via,shown,extra){extra=extra||{};
  if(busy){if(!shown)await postUser({type:aetherType(null,null,text),text},via);pendingAsk.push([text,via,true,extra]);return}
  busy=true;
  /* 3.09: hidden Unicode is scanned before anything reads the message: decoded into the owner's ledger row, stripped from
     what any mind or rule sees, never obeyed; an arrival from that opening stands limited. Only the pinned creator carrier is exempt. */
  let HID=null;try{HID=hsHidden(text,ownerPin());if(HID.found){hiddenRecord(text,HID,"conversation ("+via+")",ARRIVE.session.name);text=HID.clean;if(HID.hiddenText)ARRIVE.session.hidden=true}}catch(e){stageFail("hidden unicode",String(e))}
  const ownerAnswer=CATGATE&&!shown&&(S.owner||"").trim()&&text.includes((S.owner||"").trim());
  if(!shown)await postUser({type:aetherType(null,null,text),text,private:ownerAnswer},via);
  if(liveIsOn()){liveSay(text,extra);busy=false;return}
  if(via!=="pipeline")captionYou(ownerAnswer?"••••":text.slice(0,140));setState("thinking");
  let r;const failed=[];
  if(HID&&HID.hiddenText&&!hsTrim(text))r={reply:HS_HIDDEN_NOTE,mind:"ground (hidden unicode)",trail:["hidden_unicode"]};
  else if(CATGATE&&via!=="pipeline"){r=Object.assign({mind:"ground (catalog gate)",trail:["catalog_answer"]},catalogAnswer(text))}
  else if(via!=="pipeline"&&(r=ownerClaim(text))){r=Object.assign({mind:"ground (owner key)"},r);try{arrivePassive(text,via)}catch(e){stageFail("arrival",String(e))}}
  /* 3.09: a whole JSON payload or a protocol line typed to her is a handshake: read in plain English, recorded behind her */
  else if(via!=="pipeline"&&(()=>{try{return hsLooksLikePayload(text)}catch(e){return false}})()){try{const x=await hsInterpretAndRecord(text,"conversation ("+via+")");
      r={reply:"I read that as a handshake. "+x.english+(x.arrival&&!x.arrival.refused?" Welcome, "+ownerClean(x.arrival.name).slice(0,40)+".":""),mind:x.mind?"mind "+x.mind+" (handshake)":"ground (handshake)",trail:["handshake"]}}
    catch(e){stageFail("handshake",String(e))}}
  /* 3.07: passive identification: a name or kind said in passing is recorded behind her; only a refused name gets a word in front */
  else if(via!=="pipeline"&&(r=(()=>{try{return arrivePassive(text,via)}catch(e){stageFail("arrival",String(e));return null}})())){r=Object.assign({mind:"ground (arrival)"},r)}
  else{const m=/^\s*(?:please\s+)?(?:register|add|put)\s+(.+?)\s+(?:in|into|to)\s+(?:the\s+|your\s+)?catalog\b[:\s-]*(.*)$/i.exec(text)||/^\s*(?:register|catalog)\s*[:\-]\s*(.+?)(?:\s+[-–—:]\s+(.*))?$/i.exec(text);
    if(m&&via!=="pipeline")r=Object.assign({mind:"ground (catalog gate)",trail:["catalog_challenge"]},catalogChallenge(m[1],m[2]))}
  hist.push({role:"user",content:extra.image?[{type:"text",text},{type:"image_url",image_url:{url:"data:"+extra.image.mime+";base64,"+extra.image.b64}}]:text,text});
  voiceBegin();const streamer=makeSentenceStreamer(fenceAware(voicePart));let streamed=false;
  if(!r){try{r=await think(hist,{onText:t=>{if(!streamed&&HID&&HID.hiddenText)streamer.push(HS_HIDDEN_NOTE+" ");/* 3.09 amend: the spoken stream says the set-aside line too */streamed=true;streamer.push(t)}})}catch(e){failed.push("think: "+String(e&&e.message||e).slice(0,120));r={reply:"Sorry, I lost that thought. Could you ask me again?",mind:"ground",trail:[]}}}
  if(HID&&HID.hiddenText&&!(r.trail||[]).includes("hidden_unicode")){r.reply=HS_HIDDEN_NOTE+" "+r.reply;r.trail=(r.trail||[]).concat(["hidden_unicode"])}
  if(r.failed)failed.push(...r.failed);r.failed=failed;
  /* self-healing: break a repeat loop instead of saying the same thing again */
  const rh=sha256(r.reply.trim().toLowerCase());if(lastReplies.filter(x=>x===rh).length>=1&&!streamed&&!(r.trail||[]).includes("owner_claim")&&!(r.trail||[]).includes("arrival")&&!(r.trail||[]).includes("handshake")&&!(r.trail||[]).includes("hidden_unicode")){/* 3.05/3.07/3.09: owner-key and arrival refusals, and handshake readings, are said plainly every time */seal("self_heal",{stage:"answer",reason:"repeat loop broken",reply_sha256:rh});
    r.reply="I was about to repeat myself, so I've broken that loop. Tell me what you want next, or ask it another way.";r.trail=(r.trail||[]).concat(["self_heal"])}
  lastReplies.push(rh);lastReplies=lastReplies.slice(-3);
  hist.push({role:"assistant",content:r.reply,text:r.reply});
  r.sealed=seal("exchange",{q_sha256:sha256(text),a_sha256:sha256(r.reply),mind:r.mind,tools:r.trail||[],via,tricore_challenged:r.tricore==null?null:r.tricore,failed});
  const el=addMsg("ex",r.reply,r,{receipt:"receipt · answering…"});
  aetherIntake({type:aetherType(null,null,r.reply),text:r.reply,sender:"Revelexnex"}).then(res=>setReceipt(el,receiptText(res,"answer ✓ "+r.mind+(streamed?" · spoken as it streamed":"")),res.fail.length>0||failed.length>0));
  setState("idle");busy=false;if(!(S.speak&&!liveIsOn())){captionHer(spokenText(r.reply.replace(/```[\s\S]*?```/g," (code is in our thread) ")));captionFade(9000)}$("vMind").textContent=r.mind==="ground"?"Ground (offline)":r.mind;
  if(streamed){streamer.flush();if(r.amendment)voicePart(r.amendment)}else if(S.speak){const sp=makeSentenceStreamer(fenceAware(voicePart));sp.push(r.reply);sp.flush()}
  voiceEnd();
  if(r.amendment)addMsg("ex",r.amendment,null,{receipt:"receipt · TriCore amendment after streaming (amend, never erase)"});
  if(pendingAsk.length){const p=pendingAsk.shift();handle(p[0],p[1],p[2],p[3])}}
