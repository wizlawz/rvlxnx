// Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.01 (beta). Built: 2026-12-18.
// Unit tests for the pure modules, extracted by marker FROM THE SHIPPED index.html (or web-src when given).
// Run: node core.test.js [path/to/index.html]
const fs = require("fs"), crypto = require("crypto");
const src = fs.readFileSync(process.argv[2] || __dirname + "/../android/app/assets/index.html", "utf8");
function block(name) { const a = src.indexOf("/*" + name + "-BEGIN*/"), b = src.indexOf("/*" + name + "-END*/"); if (a < 0 || b < 0) throw new Error("missing block " + name); return src.slice(a, b); }
const code = ["SHA", "LEDGER", "AETHER", "VISEME", "SPEECH"].map(block).join("\n");
const M = new Function(code + "\nreturn {sha256,canon,makeLedger,datedName,AETHER,aetherType,aetherPlan,aetherTag,bytesToB64,b64ToBytes,utf8,splitFences,fenceCode,VISEMES,wordVisemes,visemeTimeline,utteranceTimeline,sampleTimeline,makeSentenceStreamer,spokenText};")();
let pass = 0, fail = 0;
function t(name, ok, info) { console.log((ok ? "PASS " : "FAIL ") + name + (info ? "  — " + info : "")); ok ? pass++ : fail++; }
function memStore() { const m = {}; return { m, get(k, d) { return k in m ? JSON.parse(m[k]) : d; }, set(k, v) { m[k] = JSON.stringify(v); return true; } }; }
let clock = 0; const now = () => new Date(Date.UTC(2026, 11, 18, 20, 0, clock++)).toISOString();

// --- sha256 matches node crypto on strings and bytes
const big = crypto.randomBytes(300000);
t("sha256(bytes) equals node crypto (300 KB random)", M.sha256(new Uint8Array(big)) === crypto.createHash("sha256").update(big).digest("hex"));
t("sha256(string) equals node crypto (unicode)", M.sha256("Revelexnex ✓ é") === crypto.createHash("sha256").update("Revelexnex ✓ é").digest("hex"));

// --- ledger: append, auto verify after every append, backup on every change
const st = memStore(); const backups = [];
const led = M.makeLedger({ name: "aether", key: "ex.aether", sha256: M.sha256, canon: M.canon, store: st, now, backup: (n, j, meta) => { backups.push({ n, j, meta }); return true; } });
const boot0 = led.boot();
t("boot verify on empty ledger passes", boot0.verify.pass && boot0.verify.n === 0);
t("boot tamper drill runs on synthetic copy when ledger is short", boot0.drill.ok && boot0.drill.synthetic);
for (let i = 0; i < 25; i++) led.append("intake", { i, type: "text", sha: M.sha256("x" + i) });
t("verify ran automatically after every append", led.L.lastVerify.pass && led.L.lastVerify.n === 25, "Last verify: PASS " + led.L.lastVerify.n + " entries, head " + led.L.lastVerify.head.slice(0, 12) + " at " + led.L.lastVerify.time);
t("backup handed off on every change (boot + 25 appends)", backups.length === 26, backups.length + " backups");
const lines = backups[backups.length - 1].j.trim().split("\n");
t("backup is JSONL, one entry per line, parses back to the chain", lines.length === 25 && JSON.stringify(lines.map(JSON.parse)) === JSON.stringify(led.entries()));
t("dated lineage name", M.datedName("registry", "2026-12-18T20:00:00Z") === "registry-2026-12-18.jsonl");

// --- drill: runs on a COPY, catches edit/deletion/forged hash/reorder, real ledger untouched
const realBefore = JSON.stringify(led.entries()), headBefore = led.head();
const d = led.drill();
t("tamper drill catches edit, deletion, forged hash, reorder", d.ok && d.caught.edit && d.caught.deletion && d.caught.forged_hash && d.caught.reorder, JSON.stringify(d.caught));
t("tamper drill leaves the real ledger byte-identical", JSON.stringify(led.entries()) === realBefore && led.head() === headBefore && d.real_untouched);
t("drill used the real chain copy (not synthetic) once ≥3 entries", d.synthetic === false && d.copy_entries === 25);

// --- reload from storage verifies; real tamper is caught and KEPT ASIDE, never erased
const led2 = M.makeLedger({ name: "aether", key: "ex.aether", sha256: M.sha256, canon: M.canon, store: st, now });
t("reload from storage: chain intact", led2.boot().verify.pass && led2.entries().length === 25);
const raw = JSON.parse(st.m["ex.aether"]); raw[10].data.i = 999; st.m["ex.aether"] = JSON.stringify(raw);
const led3 = M.makeLedger({ name: "aether", key: "ex.aether", sha256: M.sha256, canon: M.canon, store: st, now });
const b3 = led3.boot();
t("real tamper detected at boot (seq 11)", b3.verify.broke && b3.verify.broke.at === 11, JSON.stringify(b3.verify.broke));
const kept = JSON.parse(st.m["ex.aether.kept"]);
t("broken chain KEPT ASIDE whole (25 entries, tampered entry preserved as found)", kept.length === 1 && kept[0].entries.length === 25 && kept[0].entries[10].data.i === 999);
t("fresh chain starts with integrity_break entry and verifies", led3.entries()[0].kind === "integrity_break" && led3.verify().pass);

