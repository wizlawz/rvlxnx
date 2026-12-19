# Records a page at phone size with the DevTools screencast (every compositor frame Chrome produces) for N seconds,
# plus timed screenshots; reports banner-region and whole-page changes, reloads, mutations after load, z-order at the banner.
import asyncio, sys, io, json, time, base64, os
from PIL import Image, ImageChops, ImageStat
from cdp import Browser
URL=sys.argv[1]; OUT=sys.argv[2]; SECS=float(sys.argv[3]) if len(sys.argv)>3 else 15
async def main():
    os.makedirs(OUT,exist_ok=True)
    b=Browser(); await b.start()
    await b.send("Page.addScriptToEvaluateOnNewDocument",source="""window.__loads=1;window.__mut={n:0,banner:0,bannerStyle:0,bodyChildren:0,armed:false};
      new MutationObserver(m=>{if(!window.__mut.armed)return;for(const r of m){window.__mut.n++;const t=r.target;if(t.closest&&t.closest('#banner')){window.__mut.banner++}if(t===document.body&&r.type==='childList')window.__mut.bodyChildren++}}).observe(document,{subtree:true,childList:true,attributes:true,characterData:true});
      addEventListener('load',()=>setTimeout(()=>window.__mut.armed=true,1500));""")
    await b.send("Page.navigate",url=URL); await asyncio.sleep(3)
    frames=[]
    async def loop():
        while True:
            await asyncio.sleep(0.01)
            evs=[e for t,e in b.events if e.get("method")=="Page.screencastFrame" and not e.get("_seen")]
            for e in evs:
                e["_seen"]=1;p=e["params"];frames.append((p["metadata"]["timestamp"],base64.b64decode(p["data"])))
                await b.send("Page.screencastFrameAck",sessionId=p["sessionId"])
    task=asyncio.create_task(loop())
    await b.send("Page.startScreencast",format="png",everyNthFrame=1)
    if len(sys.argv)>4 and sys.argv[4]=="interact":
        await asyncio.sleep(4); await b.ev("document.getElementById('q').focus()"); await b.send("Input.insertText",text="What do you offer?"); await b.ev("document.getElementById('sendBtn').click()")
        await asyncio.sleep(4); await b.ev("document.getElementById('threadBtn').click()"); await asyncio.sleep(2); await b.ev("document.getElementById('threadClose').click()")
        await asyncio.sleep(max(0,SECS-10))
    else:
        await asyncio.sleep(SECS)
    await b.send("Page.stopScreencast"); task.cancel()
    mut=json.loads(await b.ev("JSON.stringify(window.__mut)"))
    info=await b.ev("""(()=>{const e=document.getElementById('banner');const r=e.getBoundingClientRect();const cs=getComputedStyle(e);
      const pts=[[5,5],[206,15],[400,25]].map(([x,y])=>{const el=document.elementFromPoint(x,y);return el?(el.id||el.tagName):null});
      return {rect:{x:r.x,y:r.y,w:r.width,h:r.height},pos:cs.position,z:cs.zIndex,opacity:cs.opacity,bg:cs.backgroundImage.slice(0,60)+'…',backdrop:cs.backdropFilter,anim:cs.animationName,trans:cs.transitionProperty,topmost_at_banner:pts,
        failBubbles:[...document.querySelectorAll('.msg')].filter(m=>/stage failed|speech-to-text|receipt/i.test(m.textContent)).length,
        visibleText:document.body.innerText.slice(0,400)}})()""")
    imgs=[Image.open(io.BytesIO(p)).convert("RGB") for _,p in frames]
    if not imgs: print("no frames");return
    W,H=imgs[0].size; sc=W/412.0; bh=int((info["rect"]["h"]+info["rect"]["y"])*sc)
    bd=[];pd=[];bl=[];gaps=[]
    for i in range(len(imgs)):
        bl.append(round(ImageStat.Stat(imgs[i].crop((0,0,W,bh)).convert("L")).mean[0],2))
        if i:
            db=ImageChops.difference(imgs[i-1].crop((0,0,W,bh)),imgs[i].crop((0,0,W,bh)));bd.append(max(ImageStat.Stat(db).extrema[k][1] for k in range(3)))
            pd.append(round(sum(ImageStat.Stat(ImageChops.difference(imgs[i-1],imgs[i])).mean)/3,2));gaps.append(frames[i][0]-frames[i-1][0])
    for i,x in enumerate(pd):
        if x>20: imgs[i].save(f"{OUT}/big{i:04d}a.png"); imgs[i+1].save(f"{OUT}/big{i:04d}b.png")
    res_big=[(i,round(frames[i+1][0]-frames[0][0],2),x) for i,x in enumerate(pd) if x>20]
    imgs[0].save(OUT+"/first.png"); imgs[-1].save(OUT+"/last.png")
    for i in range(0,len(imgs),max(1,len(imgs)//12)): imgs[i].save(f"{OUT}/f{i:04d}.png")
    res={"url":URL,"frames":len(imgs),"span_s":round(frames[-1][0]-frames[0][0],2),"median_gap_ms":round(sorted(gaps)[len(gaps)//2]*1000) if gaps else None,"max_gap_ms":round(max(gaps)*1000) if gaps else None,
      "frame_px":[W,H],"banner":info,"banner_rows_px":bh,"banner_max_pixel_delta_between_frames":max(bd) if bd else 0,"banner_frames_with_any_change(>8)":sum(1 for x in bd if x>8),
      "banner_luma_min_max":[min(bl),max(bl)],"page_mean_delta_max":max(pd) if pd else 0,"page_frames_mean_delta>20 (flash-size)":sum(1 for x in pd if x>20),
      "page_frames_mean_delta>5":sum(1 for x in pd if x>5),"big_changes(idx,t,delta)":res_big,"navigations":b.navs(),"loads_seen":await b.ev("window.__loads"),"mutations_after_load":mut,"errors":b.errors()[:20],"bad_responses":[r for r in b.responses() if r[0]>=400]}
    json.dump(res,open(OUT+"/report.json","w"),indent=1); print(json.dumps(res,indent=1)); await b.close()
asyncio.run(main())
