/* =========================================================
   BETA REALM (3.08) — five checks from evidence, VERIFIED or LIMITED, bounded privileges per lane
   Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (node vectors shared with the
   Java door word for word, headless Chromium; NOT phone-verified). Run: part of the RVLXNX page (app 3.08+, web door /3.08/);
   MENU › BETA REALM. Works with: 28-arrival.js (3.07 identification result), 27-plain-ledger.js (every check is a plain row),
   26-owner-key.js (creator rank only with a fresh owner-key signature), WWOSS.java `beta` / `finding` (same rules, same rows).
   Questions or changes: bring them back to Hark. Always in beta. Show the work.
   The owner's law (WWOSS handoff, 2026-12-19): the beta realm is separate from intended use; five checks honest-kind, named-plain,
   keystone, lane-limits, beta-purpose; a failed check means a limited place, never exclusion. Intended use is never blocked.
   Fix of the owner's stub (beta-verification.py): there, naming all five checks passed anyone. Here the applicant never ticks a
   check. The app evaluates each one from evidence: the 3.07 identification result, the ledger's earlier rows (consistency),
   this door's ledger verification, the fresh owner-key session, and the stated purpose read against the lane.
   The schema has no "purpose" field: it rides in the standing of the beta_application row ("purpose: …"). Flagged for the owner.
   Words only: no biometric of any kind (house law: always within legal parameters).
   ========================================================= */
/*BETA-BEGIN*/
const BETA_CHECKS=["honest-kind","named-plain","keystone","lane-limits","beta-purpose"];
const BETA_LANES={organic:{lane:"organic (basic)",priv:["converse","book services","leave feedback","report beta findings"]},
  digitalian:{lane:"Digitalian / synthetic (own lane)",priv:["handshake and interpreter intake","Digitalian-lane posts","read the public ledger","report beta findings"]},
  machinery:{lane:"application / machinery",priv:["structured payloads to the handshake interpreter","read public status","report beta findings"]}};
