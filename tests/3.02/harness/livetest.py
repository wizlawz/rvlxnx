# C) live line never answering: the app (stubbed Native bridge) must not sit on "connecting" forever.
import asyncio,sys,json,time
from cdp import Browser
STUB="""
window.__calls=[];window.Native=new Proxy({},{get:(t,k)=>{if(k==='liveCapable')return ()=>true;if(k==='micGranted')return ()=>true;return (...a)=>{window.__calls.push(String(k));return ''}}});
try{localStorage.setItem('ex.settings',JSON.stringify({keys:{gemini:'TEST-NOT-A-KEY'},live:true}))}catch(e){}
window.WebSocket=function(){this.readyState=0;this.send=()=>{};this.close=()=>{this.readyState=3;setTimeout(()=>this.onclose&&this.onclose({code:1000,reason:''}),0)};};
"""
async def main():
    b=Browser();await b.start(412,804)
    await b.send("Page.addScriptToEvaluateOnNewDocument",source=STUB)
    await b.send("Page.navigate",url=sys.argv[1]);await asyncio.sleep(4)
    await b.ev("document.getElementById('orb').click()")
    seq=[]
    for i in range(12):
        seq.append((i,await b.ev("({live:LV.on,ready:LV.ready,state,caption:document.getElementById('caption').innerText})")))
        await asyncio.sleep(1)
    calls=await b.ev("window.__calls.filter(c=>/live|listen/i.test(c))")
    faults=await b.ev("FAULTS.map(f=>f.stage+': '+f.why)")
    bubbles=await b.ev("[...document.querySelectorAll('#log .msg')].map(m=>m.innerText)")
    print(json.dumps({"timeline":seq,"native_calls":calls,"faults":faults,"bubbles":bubbles,"errors":b.errors()},indent=0));await b.close()
asyncio.run(main())
