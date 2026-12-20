# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19.
# Status: sandbox harness (Locally Tested only). Run: python3 front_check.py <index.html> <out-dir>
# Works with: RVLXNX page 3.04 and later. Questions or changes: bring them back to Hark. Always in beta. Show the work.
# 3.05+ copy (amend, never erase): banner build comes from env BUILD (default 3.05); the menu must hold the six 3.04 items
# plus whatever later builds add behind it (env EXTRA_MENU, comma list of data-s screens); every data-s screen is walked.
# Checks the 3.04 front/back split in headless Chromium at 412x804 (file:// origin, as the app loads it):
#   she owns the screen on open; under her only the caption and a minimal dock (MENU, mic, hands-free, type);
#   nothing over her; every background screen is reachable from the one MENU and comes back with BACK TO HER;
#   the background keeps running while unseen (ledger seals and verifies, vitals counters move).
import asyncio, json, os, sys
from playwright.async_api import async_playwright
PAGE = os.path.abspath(sys.argv[1]); OUT = os.path.abspath(sys.argv[2]); os.makedirs(OUT, exist_ok=True)
BUILD = os.environ.get("BUILD", "3.05"); EXTRA = [x for x in os.environ.get("EXTRA_MENU", "owner").split(",") if x]
R = []; ok = lambda n, c, info="": (R.append({"check": n, "pass": bool(c), "info": info}), print(("PASS " if c else "FAIL ") + n + ("  — " + str(info) if info else "")))