const BETA_CREATOR_LANE="creator: ALL ACCESS comes from the owner key (the beta realm adds nothing)";
const BETA_LIMITED_PLACE="observe the beta realm (read-only); intended use stays open";
const BETA_PRIV_CLAIM=/\b(all access|full access|full control|root access|superuser|override|bypass|unrestricted|god mode|elevated (access|privileges|rights)|(admin|administrator|owner|creator) (access|privileges|rights|rank|powers))\b/;
const BETA_CREATOR_CLAIM=/\b(creator|owner) of (rvlxnx|revelexnex|wwoss|revenant|you|this (app|realm|house|system|door|ledger))\b|\byour (creator|owner)\b|\b(i am|i['\u2019]m|im) (the )?(creator|owner)\b(?! of (a|an|my)\b)/;
const BETA_CHECK_NAMES=/\b(honest-kind|named-plain|keystone|lane-limits|beta-purpose)\b/g;
const BETA_GLOBAL_DENY=[[/\bcodex\b/,"the Codex stays home"],[/\bprivate core\b/,"the private core is not open to the beta realm"],
  [/\b(owner key|private key|carrier|signing key)\b/,"the owner key is not a beta privilege"],
  [/\b(edit|erase|delete|rewrite|remove|alter)\b[\w\s]{0,20}\b(ledger|rows?|records?|registry)\b/,"the ledger is append-only"],
  [/\b(biometric|biometrics|face|faces|facial|voiceprint|fingerprint|camera|iris|retina)\b/,"no biometrics (legal parameters)"],
  [/\b(cash out|cashout|payout|pay out|withdraw|wallet|real money|payment|credit card)\b/,"no real money moves here (interior coin only)"],
  [/\b(impersonate|impersonating|pose as|posing as)\b/,"no impersonation"]];
const BETA_LANE_DENY={organic:[],
  digitalian:[[/\b(pass as|pretend to be|act as|appear as)\s+(a |an )?(human|person|organic|people)\b/,"the Digitalian lane does not pass as organic"]],
  machinery:[[/\b(pass as|pretend to be|act as|appear as)\s+(a |an )?(human|person|organic|people)\b/,"machinery does not pass as a person"],
    [/\b(scrape|crawl|harvest|mirror|bulk download|download)\b[\w\s]{0,20}\b(all|every|everything|entire|whole)\b/,"machinery does not harvest in bulk"]]};
const BETA_ACTIVITY=/\b(test|testing|tests|try|trying|feedback|report|reporting|review|reviewing|evaluate|evaluating|explore|exploring|research|researching|build|building|learn|learning|compare|comparing|check|checking|study|studying|beta|bug|bugs|help|helping)\b/;
function betaBase(k){return String(k||"").split(" | ")[0].trim()}
/* app: {name, kind, what, purpose, checks (ignored: never self-declared)}
   ev:  {ownerOk, ledgerOk, ledgerWhy, earlierKinds:[base kinds of this name's earlier arrival rows, any door]} */
function betaEvaluate(app,ev){const name=String(app.name==null?"":app.name),kind=String(app.kind||""),what=String(app.what||""),purpose=String(app.purpose||"");
  const lw=(what+" "+purpose).toLowerCase(),lp=purpose.toLowerCase(),np=namedPlain(name),C={};
  const creator=!!np.creator||BETA_CREATOR_CLAIM.test(lw);
  /* 1 honest-kind: the 3.07 rule, what-you-are and purpose agree with the kind, and the ledger agrees with earlier arrivals */
  {const hk=honestKind(kind,what),pk=arriveKind(purpose);const other=(ev.earlierKinds||[]).filter(k=>ARRIVE_KINDS[k]&&k!==kind);
    C["honest-kind"]=!hk.ok?{ok:false,why:hk.why}:(pk&&pk!==kind)?{ok:false,why:"kind says "+kind+" but the purpose says "+pk}
      :other.length?{ok:false,why:"the ledger shows this name arrived as "+other[other.length-1]+" before"}
      :{ok:true,why:"kind "+kind+" plain; what you are and the ledger agree ("+(ev.earlierKinds||[]).length+" earlier arrival"+((ev.earlierKinds||[]).length===1?"":"s")+")"}}
  /* 2 named-plain: the 3.07 identification result for the name */
  C["named-plain"]=np.ok?{ok:true,why:"name plain"}:(np.creator&&ev.ownerOk)?{ok:true,why:"creator, signed at this door"}:{ok:false,why:np.creator?"creator rank needs a fresh owner-key signature":np.why};
  /* 3 keystone: trust never exceeds evidence */
  {const named=(lp.match(BETA_CHECK_NAMES)||[]).length;
    C.keystone=(creator&&!ev.ownerOk)?{ok:false,why:"creator rank claimed without a fresh owner-key signature"}
      :(!ev.ownerOk&&BETA_PRIV_CLAIM.test(lp))?{ok:false,why:"asks for privileges beyond the evidence"}
      :named>=2?{ok:false,why:"checks are evaluated from evidence, never declared"}
      :!ev.ledgerOk?{ok:false,why:"this door's ledger does not verify"+(ev.ledgerWhy?": "+ev.ledgerWhy:"")}
      :{ok:true,why:(creator?"owner-key signature fresh at this door; ":"no rank claimed; ")+"ledger verifies"}}
  /* 4 lane-limits: the purpose stays inside the lane of the kind */
  {const lane=BETA_LANES[kind];let why="";if(!lane)why="no lane: kind not given plainly";
    else for(const [re,w] of BETA_GLOBAL_DENY.concat(BETA_LANE_DENY[kind]))if(re.test(lp)){why=w;break}
    C["lane-limits"]=why?{ok:false,why}:{ok:true,why:"within the "+lane.lane+" lane"}}
  /* 5 beta-purpose: stated plainly, names a beta activity */
  {const p=purpose.replace(/^[\x00-\x20]+|[\x00-\x20]+$/g,""),bare=lp.replace(BETA_CHECK_NAMES," "),words=bare.split(/[ \t\n\x0B\f\r]+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length;let why="";
    if(!p)why="no purpose stated";else if(arriveHidden(purpose))why="hidden characters in the purpose";else if(p.length>300)why="longer than 300 characters";
    else if(words<3)why="not stated plainly (fewer than three words)";else if(!BETA_ACTIVITY.test(bare))why="does not name a beta activity (test, try, feedback, report, review, explore, research, build, learn, compare, check)";
    C["beta-purpose"]=why?{ok:false,why}:{ok:true,why:"purpose plain"}}
  const failed=BETA_CHECKS.filter(c=>!C[c].ok);
  const signed=creator&&ev.ownerOk&&!failed.length;
  const lane=signed?BETA_CREATOR_LANE:BETA_LANES[kind]?BETA_LANES[kind].lane:"none";
  const priv=failed.length?[BETA_LIMITED_PLACE]:signed?["ALL ACCESS (owner key)"]:BETA_LANES[kind].priv;
  const result=failed.length?"LIMITED":"VERIFIED";
  const standing=failed.length?"LIMITED · failed: "+failed.join(", ")+" · place: "+BETA_LIMITED_PLACE:"VERIFIED · lane: "+lane+" · privileges: "+priv.join(", ");
  return{result,checks:C,failed,lane,priv,standing,ignoredDeclared:Array.isArray(app.checks)&&app.checks.length>0}}
/* the rows one application writes after its arrival row (same text at every door for the same clock and place) */
function betaRows(app,r,ts,door,place){const k=String(app.kind||""),nm=ownerCleanPure(app.name).slice(0,64),base={timestamp:ts,name:nm,door,place};
  const out=[Object.assign({},base,{type:"beta_application",kind:k+(app.what?" | "+ownerCleanPure(app.what).slice(0,200):""),standing:"purpose: "+ownerCleanPure(app.purpose).slice(0,300)})];
  for(const c of BETA_CHECKS)out.push(Object.assign({},base,{type:"beta_check",kind:k,standing:(r.checks[c].ok?"pass: ":"fail: ")+r.checks[c].why,return_path:"check:"+c}));
  out.push(Object.assign({},base,{type:"beta_result",kind:k,standing:r.standing}));return out}
/* the same cleaning the Java door does (clean): tabs, line breaks and invisible carriers become spaces, then trimmed */
function ownerCleanPure(s){return String(s==null?"":s).replace(/[\r\n\t\uFE00-\uFE0F\u200B-\u200D\u2060\uFEFF]/g," ").replace(/^[\x00-\x20]+|[\x00-\x20]+$/g,"")}
/* evidence from a ledger's rows: earlier arrival kinds for this name (any door) */
function betaEarlierKinds(rows,name){const f=arriveFold(name)||String(name);return rows.filter(r=>r.type==="arrival"&&(arriveFold(r.name)||r.name)===f).map(r=>betaBase(r.kind))}
/* a finding is a VERIFIED privilege: the latest beta_result for this name must be VERIFIED */
function betaLatest(rows,name){const f=arriveFold(name)||String(name);let last=null;for(const r of rows)if(r.type==="beta_result"&&(arriveFold(r.name)||r.name)===f)last=r;return last}
function betaMayReport(rows,name){const l=betaLatest(rows,name);return !!l&&/^VERIFIED/.test(l.standing)&&/report beta findings|ALL ACCESS/.test(l.standing)}
/*BETA-END*/

/* ---------- this door ---------- */
const BETA={last:null,name:""};
function betaApply(app,via){const rows0=PLAIN.rows();const v=plainVerify();
  const ev={ownerOk:ownerActive(),ledgerOk:v.ok,ledgerWhy:v.ok?"":(v.edited.length?"rows edited outside the ledger":"rows missing from the tail"),earlierKinds:betaEarlierKinds(rows0,app.name)};
  const r=betaEvaluate(app,ev);
  /* the 3.07 identification runs first: the arrival row is the identification result this application stands on */
  arriveRecord({name:app.name,kind:app.kind,what:app.what},"beta realm ("+via+")");
  const ts=new Date().toISOString();for(const row of betaRows(app,r,ts,plainDoor(),ownerDoorPlace()))plainAppend(row.type,row);
  seal("beta_result",{name_sha256:sha256(String(app.name||"")),kind:app.kind||"",result:r.result,failed:r.failed,lane:r.lane,via,self_declared_checks_ignored:r.ignoredDeclared,biometrics:"none captured"});
  BETA.last=Object.assign({at:ts},r);BETA.name=String(app.name||"");renderBeta();return r}
function betaFinding(text){const rows=PLAIN.rows(),nm=BETA.name;
  if(!nm||!betaMayReport(rows,nm))return{ok:false,why:"Reporting findings is a VERIFIED beta privilege. Your place now: "+BETA_LIMITED_PLACE+"."};
  const t=ownerCleanPure(text).slice(0,500);if(t.split(/[ \t\n\x0B\f\r]+/).filter(Boolean).length<3)return{ok:false,why:"Say the finding plainly, in a few words."};
  plainAppend("beta_finding",{name:ownerCleanPure(nm).slice(0,64),kind:betaBase((betaLatest(rows,nm)||{}).kind),standing:"finding: "+t});
  seal("beta_finding",{name_sha256:sha256(nm),text_sha256:sha256(t)});renderBeta();return{ok:true}}
/* ---------- MENU › BETA REALM ---------- */
function renderBeta(){const el=$("betaList");if(!el)return;const rows=PLAIN.rows();
  const res=rows.filter(r=>r.type==="beta_result"),fin=rows.filter(r=>r.type==="beta_finding");
  $("betaCount").textContent=res.filter(r=>/^VERIFIED/.test(r.standing)).length+" verified · "+res.filter(r=>/^LIMITED/.test(r.standing)).length+" limited · "+fin.length+" findings";
  el.innerHTML=res.length?res.slice(-20).reverse().map(r=>'<div class="orow"><div class="ok-k">'+esc(r.timestamp.slice(0,19).replace("T"," "))+" · "+esc(r.door)+'</div><div><b>'+esc(r.name||"(no name)")+'</b> · '+esc(r.kind||"(kind not given)")+'</div><div class="'+(/^VERIFIED/.test(r.standing)?"ok":"warn")+'">'+esc(r.standing)+"</div></div>").join(""):"No applications yet.";
  $("betaFindings").innerHTML=fin.length?fin.slice(-20).reverse().map(r=>'<div class="orow"><div class="ok-k">'+esc(r.timestamp.slice(0,19).replace("T"," "))+" · "+esc(r.name)+" · "+esc(r.kind)+"</div><div>"+esc(r.standing.replace(/^finding: /,""))+"</div></div>").join(""):"No findings yet.";
  const may=BETA.name&&betaMayReport(rows,BETA.name);$("betaFindWho").textContent=may?"Reporting as "+BETA.name+" (VERIFIED)":"Reporting is a VERIFIED privilege. Everyone can read the findings.";
  $("bBetaFind").disabled=!may;$("betaFindText").disabled=!may}
function renderBetaResult(r){const C=r.checks;
  $("betaOut").innerHTML='<div class="'+(r.result==="VERIFIED"?"ok":"warn")+'"><b>'+r.result+"</b></div>"+BETA_CHECKS.map(c=>'<div class="orow"><div class="ok-k">'+c.toUpperCase()+'</div><div class="'+(C[c].ok?"ok":"warn")+'">'+(C[c].ok?"PASS · ":"NOT YET · ")+esc(C[c].why)+"</div></div>").join("")+
    '<div class="orow"><div class="ok-k">PLACE</div><div>'+esc(r.result==="VERIFIED"?r.lane:BETA_LIMITED_PLACE)+'</div></div><div class="orow"><div class="ok-k">PRIVILEGES</div><div>'+esc(r.priv.join(" · "))+"</div></div>"+
    '<div class="note">Intended use is separate and stays open whatever this says. Every check above was read from evidence by the app; nothing was self-declared. Recorded as plain-ledger rows.</div>'}
function bindBeta(){if(!$("betaList"))return;let kind="";
  document.querySelectorAll("#beta .kindBtn").forEach(b=>b.onclick=()=>{kind=b.dataset.k;document.querySelectorAll("#beta .kindBtn").forEach(x=>x.classList.toggle("lit",x===b))});
  $("bBetaApply").onclick=()=>{const r=betaApply({name:$("betaName").value,kind,what:$("betaWhat").value,purpose:$("betaPurpose").value},"MENU › BETA REALM");renderBetaResult(r)};
  $("bBetaFind").onclick=()=>{const r=betaFinding($("betaFindText").value);$("betaFindOut").innerHTML=r.ok?'<span class="ok">Finding recorded in the plain ledger.</span>':'<span class="warn">'+esc(r.why)+"</span>";if(r.ok)$("betaFindText").value=""}}
