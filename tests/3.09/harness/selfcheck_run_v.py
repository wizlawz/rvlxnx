# 3.05+ copy (amend, never erase): adds a route for owner/carrier.txt (404, as the repo is today) because this sandbox's Chromium cannot reach the internet and a pending fetch stalls its input. Nothing else changed.
# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: sandbox harness (Locally Tested only).
# Run: python3 selfcheck_run_304.py <index.html> <out-dir> [scenario ...]. Works with: RVLXNX page 3.04.
# Questions or changes: bring them back to Hark. Always in beta. Show the work.
# Copy of the 3.03 harness (amend, never erase). Changes for 3.04 only: Vitals is opened through the dock's MENU
# (the bottom bar moved there), Chromium is the system one, the stand-in reports app 3.04 and has speakQueue/ttsRestart,
# and the Voice-latency row is read too.
# --- 3.03 header follows ---
# Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.03 (beta). Built: 2026-12-19.
# Status: sandbox harness. Runs the Vitals self-check headless at phone size (412x804).
#   web           : the real web page path (browser voice + browser speech recognition, as headless Chromium has them)
#   native-*      : the SAME page with a scripted stand-in for the Android bridge (window.Native), to exercise the
#                   app-side verdict logic. The stand-in is NOT the phone: it proves the page's logic, not Android.
# Usage: python3 selfcheck_run.py <index.html> <out-dir> [scenario ...]
# Always in beta. Show the work.
import asyncio, json, os, sys, time, threading, http.server, socketserver, functools
from playwright.async_api import async_playwright

PAGE = os.path.abspath(sys.argv[1]); OUT = os.path.abspath(sys.argv[2]); os.makedirs(OUT, exist_ok=True)
SCEN = sys.argv[3:] or ["web", "native-good", "native-real-barge", "native-denied", "native-no-tts", "native-old-app"]

