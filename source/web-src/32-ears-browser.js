/* EARS IN A BROWSER (3.00; 3.01: threshold follows mic sensitivity) */
async function recordListen(){
  if(!navigator.mediaDevices||!window.MediaRecorder){onListenError("This viewer has no microphone access. Open the file in Chrome, or use the RVLXNX app.");return}
  if(!sttKey()){onListenError("Her ears in this browser need a free key in Settings. The app hears you with no key.");return}
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){onListenError("Microphone blocked here. Allow it, or open the file in Chrome.");return}
  const mime=["audio/webm;codecs=opus","audio/webm","audio/ogg;codecs=opus","audio/mp4"].find(m=>MediaRecorder.isTypeSupported(m))||"";
  const mr=new MediaRecorder(stream,mime?{mimeType:mime}:{});const parts=[];rec=mr;
  const ac=new (window.AudioContext||window.webkitAudioContext)();const an=ac.createAnalyser();an.fftSize=512;ac.createMediaStreamSource(stream).connect(an);
  const buf=new Uint8Array(an.fftSize);let heard=false,quietSince=0;const t0=Date.now();
  const meter=setInterval(()=>{an.getByteTimeDomainData(buf);let m=0;for(const v of buf)m=Math.max(m,Math.abs(v-128));onLevel(m/4-2);
    if(m>(8+(10-S.micSens)*3)){heard=true;rigHear(Math.min(1,m/60));quietSince=0}else if(heard){quietSince=quietSince||Date.now();if(Date.now()-quietSince>1400)mr.stop()}
    if(Date.now()-t0>(heard?20000:8000))mr.stop()},80);
  mr.ondataavailable=e=>{if(e.data&&e.data.size)parts.push(e.data)};
  mr.onstop=async()=>{clearInterval(meter);stream.getTracks().forEach(t=>t.stop());ac.close().catch(()=>{});rec=null;orb.style.setProperty("--lvl","0px");
    if(!heard){onListenError("timeout");return}
    $("hint").textContent="Got it…";const blob=new Blob(parts,{type:mr.mimeType||"audio/webm"});
    try{const t=await transcribe(blob);onHeard(t)}catch(e){onListenError("Couldn't transcribe: "+String(e).slice(0,60))}};
  mr.start(250)}
function blobB64(b){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(",")[1]);r.onerror=rej;r.readAsDataURL(b)})}
async function transcribe(blob){const which=sttKey();
  if(which==="groq"){const fd=new FormData();fd.append("file",blob,"speech."+(blob.type.includes("mp4")?"m4a":blob.type.includes("ogg")?"ogg":"webm"));fd.append("model","whisper-large-v3-turbo");fd.append("language","en");
    const r=await fetch("https://api.groq.com/openai/v1/audio/transcriptions",{method:"POST",headers:{Authorization:"Bearer "+S.keys.groq.trim()},body:fd});
    const j=await r.json();if(!r.ok)throw new Error(r.status+" "+(j.error&&j.error.message||""));return (j.text||"").trim()}
  const data=await blobB64(blob);
  const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":S.keys.gemini.trim()},
    body:JSON.stringify({contents:[{parts:[{text:"Transcribe this speech exactly. Reply with only the words spoken, nothing else. If there is no speech, reply with nothing."},{inline_data:{mime_type:(blob.type||"audio/webm").split(";")[0],data}}]}]})});
  const j=await r.json();if(!r.ok)throw new Error(r.status+" "+(j.error&&j.error.message||""));
  return ((((j.candidates||[])[0]||{}).content||{}).parts||[]).map(p=>p.text||"").join("").trim()}
