// Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (sandbox only).
// Run: node plain-ledger.test.js <shipped index.html> <WWOSS.java> <ledger-schema.tsv>
// Works with: RVLXNX 3.06 (page TSV block) and the Java door WWOSS.java 3.06. Questions or changes: bring them back to Hark. Always in beta. Show the work.
// The page and the Java door must read and write the SAME text: same header, same escaping, same head, append-only import.
const fs=require("fs"),cp=require("child_process"),crypto=require("crypto"),os=require("os"),path=require("path");
const [,,PAGE,WW,SCHEMA]=process.argv;const JB="/workspace/work/jdk/jdk-17.0.21.1+2/bin/";
const page=fs.readFileSync(PAGE,"utf8");const blk=page.slice(page.indexOf("/*TSV-BEGIN*/"),page.indexOf("/*TSV-END*/"));
const M=new Function(blk+";return{TSV_FIELDS,TSV_HEADER,tsvEsc,tsvUnesc,tsvLine,tsvParse,tsvRow,tsvReject,tsvHead,tsvSplit,tsvText,makePlainLedger}")();
const sha=s=>crypto.createHash("sha256").update(Buffer.from(s,"utf8")).digest("hex");
let pass=0,fail=0;const t=(n,ok,info)=>{console.log((ok?"PASS ":"FAIL ")+n+(info!==undefined?"  — "+info:""));ok?pass++:fail++};
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"tsv306-"));
const J=(L,args,env)=>{try{return{code:0,out:cp.execFileSync(JB+"java",[WW].concat(args).concat(["--ledger",L]),{encoding:"utf8",env:Object.assign({},process.env,env||{}),stdio:["pipe","pipe","pipe"]})}}catch(e){return{code:e.status,out:String(e.stdout||"")+String(e.stderr||"")}}};
const schema=fs.readFileSync(SCHEMA,"utf8").replace(/\n$/,"");
t("page fields = the owner's ledger-schema.tsv, field for field (16)",M.TSV_HEADER===schema&&M.TSV_FIELDS.length===16,M.TSV_FIELDS.length+" fields");
const L1=path.join(tmp,"j1.tsv");
const tricky={name:"tab\there",kind:"new\nline",standing:"back\\slash \\t not a tab",place:"Ünïcødé ✦ 0oo0o00o\uFE00\uFE0F",poster:"cr\rx",tenant:"",return_path:"https://x.y/?a=1&b=2"};
const args=["append","--type","test_row"];for(const [k,v] of Object.entries(tricky))args.push("--"+k,v);
const jr=J(L1,args,{});const jline=jr.out.replace(/\n$/,"");const jrow=M.tsvParse(jline);
const jsLine=M.tsvLine(Object.assign(M.tsvRow("test_row",{}),jrow));
t("Java door writes tab, newline, backslash, CR, Unicode and selectors as one 16-field line",jline.split("\t").length===16&&!/\n/.test(jline),jline.length+" chars");
t("the page reads Java's line back to the exact field values",jrow.name===tricky.name&&jrow.kind===tricky.kind&&jrow.standing===tricky.standing&&jrow.place===tricky.place&&jrow.poster===tricky.poster&&jrow.return_path===tricky.return_path);
t("the page writes those same values as the byte-identical line",jsLine===jline);
t("escape/unescape round-trips 500 random strings with \\, TAB, LF, CR and non-ASCII",(()=>{const al="ab\\\t\n\r✦é0o\uFE0F ";for(let i=0;i<500;i++){let s="";const n=Math.floor(Math.random()*30);for(let k=0;k<n;k++)s+=al[Math.floor(Math.random()*al.length)];if(M.tsvUnesc(M.tsvEsc(s))!==s||/[\t\n\r]/.test(M.tsvEsc(s)))return false}return true})());
/* a Java door ledger with real rows */
J(L1,["boot"]);J(L1,["challenge","--place","plain-test"]);J(L1,["append","--type","note","--name","Arrow","--standing","test"]);
const jtext=J(L1,["export"]).out;const jhead=J(L1,["head"]).out.trim();
t("Java export = header line + rows, LF, trailing newline",jtext.startsWith(schema+"\n")&&jtext.endsWith("\n")&&!jtext.includes("\r"));
/* page ledger imports it */
let store=[];const P=M.makePlainLedger({load:()=>store,save:l=>{store=l.slice()},sha});
let r=P.import(jtext);const jl=jtext.split("\n").filter(l=>l&&l!==schema);
t("page imports every Java row, in order, none refused",r.added===jl.length&&r.rejected.length===0&&JSON.stringify(P.lines)===JSON.stringify(jl),r.added+" added");
t("page head == Java head for the same rows (h0 zeros, sha256(prev TAB line))",jhead.endsWith("head "+P.head())&&jhead.startsWith(jl.length+" rows"),jhead);
t("page export text == Java export text, byte for byte",P.text()===jtext);
r=P.import(jtext);t("re-import adds nothing (duplicates skipped), never removes",r.added===0&&r.skipped===jl.length&&P.lines.length===jl.length);
/* page adds its own rows, Java door imports the page's export */
P.append(M.tsvRow("BOOT",{door:"web",place:"wizlawz.github.io/rvlxnx/3.06/"}));P.append(M.tsvRow("owner_claim",{name:"(creator claim)",standing:"refused: no fresh signature",door:"web"}));
const ptext=P.text();fs.writeFileSync(path.join(tmp,"page.tsv"),ptext);
const imp=J(L1,["import",path.join(tmp,"page.tsv")]).out;
t("Java door imports the page's export: only the 2 new rows added, the rest already there",/imported 2 new rows, 4 already here/.test(imp),imp.trim().split("\n")[0]);
t("after the swap both doors hold the identical text and head",J(L1,["export"]).out===P.text()&&J(L1,["head"]).out.trim().endsWith(P.head()));
const L2=path.join(tmp,"j2.tsv");J(L2,["import",path.join(tmp,"page.tsv")]);
t("a fresh Java ledger built only from the page's export is byte-identical to it",fs.readFileSync(L2,"utf8")===ptext);
t("Java verify-ledger PASS on a ledger written half by the page, half by Java",/^PASS 6 rows/.test(J(L1,["verify-ledger"]).out));
/* refusals */
const bad=[schema,"2026-12-19T00:00:00.000Z\tonly\tthree","yesterday\tBOOT"+"\t".repeat(14),"2026-12-19T00:00:00.000Z\t"+"\t".repeat(14),
  "2026-12-19T00:00:00.000Z\tBOOT\tjava-door"].join("\n");
