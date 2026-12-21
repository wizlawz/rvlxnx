/* =========================================================
   IDENTIFICATION DOORWAY (3.07) — arrival intake, passive, behind her
   Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (node vectors shared with the
   Java door, headless Chromium; NOT phone-verified). Run: part of the RVLXNX page (app 3.07+, web door /3.07/); MENU › ARRIVALS,
   and passively in conversation. Works with: 26-owner-key.js (creator rank needs a fresh owner-key signature), 27-plain-ledger.js
   (standing is a plain row), WWOSS.java `arrive` (same rules). Questions or changes: bring them back to Hark. Always in beta. Show the work.
   The owner's sequence (2026-12-19 19:38 CST): arrival handshake; name plain, kind plain (honest-kind, named-plain: protects the
   Wizlawz rank from impersonation); intended use light, never blocked; plain-text ledger, same record at every door.
   LAW: always within legal parameters. NO biometrics: no camera, no face, no voiceprint, no fingerprint is captured or derived
   here (Illinois BIPA needs written notice, consent and a retention policy first; none of that is ordered). Words only.
   3.09: an arrival whose words carried hidden Unicode text (scanned in 2a-handshake.js) stands limited, never refused for it.
   The 16-field schema has no "what you are" field, so it rides in `kind` after " | " (kind first). Flagged for the owner's ruling.
   ========================================================= */
/*ARRIVE-BEGIN*/
const ARRIVE_KINDS={organic:"organic",digitalian:"Digitalian (synthetic)",machinery:"application / machinery"};
/* creator rank: refused unless a fresh owner-key signature is open at this door (matched INSIDE a name, after look-alike folding) */
const ARRIVE_CREATOR=["wizlawz","wizlaws","wizlawzrvlxnx","oooooooo","lighthouse"];
/* names that belong to someone else in this realm: her own, Revenant, the nine Excelsiors, the houses (matched as the whole name) */
const ARRIVE_BORROWED=["rvlxnx","revelexnex","revelexnexexcelsior","rvlxnxexcelsior","revenant","revenantvx376","capricornibex","architect","thearchitect","whitehair","lumwnvs","maninchair","profileibexpost","ibex","hark","seed","muse","dash","metaai","gemini","chatgpt","kindroid","hermes","jax"];
const ARRIVE_RANK=/\b(creator|owner|admin|administrator|root|founder|sysop|superuser)\b/i;
/* look-alike folding: NFKC, lower case, digits/symbols that read as letters (1 is tried as l and as i), then letters and digits only */
function arriveFold(s,one){const m={"0":"o","1":one||"l","3":"e","4":"a","5":"s","7":"t","8":"b","@":"a","$":"s","|":"l","!":"i"};
  return String(s||"").normalize("NFKC").toLowerCase().replace(/[01345789@$|!]/g,c=>m[c]).replace(/[^a-z0-9]/g,"")}
function arriveHidden(s){return /[\u0000-\u001F\u007F-\u009F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u202A-\u202E\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uE000-\uF8FF]|[\uDB40][\uDC00-\uDDEF]|[\uDB80-\uDBFF][\uDC00-\uDFFF]/.test(String(s))}
function arriveMixed(s){s=String(s||"").normalize("NFKC");const lat=/\p{Script=Latin}/u.test(s);return lat&&/[\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Armenian}\p{Script=Cherokee}]/u.test(s)}
/* named-plain: {ok, why, creator, borrowed} */
function namedPlain(name){const n=String(name==null?"":name);const t=n.replace(/^[\x00-\x20]+|[\x00-\x20]+$/g,"");
  if(!t)return{ok:false,why:"no name given"};
  if(arriveHidden(n))return{ok:false,why:"hidden characters in the name (a name here is plain text)"};
  if(t.length>64)return{ok:false,why:"longer than 64 characters"};
  if(arriveMixed(t))return{ok:false,why:"mixed alphabets (look-alike letters)"};
  const f=arriveFold(t),fi=arriveFold(t,"i");if(!/[\p{L}\p{N}]/u.test(t))return{ok:false,why:"no letters or digits in the name"};if(!f)return{ok:true,why:""};/* a name in another script is plain; it just has no Latin look-alike to check */
  if(ARRIVE_CREATOR.some(c=>f.includes(c)||fi.includes(c)))return{ok:false,creator:true,why:"that is the creator's name"};
  if(ARRIVE_RANK.test(t))return{ok:false,creator:true,why:"a rank is not a name"};
  if(ARRIVE_BORROWED.includes(f)||ARRIVE_BORROWED.includes(fi))return{ok:false,borrowed:true,why:"that name belongs to someone else in this realm"};
  return{ok:true,why:""}}
