# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: sandbox harness. Run: imported by the 3.05+ harnesses.
# Works with: RVLXNX pages 3.04+. The Android bridge stand-in from selfcheck_run_304.py, copied verbatim (amend, never erase). Questions or changes: bring them back to Hark. Always in beta. Show the work.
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
