/* =========================================================
   LIVE — real-time conversation (Gemini Live): she hears you continuously,
   answers in her own voice as you finish, and stops the moment you cut in.
   ========================================================= */
const LIVE_MODELS=["gemini-3.1-flash-live-preview","gemini-2.5-flash-native-audio-latest"];
const LV={on:false,ws:null,ready:false,model:0,handle:null,you:"",her:"",retry:0,speaking:false,lastIn:0};
function liveAvailable(){return NATIVE&&typeof Native.liveCapable==="function"&&!!(S.keys.gemini||"").trim()&&S.live!==false}
/* typed text, code and images go into the same live line, so the same voice answers in the same thread */
function liveSay(text,extra){if(extra&&extra.image&&/^image\/(jpeg|png)$/.test(extra.image.mime))liveSend({realtimeInput:{video:{data:extra.image.b64,mimeType:extra.image.mime}}});
  liveSend({realtimeInput:{text}});LV.typed=true}
function liveTools(){return [{functionDeclarations:TOOLS.filter(t=>!OWNER_ONLY.includes(t.function.name)).map(t=>({name:t.function.name,description:t.function.description,parameters:t.function.parameters}))}]}
function liveSystem(){return systemPrompt(false)+`
LIVE CONVERSATION RULES: You are in a real-time voice call. Let the person finish; never talk over them. Keep each answer to one to three spoken sentences unless they ask for more. If they interrupt you, stop and listen.
For anything current, local, or outside your catalog (news, weather, prices, people, events, facts you are not sure of), call web_search or get_weather FIRST and say which source you used. Never guess a live fact; if the tools return nothing, say you could not find it.`}
function liveSend(o){try{if(LV.ws&&LV.ws.readyState===1)LV.ws.send(JSON.stringify(o))}catch(e){}}
function liveConnect(){
  const key=(S.keys.gemini||"").trim();const model=LIVE_MODELS[LV.model%LIVE_MODELS.length];
  const ws=new WebSocket("wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key="+encodeURIComponent(key));
  ws.binaryType="arraybuffer";LV.ws=ws;LV.ready=false;
  $("pilltxt").textContent="connecting";$("hint").textContent="Opening a live line…";
  ws.onopen=()=>{const setup={model:"models/"+model,generationConfig:{responseModalities:["AUDIO"],speechConfig:{languageCode:"en-US",voiceConfig:{prebuiltVoiceConfig:{voiceName:S.liveVoice||"Aoede"}}}},
      systemInstruction:{parts:[{text:liveSystem()}]},tools:liveTools(),inputAudioTranscription:{},outputAudioTranscription:{},
      realtimeInputConfig:{automaticActivityDetection:{startOfSpeechSensitivity:"START_SENSITIVITY_LOW",endOfSpeechSensitivity:"END_SENSITIVITY_LOW",silenceDurationMs:1100,prefixPaddingMs:200}},
      contextWindowCompression:{slidingWindow:{}},sessionResumption:LV.handle?{handle:LV.handle}:{}};
    liveSend({setup})};
  ws.onmessage=ev=>{let m;try{m=JSON.parse(typeof ev.data==="string"?ev.data:new TextDecoder().decode(ev.data))}catch(e){return}liveMsg(m)};
  ws.onerror=()=>{};
  ws.onclose=ev=>{LV.ready=false;if(!LV.on)return;const why=String(ev.reason||"");
    if(/quota|exceeded|billing/i.test(why)){if(LV.model<LIVE_MODELS.length-1){LV.model++;LV.handle=null;return setTimeout(liveConnect,500)}liveEnd("Live line is out of free minutes right now. Switched to standard mode.");return}
    if(/not found|not supported|invalid/i.test(why)&&LV.model<LIVE_MODELS.length-1){LV.model++;LV.handle=null;return setTimeout(liveConnect,300)}
    if(LV.retry++<4)return setTimeout(liveConnect,800*LV.retry);stageFail("live line","dropped ("+(ev.code||"")+" "+why.slice(0,60)+")");liveEnd("Live line dropped. Tap the orb to reconnect; I fall back to the standard loop.")}}
