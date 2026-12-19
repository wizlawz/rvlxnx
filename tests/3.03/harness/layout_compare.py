# Built by Hark, for Lighthouse (Wizlawz). RVLXNX 3.03: her screen at 412x804, 3.02 vs 3.03, file:// origin (as the app loads it). Always in beta.
import asyncio,sys,json
from playwright.async_api import async_playwright
from PIL import Image, ImageChops
pages={"3.02":sys.argv[1],"3.03":sys.argv[2]};out=sys.argv[3];res={}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for k,f in pages.items():
      pg=await b.new_page(viewport={"width":412,"height":804});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
      await pg.goto("file://"+f);await pg.wait_for_timeout(3000)
      boxes=await pg.evaluate("""['banner','stage','caption','orb','q','thread'].map(id=>{const e=document.getElementById(id);if(!e)return [id,null];const r=e.getBoundingClientRect();return [id,[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]]})""")
      rig=await pg.evaluate("RIG.mode");bub=await pg.evaluate("document.querySelectorAll('#log .msg').length")
      await pg.evaluate("RIG.ok=false")  # freeze the animated face so the two shots compare layout, not blinks
      await pg.screenshot(path=f"{out}/her-screen-{k}.png")
      res[k]=dict(boxes=boxes,rig=rig,bubbles=bub,errors=errs)
    await b.close()
  a=Image.open(f"{out}/her-screen-3.02.png").convert("RGB");c=Image.open(f"{out}/her-screen-3.03.png").convert("RGB")
  banner=res["3.03"]["boxes"][0][1];d=ImageChops.difference(a,c);bb=d.getbbox()
  res["pixel_diff_bbox"]=bb;res["same_boxes"]=[x for x in res["3.02"]["boxes"]]==[x for x in res["3.03"]["boxes"]]
  print(json.dumps(res,indent=1));json.dump(res,open(f"{out}/layout-compare.json","w"),indent=1)
asyncio.run(main())