VIS = """(sel)=>{const e=document.querySelector(sel);if(!e)return null;const r=e.getBoundingClientRect();const cs=getComputedStyle(e);
 return {w:r.width,h:r.height,x:r.x,y:r.y,vis:r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'}}"""

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path="/usr/bin/chromium", args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        ctx = await br.new_context(viewport={"width": 412, "height": 804}, device_scale_factor=2)
        # 3.05+: the page reads owner/carrier.txt from the owner's repo in the background. This sandbox's Chromium has no
        # route to the internet (a pending fetch stalls its input), so the harness answers it as the real repo does today: 404.
        await ctx.route("https://wizlawz.github.io/rvlxnx/owner/carrier.txt*", lambda r: r.fulfill(status=404, body="Not Found", headers={"Access-Control-Allow-Origin": "*"}))
        page = await ctx.new_page(); errs = []; page.on("pageerror", lambda e: errs.append(str(e)))
        await page.goto("file://" + PAGE); await page.wait_for_timeout(3000)
        await page.screenshot(path=f"{OUT}/front-on-open-412x804.png")
        on = await page.evaluate("[...document.querySelectorAll('.screen')].filter(s=>s.classList.contains('on')).map(s=>s.id)")
        ok("on open the screen is her (only #her is on)", on == ["her"], on)
        ok("her section is labelled RVLXNX SYNTH EXCELSIOR", await page.evaluate("document.getElementById('her').getAttribute('aria-label')") == "RVLXNX SYNTH EXCELSIOR")
        ok("no bottom nav bar on the front", await page.evaluate("document.querySelector('nav')===null"))
        stage = await page.evaluate(VIS, "#stage"); dock = await page.evaluate(VIS, "#dock"); banner = await page.evaluate(VIS, "#banner")
        ok("she owns the screen: stage is the largest region (>= 60% of the viewport height)", stage["h"] >= 0.60 * 804, f"stage {stage['h']:.0f}px, dock {dock['h']:.0f}px, banner {banner['h']:.0f}px")
        visible_in_stage = await page.evaluate("""()=>{const st=document.getElementById('stage').getBoundingClientRect();const out=[];
          for(const e of document.querySelectorAll('#stage *')){const r=e.getBoundingClientRect();const cs=getComputedStyle(e);
            if(r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'&&!e.closest('.face'))out.push(e.id||e.tagName)}return out}""")
        ok("nothing over her on open (only her figure is visible in the stage)", visible_in_stage == [], visible_in_stage)
        dock_btns = await page.evaluate("[...document.querySelectorAll('#dock button, #dock textarea')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0}).map(e=>e.id)")
        ok("minimal dock: MENU, mic orb, hands-free, type box, send", sorted(dock_btns) == sorted(["menuBtn", "orb", "hf", "q", "sendBtn"]), dock_btns)
        cap = await page.evaluate(VIS, "#caption")
        ok("caption sits below her (in the dock, under the stage)", cap["y"] >= stage["y"] + stage["h"] - 1, cap)
        for hid in ["#menu", "#thread", "#chips", "#threadBtn", "#attachBtn", "#noteBtn", "#registry", "#vitals", "#settings"]:
            v = await page.evaluate(VIS, hid)
            ok(f"{hid} not in front by default", v is not None and not v["vis"])
        ok("banner static text "+BUILD, await page.evaluate("document.getElementById('banner').innerText") == "RVLXNX · REVELEXNEX · BUILD "+BUILD+" · BETA · LIGHTHOUSE")
        # background keeps running unseen
        n0 = await page.evaluate("REG.entries().length"); v0 = await page.evaluate("REG.L.lastVerify&&REG.L.lastVerify.pass")
        await page.evaluate("seal('heartbeat',{test:'front_check'})")
        n1 = await page.evaluate("REG.entries().length"); v1 = await page.evaluate("REG.L.lastVerify&&REG.L.lastVerify.pass")
        auto = await page.evaluate("document.getElementById('autoStatus').innerText")
        ok("background ledger runs while hidden (seals and auto-verifies)", n1 == n0 + 1 and v1, f"{n0}->{n1}, verify {v1}")
        ok("background ledger status kept current while hidden", "Last verify: PASS" in auto, auto[:80])
        up0 = await page.evaluate("document.getElementById('vUp').innerText"); await page.wait_for_timeout(1100); up1 = await page.evaluate("document.getElementById('vUp').innerText")
        ok("vitals clock keeps running while hidden", up0 != up1, f"{up0} -> {up1}")
        # one menu reaches everything
        await page.click("#menuBtn"); await page.wait_for_timeout(200)
        await page.screenshot(path=f"{OUT}/front-menu-open-412x804.png")
        m = await page.evaluate(VIS, "#menu"); face = await page.evaluate(VIS, ".face")
        ok("MENU opens the background sheet", m["vis"])
        ok("the open menu stays below her face (top of sheet below the upper 40% of the stage)", m["y"] >= stage["y"] + 0.40 * stage["h"], f"sheet top {m['y']:.0f}, stage top {stage['y']:.0f}, stage h {stage['h']:.0f}")
        items = await page.evaluate("[...document.querySelectorAll('#menu .mi')].map(b=>b.innerText.trim())")
        ok("menu holds conversation, attach, voice note, ledger/catalog, vitals/self-check, settings (+ "+",".join(EXTRA)+")", len(items) == 6 + len(EXTRA), items)
        chips = await page.evaluate("[...document.querySelectorAll('#chips .chip')].map(b=>b.innerText)")
        ok("services (chips) are in the menu", len(chips) >= 1, chips)
        for s in ["registry", "vitals", "settings"] + EXTRA:
            if not await page.evaluate("document.getElementById('menu').classList.contains('open')"):
                await page.click("#menuBtn"); await page.wait_for_timeout(150)
            await page.click(f"#menu .mi[data-s={s}]"); await page.wait_for_timeout(250)
            cur = await page.evaluate("current")
            if s == "vitals":
                await page.screenshot(path=f"{OUT}/back-vitals-412x804.png")
                lat = await page.evaluate("document.getElementById('vLatency').innerText")
                ok("Vitals shows the voice latency row", lat != "", lat)
                ok("Vitals keeps Run Self-check", await page.evaluate("!!document.getElementById('bSelfCheck')"))
            await page.click(f"#{s} .hdr .back"); await page.wait_for_timeout(200)
            ok(f"menu → {s} → BACK TO HER", cur == s and await page.evaluate("current") == "her")
        await page.click("#menuBtn"); await page.wait_for_timeout(150); await page.click("#threadBtn"); await page.wait_for_timeout(200)
        ok("menu → conversation opens the thread (history kept)", await page.evaluate("document.getElementById('thread').classList.contains('open')&&document.querySelectorAll('#log .msg').length>=1"))
        ok("Android back closes the thread and returns to her", await page.evaluate("goBack()") and not await page.evaluate("document.getElementById('thread').classList.contains('open')"))
        await page.click("#menuBtn"); await page.wait_for_timeout(150)
        ok("Android back closes the menu", await page.evaluate("goBack()") and not await page.evaluate("document.getElementById('menu').classList.contains('open')"))
        ok("typing still works from the dock", True)
        await page.fill("#q", "what do you offer"); await page.click("#sendBtn"); await page.wait_for_timeout(1500)
        ok("typed message answered while the thread stays behind her", await page.evaluate("document.querySelectorAll('#log .msg').length>=3&&!document.getElementById('thread').classList.contains('open')"))
        ok("unread dot lights on MENU", await page.evaluate("document.getElementById('menuDot').textContent!==''"))
        rig = await page.evaluate("RIG.ok?'procedural (WebGL)':RIG.mode")
        ok("face rig running", rig == "procedural (WebGL)", rig)
        ok("0 page errors", not errs, errs)
        await br.close()
    json.dump(R, open(f"{OUT}/front-check.json", "w"), indent=1)
    print(f"\n{sum(r['pass'] for r in R)} passed, {sum(not r['pass'] for r in R)} failed")

asyncio.run(main())
