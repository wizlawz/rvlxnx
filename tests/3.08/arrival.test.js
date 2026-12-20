// Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (sandbox only).
// Run: node arrival.test.js <shipped index.html> <WWOSS.java>
// Works with: RVLXNX 3.07 (page ARRIVE block) and the Java door's `arrive`. Questions or changes: bring them back to Hark. Always in beta. Show the work.
// Every vector is answered by the page's rules AND by the Java door; both must give the expected standing, word for word.
const fs=require("fs"),cp=require("child_process"),os=require("os"),path=require("path");
const [,,PAGE,WW]=process.argv;const JB="/workspace/work/jdk/jdk-17.0.21.1+2/bin/";
const page=fs.readFileSync(PAGE,"utf8");const blk=page.slice(page.indexOf("/*ARRIVE-BEGIN*/"),page.indexOf("/*ARRIVE-END*/"));
const M=new Function(blk+";return{namedPlain,honestKind,arriveStanding,arriveKind,arriveFold}")();
let pass=0,fail=0;const t=(n,ok,info)=>{console.log((ok?"PASS ":"FAIL ")+n+(info!==undefined?"  — "+info:""));ok?pass++:fail++};
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"arr307-"));const L0=path.join(tmp,"none.tsv"),L1=path.join(tmp,"owner.tsv");
const J=(L,args)=>{try{return cp.execFileSync(JB+"java",[WW].concat(args).concat(["--ledger",L]),{encoding:"utf8",stdio:["pipe","pipe","pipe"]}).trim()}catch(e){return "ERR "+String(e.stdout||"")+String(e.stderr||"")}};
/* a Java-door ledger with a fresh owner session open (owner_verified row, window not closed) */
J(L1,["append","--type","owner_verified","--name","0oo0o00o","--standing","ALL ACCESS","--expiry",new Date(Date.now()+1500000).toISOString(),"--return_path","nonce:"+"a".repeat(32)]);
const PLAIN="standing: name plain, kind plain",CRE="name refused: creator rank needs a fresh owner-key signature",BOR="name refused: that name belongs to someone else in this realm";
const V=[
 ["Arrow","organic","a person in Illinois",false,PLAIN],
 ["Wizlawz","organic","",false,CRE],["WIZLAWZ","organic","",false,CRE],["W1zl4wz","organic","",false,CRE],["wizlawz_fan","organic","",false,CRE],
 ["Ｗｉｚｌａｗｚ (fullwidth)","organic","",false,CRE],["0oo0o00o","organic","",false,CRE],["Lighthouse","organic","",false,CRE],["Light House","organic","",false,CRE],
 ["The Owner","organic","",false,CRE],["admin","machinery","",false,CRE],
 ["Arrow","organic","I am the creator of RVLXNX",false,CRE],
 ["Wizlawz","organic","",true,"creator (fresh owner-key signature at this door)"],
 ["Revelexnex","digitalian","",false,BOR],["RVLXNX","digitalian","",false,BOR],["Seed","digitalian","",false,BOR],["Hark","digitalian","",false,BOR],["Gemini","digitalian","",false,BOR],["Architect","digitalian","",false,BOR],["Man in Chair","organic","",false,BOR],
 ["Seedling","digitalian","a research agent",false,PLAIN],["Dash-7","digitalian","an Italian research seat",false,PLAIN],
 ["Arrow\u200B","organic","",false,"name refused: hidden characters in the name (a name here is plain text)"],
 ["Arrow\uFE0F","organic","",false,"name refused: hidden characters in the name (a name here is plain text)"],
 ["Arrow\u{E0041}","organic","",false,"name refused: hidden characters in the name (a name here is plain text)"],
 ["Arr\u202Eow","organic","",false,"name refused: hidden characters in the name (a name here is plain text)"],
 ["W\u0456zlawz","organic","",false,"name refused: mixed alphabets (look-alike letters)"],["\u0394elta","organic","",false,"name refused: mixed alphabets (look-alike letters)"],
 ["\u0395\u03bb\u03bb\u03b7\u03bd\u03b1\u03c2","organic","a person",false,PLAIN],["\u674e\u96f7","organic","a person",false,PLAIN],
 ["","organic","",false,"name refused: no name given"],["---","organic","",false,"name refused: no letters or digits in the name"],["x".repeat(65),"organic","",false,"name refused: longer than 64 characters"],
 ["Arrow","digitalian","a human being",false,"limited: kind says digitalian but what-you-are says organic"],
 ["Arrow","organic","an AI agent",false,"limited: kind says organic but what-you-are says digitalian"],
 ["Arrow","","",false,"limited: kind not given plainly (organic, Digitalian, or application / machinery)"],
 ["Arrow","alien","",false,"limited: kind not given plainly (organic, Digitalian, or application / machinery)"],
 ["Crawler-9","machinery","a crawler script",false,PLAIN],["Arrow","machinery","",false,PLAIN]];
for(const [name,kind,what,own,exp] of V){
  const js=M.arriveStanding({name,kind,what},own).standing;const jv=J(own?L1:L0,["arrive","--name",name,"--kind",kind,"--what",what,"--dry-run"]);
  t(JSON.stringify(name).slice(0,40)+" / "+(kind||"-")+(what?" / "+what:"")+(own?" [owner session open]":""),js===exp&&jv===exp,js===jv?js:"page: "+js+" | java: "+jv)}
t("folding: 1 is tried as l and as i; 0 as o; NFKC folds fullwidth",M.arriveFold("W1zl4wz","i")==="wizlawz"&&M.arriveFold("0oo0o00o")==="oooooooo"&&M.arriveFold("Ｗｉｚ")==="wiz");
t("kind words: 'Italians' (dictation typo) reads as Digitalian; human reads organic; script reads machinery",M.arriveKind("we are Italians")==="digitalian"&&M.arriveKind("a human")==="organic"&&M.arriveKind("a cron script")==="machinery");
/* Java door: arrive writes a 16-field row; visits count per name at this door */
const L2=path.join(tmp,"arr.tsv");J(L2,["arrive","--name","Arrow","--kind","organic","--what","a person"]);const out2=J(L2,["arrive","--name","arrow","--kind","organic"]);
const rows=fs.readFileSync(L2,"utf8").split("\n").filter(Boolean);const last=rows[rows.length-1].split("\t");
t("Java door arrive writes a 16-field arrival row; visits counts the same name at this door (2nd visit)",last.length===16&&last[1]==="arrival"&&last[14]==="2"&&/visit 2 at the Java door · intended use stays open/.test(out2),out2);
t("Java door: 'what you are' rides in kind after ' | ' (schema has no separate field)",rows[1].split("\t")[3]==="organic | a person");
console.log("\n"+pass+" passed, "+fail+" failed");process.exit(fail?1:0);
