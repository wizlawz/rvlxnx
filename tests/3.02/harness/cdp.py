# Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX 3.02 test harness (beta). Built 2026-12-18.
# Minimal Chrome DevTools Protocol driver (headless Chromium), no secrets.
import asyncio, json, subprocess, time, base64, os, tempfile, urllib.request, websockets
class Browser:
    def __init__(s, port=9333): s.port=port; s.id=0; s.pending={}; s.events=[]; s.handlers=[]
    async def start(s, w=412, h=915, mobile=True, dpr=2.625):
        s.dir=tempfile.mkdtemp()
        s.proc=subprocess.Popen(["chromium","--headless=new","--no-sandbox","--disable-gpu-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
            "--no-proxy-server","--autoplay-policy=no-user-gesture-required","--use-fake-ui-for-media-stream","--use-fake-device-for-media-stream",
            f"--remote-debugging-port={s.port}",f"--user-data-dir={s.dir}","--window-size=%d,%d"%(w,h),"about:blank"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        pg=None
        for _ in range(300):
            try:
                t=json.load(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(f"http://127.0.0.1:{s.port}/json"));pg=[x for x in t if x["type"]=="page"]
                if pg: break
            except Exception: pass
            await asyncio.sleep(0.1)
        s.ws=await websockets.connect(pg[0]["webSocketDebuggerUrl"],max_size=2**28,proxy=None)
        s.reader=asyncio.create_task(s._read())
        for d in ["Page","Runtime","Log","Network"]: await s.send(d+".enable")
        await s.send("Emulation.setDeviceMetricsOverride",width=w,height=h,deviceScaleFactor=dpr,mobile=mobile)
        await s.send("Emulation.setTouchEmulationEnabled",enabled=True)
    async def _read(s):
        async for m in s.ws:
            j=json.loads(m)
            if "id" in j and j["id"] in s.pending: s.pending.pop(j["id"]).set_result(j)
            else:
                s.events.append((time.time(),j))
    async def send(s, method, **params):
        s.id+=1; f=asyncio.get_event_loop().create_future(); s.pending[s.id]=f
        await s.ws.send(json.dumps({"id":s.id,"method":method,"params":params}))
        r=await asyncio.wait_for(f,60)
        if "error" in r: raise RuntimeError(method+": "+json.dumps(r["error"]))
        return r.get("result",{})
    async def ev(s, expr, await_promise=True):
        r=await s.send("Runtime.evaluate",expression=expr,returnByValue=True,awaitPromise=await_promise)
        if r.get("exceptionDetails"): raise RuntimeError(json.dumps(r["exceptionDetails"])[:500])
        return r["result"].get("value")
    async def shot(s, path=None):
        r=await s.send("Page.captureScreenshot",format="png")
        b=base64.b64decode(r["data"])
        if path: open(path,"wb").write(b)
        return b
    async def close(s):
        try: await s.ws.close()
        except Exception: pass
        s.proc.kill(); s.proc.wait()
    def errors(s):
        out=[]
        for t,e in s.events:
            m=e.get("method")
            if m=="Runtime.exceptionThrown": out.append("EXC "+json.dumps(e["params"]["exceptionDetails"])[:300])
            if m=="Log.entryAdded" and e["params"]["entry"]["level"]=="error": out.append("LOG "+e["params"]["entry"].get("text","")[:200]+" "+e["params"]["entry"].get("url",""))
        return out
    def navs(s): return [e["params"]["frame"]["url"] for t,e in s.events if e.get("method")=="Page.frameNavigated" and not e["params"]["frame"].get("parentId")]
    def responses(s): return [(e["params"]["response"]["status"],e["params"]["response"]["url"]) for t,e in s.events if e.get("method")=="Network.responseReceived"]
