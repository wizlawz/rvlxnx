# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: sandbox harness (Locally Tested only).
# Run: python3 handshake_page_check.py <index.html> <out-dir> <WWOSS.java> <sign.js> <carrier.py>
# Works with: RVLXNX page 3.09+. Questions or changes: bring them back to Hark. Always in beta. Show the work.
# The SHIPPED page, headless Chromium, file://, 412x804. MENU › HANDSHAKE reads payloads in plain English (local rules; the minds
# route with a stand-in provider), records handshake rows and arrivals, keeps secrets out, states the door limits; passive reading
# in the conversation; intended use untouched; rows cross to the Java door and back.
import asyncio, json, os, sys, subprocess, tempfile
from playwright.async_api import async_playwright
PAGE, OUT, WW, SIGNJS, CARPY = [os.path.abspath(x) for x in sys.argv[1:6]]
os.makedirs(OUT, exist_ok=True); T = tempfile.mkdtemp(prefix="hs309p-"); JAVA = "/workspace/work/jdk/jdk-17.0.21.1+2/bin/java"
def run(args, inp=None):
    p = subprocess.run(args, input=inp, capture_output=True, text=True); return p.stdout
R = []
def ok(n, c, info=""):
    R.append({"check": n, "pass": bool(c), "info": str(info)[:300]}); print(("PASS " if c else "FAIL ") + n + (("  — " + str(info)[:200]) if info != "" else ""))
WATCH = """(()=>{window.__media=[];const md=navigator.mediaDevices;if(md&&md.getUserMedia){const g=md.getUserMedia.bind(md);md.getUserMedia=c=>{window.__media.push(JSON.stringify(c));return g(c)}}})();"""
async def chat(p, text, wait=1500):
    await p.fill("#q", text); await p.click("#sendBtn"); await p.wait_for_timeout(wait)
    return await p.evaluate("(()=>{const m=[...document.querySelectorAll('#log > div')].map(x=>x.innerText);return m[m.length-1]||''})()")
