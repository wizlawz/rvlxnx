# Built by Hark, for Lighthouse (Wizlawz). RVLXNX 3.03: headless run of the web self-check on the LIVE Pages site (412x804). Always in beta.
# Run through liveproxy.py (relay that fetches every byte first-hand from wizlawz.github.io): python3 live_selfcheck.py <out> http://127.0.0.1:8765
import asyncio,json,sys,time
from playwright.async_api import async_playwright
OUT=sys.argv[1];URL=(sys.argv[2] if len(sys.argv)>2 else "https://wizlawz.github.io/rvlxnx")+"/?t=%d"%int(time.time())
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=["--use-fake-ui-for-media-stream","--use-fake-device-for-media-stream"]);pg=await b.new_page(viewport={"width":412,"height":804});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)))
    await pg.goto(URL,wait_until="domcontentloaded",timeout=60000);await pg.wait_for_timeout(3500)
    info=await pg.evaluate("({build:RVLXNX_BUILD,BUILD,rig:RIG.mode,bubbles:document.querySelectorAll('#log .msg').length})")
    await pg.click("nav button[data-s=vitals]");t0=time.time();await pg.click("#bSelfCheck")
    await pg.wait_for_function("document.getElementById('scResult').innerText.length>0&&!window.SC.active",timeout=60000)
    rows=await pg.evaluate("['scEars','scVoice','scInterrupt','scAssistant'].map(id=>{const r=document.getElementById(id);return r.querySelector('.sck').innerText+': '+r.querySelector('.scs').innerText+' — '+r.querySelector('.scw').innerText})")
    res=dict(url=URL,page=info,wall_s=round(time.time()-t0,1),rows=rows,sealed=await pg.evaluate("document.getElementById('scResult').innerText"),
      copy_button=await pg.evaluate("!document.getElementById('bSCCopy').hidden"),report=await pg.evaluate("SC.last.report"),
      bubbles_after=await pg.evaluate("document.querySelectorAll('#log .msg').length"),verify=await pg.evaluate("(REG.verify(),REG.L.lastVerify.pass)"),errors=errs)
    await pg.screenshot(path=OUT+"/live-after-push-selfcheck-412x804.png")
    print(json.dumps(res,indent=1));json.dump(res,open(OUT+"/live-after-push-selfcheck.json","w"),indent=1);await b.close()
asyncio.run(main())
