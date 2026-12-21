// 3.06 copy of the 3.05 test (amend, never erase): evidence path is next to this file. Nothing else changed.
// Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (sandbox only; the phone's hardware key is stood in by a software P-256 key).
// Run: node owner-key.test.js <shipped index.html> <OwnerVerifyCli classes dir> <WWOSS.java> <unicode-carrier.py tool> <sign.js>
// Works with: RVLXNX 3.05 (page OWNER block, app OwnerVerify.java, Java door WWOSS.java, owner's unicode-carrier.py).
// Questions or changes: bring them back to Hark. Always in beta. Show the work.
// One carrier text, three verifiers, three doors' rules: the web door (WebCrypto, from the SHIPPED page's own text),
// the app's plain-JDK verifier (OwnerVerify.java, compiled without Android), and the Java door (WWOSS.java) - same answers.
const fs=require("fs"),cp=require("child_process"),crypto=require("crypto"),os=require("os"),path=require("path");
const [,,PAGE,OVC,WW,CARPY,SIGNJS]=process.argv;
const page=fs.readFileSync(PAGE,"utf8");const blk=page.slice(page.indexOf("/*OWNER-BEGIN*/"),page.indexOf("/*OWNER-END*/"));
const M=new Function(blk+";return{OWNER_PEG,carrierEncode,carrierDecode,carrierVisible,challengeText,parseChallenge,signatureBlock,parseSignatureBlock,derToRaw,verifyOwnerSig,makeOwnerDoor,OWNER_TTL_MS}")();
let pass=0,fail=0;const t=(n,ok,info)=>{console.log((ok?"PASS ":"FAIL ")+n+(info?"  — "+info:""));ok?pass++:fail++};
const JB="/workspace/work/jdk/jdk-17.0.21.1+2/bin/";
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"own305-"));
const sh=(cmd,args,input,env)=>cp.execFileSync(cmd,args,{input,env:Object.assign({},process.env,env||{}),encoding:"utf8",stdio:["pipe","pipe","pipe"]});
const shx=(cmd,args,input,env)=>{try{return{code:0,out:sh(cmd,args,input,env)}}catch(e){return{code:e.status,out:String(e.stdout||"")+String(e.stderr||"")}}};
const genkey=d=>{sh("node",[SIGNJS,"genkey",d]);return{pem:path.join(d,"key.pem"),spki:fs.readFileSync(path.join(d,"spki.hex"),"utf8")}};
const sign=(pem,text)=>sh("node",[SIGNJS,"sign",pem],text);
const pyCarrier=hex=>sh("python3",[CARPY,hex]);
const jCarrier=hex=>sh(JB+"java",["-cp",OVC,"OwnerVerifyCli","encode",hex]);
const jVerify=(c,text,sig)=>{const cf=path.join(tmp,"c.txt"),tf=path.join(tmp,"t.txt");fs.writeFileSync(cf,c);fs.writeFileSync(tf,text);return sh(JB+"java",["-cp",OVC,"OwnerVerifyCli",cf,tf,sig])};
(async()=>{
  const K=genkey(path.join(tmp,"k1")),K2=genkey(path.join(tmp,"k2"));
  /* ---- carrier: the owner's python, the page, the app's Java, all one text ---- */
  const cJS=M.carrierEncode(Buffer.from(K.spki,"hex")),cPY=pyCarrier(K.spki),cJ=jCarrier(K.spki);
  t("carrier of a real P-256 public key: page == owner's unicode-carrier.py == app Java",cJS===cPY&&cPY===cJ,cJS.length+" UTF-16 units ("+(cJS.length-8)+" selectors)");
  t("carrier visible text is exactly the peg 0oo0o00o; selectors are U+FE00..U+FE0F only",M.carrierVisible(cJS)==="0oo0o00o"&&[...cJS.slice(8)].every(ch=>ch.charCodeAt(0)>=0xFE00&&ch.charCodeAt(0)<=0xFE0F));
  let same=0;for(let i=0;i<40;i++){const b=crypto.randomBytes(i===0?1:1+Math.floor(Math.random()*100));if(i===1)b.fill(0);if(i===2)b.fill(255);const h=b.toString("hex");
    if(M.carrierEncode(b)===pyCarrier(h)&&Buffer.from(M.carrierDecode(pyCarrier(h))).toString("hex")===h)same++}
  t("40 random byte strings (incl. all-0x00, all-0xff): page encode == python encode, page decode(python) round-trips",same===40,same+"/40");
  const pyDec=sh("python3",[CARPY,"decode"],cJS).trim();t("python decode(page carrier) == the key bytes",pyDec===K.spki);
  /* ---- verifiers agree ---- */
  const ts=new Date().toISOString(),nonce=crypto.randomBytes(16).toString("hex");
  const text=M.challengeText({ts,nonce,place:"wizlawz.github.io/rvlxnx/3.05/",door:"web"});
  t("challenge text parses back (six lines, peg, ts, nonce, place, door)",JSON.stringify(M.parseChallenge(text))===JSON.stringify({peg:"0oo0o00o",ts,nonce,place:"wizlawz.github.io/rvlxnx/3.05/",door:"web"}));
  t("malformed challenges refused (extra line, bad nonce, bad ts, empty door, wrong peg)",[text+"\nx",text.replace(nonce,"XYZ"),text.replace(ts,"yesterday"),text.replace("door=web","door="),text.replace("peg=0oo0o00o","peg=0oo0o0oo")].every(x=>M.parseChallenge(x)===null));
  const sig=sign(K.pem,text);
  const v=async(c,tx,s)=>[(await M.verifyOwnerSig(c,tx,s)).ok,jVerify(c,tx,s)==="ok"];
  const good=await v(cJS,text,sig);t("good signature: WebCrypto (page) and plain JDK (app) both accept",good[0]&&good[1],JSON.stringify(good));
  const cases=[["challenge text changed by one character",cJS,text.replace("door=web","door=wec"),sig],["another key's carrier",M.carrierEncode(Buffer.from(K2.spki,"hex")),text,sig],
    ["the peg alone (typing 0oo0o00o)","0oo0o00o",text,sig],["carrier with a different visible text","0oo0o0oo"+cJS.slice(8),text,sig],
    ["signature of another challenge",cJS,text,sign(K.pem,text.replace(nonce,crypto.randomBytes(16).toString("hex")))],["garbage signature",cJS,text,"AAAAAAAAAAAAAAAAAAAAAAAA"],
    ["carrier missing two selectors",cJS.slice(0,-2),text,sig]];
  for(const [n,c,tx,s] of cases){const r=await v(c,tx,s);t("refused by both verifiers: "+n,!r[0]&&!r[1],JSON.stringify(r))}
  let derOk=0;for(let i=0;i<120;i++){const tx=M.challengeText({ts,nonce:crypto.randomBytes(16).toString("hex"),place:"p",door:"d"});if((await M.verifyOwnerSig(cJS,tx,sign(K.pem,tx))).ok)derOk++}
  t("120 fresh signatures (every DER length/padding shape r,s) all verify in WebCrypto after DER->raw",derOk===120,derOk+"/120");
  /* P-384 key must be refused */
  const k384=crypto.generateKeyPairSync("ec",{namedCurve:"P-384"});const sp384=k384.publicKey.export({type:"spki",format:"der"}).toString("hex");const c384=M.carrierEncode(Buffer.from(sp384,"hex"));
  const s384=crypto.sign("sha256",Buffer.from(text),{key:k384.privateKey,dsaEncoding:"der"}).toString("base64");const r384=await v(c384,text,s384);
  t("a P-384 key in the carrier is refused (P-256 only) by both",!r384[0]&&!r384[1],JSON.stringify(r384));
  /* ---- the door rules (page): fresh, one answer, 5 minutes, this door only, pinned carrier ---- */
  let clock=Date.parse("2026-12-19T22:00:00.000Z");const H=[];const rec=(k,d)=>H.push({kind:k,data:d});let pin=cJS;
  const mk=(door,place)=>M.makeOwnerDoor({door,place,now:()=>clock,rand:n=>crypto.randomBytes(n),record:rec,history:()=>H,pin:()=>pin,verifiers:[async(c,tx,s)=>Object.assign({name:"webcrypto"},await M.verifyOwnerSig(c,tx,s)),async(c,tx,s)=>({ok:jVerify(c,tx,s)==="ok",why:"jdk",name:"plain-JDK"})]});
  const D=mk("web","wizlawz.github.io/rvlxnx/3.05/"),D2=mk("android-app","RVLXNX app");
  const answerFor=(chal,pem)=>M.signatureBlock(M.parseChallenge(chal).nonce,sign(pem||K.pem,chal));
  const c1=D.issue();const a1=answerFor(c1);let r=await D.answer(a1);
  t("door: fresh challenge + phone signature -> ALL ACCESS (both verifiers ran)",r.ok&&D.active()&&r.session.verifiers.join("+")==="webcrypto+plain-JDK",r.why||r.session.verifiers.join("+"));
  t("door: the ledger holds the challenge and the verification, never a private key",H.some(e=>e.kind==="owner_challenge")&&H.some(e=>e.kind==="owner_verified")&&!JSON.stringify(H).includes("PRIVATE"));
  r=await D.answer(a1);t("door: the SAME answer replayed is refused",!r.ok&&/replay/.test(r.why),r.why);
  const c2=D.issue();clock+=301000;r=await D.answer(answerFor(c2));t("door: an answer after 5 minutes is refused (expired)",!r.ok&&/expired/.test(r.why),r.why);
  r=await D.answer(answerFor(c2));t("door: and that late challenge stays dead (one answer each)",!r.ok&&/replay/.test(r.why),r.why);
  const c3=D2.issue();r=await D.answer(answerFor(c3));t("door: an answer to ANOTHER door's challenge is refused",!r.ok&&/another door|never issued/.test(r.why),r.why);
  const c4=D.issue();r=await D.answer(answerFor(c4,K2.pem));t("door: a signature by a key that is not the pinned creator key is refused",!r.ok&&/does not match/.test(r.why),r.why);
  r=await D.answer(answerFor(c4));t("door: a failed answer burns the challenge (no second try on it)",!r.ok&&/replay/.test(r.why),r.why);
  const forged=M.signatureBlock(crypto.randomBytes(16).toString("hex"),sign(K.pem,"anything"));r=await D.answer(forged);t("door: a nonce this door never issued is refused",!r.ok&&/never issued/.test(r.why),r.why);
  r=await D.answer("0oo0o00o");t("door: typing 0oo0o00o is not an answer",!r.ok&&/not an owner signature/.test(r.why),r.why);
  pin="";const c5=D.issue();r=await D.answer(answerFor(c5));t("door: with no creator carrier pinned, nothing opens",!r.ok&&/no creator carrier/.test(r.why),r.why);pin=cJS;
  clock+=1800001;t("door: the owner session closes itself after 30 minutes",!D.active());
  /* ---- the Java door (WWOSS.java), same rules, same carrier text ---- */
  const jd=path.join(tmp,"jdoor");fs.mkdirSync(jd);const L=path.join(jd,"wwoss-ledger.tsv"),CF=path.join(jd,"owner-carrier.txt");fs.writeFileSync(CF,cPY+"\n");
  const J=(args,input,env)=>shx(JB+"java",[WW].concat(args).concat(["--ledger",L,"--carrier",CF]),input,env);
  const boot=J(["boot"]);t("Java door boots with the owner's banner and writes a 16-field BOOT row under the schema header",/REVENANT WWOSS HERE Keystone holds Universal handshake open Always beta Java door/.test(boot.out)&&fs.readFileSync(L,"utf8").split("\n")[0]===fs.readFileSync("/workspace/work/android/wwoss/ledger-schema.tsv","utf8").trim());
  const info=J(["carrier-info"]);t("Java door reads the carrier made by the owner's python: peg, 91 bytes, P-256",/visible: 0oo0o00o · carried bytes: 91/.test(info.out)&&/EC P-256 public key: OK/.test(info.out),info.out.trim().split("\n")[0]);
  const jc=J(["challenge","--place","sandbox-test"]).out.trim();const jp=M.parseChallenge(jc);
  t("Java door challenge is the same six-line text the page and the phone read",!!jp&&jp.door==="java"&&jp.place==="sandbox-test",jp&&jp.ts);
  const ja=answerFor(jc);let jr=J(["verify"],ja);t("Java door: phone signature over its fresh challenge -> VERIFIED (plain JDK)",jr.code===0&&/VERIFIED: ALL ACCESS/.test(jr.out),jr.out.trim());
  jr=J(["verify"],ja);t("Java door: the same answer replayed -> REFUSED replay",jr.code===2&&/replay/.test(jr.out),jr.out.trim());
  const jc2=J(["challenge","--place","sandbox-test"]).out.trim();jr=J(["verify"],answerFor(jc2),{WWOSS_NOW_MS:String(Date.parse(M.parseChallenge(jc2).ts)+301000)});
  t("Java door: answer after 5 minutes -> REFUSED expired",jr.code===2&&/expired/.test(jr.out),jr.out.trim());
  const jc3=J(["challenge","--place","sandbox-test"]).out.trim();jr=J(["verify"],answerFor(jc3,K2.pem));t("Java door: another key's signature -> REFUSED",jr.code===2&&/does not match/.test(jr.out),jr.out.trim());
  jr=J(["verify"],answerFor(c1));t("Java door: the web door's challenge answer -> REFUSED (never issued here)",jr.code===2&&/never issued/.test(jr.out),jr.out.trim());
  const jc4=J(["challenge","--place","sandbox-test"]).out.trim();fs.writeFileSync(CF,"0oo0o00o\n");jr=J(["verify"],answerFor(jc4));
  t("Java door: a carrier file holding only the typed peg opens nothing",jr.code===2&&/peg alone/.test(jr.out),jr.out.trim());fs.writeFileSync(CF,cPY+"\n");
  const rows=fs.readFileSync(L,"utf8").trim().split("\n");t("Java door ledger: header + every row exactly 16 tab fields; append-only (rows only added)",rows.every(l=>l.split("\t").length===16)&&rows.length>=9,rows.length+" lines");
  t("Java door ledger: carrier and private key never written into it (only nonces and standings)",!fs.readFileSync(L,"utf8").includes(String.fromCharCode(0xFE00))&&!/PRIVATE KEY/.test(fs.readFileSync(L,"utf8")));
  fs.writeFileSync(path.join(__dirname,"evidence","java-door-ledger-sample.tsv"),fs.readFileSync(L,"utf8"));
  console.log("\n"+pass+" passed, "+fail+" failed");process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
