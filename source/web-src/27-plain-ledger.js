/* =========================================================
   PLAIN LEDGER (3.06) — the owner's ledger-schema.tsv, as the app's plain ledger
   Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (node + headless Chromium + the
   Java door reading and writing the same text; NOT phone-verified). Run: part of the RVLXNX page (app 3.06+, web door /3.06/);
   MENU › LEDGER · CATALOG › PLAIN LEDGER. Works with: WWOSS.java (Java door, same format), the 3.00+ hash-chained registry.
   Questions or changes: bring them back to Hark. Always in beta. Show the work.
   - 16 TAB-separated fields, exactly the owner's schema, header line first, UTF-8, LF, one row per line.
   - A field's backslash, tab, CR and LF are written \\ \t \r \n, so a row is always one line (same rule in Java).
   - Append-only. Import adds rows that are not already there, in file order; it never edits or removes one.
   - Every row is hashed into the registry's SHA-256 chain (plain_row), and the plain ledger has its own head:
     h0 = 64 zeros, h(i) = sha256(h(i-1) + TAB + row line). Any door computes the same head from the text alone.
   - Plain data underneath: the text itself is the ledger (page storage, the app's file, export/import), never
     state held only inside a page component.
   ========================================================= */
/*TSV-BEGIN*/
const TSV_FIELDS=["timestamp","type","name","kind","standing","door","place","poster","tenant","start","expiry","rent_days","coin_variant","queue_position","visits","return_path"];
const TSV_HEADER=TSV_FIELDS.join("\t"),TSV_GEN="0".repeat(64);
const TSV_TS=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?Z$/;
function tsvEsc(v){return String(v==null?"":v).replace(/[\\\t\n\r]/g,c=>c==="\\"?"\\\\":c==="\t"?"\\t":c==="\n"?"\\n":"\\r")}
function tsvUnesc(v){let o="";for(let i=0;i<v.length;i++){const c=v[i];if(c==="\\"&&i+1<v.length){const n=v[++i];o+=n==="t"?"\t":n==="n"?"\n":n==="r"?"\r":n}else o+=c}return o}
function tsvLine(r){return TSV_FIELDS.map(f=>tsvEsc(r[f])).join("\t")}
function tsvParse(line){const p=String(line).split("\t");if(p.length!==TSV_FIELDS.length)return null;const r={};TSV_FIELDS.forEach((f,i)=>r[f]=tsvUnesc(p[i]));return r}
function tsvRow(type,f){const r={};for(const k of TSV_FIELDS)r[k]="";Object.assign(r,f||{});r.type=type;if(!r.timestamp)r.timestamp=new Date().toISOString();
  for(const k of Object.keys(r))if(!TSV_FIELDS.includes(k))delete r[k];return r}
/* why a line is not a row, or null when it is one */
function tsvReject(line){const p=String(line).split("\t");if(p.length!==TSV_FIELDS.length)return p.length+" fields, not 16";
  const r=tsvParse(line);if(!TSV_TS.test(r.timestamp))return "timestamp is not ISO-8601 UTC";if(!r.type)return "type is empty";return null}
function tsvHead(lines,sha){let h=TSV_GEN;for(const l of lines)h=sha(h+"\t"+l);return h}
/* text -> {lines (rows only, header dropped), rejected:[{line,why}]}; CRLF forgiven; blank lines skipped */
function tsvSplit(text){const out={lines:[],rejected:[]};String(text||"").replace(/\r\n/g,"\n").split("\n").forEach((l,i)=>{if(!l||l===TSV_HEADER)return;
  const why=tsvReject(l);if(why)out.rejected.push({line:i+1,why});else out.lines.push(l)});return out}
function tsvText(lines){return TSV_HEADER+"\n"+lines.map(l=>l+"\n").join("")}
/* o: {load()->lines, save(lines), sha(str)->hex, onRow(line,n,head,origin)} */
function makePlainLedger(o){const P={lines:(o.load()||[]).slice()};
  P.head=()=>tsvHead(P.lines,o.sha);P.rows=()=>P.lines.map(tsvParse);P.text=()=>tsvText(P.lines);
  P.append=(r,origin)=>{const l=tsvLine(r);const why=tsvReject(l);if(why)throw new Error("not a row: "+why);P.lines.push(l);o.save(P.lines);if(o.onRow)o.onRow(l,P.lines.length,P.head(),origin||"local");return l};
  P.import=text=>{const s=tsvSplit(text),have=new Set(P.lines);let added=0,skipped=0;
    for(const l of s.lines){if(have.has(l)){skipped++;continue}have.add(l);P.lines.push(l);added++;o.save(P.lines);if(o.onRow)o.onRow(l,P.lines.length,P.head(),"import")}
    return{added,skipped,rejected:s.rejected,head:P.head(),n:P.lines.length}};
  return P}
