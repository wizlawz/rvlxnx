/* =========================================================
   Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.01 (beta).
   Built: 2026-12-18. Status: unit-tested in node (see tests/); untested on the phone.
   Works with: Unified Bridge v0.5 header; Seed 3.01 spec. Questions or changes: bring them back to Hark.
   Always in beta. Show the work.
   Pure modules (no DOM): ledger, AETHER intake helpers, visemes. Tested in node from this exact text.
   ========================================================= */
/*LEDGER-BEGIN*/
/* Append-only SHA-256 hash-chained ledger. Fully autonomous:
   - verify after every append and at boot ("Last verify: PASS n entries, head <hash>")
   - truncation anchor: the last sealed seq+hash is kept apart, so a chopped tail is caught too
   - a real break is KEPT ASIDE whole (never erased) and a fresh chain starts with an integrity_break entry
   - tamper drill runs on a throwaway in-memory COPY only; the real ledger is never touched
   - lineage backup (JSONL) is handed to the host on every change */
function makeLedger(o){
  const GEN="0".repeat(64);
  const L={name:o.name,chain:o.store.get(o.key,[])||[],kept:o.store.get(o.key+".kept",[])||[],lastVerify:null,lastDrill:null,lastBackup:null,storeOk:true};
  const hashOf=e=>o.sha256(o.canon({seq:e.seq,ts:e.ts,kind:e.kind,data:e.data,prev:e.prev}));
  function verifyChain(chain){let prev=GEN;
    for(let i=0;i<chain.length;i++){const e=chain[i];
      if(!e||typeof e!=="object"||e.prev!==prev||e.hash!==hashOf(e)||(i>0&&e.seq!==chain[i-1].seq+1))return{ok:false,at:e&&e.seq!=null?e.seq:i+1,index:i,verified:i};
      prev=e.hash}
    return{ok:true,verified:chain.length,head:prev}}
  function head(){return L.chain.length?L.chain[L.chain.length-1].hash:GEN}
  function save(){const a=o.store.set(o.key,L.chain);const b=o.store.set(o.key+".anchor",L.chain.length?{seq:L.chain[L.chain.length-1].seq,hash:head()}:null);L.storeOk=a!==false&&b!==false;return L.storeOk}
  function anchorCheck(v){if(!v.ok)return v;const a=o.store.get(o.key+".anchor",null);if(!a)return v;const t=L.chain[L.chain.length-1];
    if(!t||t.seq<a.seq||(t.seq===a.seq&&t.hash!==a.hash))return{ok:false,at:a.seq,verified:v.verified,truncated:true};return v}
  function rawAppend(kind,data){const last=L.chain[L.chain.length-1];
    const e={seq:last?last.seq+1:1,ts:o.now(),kind,data,prev:head()};e.hash=hashOf(e);L.chain.push(e);save();return e}
  function keepAside(v){const broken=L.chain;
    L.kept.push({kept_at:o.now(),broken_at_seq:v.at,truncated:!!v.truncated,entries:broken});o.store.set(o.key+".kept",L.kept);
    L.chain=[];o.store.set(o.key+".anchor",null);
    rawAppend("integrity_break",{broken_at_seq:v.at,truncated:!!v.truncated,kept_entries:broken.length,last_good_hash:v.verified?broken[v.verified-1].hash:GEN})}
  function verify(){let v=anchorCheck(verifyChain(L.chain));let broke=null;
    if(!v.ok){broke={at:v.at,truncated:!!v.truncated};keepAside(v);v=verifyChain(L.chain)}
    L.lastVerify={ok:v.ok&&!broke,pass:v.ok,n:L.chain.length,head:head(),time:o.now(),broke};return L.lastVerify}
  function jsonl(list){return (list||L.chain).map(e=>JSON.stringify(e)).join("\n")+((list||L.chain).length?"\n":"")}
  function backup(){if(!o.backup)return null;
    try{const r=o.backup(o.name,jsonl(),{entries:L.chain.length,head:head(),kept:L.kept.length?jsonl(L.kept):"",time:o.now()});
      L.lastBackup={ok:r!==false,queued:true,time:o.now(),entries:L.chain.length}}catch(e){L.lastBackup={ok:false,time:o.now(),why:String(e&&e.message||e)}}
    return L.lastBackup}
  function append(kind,data){const e=rawAppend(kind,data);verify();backup();if(o.onChange)o.onChange(L,e);return e}
  function drill(){ /* throwaway in-memory copy only */
    const before=head(),n=L.chain.length,snapshot=JSON.stringify(L.chain);
    let copy=JSON.parse(snapshot),synthetic=false;
    if(copy.length<3){synthetic=true;copy=[];let prev=GEN;for(let i=1;i<=3;i++){const e={seq:i,ts:"drill",kind:"drill",data:{i},prev};e.hash=hashOf(e);copy.push(e);prev=e.hash}}
    const clean=verifyChain(copy).ok,i=Math.floor(copy.length/2),cl=x=>JSON.parse(JSON.stringify(x));
    const t1=cl(copy);t1[i].data={tampered:true};const c1=verifyChain(t1);
    const t2=cl(copy);t2.splice(i,1);const c2=verifyChain(t2);
    const t3=cl(copy);t3[i].hash="f".repeat(64);const c3=verifyChain(t3);
    const t4=cl(copy);const sw=t4[i];t4[i]=t4[i-1];t4[i-1]=sw;const c4=verifyChain(t4);
    const untouched=head()===before&&L.chain.length===n&&JSON.stringify(L.chain)===snapshot;
    const ok=clean&&!c1.ok&&!c2.ok&&!c3.ok&&!c4.ok&&untouched;
    L.lastDrill={ok,time:o.now(),copy_entries:copy.length,synthetic,caught:{edit:c1.ok?null:c1.at,deletion:c2.ok?null:c2.at,forged_hash:c3.ok?null:c3.at,reorder:c4.ok?null:c4.at},real_untouched:untouched,real_head:before};
    return L.lastDrill}
  function boot(){const v=verify();backup();const d=drill();if(o.onChange)o.onChange(L,null);return{verify:v,drill:d}}
  return{L,append,verify,verifyChain,drill,head,jsonl,backup,boot,hashOf,entries:()=>L.chain}}