r=P.import(bad);t("page refuses short rows, bad timestamps and empty types, with line numbers and reasons",r.added===0&&r.rejected.length===4&&/3 fields, not 16/.test(r.rejected[0].why)&&/timestamp/.test(r.rejected[1].why)&&/type is empty/.test(r.rejected[2].why),r.rejected.map(x=>"line "+x.line+": "+x.why).join("; "));
fs.writeFileSync(path.join(tmp,"bad.tsv"),bad);const jb=J(L1,["import",path.join(tmp,"bad.tsv")]).out;
t("Java door refuses the same 4 lines for the same reasons",/imported 0 new rows/.test(jb)&&(jb.match(/^line \d+:/gm)||[]).length===4&&/3 fields, not 16/.test(jb)&&/timestamp is not ISO-8601 UTC/.test(jb)&&/type is empty/.test(jb));
t("note: the owner's handoff stub wrote 3-field BOOT lines ('ts TAB BOOT TAB java-door'); both doors refuse them as not 16 fields, so old stub files must be re-entered, not silently padded",/line 5: 3 fields, not 16/.test(jb));
t("page ledger has no edit or delete operation (append-only by construction)",Object.keys(P).sort().join(",")==="append,head,import,lines,rows,text");
const j2=fs.readFileSync(L1,"utf8").split("\n");t("Java ledger file still starts with the schema header after imports (header written once)",j2[0]===schema&&j2.filter(l=>l===schema).length===1);
console.log("\n"+pass+" passed, "+fail+" failed");process.exit(fail?1:0);