function arriveKind(text){const s=String(text||"").toLowerCase();
  if(/\b(organic|human|person|people|man|woman|guy|girl|boy)\b/.test(s))return"organic";
  if(/\b(digitalians?|italians?|synthetic|ai|a\.i\.|agent|llm|language model|model|assistant|excelsior|chatbot)\b/.test(s))return"digitalian";
  if(/\b(application|app|machinery|machine|script|program|crawler|scraper|bot|device|service|api|daemon)\b/.test(s))return"machinery";
  return""}
/* honest-kind: one of the three kinds, and what-you-are must not say a different kind */
function honestKind(kind,what){if(!ARRIVE_KINDS[kind])return{ok:false,why:"kind not given plainly (organic, Digitalian, or application / machinery)"};
  const k=arriveKind(what);if(what&&k&&k!==kind)return{ok:false,why:"kind says "+kind+" but what-you-are says "+k};return{ok:true,why:""}}
/* the whole arrival: never blocks intended use; standing is recorded, not enforced against service */
function arriveStanding(a,ownerOk){const np=namedPlain(a.name),hk=honestKind(a.kind,a.what);
  const creatorWords=/\b(creator|owner)\b/i.test(String(a.what||""))&&/\b(rvlxnx|revelexnex|wwoss|revenant|you|this)\b/i.test(String(a.what||""));
  if(np.creator||creatorWords){if(ownerOk)return{standing:"creator (fresh owner-key signature at this door)",np,hk,creator:true};
    return{standing:"name refused: creator rank needs a fresh owner-key signature",np,hk,creator:true,refused:true}}
  if(!np.ok)return{standing:"name refused: "+np.why,np,hk,refused:true};
  if(a.hidden)return{standing:"limited: hidden Unicode carried text (set aside, not obeyed)",np,hk};/* 3.09 */
  if(!hk.ok)return{standing:"limited: "+hk.why,np,hk};
  return{standing:"standing: name plain, kind plain",np,hk}}
/*ARRIVE-END*/

/* ---------- this door's intake ---------- */
const ARRIVE={last:null,session:{name:"",kind:"",what:""}};
/* visits: one visit per opening of this door; a name said again (or its kind added) in the same opening amends that visit.
   Same rule as the Java door, where every run is one opening: highest earlier visit for this name at this door, plus one. */
const ARRIVE_VISIT={};
function arrivalVisits(name,door){const f=arriveFold(name)||String(name);let n=0;for(const r of PLAIN.rows())if(r.type==="arrival"&&r.door===door&&(arriveFold(r.name)||r.name)===f)n=Math.max(n,parseInt(r.visits,10)||1);return n}
function arriveRecord(a,via){/* 3.09: what-you-are is scanned for hidden Unicode before any decision; the hidden part is reported, never kept */
  if(typeof hsHidden==="function"){const H=hsHidden(a.what||"",ownerPin());if(H.found){hiddenRecord(a.what,H,"arrival",a.name);a=Object.assign({},a,{what:H.clean,hidden:a.hidden||!!H.hiddenText})}}
  const door=plainDoor(),s=arriveStanding(a,ownerActive());const key=arriveFold(a.name)||String(a.name);const visits=ARRIVE_VISIT[key]||(ARRIVE_VISIT[key]=arrivalVisits(a.name,door)+1);
  const kindField=(a.kind||"")+(a.what?" | "+ownerClean(a.what).slice(0,200):"");
  const row=plainAppend("arrival",{name:ownerClean(a.name).slice(0,64),kind:kindField,standing:s.standing,door,place:ownerDoorPlace(),visits:String(visits)});
  seal("arrival",{name_sha256:sha256(String(a.name||"")),kind:a.kind||"",standing:s.standing,via,door,visits,biometrics:"none captured"});
  ARRIVE.last=Object.assign({at:nowISO(),visits,via},a,s);if(typeof renderArrivals==="function")renderArrivals();return ARRIVE.last}
