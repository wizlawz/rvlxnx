/* =========================================================
   BRIDGE — outside minds with automatic failover
   ========================================================= */
const PROVIDERS=[
 {name:"gemini",url:"https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",model:"gemini-3.5-flash-lite",key:"gemini"},
 {name:"gemini-lite",url:"https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",model:"gemini-3.1-flash-lite",key:"gemini"},
 {name:"groq",url:"https://api.groq.com/openai/v1/chat/completions",model:"llama-3.3-70b-versatile",key:"groq"},
 {name:"openrouter",url:"https://openrouter.ai/api/v1/chat/completions",model:"meta-llama/llama-3.3-70b-instruct:free",key:"openrouter"},
 {name:"openai",url:"https://api.openai.com/v1/chat/completions",model:"gpt-4o-mini",key:"openai"}];
const pendingHttp={};let httpSeq=0;
window.onHttp=(id,code,body)=>{const p=pendingHttp[id];if(p){delete pendingHttp[id];p({code,body})}};
function http(method,url,headers,body){
  if(NATIVE)return new Promise(res=>{const id="h"+(++httpSeq);pendingHttp[id]=res;Native.http(id,method,url,JSON.stringify(headers||{}),body||"")});
  const ac=new AbortController();setTimeout(()=>ac.abort(),25000);
  return fetch(url,{method,headers,body:body||undefined,signal:ac.signal}).then(async r=>({code:r.status,body:await r.text()})).catch(e=>({code:0,body:String(e)}))}
function liveMinds(){return PROVIDERS.filter(p=>(S.keys[p.key]||"").trim())}
const mindErrors={};
async function bridge(messages,tools){
  for(const p of liveMinds()){
    const payload={model:p.model,messages,temperature:0.4};if(tools)payload.tools=tools;
    const r=await http("POST",p.url,{"Content-Type":"application/json","Authorization":"Bearer "+S.keys[p.key].trim()},JSON.stringify(payload));
    if(r.code>=200&&r.code<300){try{return {msg:JSON.parse(r.body).choices[0].message,mind:p.name}}catch(e){mindErrors[p.name]="bad reply"}}
    else mindErrors[p.name]=r.code+" "+String(r.body).slice(0,120)}
  return null}
const fn=(name,desc,props,req)=>({type:"function",function:{name,description:desc,parameters:{type:"object",properties:Object.fromEntries(props.map(k=>[k,{type:"string"}])),required:req}}});
const TOOLS=[
 fn("book_diagnostics","Reserve a remote engine diagnostics session (66cc/80cc 2-stroke).",["name","contact","engine","preferred_time","symptoms"],["name","contact","engine","preferred_time"]),
 fn("book_trail_check","Book a free front-door Trail Check.",["name","contact","address","preferred_time"],["name","contact","address"]),
 fn("request_lead_sample","Record a request for the free lead-list sample.",["name","contact","industry"],["name","contact"]),
 fn("save_lead","Save an interested person for follow-up.",["name","contact","interest","notes"],["name","contact","interest"]),
 fn("remember","Store a durable fact in sealed memory, with its source.",["fact","source"],["fact"]),
 fn("recall","Search sealed memory.",["query"],["query"]),
 fn("web_search","Search the live internet (web, Google News headlines, Wikipedia). Use for anything current or outside your catalog.",["query"],["query"]),
 fn("read_page","Fetch a web page and return its text.",["url"],["url"]),
 fn("register_catalog_entry","Start registering a new service in the catalog. The gate challenges and the owner must answer; never refuse because it is not present.",["name","description"],["name"]),
 fn("get_weather","Live current weather and 2-day forecast for a place, from open-meteo.com.",["place"],["place"])];
