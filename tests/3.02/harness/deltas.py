import asyncio,sys,io,base64,json
from PIL import Image,ImageChops,ImageStat
from cdp import Browser
async def main():
    b=Browser();await b.start();await b.send("Page.navigate",url=sys.argv[1]);await asyncio.sleep(3)
    fr=[]
    async def loop():
        while True:
            await asyncio.sleep(0.01)
            for e in [e for t,e in b.events if e.get("method")=="Page.screencastFrame" and not e.get("_s")]:
                e["_s"]=1;p=e["params"];fr.append((p["metadata"]["timestamp"],Image.open(io.BytesIO(base64.b64decode(p["data"]))).convert("RGB")));await b.send("Page.screencastFrameAck",sessionId=p["sessionId"])
    t=asyncio.create_task(loop());await b.send("Page.startScreencast",format="jpeg",quality=70);await asyncio.sleep(float(sys.argv[2]));t.cancel()
    t0=fr[0][0];out=[]
    for i in range(1,len(fr)):
        d=ImageChops.difference(fr[i-1][1].crop((0,60,412,500)),fr[i][1].crop((0,60,412,500)));out.append((round(fr[i][0]-t0,2),round(sum(ImageStat.Stat(d).mean)/3,2)))
    big=sorted(out,key=lambda x:-x[1])[:8];print("top deltas (t, mean):",big);print("median",sorted(x[1] for x in out)[len(out)//2])
    await b.close()
asyncio.run(main())
