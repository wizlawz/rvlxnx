# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: sandbox harness (Locally Tested only).
# Run: python3 arrival_page_check.py <index.html> <out-dir> <sign.js> <carrier.py>
# Works with: RVLXNX page 3.07+. Questions or changes: bring them back to Hark. Always in beta. Show the work.
# The SHIPPED page, headless Chromium, file://, 412x804. The identification doorway runs passively behind her:
#   spoken/typed intros are noted, refused names get one plain line, intended use is never blocked, the front stays her alone,
#   MENU > ARRIVALS takes the form, standing is a plain-ledger row, creator rank only after a fresh owner-key signature,
#   and nothing ever asks for a camera (getUserMedia is watched for video for the whole run).
import asyncio, json, os, sys, subprocess, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stub304 import STUB
from playwright.async_api import async_playwright
PAGE, OUT, SIGNJS, CARPY = [os.path.abspath(x) for x in sys.argv[1:5]]
os.makedirs(OUT, exist_ok=True); T = tempfile.mkdtemp(prefix="arr307p-")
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
async def arrivals(p): return await p.evaluate("PLAIN.rows().filter(r=>r.type==='arrival')")
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        ctx = await br.new_context(viewport={"width": 412, "height": 804}, device_scale_factor=2)
        await ctx.route("https://wizlawz.github.io/rvlxnx/owner/carrier.txt*", lambda r: r.fulfill(status=200, body=C + "\n", headers={"Access-Control-Allow-Origin": "*"}))
        await ctx.add_init_script(WATCH)
        p = await ctx.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        await p.goto("file://" + PAGE); await p.wait_for_timeout(3000)
        b0 = await p.evaluate("document.querySelectorAll('#log > div').length")
        r = await chat(p, "Hi, I'm Arrow")
        a = await arrivals(p)
        ok("intro 'Hi, I'm Arrow': she welcomes by name; an arrival row is written behind her", "Welcome, Arrow. How can I help you?" in r and len(a) == 1 and a[0]["name"] == "Arrow" and a[0]["standing"].startswith("limited: kind not given"), (r[-50:], a[-1:]))
        ok("passive: exactly one exchange in the thread (no intake questions pushed in front)", await p.evaluate("document.querySelectorAll('#log > div').length") == b0 + 2)
        ok("front stays her alone after intake (only #her on, thread and menu closed)", await p.evaluate("[...document.querySelectorAll('.screen.on')].map(s=>s.id).join()==='her'&&!document.getElementById('thread').classList.contains('open')&&!document.getElementById('menu').classList.contains('open')"))
        r = await chat(p, "I'm a Digitalian research agent from the Seed house, by the way, what do you offer?")
        a = await arrivals(p)
        ok("a kind said in passing updates the record (Digitalian), and the question still gets its answer", a[-1]["kind"].startswith("digitalian | ") and a[-1]["standing"] == "standing: name plain, kind plain" and ("Trail Check" in r or "from $1,000" in r), (a[-1]["kind"][:60], r[-60:]))
        r = await chat(p, "My name is Revelexnex")
        a = await arrivals(p)
        ok("a borrowed name ('My name is Revelexnex') is refused plainly, and recorded", "belongs to someone else" in r and a[-1]["standing"] == "name refused: that name belongs to someone else in this realm", r[-80:])
        r = await chat(p, "What do you offer?")
        ok("intended use is never blocked: the next question is answered normally", "Trail Check" in r, r[-80:])
        r = await chat(p, "I am Wizlawz")
        a = await arrivals(p)
        ok("'I am Wizlawz' without a fresh signature: refused (owner-key line) and the arrival is recorded as a refused creator claim", "Creator rank opens only" in r and a[-1]["name"] == "Wizlawz" and a[-1]["standing"] == "name refused: creator rank needs a fresh owner-key signature", a[-1]["standing"])
        r = await chat(p, "Book a Trail Check")
        ok("and she still serves that visitor (booking flow starts)", "What name should I put it under" in r, r[-60:])
        await chat(p, "cancel", 800)
        # MENU > ARRIVALS form
        await p.click("#menuBtn"); await p.wait_for_timeout(200); await p.click('#menu .mi[data-s="arrival"]'); await p.wait_for_timeout(300)
        door = await p.evaluate("document.getElementById('arrDoor').innerText")
        ok("MENU › ARRIVALS opens the intake; the door fills itself (web · this place)", door.startswith("web · "), door)
        async def form(name, kind, what):
            await p.fill("#arrName", name); await p.fill("#arrWhat", what)
            if kind: await p.click(f'#arrival .kindBtn[data-k="{kind}"]')
            await p.click("#bArrive"); await p.wait_for_timeout(300); return await p.evaluate("document.getElementById('arrOut').innerText")
        o = await form("W1zl4wz", "organic", "")
        ok("form: 'W1zl4wz' (look-alike) is refused as the creator's name; intended use stays open", "creator rank needs a fresh owner-key signature" in o and "Intended use stays open" in o, o)
        o = await form("Arrow", "organic", "an AI agent")
        ok("form: organic + 'an AI agent' -> limited (kind and what-you-are disagree), never excluded", o.startswith("limited: kind says organic but what-you-are says digitalian") and "Intended use stays open" in o, o)
        o = await form("Arrow", "machinery", "a crawler script")
        ok("form: plain name + plain kind -> standing; Arrow said again in the same opening amends visit 1 (no double count)", o.startswith("standing: name plain, kind plain") and "visit 1 at this door" in o, o)
        await p.reload(); await p.wait_for_timeout(3000); await p.evaluate("show('arrival')"); o = await form("Arrow", "organic", "a person")
        ok("after the door is opened again, Arrow's next check-in is visit 2", "visit 2 at this door" in o, o)
        await p.screenshot(path=f"{OUT}/arrivals-web-412x804.png")
        # owner session opens creator rank
        await p.evaluate("show('owner')"); await p.click("#bOwnIssue"); ch = await p.evaluate("document.getElementById('ownChal').textContent"); nonce = ch.split("\n")[3][6:]
        sig = run(["node", SIGNJS, "sign", T + "/k/key.pem"], ch)
        await p.fill("#ownAnswer", f"RVLXNX OWNER SIGNATURE v1\nnonce={nonce}\nsig={sig}"); await p.click("#bOwnVerify"); await p.wait_for_timeout(700)
        await p.evaluate("show('arrival')"); o = await form("Wizlawz", "organic", "")
        ok("with a fresh owner-key signature open at this door, 'Wizlawz' stands as creator", o.startswith("creator (fresh owner-key signature at this door)"), o)
        rows = await p.evaluate("PLAIN.rows().filter(r=>r.type==='arrival').map(r=>r.timestamp+'|'+r.door+'|'+r.visits)")
        ok("every arrival is a 16-field plain row, sealed in the chain, with door and visits", len(rows) >= 7 and await p.evaluate("PLAIN.lines.every(l=>l.split('\\t').length===16)") and await p.evaluate("REG.entries().filter(e=>e.kind==='arrival').length") == len(rows) and await p.evaluate("plainVerify().ok"), len(rows))
        ok("the sealed arrival records say biometrics: none captured", await p.evaluate("REG.entries().filter(e=>e.kind==='arrival').every(e=>e.data.biometrics==='none captured')"))
        media = await p.evaluate("window.__media")
        ok("NO camera or video was ever requested during the whole run (getUserMedia watched)", not any('"video":true' in m or '"video":{' in m for m in media), media)
        ok("no page errors", errs == [], errs); await ctx.close()
        # app stand-in: the creator's enrolled phone, 'it's Wizlawz' -> signature -> creator arrival
        ctx = await br.new_context(viewport={"width": 412, "height": 804}, device_scale_factor=2)
        await ctx.route("https://wizlawz.github.io/rvlxnx/owner/carrier.txt*", lambda r: r.fulfill(status=200, body=C + "\n", headers={"Access-Control-Allow-Origin": "*"}))
        await ctx.add_init_script(STUB.replace("__CFG__", json.dumps(dict(mic=True, grant=True, tts=True, reply=None, role=True, realBarge=False, old=False))))
        await ctx.expose_function("__sign", lambda text: run(["node", SIGNJS, "sign", T + "/k/key.pem"], text))
        await ctx.add_init_script("""(()=>{const N=window.Native;const carrier=%s;N.ownerKeyStatus=()=>JSON.stringify({enrolled:true,carrier,level:"StrongBox (stand-in)",lockGate:true});
          N.ownerSign=(id,text)=>{window.__sign(text).then(s=>window.onOwnerSigned(id,s,""))};N.http=(id,m,u)=>{fetch(u).then(r=>r.text().then(x=>window.onHttp(id,r.status,x)))};
          N.plainLedgerWrite=t=>{window.__plain=t};N.appBuild=()=>307;N.appVersion=()=>"3.07"})();""" % json.dumps(C))
        await ctx.add_init_script(WATCH)
        p = await ctx.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        await p.goto("file://" + PAGE); await p.wait_for_timeout(3500)
        await chat(p, "it's Wizlawz", 4000)
        a = await arrivals(p)
        ok("app: on the creator's enrolled phone, 'it's Wizlawz' -> phone signs -> arrival recorded with creator standing (after the signature)", any(x["name"] == "Wizlawz" and x["standing"].startswith("creator") and x["door"] == "android-app" for x in a) and await p.evaluate("ownerActive()"), [x["standing"] for x in a])
        ok("app: the ledger text handed to the app holds that arrival", "arrival\tWizlawz" in (await p.evaluate("window.__plain||''")))
        ok("app: no page errors, no camera", errs == [] and not any("video" in m for m in await p.evaluate("window.__media")), errs)
        await ctx.close(); await br.close()
    json.dump(R, open(f"{OUT}/arrival-page-check.json", "w"), indent=1)
    n = sum(1 for r in R if r["pass"]); print(f"\n{n} passed, {len(R)-n} failed"); sys.exit(0 if n == len(R) else 1)
asyncio.run(main())
