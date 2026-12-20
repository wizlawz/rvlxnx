# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: sandbox harness (Locally Tested only).
# Run: python3 plain_page_check.py <index.html> <out-dir> <WWOSS.java> <sign.js> <carrier.py>
# Works with: RVLXNX page 3.06+. Questions or changes: bring them back to Hark. Always in beta. Show the work.
# The SHIPPED page, headless Chromium, file:// origin, 412x804:
#   web door: BOOT row, owner-key rows as TSV, every row sealed in the chain, EXPORT (the downloaded file is the text),
#             IMPORT of a Java door export, the Java door importing the page's export, reload persistence, tamper caught.
#   app door: the 3.04 Android stand-in + plainLedgerWrite captured: the app is handed the exact ledger text to write.
import asyncio, json, os, sys, subprocess, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stub304 import STUB
from playwright.async_api import async_playwright
PAGE, OUT, WW, SIGNJS, CARPY = [os.path.abspath(x) for x in sys.argv[1:6]]
os.makedirs(OUT, exist_ok=True); JB = "/workspace/work/jdk/jdk-17.0.21.1+2/bin/"; T = tempfile.mkdtemp(prefix="plain306-")
def run(args, inp=None):
    p = subprocess.run(args, input=inp, capture_output=True, text=True); return p.returncode, p.stdout + p.stderr
R = []
def ok(n, c, info=""):
    R.append({"check": n, "pass": bool(c), "info": str(info)[:300]}); print(("PASS " if c else "FAIL ") + n + (("  — " + str(info)[:200]) if info != "" else ""))
run(["node", SIGNJS, "genkey", T + "/k"]); C = run(["python3", CARPY, open(T + "/k/spki.hex").read()])[1]
L = T + "/java.tsv"
for a in (["boot"], ["challenge", "--place", "plain-page-test"], ["append", "--type", "note", "--name", "Arrow", "--standing", "carried by hand", "--place", "tab\there"]):
    run([JB + "java", WW] + a + ["--ledger", L])
JTEXT = run([JB + "java", WW, "export", "--ledger", L])[1]

async def ctx_for(br, native=False):
    ctx = await br.new_context(viewport={"width": 412, "height": 804}, device_scale_factor=2, accept_downloads=True)
    await ctx.route("https://wizlawz.github.io/rvlxnx/owner/carrier.txt*", lambda r: r.fulfill(status=200, body=C + "\n", headers={"Access-Control-Allow-Origin": "*"}))
    if native:
        await ctx.add_init_script(STUB.replace("__CFG__", json.dumps(dict(mic=True, grant=True, tts=True, reply=None, role=True, realBarge=False, old=False))))
        await ctx.add_init_script("""(()=>{const N=window.Native;N.plainLedgerWrite=t=>{window.__plain=t;window.__plainN=(window.__plainN||0)+1;setTimeout(()=>window.onPlainWritten(true,"files/wwoss/wwoss-ledger.tsv (stand-in), "+t.length+" chars"),50)};
          N.http=(id,m,u)=>{fetch(u).then(r=>r.text().then(x=>window.onHttp(id,r.status,x))).catch(e=>window.onHttp(id,0,String(e)))};N.share=(a,b)=>{window.__shared=b};N.appBuild=()=>306;N.appVersion=()=>"3.06"})();""")
    return ctx