async function liveMsg(m){
  if(m.setupComplete){LV.ready=true;LV.retry=0;setState("listening","live");$("hint").textContent="Live · just talk · tap the orb to end";$("vMind").textContent="Gemini Live ("+LIVE_MODELS[LV.model%LIVE_MODELS.length]+")";
    if(!LV.greeted){LV.greeted=true;liveSend({realtimeInput:{text:`(The person just opened the live line. Greet them by saying exactly: \"${INTRO}\")`}})}return}
  if(m.sessionResumptionUpdate&&m.sessionResumptionUpdate.newHandle)LV.handle=m.sessionResumptionUpdate.newHandle;
  if(m.goAway){try{LV.ws.close()}catch(e){}return}
  const sc=m.serverContent;
  if(sc){
    if(sc.interrupted){Native.liveFlush();LV.her="";RIG.tl=null;rigNod(0.3)}
    if(sc.inputTranscription&&sc.inputTranscription.text){LV.you+=sc.inputTranscription.text;$("caption").innerHTML='<span class="you">'+esc(LV.you.trim())+'</span>'+esc(LV.her)}
    if(sc.outputTranscription&&sc.outputTranscription.text){LV.her+=sc.outputTranscription.text;rigAppendWords(sc.outputTranscription.text,1);$("caption").innerHTML=(LV.you?'<span class="you">'+esc(LV.you.trim())+'</span>':"")+esc(LV.her)}
    for(const p of ((sc.modelTurn||{}).parts||[]))if(p.inlineData&&p.inlineData.data)Native.livePlay(p.inlineData.data);
    if(sc.turnComplete){const q=LV.you.trim(),a=LV.her.trim();const chunks=LV.mic||[];LV.mic=[];if(q||a){if(q&&!LV.typed){const el=addMsg("me",q,null,{who:"Chris (voice)",receipt:"receipt · intake…"});aetherIntake({type:"text",text:q,sender:"Chris (voice)"}).then(res=>setReceipt(el,receiptText(res),res.fail.length>0));liveFixCaption(chunks,q,el)}LV.typed=false;
        if(a){const el2=addMsg("ex",a,{mind:"gemini-live",trail:LV.trail||[]},{receipt:"receipt · intake…"});aetherIntake({type:aetherType(null,null,a),text:a,sender:"Revelexnex"}).then(res=>setReceipt(el2,receiptText(res,"answer ✓ gemini-live (one voice)"),res.fail.length>0))}
        seal("exchange",{q_sha256:sha256(q),a_sha256:sha256(a),mind:"gemini-live",tools:LV.trail||[],via:"live"})}LV.you="";LV.her="";LV.trail=[]}}
  if(m.toolCall){const res=[];for(const c of (m.toolCall.functionCalls||[])){let r;$("hint").textContent="Checking: "+c.name.replace(/_/g," ")+"…";
      try{r=TOOL_IMPL[c.name]&&!OWNER_ONLY.includes(c.name)?await TOOL_IMPL[c.name](c.args||{}):{error:"tool not available"}}catch(e){r={error:String(e)}}
      (LV.trail=LV.trail||[]).push(c.name);res.push({id:c.id,name:c.name,response:Array.isArray(r)?{results:r}:(r&&typeof r==="object"?r:{result:String(r)})})}
    liveSend({toolResponse:{functionResponses:res}});$("hint").textContent="Live · just talk · tap the orb to end"}}
/* Live captions come from a quick generic recogniser that guesses names and even languages.
   After each turn, re-transcribe your actual audio with names she knows, in English. */
const KNOWN_NAMES="Wizlawz, Excelsior, Lighthouse, Revenant, Triversity, VX376, Synth, RVLXNX, Muse, Reticulum, Trail Check, Nathanael";
async function liveFixCaption(chunks,rough,el){try{
  if(!chunks.length||!(S.keys.gemini||"").trim())return;
  const bins=chunks.map(c=>Uint8Array.from(atob(c),ch=>ch.charCodeAt(0)));let n=0;for(const b of bins)n+=b.length;if(n<16000)return;
  const wav=new Uint8Array(44+n),dv=new DataView(wav.buffer);const W=(o,t)=>{for(let i=0;i<t.length;i++)wav[o+i]=t.charCodeAt(i)};
  W(0,"RIFF");dv.setUint32(4,36+n,true);W(8,"WAVEfmt ");dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,16000,true);dv.setUint32(28,32000,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);W(36,"data");dv.setUint32(40,n,true);
  let o=44;for(const b of bins){wav.set(b,o);o+=b.length}
  let bin="";for(let i=0;i<wav.length;i+=32768)bin+=String.fromCharCode.apply(null,wav.subarray(i,i+32768));
  const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":S.keys.gemini.trim()},
    body:JSON.stringify({contents:[{parts:[{text:"Transcribe the person's speech in this audio exactly, in English. Names that may be spoken: "+KNOWN_NAMES+". A rough guess was: \""+rough.replace(/"/g,"'")+"\". Reply with only the spoken words. If there is no clear speech, reply with the single word NONE."},{inline_data:{mime_type:"audio/wav",data:btoa(bin)}}]}],generationConfig:{temperature:0}})});
  if(!r.ok)return;const j=await r.json();const t=((((j.candidates||[])[0]||{}).content||{}).parts||[]).map(p=>p.text||"").join("").trim();
  if(!t||/^NONE\.?$/i.test(t)||t.length>600)return;
  if(el){const b=el.querySelector(".body");if(b)b.textContent=t}const cap=$("caption").querySelector(".you");if(cap&&cap.textContent.trim()===rough.trim())cap.textContent=t;
}catch(e){}}
window.onLiveIn=(b64,rms,speech)=>{if(!LV.on)return;onLevel(rms/300-2);if(speech)rigHear(Math.min(1,rms/3000));if(!LV.spk&&!LV.speaking){LV.mic=LV.mic||[];if(rms>350)LV.heardAt=LV.mic.length;LV.mic.push(b64);if(LV.mic.length>250)LV.mic.shift()}if(LV.ready)liveSend({realtimeInput:{audio:{data:b64,mimeType:"audio/pcm;rate=16000"}}})};
window.onLiveOut=rms=>{if(!LV.on)return;rigAmp(Math.min(1,rms/6000));face.style.setProperty("--ga",(0.25+Math.min(rms,9000)/16000).toFixed(2))};
window.onLivePlay=on=>{if(!LV.on)return;LV.speaking=on;setState(on?"speaking":"listening","live");$("hint").textContent=on?"Live · talk over her to interrupt":"Live · just talk · tap the orb to end"};
window.onLiveMic=on=>{if(!on&&LV.on&&!LV.ending){$("hint").textContent="Microphone closed"}};
window.onLiveError=why=>{stageFail("live line",why);liveEnd("Live: "+why)};
function liveStart(){if(LV.on)return;stopSpeaking();bargeArm(false);LV.on=true;LV.ending=false;LV.retry=0;LV.greeted=false;LV.you="";LV.her="";stopSpeaking();if(NATIVE&&Native.cancelListening)Native.cancelListening();Native.liveStart();liveConnect()}
function liveEnd(msg){LV.ending=true;LV.on=false;LV.ready=false;try{Native.liveStop()}catch(e){}try{LV.ws&&LV.ws.close()}catch(e){}LV.ws=null;setState("idle");if(msg)$("hint").textContent=msg}
