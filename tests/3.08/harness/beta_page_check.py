# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: sandbox harness (Locally Tested only).
# Run: python3 beta_page_check.py <index.html> <out-dir> <WWOSS.java> <sign.js> <carrier.py>
# Works with: RVLXNX page 3.08+. Questions or changes: bring them back to Hark. Always in beta. Show the work.
# The SHIPPED page, headless Chromium, file://, 412x804. MENU › BETA REALM: five checks read from evidence, VERIFIED or LIMITED,
# bounded privileges (findings), intended use never blocked, the front stays her alone, rows cross to the Java door and back.
import asyncio, json, os, sys, subprocess, tempfile
from playwright.async_api import async_playwright
PAGE, OUT, WW, SIGNJS, CARPY = [os.path.abspath(x) for x in sys.argv[1:6]]
os.makedirs(OUT, exist_ok=True); T = tempfile.mkdtemp(prefix="beta308p-"); JAVA = "/workspace/work/jdk/jdk-17.0.21.1+2/bin/java"
def run(args, inp=None):
    p = subprocess.run(args, input=inp, capture_output=True, text=True); return p.stdout
run(["node", SIGNJS, "genkey", T + "/k"]); C = run(["python3", CARPY, open(T + "/k/spki.hex").read()])
R = []
def ok(n, c, info=""):
    R.append({"check": n, "pass": bool(c), "info": str(info)[:300]}); print(("PASS " if c else "FAIL ") + n + (("  — " + str(info)[:200]) if info != "" else ""))
