# Built by Hark, for Lighthouse (Wizlawz). RVLXNX 3.02 headless interaction run (phone size 412x804).
import asyncio,sys,json,os
from cdp import Browser
URL=sys.argv[1]; OUT=sys.argv[2]; os.makedirs(OUT,exist_ok=True)
R={}
async def main():
    b=Browser();await b.start(412,804);await b.send("Page.navigate",url=URL);await asyncio.sleep(4)
    ev=b.ev
    async def tap(sel):
        box=await ev(f"(()=>{{const r=document.querySelector('{sel}').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}})()")
        for t in ["mousePressed","mouseReleased"]:
            await b.send("Input.dispatchMouseEvent",type=t,x=box[0],y=box[1],button="left",clickCount=1)
    async def typ(text):
        await ev("document.getElementById('q').focus()")
        await b.send("Input.insertText",text=text)
        await tap("#sendBtn")
    bubbles="[...document.querySelectorAll('#log .msg')].map(m=>m.innerText)"
    R["intro_caption"]=await ev("document.getElementById('caption').innerText")
    await typ("hello"); await asyncio.sleep(2.5)
    R["after_hello_caption"]=await ev("document.getElementById('caption').innerText")
    await tap(".chip"); await asyncio.sleep(2.5)
    R["after_chip_caption"]=await ev("document.getElementById('caption').innerText")
    await typ("```js\nconsole.log('never run');\ndocument.body.innerHTML='PWNED';\n```"); await asyncio.sleep(2.5)
    R["pwned"]=await ev("document.body.innerHTML==='PWNED'")
    # image attach through the real file input
    doc=await b.send("DOM.getDocument");n=await b.send("DOM.querySelector",nodeId=doc["root"]["nodeId"],selector="#attachFile")
    await b.send("DOM.setFileInputFiles",files=[os.path.abspath("test-image.png")],nodeId=n["nodeId"]); await asyncio.sleep(3)
    R["after_image_caption"]=await ev("document.getElementById('caption').innerText")
    # failures never become bubbles
    await ev("stageFail('drill','synthetic failure for the 3.02 test')")
    await tap("#orb"); await asyncio.sleep(3)
    R["after_orb_caption"]=await ev("document.getElementById('caption').innerText")
    R["state_after_orb"]=await ev("state")
    await asyncio.sleep(1)
    R["thread_badge"]=await ev("document.getElementById('threadBadge').textContent")
    await tap("#threadBtn"); await asyncio.sleep(0.6); await b.shot(OUT+"/thread.png")
    R["thread_open"]=await ev("document.getElementById('thread').classList.contains('open')")
    R["bubbles"]=await ev(bubbles)
    R["bubble_count"]=len(R["bubbles"])
    R["fail_or_tech_in_thread"]=[x for x in R["bubbles"] if any(k in x.lower() for k in ["stage failed","receipt","speech-to-text","key in settings","sha256","ledger #","failed stage","error"])]
    R["stamps"]=await ev("[...document.querySelectorAll('#log .stamp')].map(s=>s.textContent)")
    R["code_blocks"]=await ev("[...document.querySelectorAll('#log .code pre')].map(p=>p.textContent)")
    R["images_in_thread"]=await ev("document.querySelectorAll('#log img.media').length")
    await tap("#threadClose"); await asyncio.sleep(0.3)
    await ev("show('vitals')"); await asyncio.sleep(0.5); await b.shot(OUT+"/vitals.png")
    R["receipts_logged"]=await ev("RECEIPTS.length"); R["receipt_sample"]=await ev("RECEIPTS.slice(0,3)")
    R["faults"]=await ev("FAULTS.map(f=>f.stage+': '+f.why)")
    R["faults_sealed"]=await ev("REG.entries().filter(e=>e.kind==='stage_fail').length")
    R["chain_ok"]=await ev("REG.verify().pass&&AETH.verify().pass")
    await ev("show('settings')"); await asyncio.sleep(0.4); await b.shot(OUT+"/settings.png")
    await ev("show('registry')"); await asyncio.sleep(0.4); await b.shot(OUT+"/registry.png")
    await ev("show('her')"); await asyncio.sleep(0.5); await b.shot(OUT+"/her.png")
    R["page_errors"]=b.errors()
    json.dump(R,open(OUT+"/report.json","w"),indent=1);print(json.dumps(R,indent=1)[:6000]);await b.close()
asyncio.run(main())