STUB = r"""
(()=>{const cfg=__CFG__;const L=[];window.__stubLog=L;const now=()=>Date.now();
 const js=(f)=>setTimeout(f,0);let mic=cfg.mic, speaking=false, bargeOn=false, cur=null, words=null;
 const st={opened:false,error:"",frames:0,framesWhileSpeaking:0,peakRms:0,echoRef:0,longestLoudRun:0,firedBy:"",firedAt:0,armedAt:0,stopMs:-1,stillSpeakingAfterStop:false};
 let probeLanded=0,probeSession=0,bargeTimer=null;
 const N={isNative:()=>true,micGranted:()=>mic,setMicGate(){},setVoice(){},voices:()=>JSON.stringify(cfg.tts?[{name:"en-us-x-sfg-local",locale:"en-US",quality:400,network:false}]:[]),
  setVoiceName:()=>true,consumeAssist:()=>false,payloadWrite:()=>"ok",lineageWrite(n){js(()=>window.onLineage(n,true,JSON.stringify({files:[n+".jsonl"]})))},
  copy(t){window.__copied=t},share(){},liveCapable:()=>true,appVersion:()=>cfg.old?"3.02":"3.04",appBuild:()=>cfg.old?301:304,checkForUpdate(){},
  speak(t){N.speakId(t,"x")},
  speakQueue(t,id){L.push(["speakQueue",t]);const go=()=>{if(speaking||cur){setTimeout(go,60);return}N.speakId(t,id)};go()},ttsRestart(){L.push(["ttsRestart"])},
  speakId(t,id){L.push(["speakId",t]);if(!cfg.tts){js(()=>{window.onStageFail("voice","no text-to-speech engine ready");window.onSpeakEnd(id)});return}
    clearInterval(words);cur=id;setTimeout(()=>{if(cur!==id)return;speaking=true;window.onSpeakStart(id);
      const ws=[...t.matchAll(/\S+/g)];let i=0;words=setInterval(()=>{if(cur!==id||!speaking){clearInterval(words);return}
        if(i<ws.length){const m=ws[i++];window.onWordRange(m.index,m.index+m[0].length)}else{clearInterval(words);speaking=false;cur=null;window.onSpeakEnd(id)}},230)},120)},
  stopSpeaking(){speaking=false;cur=null;clearInterval(words)},
  bargeArm(on){if(on&&!bargeOn&&mic){bargeOn=true;Object.assign(st,{opened:true,frames:0,framesWhileSpeaking:0,peakRms:0,echoRef:0,longestLoudRun:0,armedAt:now()});
      bargeTimer=setInterval(()=>{if(!bargeOn){clearInterval(bargeTimer);return}st.frames++;if(speaking){st.framesWhileSpeaking++;st.peakRms=Math.max(st.peakRms,900);st.echoRef=Math.max(st.echoRef,700)}
        if(cfg.realBarge&&speaking&&st.framesWhileSpeaking===9){bargeOn=false;N._fire("voice")}},100)}
    else if(!on){bargeOn=false}},
  _fire(by){st.firedBy=by;st.firedAt=now();const t0=now();bargeOn=false;speaking=false;cur=null;clearInterval(words);st.stopMs=now()-t0;st.stillSpeakingAfterStop=false;js(()=>window.onBargeIn(by))},
  selfCheckFireBarge(){N._fire("self-check")},resetBargeStats(){st.firedBy="";st.firedAt=0;st.stopMs=-1},
  bargeStats:()=>JSON.stringify(Object.assign({on:bargeOn,speakingNow:speaking},st)),
  listen(){L.push(["listen"]);if(!mic){js(()=>window.onListenError("permission"));return}
    setTimeout(()=>window.onListenState("ready"),300);setTimeout(()=>{window.onLevel(6.5)},600);
    if(cfg.reply)setTimeout(()=>{window.onPartial("yes I");window.onHeard(cfg.reply)},1500);else setTimeout(()=>window.onListenError("timeout"),5000)},
  cancelListening(){},stopListening(){},
  requestMic(){setTimeout(()=>{mic=cfg.grant;window.onSCMic(cfg.grant,false,cfg.grant)},400)},
  deviceInfo:()=>JSON.stringify({manufacturer:"StubCo",model:"Bridge Stand-in",device:"stub",android:"14",sdk:34,patch:"2026-12-01",appVersion:"3.04",versionCode:38,webview:"com.google.android.webview 143"}),
  earsState:()=>JSON.stringify({permission:mic,recognitionAvailable:true,recognizers:["com.google.android.googlequicksearchbox/com.google.android.voicesearch.serviceapi.GoogleRecognitionService"],using:"com.google.android.googlequicksearchbox/…GoogleRecognitionService",lastError:"",readySeen:true,peakLevelDb:6.5,levelReported:true}),
  voiceState:()=>JSON.stringify(cfg.tts?{initStatus:"ready",ready:true,language:"en-US",languageResult:"ok (0)",lastError:"",engine:"com.google.android.tts",engines:["com.google.android.tts"],voice:"en-us-x-sfg-local",voices:120,mediaVolume:9,mediaVolumeMax:15}
                                    :{initStatus:"ready",ready:false,language:"",languageResult:"missing voice data",lastError:"",engine:"com.google.android.tts",engines:["com.google.android.tts"],voices:0,mediaVolume:9,mediaVolumeMax:15}),
  assistantState:()=>JSON.stringify({sdk:34,roleApi:true,roleAvailable:true,roleHeld:cfg.role,candidateDeclared:true,activeService:cfg.role,serviceBound:cfg.role,serviceReadyAt:cfg.role?now()-60000:0,assistLaunchAt:0,assistLaunchHow:"",assistSessionAt:0,probeSessionAt:probeSession,probeLandedAt:probeLanded,probeLandedWhere:"running window",sessionLaunchHow:"startAssistantActivity"}),
  assistProbe(){if(!cfg.role)return "assistant service is not bound by Android right now";const t=now();setTimeout(()=>{probeSession=now()},150);setTimeout(()=>{probeLanded=now();window.onAssistProbe()},420);return "ok"}};
 if(cfg.old){for(const k of ["speakQueue","ttsRestart","appBuild","deviceInfo","earsState","voiceState","bargeStats","selfCheckFireBarge","resetBargeStats","assistantState","assistProbe","requestMic"])delete N[k]}
 window.Native=N})();
"""
CFG = {
  "native-good":       dict(mic=True,  grant=True,  tts=True,  reply="yes I can hear you", role=True,  realBarge=False, old=False),
  "native-real-barge": dict(mic=True,  grant=True,  tts=True,  reply="yes I can hear you", role=True,  realBarge=True,  old=False),
  "native-denied":     dict(mic=False, grant=False, tts=True,  reply=None,                 role=False, realBarge=False, old=False),
  "native-no-tts":     dict(mic=True,  grant=True,  tts=False, reply=None,                 role=True,  realBarge=False, old=False),
  "native-old-app":    dict(mic=True,  grant=True,  tts=True,  reply="hello",              role=False, realBarge=False, old=True),
}

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def serve(d):
    h = functools.partial(Q, directory=d); s = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s

