// Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: test tool (sandbox only).
// Run: node sign.js genkey <dir>  |  node sign.js sign <key.pem> < text   |  node sign.js spki <key.pem>
// Works with: RVLXNX 3.05 owner-key tests. A SOFTWARE P-256 key standing in for the phone's hardware key (the sandbox has no Keystore).
// Questions or changes: bring them back to Hark. Always in beta. Show the work.
const c=require("crypto"),fs=require("fs"),path=require("path");const [,,cmd,a]=process.argv;
if(cmd==="genkey"){const {privateKey,publicKey}=c.generateKeyPairSync("ec",{namedCurve:"P-256"});fs.mkdirSync(a,{recursive:true});
  fs.writeFileSync(path.join(a,"key.pem"),privateKey.export({type:"pkcs8",format:"pem"}));
  fs.writeFileSync(path.join(a,"spki.hex"),publicKey.export({type:"spki",format:"der"}).toString("hex"));console.log(path.join(a,"key.pem"))}
else if(cmd==="sign"){const text=fs.readFileSync(0,"utf8");const k=c.createPrivateKey(fs.readFileSync(a));
  process.stdout.write(c.sign("sha256",Buffer.from(text,"utf8"),{key:k,dsaEncoding:"der"}).toString("base64"))}
else if(cmd==="spki"){const k=c.createPublicKey(c.createPrivateKey(fs.readFileSync(a)));process.stdout.write(k.export({type:"spki",format:"der"}).toString("hex"))}