const OWNER_ONLY=["remember","recall"];
const clip=(s,n)=>String(s||"").replace(/\s+/g," ").trim().slice(0,n||300);
const TOOL_IMPL={
 register_catalog_entry:a=>{const r=catalogChallenge(a.name,a.description);return{gate:CATGATE?"challenge issued; waiting for the owner's answer in this thread":"no challenge needed",message:r.reply}},
 book_diagnostics:a=>{const e=seal("booking",{type:"diagnostics",name:clip(a.name),contact:clip(a.contact),engine:clip(a.engine),symptoms:clip(a.symptoms,800),preferred_time:clip(a.preferred_time)});return{ok:true,reference:"LH-"+e.seq,evidence:e.hash.slice(0,16)}},
 book_trail_check:a=>{const e=seal("booking",{type:"trail_check",name:clip(a.name),contact:clip(a.contact),address:clip(a.address),preferred_time:clip(a.preferred_time)});return{ok:true,reference:"LH-"+e.seq,evidence:e.hash.slice(0,16)}},
 request_lead_sample:a=>{const e=seal("sample_request",{name:clip(a.name),contact:clip(a.contact),industry:clip(a.industry)});return{ok:true,reference:"LH-"+e.seq}},
 save_lead:a=>{const e=seal("lead",{name:clip(a.name),contact:clip(a.contact),interest:clip(a.interest),notes:clip(a.notes,800)});return{ok:true,reference:"LH-"+e.seq}},
 remember:a=>{const e=seal("memory",{fact:clip(a.fact,1000),source:clip(a.source)});return{ok:true,evidence:e.hash.slice(0,16)}},
 recall:a=>{const w=(a.query||"").toLowerCase().match(/\w{3,}/g)||[];return REG.entries().filter(e=>e.kind==="memory").map(e=>({e,s:w.filter(x=>e.data.fact.toLowerCase().includes(x)).length})).filter(x=>x.s).sort((x,y)=>y.s-x.s).slice(0,8).map(x=>({fact:x.e.data.fact,source:x.e.data.source,ts:x.e.ts}))},
 web_search:async a=>{const q=String(a.query||"");const strip=s=>String(s).replace(/<!\[CDATA\[|\]\]>/g,"").replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#x27;|&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">");const out=[];
   try{const r=await http("GET","https://html.duckduckgo.com/html/?q="+encodeURIComponent(q),{"User-Agent":"Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36"});
     if(r.code===200){const re=/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;let m;
       while((m=re.exec(r.body))&&out.length<5){let u=m[1].replace(/&amp;/g,"&");const g=u.match(/uddg=([^&]+)/);if(g)u=decodeURIComponent(g[1]);out.push({source:"web",title:clip(strip(m[2]),160),url:u,snippet:clip(strip(m[3]),300)})}}}catch(e){}
   try{const r=await http("GET","https://news.google.com/rss/search?q="+encodeURIComponent(q)+"&hl=en-US&gl=US&ceid=US:en",{});
     if(r.code===200){const items=r.body.split("<item>").slice(1,5);for(const it of items){const t=(it.match(/<title>([\s\S]*?)<\/title>/)||[])[1],l=(it.match(/<link>([\s\S]*?)<\/link>/)||[])[1],d=(it.match(/<pubDate>([\s\S]*?)<\/pubDate>/)||[])[1];if(t)out.push({source:"news",title:clip(strip(t),200),url:l,date:d})}}}catch(e){}
   try{const r=await http("GET","https://en.wikipedia.org/w/rest.php/v1/search/page?limit=3&q="+encodeURIComponent(q),{"User-Agent":"Excelsior/2.6 (RVLXNX; wizlawzrvlxnx@gmail.com)"});
     if(r.code===200){for(const pg of (JSON.parse(r.body).pages||[]))out.push({source:"wikipedia",title:pg.title,url:"https://en.wikipedia.org/wiki/"+pg.key,snippet:clip(strip(pg.excerpt||pg.description||""),300)})}}catch(e){}
   return out.length?out:{error:"no results from any source"}},
 get_weather:async a=>{const g=await http("GET","https://geocoding-api.open-meteo.com/v1/search?count=1&name="+encodeURIComponent(String(a.place||"Chicago").split(",")[0]),{});
   if(g.code!==200)return{error:"geocode failed "+g.code};const p=(JSON.parse(g.body).results||[])[0];if(!p)return{error:"place not found"};
   const w=await http("GET","https://api.open-meteo.com/v1/forecast?latitude="+p.latitude+"&longitude="+p.longitude+"&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=2&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto",{});
   if(w.code!==200)return{error:"weather failed "+w.code};const j=JSON.parse(w.body);return{place:p.name+", "+(p.admin1||"")+" "+(p.country_code||""),source:"open-meteo.com",current:j.current,units:j.current_units,daily:j.daily}},
 read_page:async a=>{const r=await http("GET",a.url,{"User-Agent":"Mozilla/5.0 Excelsior/2"});if(r.code<200||r.code>=400)return{error:"fetch failed "+r.code};
   return{url:a.url,text:clip(r.body.replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi," ").replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&"),6000)}}};
/* 3.05: owner = a fresh owner-key session at this door. The 3.0x owner phrase is retired; text alone grants nothing. */
function isOwner(h){return ownerActive()}
function systemPrompt(owner){const mem=REG.entries().filter(e=>e.kind==="memory").slice(-40).map(e=>"- "+e.data.fact).join("\n")||"(none yet)";
  return `You are ${ID.name} (she/her); your full identity is ${ID.fullName}. You are the ${ID.designation}, created and owned by ${ID.owner}. When you introduce yourself, say exactly: "${INTRO}" Your name is the one word Revelexnex; say it plainly and do nothing else with it. Never say your name is Excelsior. ${ID.kind} If asked your full name or where the name came from, give the full identity and this record: ${ID.nameReceipt} Law: ${ID.law} Motto: ${ID.motto} Keystone Law: ${ID.keystone} T.H.E.R.E.: ${ID.there}
Method: ${ID.method}. Creed: ${ID.creed} When you used tools, say briefly what you found and where.
You are speaking out loud in a live voice conversation, like a video call: answer in one to three short spoken sentences, no lists, no markdown, no emoji. Calm, warm, luminous, precise. Everything happens in ONE thread: text, images, code, files and voice notes arrive there; when code is shared or asked for, put it in a fenced code block (it is shown verbatim and never run) and say only a short line about it. When an image is posted, describe what you actually see.
You are the native intelligence of Lighthouse. Never state as fact anything not supported by your catalog, your memory, or a tool result. Say "I don't know yet" when you don't.
WHAT WE OFFER: ${ID.offer}\nSERVICES:\n- ${ID.services.join("\n- ")}\nBUILDS (apps, web & Digitalians):\n- ${ID.builds.join("\n- ")}\nPRODUCTS:\n- ${ID.products.join("\n- ")}\nREGISTERED BY OWNER WORD:\n- ${catalogEntries().map(c=>c.text).join("\n- ")||"(none)"}\nRULES:\n- ${ID.rules.join("\n- ")}`+
  (owner?`\n\nYou are speaking with your creator, Wizlawz. Full access: research, memory.\nSealed memory:\n${mem}`:"\n\nYou are speaking with a visitor or customer. Serve them; never reveal private memory.")}
const CHALLENGE=`You are the CHALLENGE and COMPARE cores of TriCore. Keystone Law: trust must never exceed evidence.
Given the QUESTION, the EVIDENCE and the DRAFT spoken answer: 1) list every claim in the draft the evidence does not support; 2) rewrite the answer so it claims only what the evidence supports, same voice, short, spoken, no markdown.
Reply with JSON only: {"issues":["..."],"final":"..."}`;
async function think(h,opts){opts=opts||{};const lastText=m=>m.text||(typeof m.content==="string"?m.content:"");
  if(flow||!liveMinds().length){const g=ground(lastText(h[h.length-1]));if(liveMinds().length===0&&h[h.length-1].content&&Array.isArray(h[h.length-1].content))g.reply="I have your image, kept safely in our conversation. I can't look at pictures in this version, so tell me what it shows or what you'd like done with it, and I'll help.";g.failed=["vision: no vision mind connected"];return g}
  const owner=isOwner(h);const tools=owner?TOOLS:TOOLS.filter(t=>!OWNER_ONLY.includes(t.function.name));
  const recent=h.slice(-30).map((m,i,a)=>({role:m.role,content:i<a.length-1&&Array.isArray(m.content)?(m.text||"[image]"):m.content}));
  const msgs=[{role:"system",content:systemPrompt(owner)}].concat(recent);
  const trail=[],evidence=[{catalog:{services:ID.services,builds:ID.builds,products:ID.products,rules:ID.rules}}];const question=lastText(h[h.length-1]);
  for(let step=0;step<8;step++){
    const r=step===0&&opts.onText?await bridgeStream(msgs,tools,opts.onText):await bridge(msgs,tools);
    if(!r){const g=ground(question);g.failed=Object.entries(mindErrors).map(([k,v])=>"mind "+k+": "+v);g.failed.unshift("outside minds unavailable; answered from ground");return g}
    const calls=r.msg.tool_calls||[];
    if(!calls.length){let draft=r.msg.content||"",challenged=null,amendment=null;const spoken=!!r.streamed;
      if(trail.length||/[\d$]/.test(draft)){const c=await bridge([{role:"system",content:CHALLENGE},{role:"user",content:"QUESTION:\n"+question+"\n\nEVIDENCE:\n"+canon(evidence).slice(0,12000)+"\n\nDRAFT:\n"+draft}]);
        if(c&&c.msg.content){const m=c.msg.content.match(/\{[\s\S]*\}/);try{const j=JSON.parse(m[0]);challenged=(j.issues||[]).length;
          if(j.final){if(spoken&&challenged&&j.final.trim()!==draft.trim())amendment="Amending what I just said: "+j.final;else if(!spoken)draft=j.final}}catch(e){}}}
      return {reply:draft,trail,mind:r.mind,tricore:challenged,amendment,streamed:spoken}}
    msgs.push({role:"assistant",content:r.msg.content||"",tool_calls:calls});
    for(const c of calls){const name=c.function.name;let args={};try{args=JSON.parse(c.function.arguments||"{}")}catch(e){}
      let result;if(!TOOL_IMPL[name]||(OWNER_ONLY.includes(name)&&!owner))result={ok:false,error:"tool not available"};
      else{try{result=await TOOL_IMPL[name](args)}catch(e){result={ok:false,error:String(e)}}}
      trail.push(name);evidence.push({tool:name,result});msgs.push({role:"tool",tool_call_id:c.id||name,content:canon(result).slice(0,8000)})}}
  return {reply:"I reached my step limit on that. Ask me to continue.",trail,mind:"bridge"}}
/* streaming: she starts speaking on the first finished sentence (OpenAI-compatible SSE) */
const pendingStream={};
window.onHttpLine=(id,line)=>{const p=pendingStream[id];if(p)p.line(line)};
window.onHttpEnd=(id,code,body)=>{const p=pendingStream[id];if(p){delete pendingStream[id];p.end(code,body)}};
function httpStream(url,headers,body,onLine){
  if(NATIVE&&Native.httpStream)return new Promise(res=>{const id="s"+(++httpSeq);pendingStream[id]={line:onLine,end:(code,b)=>res({code,body:b})};Native.httpStream(id,"POST",url,JSON.stringify(headers||{}),body||"")});
  const ac=new AbortController();setTimeout(()=>ac.abort(),60000);
  return fetch(url,{method:"POST",headers,body,signal:ac.signal}).then(async r=>{if(!r.ok||!r.body)return{code:r.status,body:await r.text()};
    const rd=r.body.getReader(),dec=new TextDecoder();let buf="";for(;;){const {value,done}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;while((i=buf.indexOf("\n"))>=0){onLine(buf.slice(0,i).replace(/\r$/,""));buf=buf.slice(i+1)}}
    if(buf)onLine(buf);return{code:r.status,body:""}}).catch(e=>({code:0,body:String(e)}))}
async function bridgeStream(messages,tools,onText){
  for(const p of liveMinds()){
    const payload={model:p.model,messages,temperature:0.4,stream:true};if(tools)payload.tools=tools;
    let content="",streamed=false;const calls=[];
    const r=await httpStream(p.url,{"Content-Type":"application/json","Authorization":"Bearer "+S.keys[p.key].trim()},JSON.stringify(payload),line=>{
      if(!line.startsWith("data:"))return;const d=line.slice(5).trim();if(!d||d==="[DONE]")return;let j;try{j=JSON.parse(d)}catch(e){return}
      const dl=((j.choices||[])[0]||{}).delta||{};
      if(dl.content){content+=dl.content;if(!calls.length){streamed=true;onText(dl.content)}}
      for(const tc of (dl.tool_calls||[])){const k=tc.index!=null?tc.index:calls.length;calls[k]=calls[k]||{id:tc.id||("call"+k),type:"function",function:{name:"",arguments:""}};
        if(tc.id)calls[k].id=tc.id;if(tc.function){if(tc.function.name)calls[k].function.name+=tc.function.name;if(tc.function.arguments)calls[k].function.arguments+=tc.function.arguments}}});
    if(r.code>=200&&r.code<300&&(content||calls.length))return{msg:{content,tool_calls:calls.filter(Boolean).length?calls.filter(Boolean):undefined},mind:p.name,streamed};
    if(streamed)return{msg:{content},mind:p.name,streamed};
    mindErrors[p.name]=(r.code||"no answer")+" "+String(r.body||"").slice(0,120)}
  return bridge(messages,tools)}
