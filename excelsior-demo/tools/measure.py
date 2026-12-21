# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-20. Status: sandbox harness (headless Chromium, software WebGL: numbers are harness-only, not phone numbers).
# Run: python3 tools/measure.py <base-url> <out-dir> [--shots]   e.g. python3 tools/measure.py http://127.0.0.1:8765/ shots --shots
# Works with: Excelsior Terrain-Clay Engine v0.1. Questions or changes: bring them back to Hark. Always in beta. Show the work.
import asyncio, json, sys, os, time
from playwright.async_api import async_playwright
BASE, OUT = sys.argv[1], sys.argv[2]; SHOTS = "--shots" in sys.argv; os.makedirs(OUT, exist_ok=True)
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        ctx = await br.new_context(viewport={"width": 412, "height": 804}, device_scale_factor=2, is_mobile=True, has_touch=True)
        p = await ctx.new_page(); errs = []; sizes = {}
        p.on("pageerror", lambda e: errs.append(str(e))); p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
        async def onresp(r):
            try: b = await r.body(); sizes[r.url] = len(b)
            except Exception: pass
        p.on("response", lambda r: asyncio.ensure_future(onresp(r)))
        t0 = time.time(); await p.goto(BASE, wait_until="load")
        await p.wait_for_function("window.__exc&&window.__exc.ready", timeout=60000); t_ready = time.time() - t0
        await p.wait_for_timeout(6000)
        fps1 = await p.evaluate("window.__exc.fps")
        # measure 5 s of frames
        fps = await p.evaluate("""new Promise(r=>{let n=0;const t0=performance.now();function f(){n++;if(performance.now()-t0<5000)requestAnimationFrame(f);else r(n*1000/(performance.now()-t0))}requestAnimationFrame(f)})""")
        perf = await p.evaluate("document.getElementById('perf').textContent")
        res = {"ready_s": round(t_ready, 2), "fps_5s_headless": round(fps, 1), "fps_meter": round(fps1 or 0, 1), "perf": perf, "bytes_total": sum(sizes.values()), "files": {k.replace(BASE, ""): v for k, v in sizes.items()}, "errors": errs}
        if SHOTS:
            await p.evaluate("window.__exc.S.idle=false;window.__exc.S.wave=-1e9;window.__exc.S.lastUser=performance.now()")
            await p.wait_for_timeout(1500)
            await p.screenshot(path=f"{OUT}/excelsior-front-door-default-412x804.png")
            await p.evaluate("window.__exc.setExo(true)"); await p.wait_for_timeout(800)
            await p.screenshot(path=f"{OUT}/excelsior-front-door-exoshear-overlay-412x804.png")
            await p.evaluate("window.__exc.setExo(false)")
            # quick behaviour checks
            chk = {}
            chk["voice smile"] = await p.evaluate("window.__exc.command('smile')")
            chk["voice show skeleton"] = await p.evaluate("window.__exc.command('show skeleton')")
            chk["voice hide skeleton"] = await p.evaluate("window.__exc.command('hide skeleton')")
            chk["voice stop motion"] = await p.evaluate("window.__exc.command('stop motion')")
            chk["voice raise"] = await p.evaluate("window.__exc.command('raise')")
            chk["raised plates"] = await p.evaluate("window.__exc.units.filter(u=>u.h>0.05).length")
            chk["voice reset"] = await p.evaluate("window.__exc.command('reset')")
            chk["after reset"] = await p.evaluate("window.__exc.units.filter(u=>u.h!==0).length")
            # touch slide up on her chest raises plates
            await p.evaluate("window.__exc.setMode('smooth')"); await p.wait_for_timeout(300)
            await p.mouse.move(206, 330); await p.mouse.down(); 
            for k in range(12): await p.mouse.move(206, 330 - k * 6)
            await p.mouse.up(); chk["slide up raised units"] = await p.evaluate("window.__exc.units.filter(u=>u.h>0.01).length")
            chk["front visible buttons"] = await p.evaluate("[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&getComputedStyle(b).visibility!=='hidden').map(b=>b.id||b.textContent.trim())")
            res["checks"] = chk
        json.dump(res, open(f"{OUT}/measure.json", "w"), indent=1); print(json.dumps({k: v for k, v in res.items() if k != "files"}, indent=1))
        await br.close()
asyncio.run(main())