async def run(p, scen, url):
    br = await p.chromium.launch(executable_path="/usr/bin/chromium", args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"])
    ctx = await br.new_context(viewport={"width": 412, "height": 804}, device_scale_factor=2, user_agent="Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Mobile Safari/537.36")
    await ctx.route("https://wizlawz.github.io/rvlxnx/owner/carrier.txt*", lambda r: r.fulfill(status=404, body="Not Found", headers={"Access-Control-Allow-Origin": "*"}))  # 3.05+: pin answered as the repo does today (404); sandbox Chromium has no internet route
    await ctx.grant_permissions(["microphone", "clipboard-read", "clipboard-write"], origin=url.rsplit("/", 1)[0])
    page = await ctx.new_page(); errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    if scen != "web":
        await page.add_init_script(STUB.replace("__CFG__", json.dumps(CFG[scen])))
    await page.goto(url); await page.wait_for_timeout(2500)
    before = await page.evaluate("document.querySelectorAll('#log .msg').length")
    await page.click("#menuBtn"); await page.wait_for_timeout(200); await page.click("#menu .mi[data-s=vitals]"); await page.wait_for_timeout(300)
    t0 = time.time(); await page.click("#bSelfCheck")
    await page.wait_for_function("document.getElementById('scResult').innerText.length>0 && !window.SC.active", timeout=60000)
    took = round(time.time() - t0, 1)
    rows = await page.evaluate("""['scEars','scVoice','scInterrupt','scAssistant','scLatency'].map(id=>{const r=document.getElementById(id);return {item:r.querySelector('.sck').innerText,status:r.querySelector('.scs').innerText,cls:r.querySelector('.scs').className,reason:r.querySelector('.scw').innerText}})""")
    report = await page.evaluate("window.SC.last&&window.SC.last.report")
    copy_visible = await page.evaluate("!document.getElementById('bSCCopy').hidden")
    await page.click("#bSCCopy"); await page.wait_for_timeout(300)
    copied = await page.evaluate("window.__copied||null")
    entry = await page.evaluate("(()=>{const e=REG.entries().filter(x=>x.kind==='self_check').pop();return e?{seq:e.seq,hash:e.hash,data:e.data}:null})()")
    verify = await page.evaluate("(()=>{REG.verify();return REG.L.lastVerify})()")
    after = await page.evaluate("document.querySelectorAll('#log .msg').length")
    caption = await page.evaluate("document.getElementById('caption').innerText")
    await page.screenshot(path=f"{OUT}/selfcheck-{scen}.png", full_page=False)
    el = await page.query_selector("#selfcheck"); await el.screenshot(path=f"{OUT}/selfcheck-card-{scen}.png")
    stub = await page.evaluate("window.__stubLog||null")
    await br.close()
    return dict(scenario=scen, wall_seconds=took, sealed_took_s=entry and entry["data"]["took_s"], rows=rows, report=report, copy_button=copy_visible,
                copied_equals_report=(copied == report) if scen != "web" else "clipboard (headless)", self_check_entry=entry and {"seq": entry["seq"], "hash": entry["hash"]},
                sealed_fields=entry and sorted(entry["data"].keys()), chain_verify=verify, chat_bubbles_before=before, chat_bubbles_after=after,
                caption_after=caption, page_errors=errs, stub_calls=stub and [c[0] + (":" + c[1] if len(c) > 1 else "") for c in stub])

async def main():
    srv = serve(os.path.dirname(PAGE)); url = f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(PAGE)}"
    out = []
    async with async_playwright() as p:
        for s in SCEN:
            r = await run(p, s, url); out.append(r)
            print(f"== {s}: {r['wall_seconds']} s · bubbles {r['chat_bubbles_before']}->{r['chat_bubbles_after']} · errors {len(r['page_errors'])}")
            for row in r["rows"]: print(f"   {row['item']:<15} {row['status']:<14} {row['reason'][:150]}")
    json.dump(out, open(f"{OUT}/selfcheck-runs.json", "w"), indent=1)
    srv.shutdown()

asyncio.run(main())
