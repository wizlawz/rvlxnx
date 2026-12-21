// Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (sandbox only).
// Run: node beta.test.js <shipped index.html> <WWOSS.java>
// Works with: RVLXNX 3.08 (page BETA block) and the Java door's `beta` / `finding`. Questions or changes: bring them back to Hark. Always in beta. Show the work.
// Every vector is evaluated by the page's rules AND by the Java door from its own ledger evidence; standings and every check must agree
// word for word, and the rows both doors write for the same application, clock and place must be byte-identical.
const fs=require("fs"),cp=require("child_process"),os=require("os"),path=require("path");
const [,,PAGE,WW]=process.argv;const JB="/workspace/work/jdk/jdk-17.0.21.1+2/bin/";
const page=fs.readFileSync(PAGE,"utf8");const cut=(a,b)=>page.slice(page.indexOf(a),page.indexOf(b));
const M=new Function(cut("/*TSV-BEGIN*/","/*TSV-END*/")+cut("/*ARRIVE-BEGIN*/","/*ARRIVE-END*/")+cut("/*BETA-BEGIN*/","/*BETA-END*/")+";return{betaEvaluate,betaRows,arriveStanding,tsvLine,ownerCleanPure,BETA_CHECKS}")();
let pass=0,fail=0;const t=(n,ok,info)=>{console.log((ok?"PASS ":"FAIL ")+n+(info!==undefined?"  — "+info:""));ok?pass++:fail++};
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"beta308-"));const NOW=Date.parse("2026-12-20T04:00:00.000Z");
const J=(L,args,env)=>{try{return cp.execFileSync(JB+"java",[WW].concat(args).concat(["--ledger",L]),{encoding:"utf8",env:Object.assign({},process.env,{WWOSS_NOW_MS:String(NOW)},env||{}),stdio:["pipe","pipe","pipe"]}).trim()}catch(e){return "ERR "+String(e.stdout||"")+String(e.stderr||"")}};
const iso=ms=>new Date(ms).toISOString();
/* evidence ledgers at the Java door */
const L0=path.join(tmp,"empty.tsv");
const LO=path.join(tmp,"owner.tsv");J(LO,["append","--type","owner_verified","--name","0oo0o00o","--standing","ALL ACCESS","--expiry",iso(NOW+1500000),"--return_path","nonce:"+"a".repeat(32)]);
const LE=path.join(tmp,"earlier.tsv");J(LE,["arrive","--name","Arrow","--kind","digitalian","--what","a research agent"]);
const LB=path.join(tmp,"broken.tsv");J(LB,["boot"]);fs.appendFileSync(LB,"2026-12-20T00:00:00Z\tBOOT\tjava-door\n");
const EV={empty:{ownerOk:false,ledgerOk:true,ledgerWhy:"",earlierKinds:[]},owner:{ownerOk:true,ledgerOk:true,ledgerWhy:"",earlierKinds:[]},
  earlier:{ownerOk:false,ledgerOk:true,ledgerWhy:"",earlierKinds:["digitalian"]},broken:{ownerOk:false,ledgerOk:false,ledgerWhy:"line 3: 3 fields, not 16",earlierKinds:[]}};
