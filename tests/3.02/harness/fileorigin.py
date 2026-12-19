# Reproduces the app's situation (page and her_rig.jpg both under file://, which Chromium treats as separate opaque origins)
import asyncio,sys,json
from cdp import Browser
async def run(url):
    b=Browser();await b.start(412,804);await b.send("Page.navigate",url=url);await asyncio.sleep(5)
    r=await b.ev("({rigOK:RIG.ok,mode:RIG.mode,detail:RIG.detail||null,presence:document.getElementById('vPresence').textContent,failBubbles:[...document.querySelectorAll('.msg')].filter(m=>/stage failed/i.test(m.textContent)).map(m=>m.innerText.slice(0,200))})")
    await b.close();return r
async def main():
    for u in sys.argv[1:]: print(u,"\n ",json.dumps(await run(u)))
asyncio.run(main())