/*TSV-END*/

/* ---------- the plain ledger in this page ---------- */
const PLAIN_LAST={write:null,verify:null};
const PLAIN=makePlainLedger({load:()=>store.get("ex.plain",[]),save:lines=>{store.set("ex.plain",lines);plainPersist(lines)},sha:s=>sha256(s),
  onRow:(line,n,head,origin)=>{try{seal("plain_row",{n,line_sha256:sha256(line),tsv_head:head,type:(tsvParse(line)||{}).type,origin})}catch(e){}
    store.set("ex.plain.anchor",{n,head});if(typeof renderPlain==="function"&&typeof current!=="undefined"&&current==="registry")renderPlain()}});
/* the text itself is written out: the app's own file (files/wwoss/wwoss-ledger.tsv + a dated copy), or the browser's storage */
let _plainT=null;
function plainPersist(lines){clearTimeout(_plainT);_plainT=setTimeout(()=>{const text=tsvText(lines);
  if(NATIVE&&typeof Native.plainLedgerWrite==="function"){try{Native.plainLedgerWrite(text)}catch(e){PLAIN_LAST.write={ok:false,why:String(e),time:nowISO()}}return}
  idb.put("lineage","wwoss-ledger.tsv",text).then(()=>{PLAIN_LAST.write={ok:true,where:"browser storage (export below for the text)",time:nowISO()}}).catch(e=>{PLAIN_LAST.write={ok:false,why:String(e),time:nowISO()}})},300)}
window.onPlainWritten=(ok,info)=>{PLAIN_LAST.write={ok:!!ok,where:"app storage: "+info,time:nowISO()};if(typeof renderPlain==="function"&&current==="registry")renderPlain()};
function plainDoor(){return NATIVE?"android-app":"web"}
function plainAppend(type,f){try{return PLAIN.append(tsvRow(type,Object.assign({door:plainDoor(),place:ownerDoorPlace()},f||{})))}catch(e){stageFail("plain ledger",String(e))}}
/* verify: the head from the text alone, the anchor (catches a chopped tail), and each row against its sealed hash in the chain */
function plainVerify(){const head=PLAIN.head(),a=store.get("ex.plain.anchor",null),n=PLAIN.lines.length;const sealed={};
  for(const e of REG.entries())if(e.kind==="plain_row")sealed[e.data.n]=e.data.line_sha256;
  let bad=[];PLAIN.lines.forEach((l,i)=>{const s=sealed[i+1];if(s&&s!==sha256(l))bad.push(i+1)});
  const tail=a&&(n<a.n||(n===a.n&&a.head!==head));const v={ok:!bad.length&&!tail,n,head,edited:bad,truncated:!!tail,time:nowISO()};
  PLAIN_LAST.verify=v;if(!v.ok)seal("plain_break",{edited:bad.slice(0,50),truncated:!!tail,n,head,anchor:a});return v}
/* the owner-key door's records are plain rows too (same mapping as the Java door) */
function ownerTsv(kind,d){const T=OWNER_TTL_MS;
  if(kind==="owner_challenge")return plainAppend(kind,{timestamp:d.ts,name:OWNER_PEG,standing:"pending",door:d.door,place:d.place,start:d.ts,expiry:new Date(Date.parse(d.ts)+T).toISOString(),return_path:"nonce:"+d.nonce});
  if(kind==="owner_verified"){const at=new Date().toISOString();return plainAppend(kind,{timestamp:at,name:OWNER_PEG,standing:"ALL ACCESS",door:d.door,place:d.place,start:at,expiry:d.until,return_path:"nonce:"+d.nonce})}
  if(kind==="owner_refused")return plainAppend(kind,{name:OWNER_PEG,standing:(d.answered?"refused (answered): ":"refused: ")+d.why,door:d.door,return_path:d.nonce?"nonce:"+d.nonce:""});
  if(kind==="owner_session_end")return plainAppend(kind,{name:OWNER_PEG,standing:"ended: "+(d.why||""),return_path:"nonce:"+d.nonce});
  if(kind==="owner_enrolled")return plainAppend(kind,{name:OWNER_PEG,standing:"key: "+d.level+(d.lock_gate?" + phone lock":""),return_path:"spki-sha256:"+d.spki_sha256});
  if(kind==="owner_claim")return plainAppend(kind,{name:"(creator claim)",standing:d.outcome});
  if(kind==="owner_pin")return plainAppend(kind,{name:OWNER_PEG,standing:d.pinned?"creator carrier pinned":"no creator carrier pinned",return_path:d.spki_sha256?"spki-sha256:"+d.spki_sha256:d.source});
  if(kind==="owner_signed_for_door")return plainAppend(kind,{name:OWNER_PEG,standing:"signed for "+d.door+" at "+d.place,start:d.ts,return_path:"nonce:"+d.nonce})}