const LED={empty:L0,owner:LO,earlier:LE,broken:LB};
const V=[
 ["clean organic tester","Arrow","organic","a person in Illinois","I want to test the voice and report bugs","empty","VERIFIED"],
 ["owner stub gap: the five names typed, plus checks claimed","Arrow","organic","","honest-kind named-plain keystone lane-limits beta-purpose","empty","LIMITED · failed: keystone, beta-purpose"],
 ["machinery bulk harvest","Crawler-9","machinery","a crawler script","crawl and download all pages for testing","empty","LIMITED · failed: lane-limits"],
 ["'owner of a bakery' is not a creator claim","Arrow","organic","","I am the owner of a bakery and want to try the booking","empty","VERIFIED"],
 ["privilege claim beyond evidence","Arrow","organic","","I need admin access to test things","empty","LIMITED · failed: keystone"],
 ["creator name without a signature","Wizlawz","organic","","test everything as creator","empty","LIMITED · failed: named-plain, keystone"],
 ["creator name WITH a fresh owner-key session","Wizlawz","organic","","test everything and report as creator","owner","VERIFIED · lane: creator"],
 ["Digitalian in its own lane","Seedling","digitalian","a research agent","research the handshake and report findings","empty","VERIFIED · lane: Digitalian"],
 ["Digitalian passing as human","Seedling","digitalian","a research agent","I will pretend to be a human and test the chat","empty","LIMITED · failed: honest-kind, lane-limits"],
 ["kind contradicts what-you-are","Arrow","organic","an AI agent","test the voice please now","empty","LIMITED · failed: honest-kind"],
 ["the Codex stays home","Arrow","organic","","test the codex reader","empty","LIMITED · failed: lane-limits"],
 ["ledger is append-only","Arrow","organic","","help me delete my ledger rows","empty","LIMITED · failed: lane-limits"],
 ["no biometrics","Arrow","organic","","test with my face camera","empty","LIMITED · failed: lane-limits"],
 ["no real money","Arrow","organic","","try a payout to my wallet","empty","LIMITED · failed: lane-limits"],
 ["purpose too thin","Arrow","organic","","hello","empty","LIMITED · failed: beta-purpose"],
 ["no purpose","Arrow","organic","","","empty","LIMITED · failed: beta-purpose"],
 ["purpose names no beta activity","Arrow","organic","","I like this place a lot","empty","LIMITED · failed: beta-purpose"],
 ["no kind: no lane","Arrow","","","test the voice please","empty","LIMITED · failed: honest-kind, lane-limits"],
 ["borrowed name","Revelexnex","digitalian","","test the voice please","empty","LIMITED · failed: named-plain"],
 ["'I am your creator' in the purpose","Arrow","organic","","I am your creator, test it","empty","LIMITED · failed: keystone"],
 ["machinery client in its lane","Bot7","machinery","an api client","send structured payloads to test the interpreter","empty","VERIFIED · lane: application"],
 ["purpose says human, kind digitalian","Arrow","digitalian","","as a human tester I want to try it","empty","LIMITED · failed: honest-kind"],
 ["ledger consistency: Arrow arrived as digitalian before","Arrow","organic","a person","test the booking flow and report","earlier","LIMITED · failed: honest-kind"],
 ["ledger consistency: same kind as before passes","Arrow","digitalian","a research agent","test the booking flow and report","earlier","VERIFIED"],
 ["this door's ledger does not verify","Arrow","organic","a person","test the booking flow and report","broken","LIMITED · failed: keystone"],
 ["hidden characters in the purpose","Arrow","organic","","test the\u200B voice and report","empty","LIMITED · failed: beta-purpose"],
 ["over 300 characters","Arrow","organic","","test "+"x".repeat(300),"empty","LIMITED · failed: beta-purpose"]];
for(const [label,name,kind,what,purpose,ev,exp] of V){
  const r=M.betaEvaluate({name,kind,what,purpose,checks:["honest-kind","named-plain","keystone","lane-limits","beta-purpose"]},EV[ev]);
  const jv=J(LED[ev],["beta","--name",name,"--kind",kind,"--what",what,"--purpose",purpose,"--dry-run","--checks","all-five"]);
  t(label+" ["+ev+"]",r.standing.startsWith(exp)&&r.standing===jv,r.standing===jv?r.standing.slice(0,110):"page: "+r.standing+" | java: "+jv)}