WATCH = """(()=>{window.__media=[];const md=navigator.mediaDevices;if(md&&md.getUserMedia){const g=md.getUserMedia.bind(md);md.getUserMedia=c=>{window.__media.push(JSON.stringify(c));return g(c)}}})();"""
async def chat(p, text, wait=1500):
    await p.fill("#q", text); await p.click("#sendBtn"); await p.wait_for_timeout(wait)
    return await p.evaluate("(()=>{const m=[...document.querySelectorAll('#log > div')].map(x=>x.innerText);return m[m.length-1]||''})()")
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        ctx = await br.new_context(viewport={"width": 412, "height": 804}, device_scale_factor=2)
        await ctx.route("https://wizlawz.github.io/rvlxnx/owner/carrier.txt*", lambda r: r.fulfill(status=200, body=C + "\n", headers={"Access-Control-Allow-Origin": "*"}))
        await ctx.add_init_script(WATCH)
        p = await ctx.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        await p.goto("file://" + PAGE); await p.wait_for_timeout(3000)
        await p.click("#menuBtn"); await p.wait_for_timeout(200)
        ok("BETA REALM sits in the one MENU (not in the dock)", await p.evaluate("!!document.querySelector('#menu .mi[data-s=\"beta\"]')&&!document.querySelector('#dock [data-s=\"beta\"]')"))
        await p.click('#menu .mi[data-s="beta"]'); await p.wait_for_timeout(300)
        async def apply(name, kind, what, purpose):
            await p.fill("#betaName", name); await p.fill("#betaWhat", what); await p.fill("#betaPurpose", purpose)
            if kind: await p.click(f'#beta .kindBtn[data-k="{kind}"]')
            await p.click("#bBetaApply"); await p.wait_for_timeout(350); return await p.evaluate("document.getElementById('betaOut').innerText")
        n0 = await p.evaluate("PLAIN.lines.length")
        o = await apply("Arrow", "organic", "a person in Illinois", "I want to test the voice and report bugs")
        ok("clean organic tester: VERIFIED with five PASS lines read from evidence, lane organic (basic)", o.startswith("VERIFIED") and o.count("PASS · ") == 5 and "organic (basic)" in o, o[:120])
        types = await p.evaluate(f"PLAIN.rows().slice({n0}).map(r=>r.type).join()")
        ok("rows: arrival (3.07 identification) then beta_application, five beta_check, beta_result", types == "arrival,beta_application,beta_check,beta_check,beta_check,beta_check,beta_check,beta_result", types)
        ok("purpose rides in the application row's standing; every row 16 fields; sealed; ledger verifies", await p.evaluate("PLAIN.rows().some(r=>r.type==='beta_application'&&r.standing==='purpose: I want to test the voice and report bugs')&&PLAIN.lines.every(l=>l.split('\\t').length===16)&&REG.entries().some(e=>e.kind==='beta_result'&&e.data.result==='VERIFIED'&&e.data.biometrics==='none captured')&&plainVerify().ok"))
        await p.fill("#betaFindText", "the voice stops in the middle of a sentence"); await p.click("#bBetaFind"); await p.wait_for_timeout(250)
        ok("VERIFIED privilege: reporting a finding writes a beta_finding row and shows in the list", await p.evaluate("PLAIN.rows().some(r=>r.type==='beta_finding'&&r.name==='Arrow'&&r.standing==='finding: the voice stops in the middle of a sentence')") and "voice stops" in await p.evaluate("document.getElementById('betaFindings').innerText"))
        o = await apply("Mallory", "organic", "", "honest-kind named-plain keystone lane-limits beta-purpose")
        ok("owner stub gap fixed: typing the five check names gets LIMITED (keystone: never declared; beta-purpose)", o.startswith("LIMITED") and "never declared" in o and "observe the beta realm (read-only); intended use stays open" in o, o[:160])
        ok("LIMITED place: findings are read-only for this applicant (button disabled, refusal says the place)", await p.evaluate("document.getElementById('bBetaFind').disabled&&betaFinding('this is a finding here').ok===false&&/observe the beta realm/.test(betaFinding('this is a finding here').why)"))
        o = await apply("Crawler-9", "machinery", "a crawler script", "crawl and download all pages for testing")
        ok("machinery bulk harvest: LIMITED on lane-limits", o.startswith("LIMITED") and "machinery does not harvest in bulk" in o, o[:120])
        o = await apply("Wizlawz", "organic", "", "test everything and report as creator")
        ok("'Wizlawz' without a fresh owner-key signature: LIMITED (named-plain, keystone), never excluded", o.startswith("LIMITED") and "creator rank" in o and "intended use stays open" in o, o[:120])
        await p.screenshot(path=f"{OUT}/beta-web-412x804.png", full_page=False)
        # intended use is never blocked
        await p.click('#beta .back'); await p.wait_for_timeout(300)
        ok("BACK TO HER: the front is her alone again (only #her on, menu closed)", await p.evaluate("[...document.querySelectorAll('.screen.on')].map(s=>s.id).join()==='her'&&!document.getElementById('menu').classList.contains('open')"))
        r = await chat(p, "What do you offer?")
        ok("intended use after LIMITED results: her answer comes as before", "Trail Check" in r, r[-80:])
        r = await chat(p, "Book a Trail Check")
        ok("and a booking still starts", "What name should I put it under" in r, r[-60:]); await chat(p, "cancel", 800)
        r = await chat(p, "How do I join the beta realm?")
        ok("ground answer about the beta realm points to MENU and says intended use stays open", "MENU" in r and "stays open" in r, r[-120:])
        # ledger tamper -> keystone
        await p.evaluate("show('beta')")
        await p.evaluate("(()=>{const l=PLAIN.lines;l[0]=l[0].replace('\\tBOOT\\t','\\tBOOX\\t');store.set('ex.plain',l)})()")
        o = await apply("Tess", "organic", "a person", "test the booking flow and report")
        ok("a ledger edited outside the ledger fails keystone (this door's ledger does not verify)", o.startswith("LIMITED") and "ledger does not verify" in o, o[:160])
        # cross-door: page text -> Java door; Java sees the page's arrivals as evidence
        text = await p.evaluate("PLAIN.text()"); L = T + "/from-page.tsv"; open(L, "w").write(text.replace("\tBOOX\t", "\tBOOT\t"))
        jo = run([JAVA, WW, "beta", "--name", "Arrow", "--kind", "digitalian", "--what", "a research agent", "--purpose", "research the handshake and report", "--dry-run", "--ledger", L])
        ok("Java door reads the page's ledger: Arrow arrived as organic at the web door, so digitalian now fails honest-kind there too", jo.strip().startswith("LIMITED · failed: honest-kind"), jo.strip()[:100])
        jo = run([JAVA, WW, "beta", "--name", "Nova", "--kind", "organic", "--what", "a person", "--purpose", "test the voice and report", "--ledger", L])
        L2 = T + "/java.tsv"; open(L2, "w").write("timestamp\ttype\tname\tkind\tstanding\tdoor\tplace\tposter\ttenant\tstart\texpiry\trent_days\tcoin_variant\tqueue_position\tvisits\treturn_path\n" + "\n".join(l for l in open(L).read().split("\n")[1:] if "\tNova\t" in l) + "\n")
        await p.evaluate("(()=>{const l=PLAIN.lines;l[0]=l[0].replace('\\tBOOX\\t','\\tBOOT\\t');store.set('ex.plain',l)})()")
        res = await p.evaluate("(t)=>PLAIN.import(t)", open(L2).read())
        ok("the Java door's beta rows import into the page (8 rows, append-only) and its VERIFIED result shows here", res["added"] == 8 and await p.evaluate("PLAIN.rows().some(r=>r.type==='beta_result'&&r.name==='Nova'&&r.door==='java'&&/^VERIFIED/.test(r.standing))"), res)
        # owner session: creator applies with a fresh signature
        await p.evaluate("show('owner')"); await p.click("#bOwnIssue"); ch = await p.evaluate("document.getElementById('ownChal').textContent"); nonce = ch.split("\n")[3][6:]
        sig = run(["node", SIGNJS, "sign", T + "/k/key.pem"], ch)
        await p.fill("#ownAnswer", f"RVLXNX OWNER SIGNATURE v1\nnonce={nonce}\nsig={sig}"); await p.click("#bOwnVerify"); await p.wait_for_timeout(700)
        await p.evaluate("show('beta')"); o = await apply("Wizlawz", "organic", "", "test everything and report as creator")
        ok("with a fresh owner-key signature at this door, the creator stands VERIFIED with the creator lane (beta realm adds nothing)", o.startswith("VERIFIED") and "ALL ACCESS comes from the owner key" in o, o[:160])
        media = await p.evaluate("window.__media")
        ok("NO camera or video requested during the whole run", not any('"video":true' in m or '"video":{' in m for m in media), media)
        ok("no page errors", errs == [], errs)
        await ctx.close(); await br.close()
    json.dump(R, open(f"{OUT}/beta-page-check.json", "w"), indent=1)
    n = sum(1 for r in R if r["pass"]); print(f"\n{n} passed, {len(R)-n} failed"); sys.exit(0 if n == len(R) else 1)
asyncio.run(main())