function datedName(name,iso){return name+"-"+String(iso).slice(0,10)+".jsonl"}
/*LEDGER-END*/

/*AETHER-BEGIN*/
/* GZX376 AETHER PIPELINE helpers: one door for text, image, code, file, voice note. */
const AETHER={LIMIT:4*1024*1024,CHUNK:1024*1024,HARD:64*1024*1024,
  LIMIT_TEXT:"4 MB per piece; images over it are compressed, other items are chunked into 1 MB pieces; 64 MB per item"};
const CODE_EXT=/\.(js|mjs|ts|tsx|jsx|py|java|kt|c|h|cc|cpp|hpp|cs|go|rs|rb|php|sh|bash|ps1|bat|bas|lua|swift|sql|html?|css|scss|json|xml|ya?ml|toml|ini|gradle|md)$/i;
function aetherType(name,mime,text){name=name||"";mime=mime||"";
  if(/^image\//.test(mime))return"image";
  if(/^audio\//.test(mime))return"voice_note";
  if(CODE_EXT.test(name))return"code";
  if(text!=null){if(/```|~~~/.test(text))return"code";return"text"}
  if(/^text\//.test(mime)||/\.(txt|csv|log)$/i.test(name))return"text";
  return"file"}
function aetherPlan(size,type){
  if(size>AETHER.HARD)return{refuse:true,mode:"refuse",why:"Over the stated limit of 64 MB for one item. Split it and send the parts; each part is taken."};
  if(size<=AETHER.LIMIT)return{mode:"whole",chunks:1};
  if(type==="image")return{mode:"compress",chunks:1,target:AETHER.LIMIT,note:"Image over 4 MB: compressed to fit (stated limit 4 MB per piece)."};
  const n=Math.ceil(size/AETHER.CHUNK);
  return{mode:"chunk",chunks:n,chunkSize:AETHER.CHUNK,note:"Over 4 MB: taken as "+n+" chunks of 1 MB (stated limit 4 MB per piece)."}}
function aetherTag(o){return{type:o.type,time:o.time,sender:o.sender,size:o.size,name:o.name||null,mime:o.mime||null}}
function bytesToB64(u8){let s="";for(let i=0;i<u8.length;i+=32768)s+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));return btoa(s)}
function b64ToBytes(b){const s=atob(b);const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
function utf8(t){return new TextEncoder().encode(String(t))}
/* Split text into prose and fenced code, verbatim. Code is only ever shown as text, never run. */
function splitFences(text){const out=[];const re=/(```|~~~)([^\n`]*)\n([\s\S]*?)\n?\1/g;let last=0,m;
  while((m=re.exec(text))){if(m.index>last)out.push({code:false,text:text.slice(last,m.index)});out.push({code:true,lang:m[2].trim(),text:m[3]});last=re.lastIndex}
  if(last<text.length)out.push({code:false,text:text.slice(last)});return out}
function fenceCode(text,lang){const f=/```/.test(text)?"~~~":"```";return f+(lang||"")+"\n"+text+"\n"+f}
/*AETHER-END*/

/*VISEME-BEGIN*/
/* Lip sync from the words she is actually saying: letter-cluster -> viseme table, interpolated over each word.
   [open, wide]: open 0..1 jaw; wide -1 rounded .. +1 spread. Amplitude is only the fallback. */
const VISEMES={REST:[0,0],AI:[.78,.35],E:[.45,.65],O:[.62,-.55],U:[.32,-.85],MBP:[0,-.05],FV:[.12,.25],L:[.38,.2],WQ:[.22,-.95],TH:[.22,.15],SH:[.28,-.45],CONS:[.26,.1]};
const VIS_TWO={th:"TH",sh:"SH",ch:"SH",zh:"SH",ph:"FV",wh:"WQ",qu:"WQ",oo:"U",ou:"O",ow:"O",oa:"O",ee:"E",ea:"E",ie:"E",ei:"E",ai:"AI",ay:"AI",au:"O",aw:"O",oi:"O",oy:"O",ll:"L"};
const VIS_ONE={a:"AI",i:"AI",e:"E",y:"E",o:"O",u:"U",m:"MBP",b:"MBP",p:"MBP",f:"FV",v:"FV",l:"L",w:"WQ",q:"WQ"};
function wordVisemes(word){const w=String(word||"").toLowerCase().replace(/[^a-z]/g,"");const out=[];let i=0;
  while(i<w.length){const d=w.substr(i,2);if(VIS_TWO[d]){out.push(VIS_TWO[d]);i+=2;continue}
    const c=w[i];if(c==="e"&&i===w.length-1&&w.length>2){i++;continue}
    if(c==="h"&&out.length){i++;continue}
    out.push(VIS_ONE[c]||"CONS");i++}
  return out.filter((v,k)=>k===0||v!==out[k-1])}
function wordDuration(word,rate){const syl=Math.max(1,(String(word).toLowerCase().match(/[aeiouy]+/g)||[]).length);return(0.09+syl*0.17)/Math.max(0.5,rate||1)}
function visemeTimeline(word,rate,t0){const v=wordVisemes(word);if(!v.length)return[];const d=wordDuration(word,rate),step=d/v.length;
  return v.map((name,k)=>({t:t0+k*step,dur:step,name,open:VISEMES[name][0],wide:VISEMES[name][1]})).concat([{t:t0+d,dur:0.08,name:"REST",open:0.04,wide:0}])}
/* Whole-utterance estimate, used until (or unless) the engine reports word timing. Also yields nod times at sentence ends. */
function utteranceTimeline(text,rate,t0){const tl=[],nods=[];let t=t0;const re=/([A-Za-z'][A-Za-z'-]*)|([.!?]+)|([,;:]+)/g;let m;
  while((m=re.exec(String(text)))){if(m[1]){const seg=visemeTimeline(m[1],rate,t);tl.push(...seg);t+=wordDuration(m[1],rate)+0.03}
    else if(m[2]){nods.push(t);t+=0.35/Math.max(0.5,rate||1)}else if(m[3]){t+=0.15/Math.max(0.5,rate||1)}}
  tl.push({t,dur:0.2,name:"REST",open:0,wide:0});return{tl,nods,end:t}}
function sampleTimeline(tl,t){if(!tl||!tl.length)return null;if(t<tl[0].t)return null;
  let k=tl.length-1;for(let i=0;i<tl.length;i++){if(tl[i].t>t){k=i-1;break}}
  const a=tl[k],b=tl[k+1];if(!b){return t>a.t+a.dur+0.25?null:{open:a.open,wide:a.wide,name:a.name}}
  const p=Math.max(0,Math.min(1,(t-a.t)/Math.max(0.001,b.t-a.t))),blend=p<0.6?0:((p-0.6)/0.4),s=blend*blend*(3-2*blend);
  return{open:a.open+(b.open-a.open)*s,wide:a.wide+(b.wide-a.wide)*s,name:p<0.6?a.name:b.name}}
/*VISEME-END*/

/*SPEECH-BEGIN*/
/* Sentence streamer: text arrives in pieces; whole sentences go out to the one voice as soon as they are complete. */
function makeSentenceStreamer(emit){let buf="";
  return{push(t){buf+=t;let m;
      while((m=buf.match(/^([\s\S]*?[.!?]+)\s+/))){const s=m[1].trim();buf=buf.slice(m[0].length);if(s)emit(s)}},
    flush(){const s=buf.trim();buf="";if(s)emit(s)},pending(){return buf}}}
/* Spoken form: her name is one word; code is never read aloud. */
function spokenText(t){return String(t).replace(/```[\s\S]*?```|~~~[\s\S]*?~~~/g," I've put the code in our thread. ")
  .replace(/\bRVLXNX\b/gi,"Revelexnex").replace(/\bREVELEXNEX\b/g,"Revelexnex")
  .replace(/[*_#`>]/g,"").replace(/\bLH-(\d+)/g,"L H $1").replace(/\$(\d+)/g,"$1 dollars").replace(/https?:\/\/\S+/g,"the link").replace(/\s+/g," ").trim()}
/*SPEECH-END*/