async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        ctx = await ctx_for(br); p = await ctx.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        await p.goto("file://" + PAGE); await p.wait_for_timeout(3000)
        rows = await p.evaluate("PLAIN.rows()")
        ok("W on open: a BOOT row for door=web is in the plain ledger", any(r["type"] == "BOOT" and r["door"] == "web" for r in rows), [r["type"] for r in rows])
        await p.evaluate("show('owner')"); await p.click("#bOwnIssue"); ch = await p.evaluate("document.getElementById('ownChal').textContent"); nonce = ch.split("\n")[3][6:]
        sig = run(["node", SIGNJS, "sign", T + "/k/key.pem"], ch)[1]
        await p.fill("#ownAnswer", f"RVLXNX OWNER SIGNATURE v1\nnonce={nonce}\nsig={sig}"); await p.click("#bOwnVerify"); await p.wait_for_timeout(700)
        rows = await p.evaluate("PLAIN.rows()")
        chr_ = [r for r in rows if r["type"] == "owner_challenge" and r["return_path"] == "nonce:" + nonce]
        ver = [r for r in rows if r["type"] == "owner_verified" and r["return_path"] == "nonce:" + nonce]
        ok("W owner-key records are plain rows with the Java door's mapping (challenge pending → ALL ACCESS, nonce in return_path)", len(chr_) == 1 and chr_[0]["standing"] == "pending" and chr_[0]["name"] == "0oo0o00o" and len(ver) == 1 and ver[0]["standing"] == "ALL ACCESS", (chr_[:1], ver[:1]))
        n_rows = await p.evaluate("PLAIN.lines.length"); n_sealed = await p.evaluate("REG.entries().filter(e=>e.kind==='plain_row').length")
        ok("W every plain row is hashed into the registry chain (plain_row count = rows)", n_rows == n_sealed and n_rows >= 4, f"{n_rows} rows, {n_sealed} sealed")
        ok("W each sealed hash equals sha256 of its row line", await p.evaluate("PLAIN.lines.every((l,i)=>{const e=REG.entries().find(x=>x.kind==='plain_row'&&x.data.n===i+1);return e&&e.data.line_sha256===sha256(l)})"))
        await p.evaluate("show('her')"); await p.click("#menuBtn"); await p.wait_for_timeout(200); await p.click('#menu .mi[data-s="registry"]'); await p.wait_for_timeout(400)
        await p.evaluate("document.getElementById('plainCard').scrollIntoView()"); await p.screenshot(path=f"{OUT}/plain-card-web-412x804.png")
        st = await p.evaluate("document.getElementById('plainStatus').innerText")
        ok("W MENU › LEDGER · CATALOG shows the plain ledger: PASS, row count, head, the 16 fields", "Plain ledger: PASS" in st and "timestamp · type · name" in st, st.split("\n")[0])
        async with p.expect_download() as dl:
            await p.click("#bPlainExport")
        d = await dl.value; path = await d.path(); exported = open(path, encoding="utf8").read()
        ok("W EXPORT TSV downloads wwoss-ledger.tsv whose bytes are the ledger text", d.suggested_filename == "wwoss-ledger.tsv" and exported == await p.evaluate("PLAIN.text()"), f"{len(exported)} chars")
        open(T + "/page.tsv", "w", encoding="utf8").write(exported)
        await p.fill("#plainText", JTEXT); await p.click("#bPlainImport"); await p.wait_for_timeout(500)
        out = await p.evaluate("document.getElementById('plainOut').innerText")
        ok("W IMPORT of the Java door's export appends its 3 rows (append-only)", "Imported 3 new rows" in out, out)
        await p.click("#bPlainImport"); await p.wait_for_timeout(300)
        ok("W the same import again adds nothing", "Imported 0 new rows, 3 already here" in await p.evaluate("document.getElementById('plainOut').innerText"))
        code, jout = run([JB + "java", WW, "import", T + "/page.tsv", "--ledger", L])
        jtext2 = run([JB + "java", WW, "export", "--ledger", L])[1]
        same_rows = sorted([l for l in jtext2.split("\n")[1:] if l]) == sorted([l for l in (await p.evaluate("PLAIN.text()")).split("\n")[1:] if l])
        ok("W the Java door imports the page's export; both doors now hold the same rows", code == 0 and same_rows, jout.strip().split("\n")[0])
        ok("W Java verify-ledger PASS on it", run([JB + "java", WW, "verify-ledger", "--ledger", L])[1].startswith("PASS"))
        n_before = await p.evaluate("PLAIN.lines.length"); await p.reload(); await p.wait_for_timeout(3000)
        ok("W rows survive a reload (plus this open's BOOT row)", await p.evaluate("PLAIN.lines.length") == n_before + 1 and await p.evaluate("plainVerify().ok"))
        await p.evaluate("(()=>{const l=JSON.parse(localStorage.getItem('ex.plain'));l[0]=l[0].replace('BOOT','B00T');localStorage.setItem('ex.plain',JSON.stringify(l))})()")
        await p.reload(); await p.wait_for_timeout(3000); v = await p.evaluate("plainVerify()")
        ok("W a row edited outside the ledger is caught (its sealed hash no longer matches) and the break is sealed, nothing erased", (not v["ok"]) and 1 in v["edited"] and await p.evaluate("REG.entries().some(e=>e.kind==='plain_break')") and await p.evaluate("PLAIN.lines.length") >= n_before, v)
        ok("W no page errors", errs == [], errs); await ctx.close()
        # ---- app door ----
        ctx = await ctx_for(br, native=True); p = await ctx.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        await p.goto("file://" + PAGE); await p.wait_for_timeout(3000)
        ok("A the app is handed the exact ledger text to write (header + rows)", await p.evaluate("window.__plain===PLAIN.text()") and (await p.evaluate("window.__plain")).startswith("timestamp\ttype\tname"), await p.evaluate("(window.__plain||'').length"))
        ok("A the app's BOOT row says door=android-app", await p.evaluate("PLAIN.rows().some(r=>r.type==='BOOT'&&r.door==='android-app')"))
        await p.evaluate("show('registry')"); await p.wait_for_timeout(300)
        st = await p.evaluate("document.getElementById('plainStatus').innerText")
        ok("A status shows where the app wrote it", "Written app storage: files/wwoss/wwoss-ledger.tsv" in st, st.split("\n")[1] if "\n" in st else st)
        await p.click("#bPlainExport"); await p.wait_for_timeout(300)
        ok("A EXPORT in the app hands the TSV text to Android's share sheet", await p.evaluate("window.__shared===PLAIN.text()"))
        await p.evaluate("document.getElementById('plainCard').scrollIntoView()"); await p.screenshot(path=f"{OUT}/plain-card-app-412x804.png")
        ok("A no page errors", errs == [], errs); await ctx.close(); await br.close()
    json.dump(R, open(f"{OUT}/plain-page-check.json", "w"), indent=1)
    n = sum(1 for r in R if r["pass"]); print(f"\n{n} passed, {len(R)-n} failed"); sys.exit(0 if n == len(R) else 1)
asyncio.run(main())