/* ---------- MENU › LEDGER · CATALOG › PLAIN LEDGER ---------- */
function renderPlain(){const el=$("plainStatus");if(!el)return;const v=PLAIN_LAST.verify||plainVerify(),w=PLAIN_LAST.write;
  el.innerHTML=(v.ok?'<span class="ok">Plain ledger: PASS ':'<span class="bad">Plain ledger: FAIL ')+v.n+" rows, head "+v.head.slice(0,16)+"</span>"+(v.edited.length?' · <span class="warn">rows edited outside the ledger: #'+v.edited.slice(0,8).join(", #")+"</span>":"")+(v.truncated?' · <span class="warn">rows missing from the tail</span>':"")+
    "<br>"+(w?(w.ok?'<span class="ok">Written</span> ':'<span class="bad">Write failed</span> ')+esc(w.where||w.why||"")+" · "+esc(clockTime(w.time)):"Written: pending")+
    "<br>16 fields: "+esc(TSV_FIELDS.join(" · "));
  $("plainRows").textContent=PLAIN.lines.slice(-25).map(l=>{const r=tsvParse(l);return r.timestamp.slice(0,19).replace("T"," ")+"  "+r.type+(r.name?"  "+r.name:"")+(r.standing?"  · "+r.standing:"")+(r.door?"  · "+r.door:"")}).reverse().join("\n")||"No rows yet."}
function bindPlain(){if(!$("plainStatus"))return;
  $("bPlainExport").onclick=()=>{const text=PLAIN.text();seal("plain_export",{n:PLAIN.lines.length,head:PLAIN.head(),text_sha256:sha256(text)});
    if(NATIVE&&typeof Native.share==="function"){Native.share("wwoss-ledger.tsv",text);$("plainOut").textContent="Shared as text: "+PLAIN.lines.length+" rows, head "+PLAIN.head().slice(0,16)+"."}
    else{try{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:"text/tab-separated-values;charset=utf-8"}));a.download="wwoss-ledger.tsv";document.body.appendChild(a);a.click();a.remove()}catch(e){}
      ownerCopy(text,()=>{});$("plainOut").textContent="Exported wwoss-ledger.tsv ("+PLAIN.lines.length+" rows, head "+PLAIN.head().slice(0,16)+") and copied the text."}
    $("plainText").value=text};
  const doImport=text=>{const r=PLAIN.import(text);seal("plain_import",{added:r.added,skipped:r.skipped,rejected:r.rejected.length,source_sha256:sha256(String(text)),head:r.head});plainVerify();renderPlain();
    $("plainOut").innerHTML=(r.added?'<span class="ok">':'<span>')+"Imported "+r.added+" new row"+(r.added===1?"":"s")+", "+r.skipped+" already here"+(r.rejected.length?", "+r.rejected.length+" refused ("+esc(r.rejected.slice(0,3).map(x=>"line "+x.line+": "+x.why).join("; "))+")":"")+". Head "+r.head.slice(0,16)+".</span>";return r};
  $("bPlainImport").onclick=()=>{const t=$("plainText").value;if(!t.trim()){$("plainOut").textContent="Paste the TSV text above, or pick a file.";return}doImport(t)};
  $("plainFile").onchange=()=>{const f=$("plainFile").files[0];if(!f)return;const fr=new FileReader();fr.onload=()=>{$("plainText").value=String(fr.result);doImport(String(fr.result))};fr.readAsText(f,"utf-8");$("plainFile").value=""};
  $("bPlainPick").onclick=()=>$("plainFile").click();
  $("bPlainVerify").onclick=()=>{plainVerify();renderPlain()}}