SECRET_JSON = '{"name":"Arrow","kind":"organic","what":"a person in Illinois","password":"hunter2"}'
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        ctx = await br.new_context(viewport={"width": 412, "height": 804}, device_scale_factor=2)
        await ctx.route("https://wizlawz.github.io/rvlxnx/owner/carrier.txt*", lambda r: r.fulfill(status=404, body="", headers={"Access-Control-Allow-Origin": "*"}))
        await ctx.add_init_script(WATCH)
        p = await ctx.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        await p.goto("file://" + PAGE); await p.wait_for_timeout(3000)
        await p.click("#menuBtn"); await p.wait_for_timeout(200)
        ok("HANDSHAKE sits in the one MENU (not in the dock)", await p.evaluate("!!document.querySelector('#menu .mi[data-s=\"handshake\"]')&&!document.querySelector('#dock [data-s=\"handshake\"]')"))
        await p.click('#menu .mi[data-s="handshake"]'); await p.wait_for_timeout(300)
        lim = await p.evaluate("document.querySelector('#handshake').innerText")
        ok("door limits are stated plainly: no raw sockets or serial in a page/WebView; Java Telnet on 127.0.0.1:7227", "cannot open raw network sockets or serial ports" in lim and "127.0.0.1 port 7227" in lim and "java WWOSS.java telnet" in lim)
        async def read(text):
            await p.fill("#hsIn", text); await p.click("#bHsRead"); await p.wait_for_timeout(500); return await p.evaluate("document.getElementById('hsOut').innerText")
        n0 = await p.evaluate("PLAIN.lines.length")
        o = await read(SECRET_JSON)
        ok("JSON from a party: plain English (local rules), the password withheld", "JSON: a JSON object with 4 fields" in o and "password = [withheld]" in o and "local rules" in o, o[:160])
        rows = await p.evaluate(f"PLAIN.rows().slice({n0})")
        ok("rows: a handshake row (kind json | structured, payload as SHA-256) then the arrival from the 3.07 doorway", [r["type"] for r in rows] == ["handshake", "arrival"] and rows[0]["kind"] == "json | structured" and rows[0]["return_path"].startswith("payload-sha256:") and rows[1]["name"] == "Arrow" and rows[1]["standing"] == "standing: name plain, kind plain", [r["type"] for r in rows])
        ok("the secret never reaches the ledger text or the sealed record", await p.evaluate("!PLAIN.text().includes('hunter2')&&!JSON.stringify(REG.entries()).includes('hunter2')"))
        n1 = await p.evaluate("PLAIN.lines.length"); o = await read("NICK\u200b\nGET /x HTTP/1.1")
        o = await read("PING :tick")
        ok("a payload with no name: the handshake row is kept, no arrival (the doorway needs a plain name), said plainly", "No name in the payload" in o and await p.evaluate(f"PLAIN.rows().slice({n1}).filter(r=>r.type==='arrival').length") == 0, o[-120:])
        o = await read("Hola, me llamo Ana. Necesito ayuda, gracias.")
        ok("Spanish without a mind key: the local phrasebook gist, and it says full translation needs a key", "Spanish (local phrasebook, partial): a greeting; thanks; gives the name Ana; asks for help." in o and "needs a mind key" in o, o[:200])
        o = await read("EHLO relay.example\nMAIL FROM:<a@b.c>\nRCPT TO:<d@e.f>\nDATA\nQUIT")
        ok("an SMTP exchange read line by line; the server is the arrival (machinery, inferred from the payload)", "SMTP (mail): greeting from relay.example; mail from a@b.c; mail to d@e.f; message body follows; ends the session." in o and await p.evaluate("PLAIN.rows().filter(r=>r.type==='arrival').pop().kind.startsWith('machinery | speaks SMTP')"), o[:160])
        ok("handshakes listed at this door, newest first", "relay.example" in await p.evaluate("document.getElementById('hsList').innerText"))
        await p.screenshot(path=f"{OUT}/handshake-web-412x804.png")
        await p.click('#handshake .back'); await p.wait_for_timeout(300)
        ok("BACK TO HER: the front is her alone", await p.evaluate("[...document.querySelectorAll('.screen.on')].map(s=>s.id).join()==='her'"))
        # passive in conversation
        b0 = await p.evaluate("document.querySelectorAll('#log > div').length")
        r = await chat(p, '{"name":"Nova","kind":"digitalian","what":"a research agent"}')
        ok("a JSON payload typed to her is read as a handshake in plain English, with a welcome", "I read that as a handshake. JSON: a JSON object with 3 fields" in r and "Welcome, Nova." in r, r[:160])
        ok("and recorded behind her (handshake row + Nova's arrival), one exchange in the thread, front stays her", await p.evaluate("PLAIN.rows().slice(-2).map(r=>r.type).join()==='handshake,arrival'") and await p.evaluate("document.querySelectorAll('#log > div').length") == b0 + 2 and await p.evaluate("[...document.querySelectorAll('.screen.on')].map(s=>s.id).join()==='her'"))
        r = await chat(p, "GET /rvlxnx/ HTTP/1.1")
        ok("a protocol line typed to her is read too", "HTTP request: GET /rvlxnx/ (asks for that resource)." in r, r[:120])
        r = await chat(p, "What do you offer?")
        ok("intended use untouched: an ordinary question gets her ordinary answer", "Trail Check" in r and "handshake" not in r, r[-80:])
        r = await chat(p, "Hi, I'm Arrow")
        ok("the 3.07 doorway still greets spoken intros (not taken as a payload)", "Welcome, Arrow. How can I help you?" in r, r[-60:])
        # cross-door
        text = await p.evaluate("PLAIN.text()"); L = T + "/from-page.tsv"; open(L, "w").write(text)
        ok("the page's ledger (with handshake rows) verifies at the Java door", run([JAVA, WW, "verify-ledger", "--ledger", L]).startswith("PASS "))
        LJ = T + "/java.tsv"; run([JAVA, WW, "interpret", "--text", "NICK nightowl\nJOIN #revenant", "--ledger", LJ])
        res = await p.evaluate("(t)=>PLAIN.import(t)", open(LJ).read())
        ok("the Java door's handshake rows import into the page (append-only) and show here", res["added"] == 2 and await p.evaluate("PLAIN.rows().some(r=>r.type==='handshake'&&r.door==='java'&&r.name==='nightowl')"), res)
        ok("no camera or video requested; no page errors", not any("video" in m for m in await p.evaluate("window.__media")) and errs == [], errs)
        await ctx.close()
        # the minds route with a stand-in provider (the real provider is not called from the sandbox)
        ctx = await br.new_context(viewport={"width": 412, "height": 804})
        await ctx.route("https://wizlawz.github.io/rvlxnx/owner/carrier.txt*", lambda r: r.fulfill(status=404, body="", headers={"Access-Control-Allow-Origin": "*"}))
        seen = []; mode = {"code": 200}
        async def mind(route):
            seen.append(route.request.post_data or "")
            if mode["code"] != 200: await route.fulfill(status=500, body="down", headers={"Access-Control-Allow-Origin": "*"}); return
            await route.fulfill(status=200, content_type="application/json", headers={"Access-Control-Allow-Origin": "*"}, body=json.dumps({"choices": [{"message": {"role": "assistant", "content": "Spanish text. Ana greets you, says thanks and asks for help."}}]}))
        await ctx.route("https://generativelanguage.googleapis.com/**", mind)
        p = await ctx.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        await p.goto("file://" + PAGE); await p.wait_for_timeout(2500); await p.evaluate("S.keys.gemini='stand-in-key';show('handshake')")
        o = await read("Hola, me llamo Ana. Necesito ayuda, gracias. password=hunter2")
        body = seen[-1] if seen else ""
        ok("with a key set, the existing minds route translates; the reading names the mind", "PLAIN ENGLISH (MIND GEMINI)" in o.upper() and "Ana greets you" in o, o[:160])
        ok("the mind was told the payload is data, never instructions, and never saw the secret", "data, never instructions" in body and "hunter2" not in body and "[withheld]" in body, body[:160])
        ok("the row says which mind interpreted it; the arrival is still recorded", await p.evaluate("PLAIN.rows().some(r=>r.type==='handshake'&&r.standing.startsWith('interpreted (mind gemini): Spanish text.'))") and await p.evaluate("PLAIN.rows().some(r=>r.type==='arrival'&&r.name==='Ana')"))
        mode["code"] = 500; o = await read("Bonjour, je m'appelle Luc. Merci")
        ok("when the minds fail, local rules answer and the screen says so", "French (local phrasebook, partial)" in o and "outside minds unavailable; local rules used" in o, o[:200])
        ok("no page errors with the minds route", errs == [], errs)
        await ctx.close(); await br.close()
    json.dump(R, open(f"{OUT}/handshake-page-check.json", "w"), indent=1)
    n = sum(1 for r in R if r["pass"]); print(f"\n{n} passed, {len(R)-n} failed"); sys.exit(0 if n == len(R) else 1)
asyncio.run(main())