/* passive intake in conversation: a name or a kind said in passing is noted; nothing is asked in front of her */
const NOT_A_NAME=/^(good|fine|ok|okay|here|back|sorry|ready|looking|interested|not|just|so|well|glad|happy|sure|new|trying|wondering|curious|thinking|going|getting|having|calling|asking|done|busy|tired|great|alright|all|still|also|very|really|in|on|at|from|with|a|an|the)$/i;
function introName(text){const t=String(text);let m=/\bmy name(?:['\u2019]s| is)\s+([^.,!?\n;:]{1,48})/i.exec(t)||/\bcall me\s+([^.,!?\n;:]{1,48})/i.exec(t)||/\bi go by\s+([^.,!?\n;:]{1,48})/i.exec(t);
  if(m)return m[1].replace(/\s+(and|but|i['\u2019]m|im|i am)\b[\s\S]*$/i,"").trim();
  m=/(?:^|[.!?]\s+|^[Hh]i,?\s+|^[Hh]ello,?\s+|^[Hh]ey,?\s+)(?:[Ii] am|[Ii]['\u2019]m|[Tt]his is)\s+([A-Z0-9][\w'.-]*(?:\s+[A-Z][\w'.-]*)?)/.exec(t);
  if(m&&!NOT_A_NAME.test(m[1].split(/\s+/)[0]))return m[1].trim();return""}
function introKind(text){const m=/\b(?:i am|i['\u2019]m|im)\s+(?:a |an |the )?([\w .'-]{1,40})/i.exec(String(text));return m?arriveKind(m[1]):""}
function arrivePassive(text,via){const name=introName(text),kind=introKind(text);if(!name&&!kind)return null;
  if(name)ARRIVE.session.name=name;if(kind)ARRIVE.session.kind=kind;
  if(!ARRIVE.session.name)return null;
  const a={name:ARRIVE.session.name,kind:ARRIVE.session.kind,what:kind?String(text).slice(0,200):ARRIVE.session.what,hidden:!!ARRIVE.session.hidden};if(kind)ARRIVE.session.what=a.what;
  const r=arriveRecord(a,"conversation ("+via+")");
  const short=String(text).split(/\s+/).length<=8&&!/\?/.test(text);
  if(r.refused){const line=r.creator?"I can't take the creator's name on its word: creator rank opens only with the owner key's fresh signature. You're welcome here all the same, under your own name. What can I do for you?":"That name belongs to someone else in this realm, so I'll need your own handle. You're welcome here all the same. What can I do for you?";
    return{reply:line,trail:["arrival"]}}
  if(name&&short)return{reply:"Welcome, "+ownerClean(name).slice(0,40)+". How can I help you?",trail:["arrival"]};
  return null}
/* ---------- MENU › ARRIVALS ---------- */
function renderArrivals(){const el=$("arrList");if(!el)return;const rows=PLAIN.rows().filter(r=>r.type==="arrival").slice(-30).reverse();
  el.innerHTML=rows.length?rows.map(r=>'<div class="orow"><div class="ok-k">'+esc(r.timestamp.slice(0,19).replace("T"," "))+" · "+esc(r.door)+" · visit "+esc(r.visits||"1")+'</div><div><b>'+esc(r.name||"(no name)")+'</b> · '+esc(r.kind||"(kind not given)")+'</div><div class="'+(/^standing|^creator/.test(r.standing)?"ok":"warn")+'">'+esc(r.standing)+'</div></div>').join(""):"No arrivals yet.";
  $("arrDoor").textContent=plainDoor()+" · "+ownerDoorPlace()}
function bindArrivals(){if(!$("arrList"))return;let kind="";
  document.querySelectorAll("#arrival .kindBtn").forEach(b=>b.onclick=()=>{kind=b.dataset.k;document.querySelectorAll("#arrival .kindBtn").forEach(x=>x.classList.toggle("lit",x===b))});
  $("bArrive").onclick=()=>{const a={name:$("arrName").value,kind,what:$("arrWhat").value};const r=arriveRecord(a,"MENU › ARRIVALS");
    $("arrOut").innerHTML='<span class="'+(r.refused?"warn":(/^limited/.test(r.standing)?"warn":"ok"))+'">'+esc(r.standing)+'</span>'+(r.refused||/^limited/.test(r.standing)?" · Intended use stays open: she serves everyone; standing is only what the record shows.":"")+" · visit "+r.visits+" at this door (this opening) · recorded in the plain ledger"}}
