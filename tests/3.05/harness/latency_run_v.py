# 3.05+ copy (amend, never erase): adds a route for owner/carrier.txt (404, as the repo is today) because this sandbox's Chromium cannot reach the internet and a pending fetch stalls its input. Nothing else changed.
# Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX. Built: 2026-12-19.
# Status: sandbox harness (Locally Tested only). Run: python3 latency_run.py <index.html> <out.json> <label> [native_silence_ms]
# Works with: RVLXNX pages 3.03 (code 37) and 3.04 (code 38). Questions or changes: bring them back to Hark.
# Always in beta. Show the work.
#
# What it measures, headless Chromium at phone size, keyless (Ground answers), with a scripted stand-in for the
# Android bridge (window.Native). The stand-in is NOT the phone. It models three Android facts and says so:
#   - the recognizer delivers its final result END_SILENCE ms after the last word, where END_SILENCE is the
#     "complete silence" value that build's Java passes to Android (3.03: 2500 ms, 3.04: 700 ms) - MODELLED;
#     if the page asks stopListening() first, the result lands 150 ms later - MODELLED;
#   - the TTS engine starts sounding 120 ms after a line reaches it when idle - MODELLED; a QUEUE_ADD line that was
#     already waiting starts 40 ms after the previous line ends - MODELLED;
#   - each word sounds for 230 ms - MODELLED.
# Everything the PAGE does between those events (merging, intake, hashing, Ground, sentence split, queueing,
# re-arming the mic, barge-in handling) is real code running and is what this harness actually measures.
import asyncio, json, os, sys, time, threading, http.server, socketserver, functools, statistics
from playwright.async_api import async_playwright

PAGE = os.path.abspath(sys.argv[1]); OUTF = os.path.abspath(sys.argv[2]); LABEL = sys.argv[3]
END_SILENCE = int(sys.argv[4]) if len(sys.argv) > 4 else 700

STUB = r"""
(()=>{const T=()=>performance.now();const LOG=[];window.__L=LOG;const ev=(k,v)=>LOG.push({k,v:v===undefined?null:v,t:Math.round(T())});
 const js=f=>setTimeout(f,0);const END_SILENCE=__END__;
 let q=[],cur=null,timer=null,wordsT=null,speaking=false;
 function pump(first){if(cur||!q.length)return;cur=q.shift();const it=cur;
   timer=setTimeout(()=>{if(cur!==it)return;speaking=true;ev("speakStart",it.id);window.onSpeakStart(it.id);
     const ws=[...it.t.matchAll(/\S+/g)];let i=0;const step=()=>{if(cur!==it)return;
       if(i<ws.length){const m=ws[i++];window.onWordRange&&window.onWordRange(m.index,m.index+m[0].length);wordsT=setTimeout(step,230)}
       else{speaking=false;cur=null;ev("speakEnd",it.id);window.onSpeakEnd(it.id);pump(false)}};step()},first?120:40)}
 const rec={on:false,stopAsked:0,utt:null};
 const N={isNative:()=>true,micGranted:()=>true,setMicGate(){},setVoice(r,p){ev("setVoice",[r,p])},
  voices:()=>JSON.stringify([{name:"en-us-x-sfg-local",locale:"en-US",quality:400,network:false,notInstalled:false},{name:"en-us-x-sfg-network",locale:"en-US",quality:500,network:true,notInstalled:false},{name:"en-us-x-iom-local",locale:"en-US",quality:400,network:false,notInstalled:false}]),
  setVoiceName:n=>{ev("setVoiceName",n);return true},consumeAssist:()=>false,payloadWrite:()=>"ok",
  lineageWrite(n){js(()=>window.onLineage&&window.onLineage(n,true,JSON.stringify({files:[n+".jsonl"]})))},copy(){},share(){},liveCapable:()=>true,
  appVersion:()=>"__APPV__",appBuild:()=>__APPB__,checkForUpdate(){},
  speak(t){N.speakId(t,"x"+Date.now())},
  speakId(t,id){ev("speakId",[id,t]);if(rec.on)ev("speakWhileListening",id);q=[{t,id}];if(cur){ev("flushWhileSpeaking",cur.id);cur=null;clearTimeout(timer);clearTimeout(wordsT)}pump(true)},
  speakQueue(t,id){ev("speakQueue",[id,t]);const idle=!cur&&!q.length;q.push({t,id});if(idle)pump(true)},
  stopSpeaking(){ev("stopSpeaking",cur&&cur.id);q=[];if(cur){cur=null;clearTimeout(timer);clearTimeout(wordsT)}speaking=false},
  ttsRestart(){ev("ttsRestart")},
  bargeArm(on){ev("bargeArm",!!on)},
  listen(){ev("listen",speaking?"WHILE-SPEAKING":"");if(speaking||cur)ev("listenWhileSpeaking",cur&&cur.id);rec.on=true;rec.stopAsked=0;const sid=rec.sid=(rec.sid||0)+1;
    setTimeout(()=>{if(rec.on&&rec.sid===sid){ev("ready");window.onListenState("ready")}},150);
    const u=window.__nextUtt;window.__nextUtt=null;rec.utt=u;
    if(!u){setTimeout(()=>{if(rec.on&&rec.sid===sid&&!rec.utt){rec.on=false;ev("timeout");window.onListenError("timeout")}},5000);return}
    /* the person speaks: words 250 ms apart starting 300 ms after ready */
    const words=u.split(" ");let i=0;const t0=450;
    setTimeout(()=>{if(rec.on)window.onListenState("hearing")},t0);
    words.forEach((w,k)=>setTimeout(()=>{if(!rec.on||rec.sid!==sid)return;window.onLevel(7);window.onPartial(words.slice(0,k+1).join(" "));if(k===words.length-1){rec.lastWordAt=T();ev("lastWord",u)}},t0+k*250));
    const endAt=t0+(words.length-1)*250;
    setTimeout(()=>{if(!rec.on||rec.sid!==sid||rec.utt!==u)return;ev("endpointSilence");N._final(u)},endAt+END_SILENCE)},
  _final(u){if(!rec.on)return;rec.on=false;rec.utt=null;ev("final",u);window.onListenState("processing");window.onHeard(u)},
  stopListening(){ev("stopListening");if(rec.on&&rec.utt){const u=rec.utt;setTimeout(()=>{if(rec.utt===u)N._final(u)},150)}},
  cancelListening(){ev("cancelListening");rec.on=false;rec.utt=null}};
 window.__bargeNow=()=>{ev("bargeFire");N.stopSpeaking();js(()=>window.onBargeIn("voice"))};
 window.Native=N})();
"""

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def serve(d):
    h = functools.partial(Q, directory=d); s = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s

