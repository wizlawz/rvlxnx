/* =========================================================
   OWNER KEY (3.05)
   Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (node + headless Chromium
   WebCrypto vectors shared with the plain-JDK verifier and the Java door; the phone's Keystore half is NOT phone-verified).
   Run: part of the RVLXNX page (app 3.05+, and every web door: wizlawz.github.io/rvlxnx/3.05/, /3.06/).
   3.06 amendment: owner-key records are also plain TSV rows (ownerSeal), the same rows the Java door writes. Works with: OwnerVerify.java,
   OwnerKey.java, WWOSS.java, the owner's unicode-carrier.py. Questions or changes: bring them back to Hark. Always in beta. Show the work.

   Law (Wizlawz, 2026-12-19 19:41/19:42 CST, amendment entered beside the earlier carrier law, kept):
   - Public peg 0oo0o00o identifies the creator. Typing it grants NOTHING.
   - The phone keeps a private key in its hardware (Android Keystore: StrongBox if present, else TEE). It never leaves.
   - Each door issues a fresh challenge (timestamp, nonce, place, door). The phone signs it. The door verifies against the
     Unicode carrier's public half. An old signature replayed fails: one answer per challenge, inside 5 minutes.
   - Owner ALL ACCESS opens only after a valid fresh signature, and only for the CREATOR's carrier, which is pinned in
     wizlawz/rvlxnx (owner/carrier.txt). A key someone else enrolls on their own phone is theirs, not the creator's.
   ========================================================= */
/*OWNER-BEGIN*/
const OWNER_PEG="0oo0o00o",OWNER_HEAD="RVLXNX OWNER CHALLENGE v1",OWNER_SIG_HEAD="RVLXNX OWNER SIGNATURE v1";
const OWNER_TTL_MS=300000,OWNER_SESSION_MS=1800000;
/* same as the owner's unicode-carrier.py: peg + one variation selector U+FE00..U+FE0F per nibble, high nibble first */
function carrierEncode(bytes){let s=OWNER_PEG;for(const b of bytes)s+=String.fromCharCode(0xFE00+(b>>4),0xFE00+(b&15));return s}
function carrierDecode(s){const n=[];s=String(s||"");for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);if(c>=0xFE00&&c<=0xFE0F)n.push(c-0xFE00)}
  const out=new Uint8Array(n.length>>1);for(let i=0;i+1<n.length;i+=2)out[i>>1]=(n[i]<<4)|n[i+1];return out}
const jtrim=s=>String(s).replace(/^[\x00-\x20]+|[\x00-\x20]+$/g,"");   /* Java's String.trim(), so every door trims alike */
function carrierVisible(s){let o="";s=String(s||"");for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);if(c<0xFE00||c>0xFE0F)o+=s[i]}return jtrim(o)}
function ownerClean(s){return jtrim(String(s==null?"":s).replace(/[\r\n\t\uFE00-\uFE0F\u200B-\u200D\u2060\uFEFF]/g," "))}
function challengeText(c){return OWNER_HEAD+"\npeg="+OWNER_PEG+"\nts="+c.ts+"\nnonce="+c.nonce+"\nplace="+ownerClean(c.place)+"\ndoor="+ownerClean(c.door)}
function parseChallenge(text){if(typeof text!=="string")return null;const l=text.replace(/\r\n/g,"\n").split("\n");
  if(l.length!==6||l[0]!==OWNER_HEAD)return null;const keys=["peg","ts","nonce","place","door"],m={};
  for(let i=0;i<5;i++){if(!l[i+1].startsWith(keys[i]+"="))return null;m[keys[i]]=l[i+1].slice(keys[i].length+1)}
  if(m.peg!==OWNER_PEG||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(m.ts)||!/^[0-9a-f]{32}$/.test(m.nonce)||!m.place||!m.door)return null;return m}