// --- truncation (tail deleted) caught by the anchor
const st2 = memStore(); const l4 = M.makeLedger({ name: "r", key: "k", sha256: M.sha256, canon: M.canon, store: st2, now });
l4.boot(); for (let i = 0; i < 5; i++) l4.append("x", { i });
const r2 = JSON.parse(st2.m["k"]); r2.pop(); st2.m["k"] = JSON.stringify(r2);
const l5 = M.makeLedger({ name: "r", key: "k", sha256: M.sha256, canon: M.canon, store: st2, now });
const b5 = l5.boot();
t("deleted tail entry caught by anchor and kept aside", b5.verify.broke && b5.verify.broke.truncated && JSON.parse(st2.m["k.kept"])[0].entries.length === 4);

// --- 3.00 registry compatibility: an entry made with the 3.00 formula verifies under 3.01
const e300 = { seq: 1, ts: "2026-12-17T00:00:00.000Z", kind: "awakening", data: { native: true }, prev: "0".repeat(64) };
e300.hash = M.sha256(M.canon({ seq: e300.seq, ts: e300.ts, kind: e300.kind, data: e300.data, prev: e300.prev }));
const st3 = memStore(); st3.m["ex.registry"] = JSON.stringify([e300]);
const l6 = M.makeLedger({ name: "registry", key: "ex.registry", sha256: M.sha256, canon: M.canon, store: st3, now });
t("3.00 registry chain verifies unchanged in 3.01", l6.boot().verify.pass);

// --- storage failure is reported, chain continues, backup still handed off
const bad = { get: (k, d) => d, set: () => false }; let bk = 0;
const l7 = M.makeLedger({ name: "q", key: "q", sha256: M.sha256, canon: M.canon, store: bad, now, backup: () => { bk++; return true; } });
l7.append("x", {});
t("storage quota failure flagged (storeOk false) and backup still made", l7.L.storeOk === false && bk === 1);

// --- AETHER intake helpers
t("type: image/png → image", M.aetherType("a.png", "image/png") === "image");
t("type: main.py → code", M.aetherType("main.py", "text/x-python") === "code");
t("type: pasted ``` → code", M.aetherType(null, null, "look\n```js\nx()\n```") === "code");
t("type: voice note audio/wav → voice_note", M.aetherType("note.wav", "audio/wav") === "voice_note");
t("type: unknown binary → file", M.aetherType("blob.bin", "application/octet-stream") === "file");
t("plan: 1 MB whole", M.aetherPlan(1 << 20, "file").mode === "whole");
const p9 = M.aetherPlan(9 * (1 << 20), "file");
t("plan: 9 MB file → 9 chunks, limit stated", p9.mode === "chunk" && p9.chunks === 9 && /4 MB/.test(p9.note), p9.note);
t("plan: 9 MB image → compress, limit stated", M.aetherPlan(9 * (1 << 20), "image").mode === "compress");
const p70 = M.aetherPlan(70 * (1 << 20), "file");
t("plan: 70 MB → declined WITH stated limit", p70.refuse && /64 MB/.test(p70.why), p70.why);
const bytes = new Uint8Array(crypto.randomBytes(100001));
t("base64 round-trip exact (100,001 bytes)", Buffer.compare(Buffer.from(M.b64ToBytes(M.bytesToB64(bytes))), Buffer.from(bytes)) === 0);
const codeTxt = "rm -rf / # never run\n<script>alert(1)</script>";
const fenced = M.fenceCode(codeTxt, "sh"), parts = M.splitFences("before\n" + fenced + "\nafter");
t("code fenced and recovered verbatim", parts.length === 3 && parts[1].code && parts[1].text === codeTxt && parts[1].lang === "sh");
t("fence picks ~~~ when code contains ```", M.fenceCode("a ```b```").startsWith("~~~"));

// --- visemes
const V = n => M.wordVisemes(n).join(" ");
t("map → MBP AI MBP (lips close on m/p)", V("map") === "MBP AI MBP");
t("food → FV U CONS", V("food") === "FV U CONS");
t("we → WQ E", V("we") === "WQ E");
t("think → TH AI CONS", V("think") === "TH AI CONS", V("think"));
t("hello → CONS E L O", V("hello") === "CONS E L O", V("hello"));
t("MBP viseme is closed, AI is open", M.VISEMES.MBP[0] === 0 && M.VISEMES.AI[0] > 0.7);
const tl = M.visemeTimeline("map", 1, 10);
const mid = M.sampleTimeline(tl, tl[1].t + tl[1].dur * 0.3), start = M.sampleTimeline(tl, 10.001);
t("timeline: mouth closed at 'm', open at 'a'", start.open === 0 && mid.open > 0.7, "m=" + start.open + " a=" + mid.open.toFixed(2));
const ut = M.utteranceTimeline("I am Revelexnex, an Excelsior. How can I help you?", 0.97, 0);
t("utterance timeline: two sentence-end nods", ut.nods.length === 2, "nods at " + ut.nods.map(x => x.toFixed(2)).join(", ") + "s");
t("timeline ends closed", M.sampleTimeline(ut.tl, ut.end + 0.05).open === 0);

// --- speech: one name, no spelling, code not read aloud, sentence streaming
t("spoken name: RVLXNX → Revelexnex", M.spokenText("I am RVLXNX.") === "I am Revelexnex.");
t("code is never read aloud", !/rm -rf/.test(M.spokenText("Here:\n```sh\nrm -rf /\n```")));
const got = []; const ss = M.makeSentenceStreamer(s => got.push(s));
["I am Rev", "elexnex, an Excelsior. How can", " I help you? It costs $3.50 today", "."].forEach(x => ss.push(x)); ss.flush();
t("sentence streamer emits whole sentences as they complete", JSON.stringify(got) === JSON.stringify(["I am Revelexnex, an Excelsior.", "How can I help you?", "It costs $3.50 today."]), JSON.stringify(got));

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
