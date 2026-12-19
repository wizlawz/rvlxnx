import asyncio,sys,json
from cdp import Browser
UAS={"android_webview_inapp":"Mozilla/5.0 (Linux; Android 14; SM-S918U Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36",
     "android_facebook_inapp":"Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 [FBAN/EMA;FBLC/en_US;FBAV/400.0]",
     "android_chrome":"Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
     "desktop_chrome":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"}
async def main():
    out={}
    for name,ua in UAS.items():
        b=Browser();await b.start(412,804);await b.send("Emulation.setUserAgentOverride",userAgent=ua)
        await b.send("Page.navigate",url=sys.argv[1]);await asyncio.sleep(2)
        r=await b.ev("""(()=>{const vis=id=>{const e=document.getElementById(id);return !!e&&!e.hidden&&e.offsetParent!==null};
          const firstBtn=[...document.querySelectorAll('a.btn')].find(a=>a.offsetParent!==null);
          return {flags:window.__getPage,plainShown:vis('plain'),inappShown:vis('inapp'),notAndroidShown:vis('notandroid'),primaryText:firstBtn&&firstBtn.textContent,primaryHref:firstBtn&&firstBtn.getAttribute('href')}})()""")
        await b.shot(f"get-{name}.png");out[name]=r;await b.close()
    print(json.dumps(out,indent=1))
asyncio.run(main())
