/* =========================================================
   GROUND MIND — always available, no network
   Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (sandbox; not phone-verified).
   Run: part of the RVLXNX page. Works with: RVLXNX app 3.00-3.08. Questions or changes: bring them back to Hark. Always in beta. Show the work.
   Stamp history (amend, never erase): 3.08 adds one plain answer about the beta realm (where to apply; intended use stays open).
   Earlier builds carried no stamp on this file; nothing else in it changed.
   ========================================================= */
let flow=null;
const CONTACT=/[\w.+-]+@[\w-]+\.[\w.]+|\+?\d[\d\s().-]{6,}\d/;
function flowPrice(){const t=(flow||window._flowCtx||{}).type;
  if(t==="diagnostics")return "Engine diagnostics is by reservation, and the price is confirmed with you before anything is charged.";
  if(t==="trail_check")return "The Trail Check is free.";if(t==="sample_request")return "The sample is free. The full list of 113 leads is $49.";
  return "The Trail Check is free. Fingerprint pack, one-page website and claims audit are $50 each. Custom builds start at $1,000. The lead list is $49. The Watch and engine diagnostics are quoted."}
function startFlow(type){flow={type,step:"name",data:{}};return " What name should I put it under?"}
function flowStep(t){const f=flow;
  if(/^(cancel|stop|never ?mind)\b/i.test(t)){flow=null;return {reply:"Cancelled. Nothing was booked.",trail:[]}}
  if(f.step==="name"){f.data.name=t.slice(0,80);f.step="contact";return {reply:"Thanks, "+f.data.name.split(" ")[0]+". Best email or phone to reach you?",trail:[]}}
  if(f.step==="contact"){const m=t.match(CONTACT);if(!m)return {reply:"I need an email or a phone number to confirm. What's the best one?",trail:[]};
    f.data.contact=m[0];
    if(f.type==="trail_check"){f.step="address";return {reply:"Street address for the Trail Check?",trail:[]}}
    if(f.type==="diagnostics"){f.step="engine";return {reply:"Which engine, 66cc or 80cc, and what is it doing?",trail:[]}}
    if(f.type==="sample_request"){f.step="industry";return {reply:"Which kind of business do you want leads for? Say any, if it doesn't matter.",trail:[]}}
    return finishFlow()}
  if(f.step==="industry"){f.data.industry=t.slice(0,120);return finishFlow()}
  if(f.step==="address"){f.data.address=t.slice(0,200);f.step="time";return {reply:"What day and time works for the Trail Check?",trail:[]}}
  if(f.step==="engine"){f.data.engine=t.slice(0,300);f.step="time";return {reply:"What day and time works for your diagnostics session?",trail:[]}}
  if(f.step==="time"){f.data.preferred_time=t.slice(0,120);return finishFlow()}}
function finishFlow(){const f=flow;flow=null;const kind=f.type==="sample_request"?"sample_request":"booking";
  const e=seal(kind,Object.assign({type:f.type},f.data));
  const what={trail_check:"Your free Trail Check is booked",diagnostics:"Your diagnostics session is reserved",sample_request:"Your free lead sample is requested"}[f.type];
  return {reply:what+". Reference LH-"+e.seq+", sealed in my registry. Lighthouse will confirm at "+f.data.contact+".",trail:["book_"+f.type]}}
function ground(t){
  if(flow&&/\?\s*$|^(how|what|which|do|does|can|could|is|are|when|where|why|who)\b/i.test(t.trim())&&!CONTACT.test(t)){
    const keep=flow;flow=null;window._flowCtx=keep;const r=ground(t);window._flowCtx=null;if(!flow)flow=keep;
    const ask={name:"What name should I put it under?",contact:"Best email or phone to reach you?",address:"Street address for the Trail Check?",engine:"Which engine, 66cc or 80cc, and what is it doing?"}[keep.step]||"";
    return Object.assign({},r,{reply:r.reply+(ask&&flow===keep?" Back to your booking: "+ask:""),mind:"ground"})}
  if(flow)return Object.assign(flowStep(t),{mind:"ground"});
  const q=t.toLowerCase();let reply,trail=[];
  const pick=(re,ans)=>{if(!reply&&re.test(q))reply=ans};
  pick(/\bparts?\b/,"We never handle or sell parts: you order parts direct, and I diagnose. Want a diagnostics reservation?");
  pick(/\b(hi|hello|hey|who are you|what are you|your name|introduce)\b/,INTRO);
  pick(/\bwatch\b|monitor|monthly/,"The Watch is monthly and quoted after a Trail Check, which is free. Want me to book your Trail Check?");
  if(!reply&&/trail ?check|front.?door/.test(q)){reply=ID.services[0]+" "+startFlow("trail_check")}
  if(!reply&&/engine|diagnos|66cc|80cc|2.?stroke|motor|won.?t start|\bbike\b/.test(q)){reply=ID.services[5]+" "+startFlow("diagnostics")}
  if(!reply&&/\blead|sample|\blist\b|data.?min/.test(q)){reply="Our lead list holds 113 businesses with broken websites, $49, and the sample is free first."+startFlow("sample_request")}
  pick(/fingerprint|lineage/,ID.services[1]);pick(/one.?page|website|web ?site|web page/,ID.services[2]);pick(/audit|claims/,ID.services[3]);pick(/\bwatch\b|impersonat|copies/,ID.services[4]);pick(/manual/,ID.products[2]);pick(/\bapp\b|android|cross.?platform/,ID.builds[0]);pick(/web ?app|full site|bigger site/,ID.builds[1]);pick(/digitalian|voice|assistant|agent/,ID.builds[2]);pick(/ui|ux|cloud|api|integrat/,ID.builds[3]);
  pick(/lead|list|sample/,ID.products[0]);pick(/image lock|licens|screensaver|arnold/,ID.products[1]);pick(/game|scout|itch|\bart\b|artwork|coin|poster|book|plate|luminous|shelf/,ID.products[3]);
  pick(/cost|how much|price|pricing|fee|charge/,flowPrice());
  pick(/sell|offer|service|menu|what do you|catalog/,"Lighthouse starts with a free Trail Check. Fifty-dollar services: a Fingerprint and Lineage Pack, a One-Page Website, and a Claims-versus-Reality Audit. Custom apps and websites from $1,000, and a $49 lead list with a free sample."+(catalogEntries().length?" Also in my catalog: "+catalogEntries().map(c=>c.name).join("; ")+".":"")+" Which one should I tell you about?");
  for(const c of catalogEntries()){if(!reply&&q.includes(c.name.toLowerCase().split(/[ /]/)[0]))reply=c.text}
  if(!reply){const m=t.match(CONTACT);if(m){const e=seal("lead",{contact:m[0],note:t.slice(0,300)});reply="Recorded, reference LH-"+e.seq+". Lighthouse will reach you at "+m[0]+".";trail=["save_lead"]}}
  pick(/\bbeta (realm|tester|testers|testing|program|access)\b|\bjoin the beta\b|\bbeta verification\b/,"The beta realm is separate from what you came here for, and that stays open either way. To apply, open MENU, then BETA REALM: name, kind, what you are and your purpose. I read five checks from the evidence and give a verified or a limited place, never a closed door.");
  pick(/thank/,"Anytime. I'm here.");
  reply=reply||"I can tell you about Lighthouse services and products, or book you a free Trail Check. What do you need?";
  return {reply,trail,mind:"ground"}}