function signatureBlock(nonce,sig){return OWNER_SIG_HEAD+"\nnonce="+nonce+"\nsig="+sig}
function parseSignatureBlock(text){let nonce=null,sig=null,head=false;
  for(const raw of String(text||"").replace(/\r/g,"").split("\n")){const l=jtrim(raw);if(l===OWNER_SIG_HEAD)head=true;else if(l.startsWith("nonce="))nonce=jtrim(l.slice(6));else if(l.startsWith("sig="))sig=jtrim(l.slice(4))}
  if(!head||!nonce||!sig||!/^[0-9a-f]{32}$/.test(nonce)||!/^[A-Za-z0-9+/=]{16,200}$/.test(sig))return null;return{nonce,sig}}
function b64bytes(b){const s=atob(b);const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
function bytesHex(u){return Array.from(u,x=>x.toString(16).padStart(2,"0")).join("")}
/* Android and Java sign in DER; WebCrypto wants r||s (32 + 32). Strict DER walk, or null. */
function derToRaw(der){try{let i=0;if(der[i++]!==0x30)return null;let len=der[i++];if(len&0x80){const n=len&0x7f;len=0;for(let k=0;k<n;k++)len=(len<<8)|der[i++]}
  if(i+len!==der.length)return null;const out=new Uint8Array(64);
  for(let part=0;part<2;part++){if(der[i++]!==0x02)return null;let l=der[i++];let v=der.slice(i,i+l);i+=l;while(v.length>1&&v[0]===0)v=v.slice(1);if(v.length>32)return null;out.set(v,32*part+32-v.length)}
  return i===der.length?out:null}catch(e){return null}}
/* The web door's verifier (WebCrypto). Same answer as OwnerVerify.verify() in Java for the same carrier text. */
async function verifyOwnerSig(carrier,text,sigB64){
  if(!parseChallenge(text))return{ok:false,why:"not a well-formed owner challenge"};
  if(!carrier)return{ok:false,why:"no carrier"};
  if(carrierVisible(carrier)!==OWNER_PEG)return{ok:false,why:"the visible text is not the peg 0oo0o00o"};
  const spki=carrierDecode(carrier);if(!spki.length)return{ok:false,why:"the peg alone carries no key (typing 0oo0o00o proves nothing)"};
  const C=(typeof crypto!=="undefined"&&crypto.subtle)?crypto:null;if(!C)return{ok:false,why:"this browser has no WebCrypto here",unavailable:true};
  let key;try{key=await C.subtle.importKey("spki",spki,{name:"ECDSA",namedCurve:"P-256"},false,["verify"])}catch(e){return{ok:false,why:"the carried bytes are not an EC P-256 public key"}}
  let der;try{der=b64bytes(jtrim(sigB64))}catch(e){return{ok:false,why:"signature unreadable"}}
  const raw=derToRaw(der);if(!raw)return{ok:false,why:"signature unreadable (not DER)"};
  const ok=await C.subtle.verify({name:"ECDSA",hash:"SHA-256"},key,raw,new TextEncoder().encode(text));
  return ok?{ok:true}:{ok:false,why:"signature does not match the carrier's key for this challenge"}}
/* A door: issues fresh challenges and takes ONE answer per challenge. Its memory is its ledger (o.history), plain records.
   o: {door, place, now()->ms, rand(n)->Uint8Array, record(kind,data), history()->[{kind,data}], pin()->carrier|"", verifiers:[async(c,t,s)->{ok,why,name}], ttl} */
function makeOwnerDoor(o){const ttl=o.ttl||OWNER_TTL_MS;const D={session:null};
  D.issue=()=>{const ts=new Date(o.now()).toISOString(),nonce=bytesHex(o.rand(16));const text=challengeText({ts,nonce,place:o.place,door:o.door});
    o.record("owner_challenge",{nonce,ts,place:ownerClean(o.place),door:ownerClean(o.door),text});return text};
  D.answer=async(block)=>{const refuse=(why,nonce,burn)=>{o.record("owner_refused",{nonce:nonce||null,why,door:ownerClean(o.door),answered:!!burn});return{ok:false,why}};
    const p=parseSignatureBlock(block);if(!p)return refuse("not an owner signature answer (RVLXNX OWNER SIGNATURE v1 / nonce= / sig=)");
    const h=o.history();const ch=h.find(e=>e.kind==="owner_challenge"&&e.data&&e.data.nonce===p.nonce);
    if(!ch)return refuse("this door never issued that challenge",p.nonce,false);
    if(ch.data.door!==ownerClean(o.door)||ch.data.place!==ownerClean(o.place))return refuse("that challenge belongs to another door",p.nonce,false);
    if(h.some(e=>(e.kind==="owner_verified"||(e.kind==="owner_refused"&&e.data&&e.data.answered))&&e.data&&e.data.nonce===p.nonce))return refuse("replay: that challenge was already answered once",p.nonce,false);
    const age=o.now()-Date.parse(ch.data.ts);if(!(age<=ttl&&age>=-60000))return refuse("expired: the challenge is "+Math.round(age/1000)+" s old (window "+Math.round(ttl/1000)+" s)",p.nonce,true);
    const carrier=o.pin();if(!carrier)return refuse("no creator carrier is pinned at this door yet",p.nonce,true);
    const used=[];for(const v of o.verifiers){const r=await v(carrier,ch.data.text,p.sig);if(r.unavailable)continue;used.push(r.name||"verifier");if(!r.ok)return refuse(r.why+" ("+(r.name||"verifier")+")",p.nonce,true)}
    if(!used.length)return refuse("no verifier could run at this door",p.nonce,true);
    const at=o.now();D.session={nonce:p.nonce,door:ownerClean(o.door),place:ownerClean(o.place),at,until:at+OWNER_SESSION_MS,verifiers:used};
    o.record("owner_verified",{nonce:p.nonce,door:ownerClean(o.door),place:ownerClean(o.place),verifiers:used,standing:"ALL ACCESS",until:new Date(at+OWNER_SESSION_MS).toISOString()});
    return{ok:true,session:D.session}};
  D.active=()=>!!(D.session&&o.now()<D.session.until);
  D.end=why=>{if(D.session){o.record("owner_session_end",{nonce:D.session.nonce,why:why||"ended"});D.session=null}};
  return D}
/*OWNER-END*/

/* ---------- the door in this page: app door or web door ---------- */
const OWNER_PIN_URL="https://wizlawz.github.io/rvlxnx/owner/carrier.txt";
const OWNER_CARRIER_PINNED="";/* baked creator carrier: empty until Wizlawz enrolls on his phone and the carrier is pinned */
/* 3.06: every owner-key record is sealed in the registry AND written as a plain TSV row (27-plain-ledger.js) */
function ownerSeal(k,d){const e=seal(k,d);try{if(typeof ownerTsv==="function")ownerTsv(k,d)}catch(x){}return e}
const OWNER={pin:store.get("ex.ownerPin",null),key:null,last:null,pendingSign:{},seq:0};
function ownerPin(){const b=jtrim(OWNER_CARRIER_PINNED);if(b)return b;return OWNER.pin&&OWNER.pin.carrier||""}
function ownerDoorPlace(){try{return NATIVE?"RVLXNX app · com.wizlawz.excelsior":(location.origin&&location.origin!=="null"?location.origin+location.pathname:"local page")}catch(e){return "local page"}}
const OWNER_VERIFIERS=[async(c,t,s)=>Object.assign({name:"webcrypto"},await verifyOwnerSig(c,t,s))];
if(NATIVE&&typeof Native.ownerVerify==="function")OWNER_VERIFIERS.push(async(c,t,s)=>{let r="";try{r=Native.ownerVerify(c,t,s)}catch(e){r="plain-JDK verifier failed: "+e}return r==="ok"?{ok:true,name:"plain-JDK"}:{ok:false,why:r,name:"plain-JDK"}});
const OWNER_DOOR=makeOwnerDoor({door:NATIVE?"android-app":"web",place:ownerDoorPlace(),now:()=>Date.now(),
  rand:n=>crypto.getRandomValues(new Uint8Array(n)),record:(k,d)=>ownerSeal(k,d),history:()=>REG.entries(),pin:ownerPin,verifiers:OWNER_VERIFIERS});
function ownerActive(){return OWNER_DOOR.active()}
function ownerHasKey(){return NATIVE&&typeof Native.ownerKeyStatus==="function"}
function ownerKeyStatus(){if(!ownerHasKey())return null;try{OWNER.key=JSON.parse(Native.ownerKeyStatus())}catch(e){OWNER.key={error:String(e)}}return OWNER.key}
/* The pin comes from the owner's repo (root of trust). Network truth wins when reachable; offline keeps the last pin. */
async function ownerPinRefresh(){if(jtrim(OWNER_CARRIER_PINNED))return;
  const r=await http("GET",OWNER_PIN_URL+"?t="+Date.now(),{});const prev=ownerPin();
  if(r.code===200){const line=jtrim(String(r.body).split("\n")[0]);let ok=carrierVisible(line)===OWNER_PEG&&carrierDecode(line).length>=64;
    /* 3.09 amend: pinned only when the carried bytes really are an EC P-256 key (the Java door's verifiedPin rule), so a forged pin exempts nothing */
    if(ok&&typeof crypto!=="undefined"&&crypto.subtle){try{await crypto.subtle.importKey("spki",carrierDecode(line),{name:"ECDSA",namedCurve:"P-256"},false,["verify"])}catch(e){ok=false}}
    OWNER.pin=ok?{carrier:line,fetched_at:nowISO(),source:OWNER_PIN_URL}:null}
  else if(r.code===404)OWNER.pin=null;else return;
  store.set("ex.ownerPin",OWNER.pin);if(ownerPin()!==prev)ownerSeal("owner_pin",{pinned:!!ownerPin(),spki_sha256:ownerPin()?sha256Hex(carrierDecode(ownerPin())):null,source:OWNER_PIN_URL});
  if(typeof renderOwner==="function")renderOwner()}
function sha256Hex(u8){return sha256(u8 instanceof Uint8Array?u8:new Uint8Array(u8))}
/* the phone signs inside its hardware; the answer comes back on onOwnerSigned */
function ownerSignHere(text){return new Promise(res=>{const id="o"+(++OWNER.seq);OWNER.pendingSign[id]=res;try{Native.ownerSign(id,text)}catch(e){delete OWNER.pendingSign[id];res({sig:"",why:String(e)})}})}
window.onOwnerSigned=(id,sig,why)=>{const p=OWNER.pendingSign[id];if(p){delete OWNER.pendingSign[id];p({sig,why})}};
window.onOwnerKey=(id,json)=>{let j={};try{j=JSON.parse(json)}catch(e){j={error:json}}OWNER.key=j;
  if(j.carrier&&!j.note)ownerSeal("owner_enrolled",{carrier:j.carrier,spki_sha256:j.spki_sha256,level:j.level,lock_gate:!!j.lockGate,requested:j.requested||null,fallbacks:j.fallbacks||null});
  if(j.error)stageFail("owner key",j.error);renderOwner()};
/* Prove the owner at THIS door with THIS phone's key: issue, sign in hardware, verify (WebCrypto + plain JDK). */
async function ownerProveHere(){if(!ownerHasKey())return{ok:false,why:"this door has no hardware key (prove from the phone app)"};
  const k=ownerKeyStatus();if(!k||!k.enrolled)return{ok:false,why:"no owner key on this phone yet (MENU › OWNER KEY › ENROLL)"};
  const text=OWNER_DOOR.issue();const s=await ownerSignHere(text);
  if(!s.sig){const p=parseChallenge(text);ownerSeal("owner_refused",{nonce:p.nonce,why:"not signed: "+s.why,door:"android-app",answered:true});return{ok:false,why:"not signed: "+s.why}}
  return OWNER_DOOR.answer(signatureBlock(parseChallenge(text).nonce,s.sig))}
/* An owner claim in conversation. Typing the peg or the name grants nothing; only a fresh signature does. */
const OWNER_CLAIM=/\b0oo0o00o\b|\b(?:i am|i['\u2019]m|im|this is|it['\u2019]?s)\s+(?:wizlawz|wizlaws|your creator|your owner)\b|\b(?:i am|i['\u2019]m|this is|it['\u2019]?s)\s+(?:the owner|the creator)\s*(?:[.!,]|$)/i;/* 3.07: phone keyboards type \u2019 */
function ownerClaim(text){if(!OWNER_CLAIM.test(text)||ownerActive())return null;
  const k=ownerHasKey()?ownerKeyStatus():null,pin=ownerPin();
  if(k&&k.enrolled&&pin&&k.carrier===pin){ownerSeal("owner_claim",{text_sha256:sha256(text),outcome:"signing asked of this phone's key"});
    setTimeout(async()=>{const r=await ownerProveHere();const line=r.ok?"Signature verified. Welcome back, Wizlawz. All access is open at this door until "+clockTime(new Date(r.session.until).toISOString())+".":"That signature didn't open the door: "+r.why+".";
      addMsg("ex",line,null,{receipt:"receipt · owner key · "+(r.ok?"verified ("+r.session.verifiers.join(" + ")+")":"refused")});
      if(r.ok&&typeof arriveRecord==="function")arriveRecord({name:"Wizlawz",kind:"organic",what:""},"owner key signature");/* 3.07: his arrival, with creator standing */if(S.speak)say(line);else{captionHer(line);captionFade(9000)}renderOwner()},50);
    return{reply:"Then sign for me with your key. Your phone will ask for its own lock.",trail:["owner_claim"]}}
  ownerSeal("owner_claim",{text_sha256:sha256(text),outcome:"refused: no fresh signature"+(k&&k.enrolled&&!pin?" (creator carrier not pinned yet)":"")});
  return{reply:"Creator rank opens only with the owner key's fresh signature. Typing the peg proves nothing, and I can't take the name on its word. You're welcome here all the same. What can I do for you?",trail:["owner_claim"]}}
/* ---------- MENU › OWNER KEY ---------- */
function ownerRow(k,v,cls){return '<div class="orow"><div class="ok-k">'+esc(k)+'</div><div'+(cls?' class="'+cls+'"':'')+'>'+esc(v)+'</div></div>'}
function carrierSummary(c){const u=carrierDecode(c);return OWNER_PEG+" + "+u.length+"-byte public key as "+(u.length*2)+" invisible selectors · sha256 "+sha256Hex(u).slice(0,16)}
function renderOwner(){const el=$("ownStatus");if(!el)return;const k=ownerHasKey()?ownerKeyStatus():null,pin=ownerPin();let h="";
  h+=ownerRow("Public peg",OWNER_PEG+" (identifies the creator; typing it grants nothing)");
  h+=ownerRow("Creator carrier pinned",pin?"yes · "+carrierSummary(pin):"not yet (owner/carrier.txt in wizlawz/rvlxnx)",pin?"ok":"warn");
  if(ownerHasKey()){if(k&&k.enrolled){h+=ownerRow("This phone's key","enrolled · "+k.level+" · "+(k.lockGate?"needs the phone's own lock to sign":"no phone lock set: the key signs without one"),"ok");
      h+=ownerRow("This phone's key is the creator's",pin?(k.carrier===pin?"yes":"no: this phone's key is not the pinned creator key"):"unknown until the carrier is pinned",pin&&k.carrier===pin?"ok":"warn")}
    else h+=ownerRow("This phone's key",k&&k.error?"unavailable: "+k.error:"not enrolled",k&&k.error?"bad":"warn")}
  else h+=ownerRow("This door","web door: verifies signatures made on the owner's phone");
  const s=OWNER_DOOR.session;h+=ownerRow("Owner session",ownerActive()?"ALL ACCESS at this door until "+clockTime(new Date(s.until).toISOString())+" ("+s.verifiers.join(" + ")+")":"none",ownerActive()?"ok":"");
  el.innerHTML=h;
  const en=!!(k&&k.enrolled);$("ownPhone").hidden=!ownerHasKey();$("bOwnEnroll").hidden=en||!ownerHasKey();$("bOwnCopy").hidden=!en;$("bOwnProve").hidden=!en;$("bOwnEnd").hidden=!ownerActive()}
function ownerCopy(text,done){const fin=()=>{if(done)done()};try{if(NATIVE&&typeof Native.copy==="function"){Native.copy(text);fin();return}}catch(e){}
  try{navigator.clipboard.writeText(text).then(fin,()=>{window.prompt("Copy:",text);fin()})}catch(e){window.prompt("Copy:",text);fin()}}
function bindOwner(){if(!$("ownStatus"))return;
  $("bOwnEnroll").onclick=()=>{$("ownResult").textContent="Making the key inside this phone's hardware…";try{Native.ownerEnroll("e"+(++OWNER.seq))}catch(e){$("ownResult").textContent="Enrollment failed: "+e}};
  $("bOwnCopy").onclick=()=>{const k=ownerKeyStatus();if(k&&k.carrier)ownerCopy(k.carrier,()=>{$("ownResult").innerHTML='<span class="ok">Carrier copied: the peg with the public half riding invisibly behind it. Pin it as owner/carrier.txt in wizlawz/rvlxnx, or bring it to Hark.</span>'})};
  $("bOwnProve").onclick=async()=>{$("ownResult").textContent="Signing this door's fresh challenge…";const r=await ownerProveHere();$("ownResult").innerHTML=r.ok?'<span class="ok">Verified ('+esc(r.session.verifiers.join(" + "))+'). ALL ACCESS at this door until '+esc(clockTime(new Date(r.session.until).toISOString()))+'.</span>':'<span class="warn">Refused: '+esc(r.why)+'</span>';renderOwner()};
  $("bOwnEnd").onclick=()=>{OWNER_DOOR.end("owner ended it");$("ownResult").textContent="Owner session ended at this door.";renderOwner()};
  $("bOwnSignOther").onclick=async()=>{const t=String($("ownOther").value||"").replace(/\r\n/g,"\n").replace(/^\s+|\s+$/g,"");const c=parseChallenge(t);
    if(!c){$("ownOtherOut").innerHTML='<span class="warn">That is not a door challenge. The key signs nothing else.</span>';return}
    const age=Date.now()-Date.parse(c.ts);if(Math.abs(age)>600000){$("ownOtherOut").innerHTML='<span class="warn">That challenge is '+Math.round(age/60000)+' min old. Ask the door for a fresh one.</span>';return}
    $("ownOtherOut").textContent="Signing for door "+c.door+" at "+c.place+"…";const s=await ownerSignHere(t);
    if(!s.sig){$("ownOtherOut").innerHTML='<span class="warn">Not signed: '+esc(s.why)+'</span>';return}
    const block=signatureBlock(c.nonce,s.sig);ownerSeal("owner_signed_for_door",{nonce:c.nonce,door:c.door,place:c.place,ts:c.ts});
    $("ownOtherOut").innerHTML='<pre class="mono" style="white-space:pre-wrap;word-break:break-all">'+esc(block)+'</pre>';ownerCopy(block,()=>{$("ownOtherOut").insertAdjacentHTML("beforeend",'<span class="ok">Answer copied. Paste it into that door.</span>')})};
  $("bOwnIssue").onclick=()=>{const t=OWNER_DOOR.issue();$("ownChal").textContent=t;$("ownDoorOut").textContent="Fresh challenge issued. It is good for one answer within 5 minutes.";ownerCopy(t,()=>{$("ownDoorOut").textContent="Challenge copied. Sign it on the owner's phone (MENU › OWNER KEY › SIGN ANOTHER DOOR'S CHALLENGE), then paste the answer below."})};
  $("bOwnVerify").onclick=async()=>{const r=await OWNER_DOOR.answer($("ownAnswer").value);$("ownAnswer").value="";
    $("ownDoorOut").innerHTML=r.ok?'<span class="ok">Verified ('+esc(r.session.verifiers.join(" + "))+'). ALL ACCESS at this door until '+esc(clockTime(new Date(r.session.until).toISOString()))+'.</span>':'<span class="warn">Refused: '+esc(r.why)+'</span>';renderOwner()}}