UTTS = ["hello", "what do you offer", "who are you", "how much does it cost", "thank you"]

async def main():
    srv = serve(os.path.dirname(PAGE)); url = f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(PAGE)}"
    html = open(PAGE, encoding="utf-8").read()
    import re
    b = int(re.search(r"RVLXNX_BUILD=(\d+)", html).group(1))
    stub = STUB.replace("__END__", str(END_SILENCE)).replace("__APPV__", "%d.%02d" % (b // 100, b % 100)).replace("__APPB__", str(b))
    res = {"label": LABEL, "page_build": b, "modelled_native_end_silence_ms": END_SILENCE, "turns": [], "loop": {}, "barge": {}, "errors": []}
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path="/usr/bin/chromium", args=["--autoplay-policy=no-user-gesture-required"])
        ctx = await br.new_context(viewport={"width": 412, "height": 804}, device_scale_factor=2)
        await ctx.route("https://wizlawz.github.io/rvlxnx/owner/carrier.txt*", lambda r: r.fulfill(status=404, body="Not Found", headers={"Access-Control-Allow-Origin": "*"}))  # 3.05+: pin answered as the repo does today (404); sandbox Chromium has no internet route
        await ctx.add_init_script("localStorage.setItem('ex.settings',JSON.stringify({handsFree:true,speak:true,bargeIn:true,tuned:'3.01',voiceAudit:304}));")
        await ctx.add_init_script(stub)
        page = await ctx.new_page(); page.on("pageerror", lambda e: res["errors"].append(str(e)))
        await page.goto(url); await page.wait_for_timeout(2500)
        await page.evaluate("window.__L.length=0")
        # ---- 1. turn latency: the person says a line, she answers from Ground ----
        for u in UTTS:
            await page.evaluate("(u)=>{window.__nextUtt=u;window.__L.push({k:'mark',v:u,t:Math.round(performance.now())});if(state!=='listening')listen()}", u)
            ok = await page.wait_for_function("(u)=>{const L=window.__L;const i=L.findIndex(e=>e.k==='mark'&&e.v===u);return i>=0&&L.slice(i).some(e=>e.k==='speakStart')&&!V.active&&state!=='speaking'}", arg=u, timeout=40000)
            await page.wait_for_timeout(200)
            L = await page.evaluate("(u)=>{const L=window.__L;const i=L.findIndex(e=>e.k==='mark'&&e.v===u);return L.slice(i)}", u)
            lw = next(e["t"] for e in L if e["k"] == "lastWord")
            fin = next(e["t"] for e in L if e["k"] == "final")
            st = [e for e in L if e["k"] == "speakStart"]
            first = st[0]["t"]
            sends = [e for e in L if e["k"] in ("speakId", "speakQueue")]
            first_send = sends[0]["t"]
            ends = [e for e in L if e["k"] == "speakEnd"]
            # gaps between consecutive sentences of this reply (end of one -> start of next)
            gaps = []
            for e in ends:
                nxt = [s for s in st if s["t"] >= e["t"]]
                if nxt: gaps.append(nxt[0]["t"] - e["t"])
            texts = [s["v"][1] for s in sends]
            res["turns"].append({"events": [(e["k"], e["t"]) for e in L][:40], "said": u, "last_word_to_first_spoken_word_ms": first - lw, "final_result_to_first_spoken_word_ms": first - fin,
                                 "final_result_to_line_sent_to_tts_ms": first_send - fin, "early_endpoint_used": any(e["k"] == "stopListening" for e in L if lw <= e["t"] <= fin),
                                 "sentences": len(texts), "tts_calls": [s["k"] for s in sends], "gaps_between_sentences_ms": gaps,
                                 "same_line_sent_twice": len(texts) != len(set(texts)), "listen_opened_while_she_spoke": any(e["k"] == "listenWhileSpeaking" for e in L),
                                 "flushed_a_line_mid_word": any(e["k"] == "flushWhileSpeaking" for e in L)})
            # wait for hands-free to re-arm
            t0 = time.time()
            rearmed = await page.wait_for_function("(u)=>{const L=window.__L;const i=L.findIndex(e=>e.k==='mark'&&e.v===u);const s=L.slice(i);const lastEnd=s.filter(e=>e.k==='speakEnd').pop();return lastEnd&&s.some(e=>e.k==='listen'&&e.t>lastEnd.t)}", arg=u, timeout=5000)
            L2 = await page.evaluate("(u)=>{const L=window.__L;const i=L.findIndex(e=>e.k==='mark'&&e.v===u);return L.slice(i)}", u)
            lastEnd = [e for e in L2 if e["k"] == "speakEnd"][-1]["t"]
            rl = [e for e in L2 if e["k"] == "listen" and e["t"] > lastEnd]
            res["turns"][-1]["mic_rearmed_after_she_finished_ms"] = rl[0]["t"] - lastEnd if rl else None
            await page.evaluate("()=>{if(state==='listening'){Native.cancelListening();setState('idle')}}")
            await page.wait_for_timeout(300)
        # ---- 2. hands-free continuity through silence: the person says nothing twice, then speaks ----
        await page.evaluate("()=>{window.__L.length=0;window.__nextUtt=null;listen()}")
        await page.wait_for_timeout(11500)
        L = await page.evaluate("window.__L")
        listens = [e for e in L if e["k"] == "listen"]; touts = [e for e in L if e["k"] == "timeout"]
        st_now = await page.evaluate("state")
        res["loop"] = {"silent_timeouts": len(touts), "listen_calls_in_11_5_s": len(listens), "still_listening_after_two_silences": st_now == "listening",
                       "verdict": "continuous" if len(touts) >= 2 and len(listens) >= len(touts) and st_now == "listening" else "loop stopped after silence"}
        await page.evaluate("()=>{Native.cancelListening();setState('idle')}")
        await page.wait_for_timeout(300)
        # ---- 3. barge-in mid-answer: her voice stops at once, she listens, the rest of the old answer never sounds ----
        await page.evaluate("()=>{window.__L.length=0;window.__nextUtt='what do you offer';listen()}")
        await page.wait_for_function("window.__L.some(e=>e.k==='speakStart')", timeout=20000)
        await page.wait_for_timeout(700)
        await page.evaluate("()=>{window.__L.push({k:'bargeMark',t:Math.round(performance.now())});window.__nextUtt=null;window.__bargeNow()}")
        await page.wait_for_timeout(3000)
        L = await page.evaluate("window.__L")
        bm = next(e["t"] for e in L if e["k"] == "bargeMark")
        after = [e for e in L if e["t"] >= bm]
        lis = [e for e in after if e["k"] == "listen"]
        res["barge"] = {"listen_opened_after_ms": (lis[0]["t"] - bm) if lis else None,
                        "old_answer_spoke_again_after_barge": any(e["k"] == "speakStart" for e in after),
                        "state_after": await page.evaluate("state")}
        await page.evaluate("()=>{Native.cancelListening();setState('idle')}")
        await page.screenshot(path=OUTF.replace(".json", ".png"))
        await br.close()
    srv.shutdown()
    lat = [t["last_word_to_first_spoken_word_ms"] for t in res["turns"]]
    fr = [t["final_result_to_first_spoken_word_ms"] for t in res["turns"]]
    res["summary"] = {"last_word_to_first_spoken_word_ms": {"median": statistics.median(lat), "max": max(lat), "all": lat},
                      "final_result_to_first_spoken_word_ms": {"median": statistics.median(fr), "max": max(fr), "all": fr},
                      "page_errors": len(res["errors"])}
    json.dump(res, open(OUTF, "w"), indent=1)
    print(json.dumps(res["summary"]), "\nloop:", res["loop"], "\nbarge:", res["barge"])
    for t in res["turns"]:
        print(f"  {t['said']!r:28} lastword->voice {t['last_word_to_first_spoken_word_ms']:5} ms · final->voice {t['final_result_to_first_spoken_word_ms']:5} ms · sentences {t['sentences']} calls {t['tts_calls']} gaps {t['gaps_between_sentences_ms']} rearm {t['mic_rearmed_after_she_finished_ms']} twice={t['same_line_sent_twice']} cut={t['flushed_a_line_mid_word']}")

asyncio.run(main())