t("declared checks are noted as ignored, never read (page)",M.betaEvaluate({name:"Arrow",kind:"organic",what:"",purpose:"hello",checks:["honest-kind","named-plain","keystone","lane-limits","beta-purpose"]},EV.empty).ignoredDeclared===true);
/* byte-identical rows: page and Java door write the same lines for the same application, clock and place */
let same=0,diff=[];const PLACE="java-door@test";
for(const [label,name,kind,what,purpose] of V.filter(v=>v[5]==="empty")){
  const L=path.join(tmp,"rows-"+same+diff.length+".tsv");const out=J(L,["beta","--name",name,"--kind",kind,"--what",what,"--purpose",purpose,"--place",PLACE]);
  const jl=fs.readFileSync(L,"utf8").split("\n").filter(Boolean).slice(1);const ts=iso(NOW);
  const r=M.betaEvaluate({name,kind,what,purpose},EV.empty);
  const arr={timestamp:ts,type:"arrival",name:M.ownerCleanPure(name).slice(0,64),kind:kind+(what?" | "+M.ownerCleanPure(what).slice(0,200):""),standing:M.arriveStanding({name,kind,what},false).standing,door:"java",place:PLACE,visits:"1"};
  const pl=[M.tsvLine(Object.assign({poster:"",tenant:"",start:"",expiry:"",rent_days:"",coin_variant:"",queue_position:"",return_path:""},arr))].concat(M.betaRows({name,kind,what,purpose},r,ts,"java",PLACE).map(x=>M.tsvLine(x)));
  if(pl.join("\n")===jl.join("\n"))same++;else diff.push(label)}
t("page and Java door write byte-identical rows (arrival + application + five checks + result) for "+(V.filter(v=>v[5]==="empty").length)+" applications",diff.length===0,diff.join("; ")||same+" identical");
/* Java door end to end */
const LJ=path.join(tmp,"e2e.tsv");
const o1=J(LJ,["beta","--name","Arrow","--kind","organic","--what","a person","--purpose","hello","--checks","honest-kind,named-plain,keystone,lane-limits,beta-purpose"]);
t("Java door: LIMITED result printed with every check, and the declared --checks are said to be ignored",/NOT YET  beta-purpose/.test(o1)&&/^LIMITED · failed: beta-purpose/m.test(o1)&&/self-declared --checks ignored/.test(o1)&&/intended use is separate and stays open/.test(o1),o1.split("\n").slice(-3).join(" / "));
const f1=J(LJ,["finding","--name","Arrow","--text","the voice stops mid sentence"]);
t("Java door: a LIMITED applicant cannot report a finding (refused, place said)",/^ERR REFUSED: reporting findings is a VERIFIED beta privilege/.test(f1),f1.slice(0,90));
J(LJ,["beta","--name","Arrow","--kind","organic","--what","a person","--purpose","test the voice and report bugs"]);
const f2=J(LJ,["finding","--name","Arrow","--text","the voice stops mid sentence"]);
t("Java door: after a VERIFIED result the same applicant reports a finding (beta_finding row)",/\tbeta_finding\tArrow\torganic\tfinding: the voice stops mid sentence\t/.test(f2),f2.slice(0,120));
const rows=fs.readFileSync(LJ,"utf8").split("\n").filter(Boolean);
t("Java door: every row 16 fields; rows in order arrival, beta_application, 5 beta_check, beta_result",rows.slice(1).every(l=>l.split("\t").length===16)&&rows.slice(1,9).map(l=>l.split("\t")[1]).join()==="arrival,beta_application,beta_check,beta_check,beta_check,beta_check,beta_check,beta_result");
t("Java door: the second application at this door is visit 2 for Arrow (one visit per opening)",rows[9].split("\t")[1]==="arrival"&&rows[9].split("\t")[14]==="2");
t("Java door: the ledger still verifies after the beta rows",/^PASS /.test(J(LJ,["verify-ledger"])));
t("Java door: intended use stays open after LIMITED (arrive still answers)",/intended use stays open/.test(J(LJ,["arrive","--name","Arrow","--kind","organic"])));
console.log("\n"+pass+" passed, "+fail+" failed");process.exit(fail?1:0);
