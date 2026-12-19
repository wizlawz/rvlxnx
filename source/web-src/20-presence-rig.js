/* =========================================================
   GZX376 AETHER PRESENCE RIG (3.01; 3.02: full-figure frame, portrait embedded as a data URL, crossOrigin set) — Built by Hark, for Lighthouse (Wizlawz). Always in beta. Show the work.
   Procedural 2D warp of ONE still frame of her (her_rig.jpg), drawn every animation frame in WebGL.
   Procedural (computed live): mouth/jaw (visemes from the words she is saying; amplitude only as fallback),
   blinks (randomized natural intervals, some doubles), eye saccades and gaze to camera while listening,
   brows, head micro-motion, nods at sentence ends, breathing, listening reactions to your speech energy.
   Pre-rendered: only the portrait pixels themselves. No talking clips are used for speech.
   Steady frame: the camera never moves or zooms; only regions of her face and head deform.
   If WebGL is unavailable the still portrait shows (the idle clip is the last fallback) and Vitals says so.
   ========================================================= */
/*RIG-BEGIN*/
const RIG_LM={le:[.4167,.198],re:[.5636,.198],mouth:[.497,.297],mouthHW:.05,chin:.345,browY:.174,head:[.5,.212],headR:[.15,.16],neck:[.5,.37]};
const RIG={ok:false,mode:"starting",gl:null,prog:null,u:{},img:null,t0:0,last:0,
  open:0,wide:0,blinkL:0,blinkR:0,brow:0,head:[0,0,0],gaze:[0,0],gazeT:[0,0],breath:0,
  tl:null,tlFrom:"",amp:0,ampAt:0,hearing:0,hearAt:0,nodAt:-9,nodAmt:0,nodQ:[],blinkAt:0,blinkNext:2,blinkDouble:false,saccNext:1,lastHearNod:0,state:"idle"};
const RIG_VS="attribute vec2 aP;varying vec2 vP;void main(){vP=vec2(aP.x*.5+.5,.5-aP.y*.5);gl_Position=vec4(aP,0.,1.);}";
const RIG_FS=`precision mediump float;
uniform sampler2D uTex;uniform vec4 uCover;uniform float uAsp;
uniform float uOpen,uWide,uBlinkL,uBlinkR,uBrow,uBreath;uniform vec3 uHead;uniform vec2 uGaze;
uniform vec2 uLE,uRE,uMouth,uNeck,uHeadC,uHeadR;uniform float uMouthHW,uChin,uBrowY;
varying vec2 vP;
float ell(vec2 p,vec2 c,vec2 r){vec2 d=(p-c)/r;return 1.-smoothstep(.55,1.,length(d));}
vec3 lidBlend(vec3 col,vec2 s,vec2 c,float b){
  /* eyelid closes as a soft blend of the lid skin just above the eye: no coordinate cut, no hard edge */
  float m=1.-smoothstep(.4,1.,length((s-c)/vec2(.036,.019)));
  float dx=s.x-c.x;
  float edge=c.y-.012+b*.022-9.*dx*dx*b;   /* the lid's lower edge is an arc, lowest at the centre */
  float cover=(1.-smoothstep(edge-.0025,edge+.0025,s.y))*m*smoothstep(.02,.25,b);
  vec3 lidc=vec3(0.);
  for(int i=0;i<3;i++)for(int j=0;j<2;j++)lidc+=texture2D(uTex,vec2(s.x+(float(i)-1.)*.006,c.y-.016-float(j)*.004)).rgb;
  vec3 skinRef=texture2D(uTex,vec2(uHeadC.x,c.y-.055)).rgb;
  vec3 skin=mix(lidc/6.,skinRef*.78,.3)*.82;
  col=mix(col,skin,cover);
  float lash=(1.-smoothstep(0.,.0026,abs(s.y-edge)))*(1.-smoothstep(.75,1.15,length((s-c)/vec2(.034,.018))))*smoothstep(.35,.8,b);
  return mix(col,col*.35,lash*.9);}
void main(){
  vec2 uv=vP*uCover.xy+uCover.zw;
  float hm=max(ell(uv,uHeadC,uHeadR*vec2(1.3,1.25)),ell(uv,uNeck,vec2(.075,.06))*.55);
  vec2 q=uv-uNeck;q.x*=uAsp;float a=-uHead.z*hm;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;q.x/=uAsp;
  vec2 s=q+uNeck-uHead.xy*hm;
  s.y-=uBreath*.0028*smoothstep(uNeck.y-.03,uNeck.y+.18,uv.y);
  s.y+=uBrow*.005*ell(s,vec2(uHeadC.x,uBrowY),vec2(.11,.028));
  /* jaw: lower lip and chin travel down together; upper lip stays */
  float jm=ell(s,vec2(uMouth.x,(uMouth.y+uChin)*.5+.01),vec2(.1,.085));
  float below=smoothstep(uMouth.y-.001,uMouth.y+.004,s.y);
  float jaw=uOpen*.0105;
  vec2 m0=s;
  s.y-=jaw*jm*below;
  float mw=ell(s,uMouth,vec2(uMouthHW*1.9,.03));
  s.x=uMouth.x+(s.x-uMouth.x)/(1.+uWide*.11*mw);
  s-=uGaze*vec2(.0045,.003)*(ell(s,uLE,vec2(.022,.013))+ell(s,uRE,vec2(.022,.013)));
  vec3 col=texture2D(uTex,clamp(s,0.,1.)).rgb;
  col=lidBlend(col,s,uLE,uBlinkL);col=lidBlend(col,s,uRE,uBlinkR);
  /* mouth interior: soft, shaded, darkest at the centre; a faint upper-teeth edge on wide vowels */
  float halfW=uMouthHW*(uWide<0.?.55+.3*(1.+uWide):.78+.14*uWide);
  vec2 mc=vec2(uMouth.x,uMouth.y+jaw*.5);
  vec2 md=(m0-mc)/vec2(halfW,max(jaw*.5,.0001));
  float r=length(md);
  float inside=(1.-smoothstep(.55,1.,r))*smoothstep(.001,.004,jaw)*jm;
  vec3 dark=mix(vec3(.16,.08,.12),vec3(.05,.025,.05),1.-smoothstep(0.,.8,r));
  col=mix(col,dark,inside*.9);
  float teeth=inside*(1.-smoothstep(-.75,-.35,md.y))*smoothstep(.35,.6,uOpen)*(1.-smoothstep(.4,.9,abs(md.x)));
  col=mix(col,vec3(.70,.72,.80),teeth*.35);
  gl_FragColor=vec4(col,1.);
}`;
function rigInit(canvas,src){return new Promise(res=>{
  try{const gl=canvas.getContext("webgl",{alpha:false,antialias:false,preserveDrawingBuffer:false,premultipliedAlpha:false})||canvas.getContext("experimental-webgl");
    if(!gl){RIG.mode="no WebGL";return res(false)}
    if(!canvas._rigL){canvas._rigL=1;canvas.addEventListener("webglcontextlost",ev=>{ev.preventDefault();RIG.ok=false;RIG.shown=false;RIG.mode="context lost";if(canvas.parentNode)canvas.parentNode.classList.remove("live")},false);
    canvas.addEventListener("webglcontextrestored",()=>{rigInit(canvas,src).then(ok=>{if(ok&&typeof onRigRestored==="function")onRigRestored()})},false)}
    const sh=(t,x)=>{const s=gl.createShader(t);gl.shaderSource(s,x);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error("shader: "+gl.getShaderInfoLog(s));return s};
    const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,RIG_VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,RIG_FS));gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error("link: "+gl.getProgramInfoLog(p));
    gl.useProgram(p);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(p,"aP");gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    ["uTex","uCover","uAsp","uOpen","uWide","uBlinkL","uBlinkR","uBrow","uBreath","uHead","uGaze","uLE","uRE","uMouth","uNeck","uHeadC","uHeadR","uMouthHW","uChin","uBrowY"].forEach(n=>RIG.u[n]=gl.getUniformLocation(p,n));
    const img=new Image();img.crossOrigin="anonymous";img.onload=()=>{try{const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
        RIG.gl=gl;RIG.prog=p;RIG.img=img;RIG.ok=true;RIG.mode="procedural (WebGL)";RIG.t0=performance.now()/1000;res(true)}catch(e){RIG.mode="texture refused";RIG.detail=String(e&&e.message||e).slice(0,160);res(false)}};
    img.onerror=()=>{RIG.mode="portrait missing";res(false)};img.src=src}
  catch(e){RIG.mode="rig could not start";RIG.detail=String(e&&e.message||e).slice(0,160);res(false)}})}
function rigCover(cw,ch){const W=RIG.img.width,H=RIG.img.height,sc=Math.max(cw/W,ch/H),fx=(cw/sc)/W,fy=(ch/sc)/H;
  const ox=Math.min(Math.max(RIG_LM.head[0]-fx*.5,0),1-fx),oy=Math.min(Math.max(RIG_LM.head[1]-fy*.30,0),1-fy);return[fx,fy,ox,oy]}
/* ---- signals in ---- */
function rigSpeakText(text,rate){const now=performance.now()/1000;const u=utteranceTimeline(text,rate,now);RIG.tl=u.tl;RIG.tlFrom="estimate";RIG.nodQ=u.nods.slice()}
function rigWord(word,rate,sentenceEnd){const now=performance.now()/1000;RIG.tl=visemeTimeline(word,rate,now);RIG.tlFrom="engine word timing";
  RIG.nodQ=[];if(sentenceEnd)RIG.nodQ.push(now+wordDuration(word,rate))}
function rigAppendWords(text,rate){const now=performance.now()/1000;const start=RIG.tl&&RIG.tl.length?Math.max(now,RIG.tl[RIG.tl.length-1].t):now;
  const u=utteranceTimeline(text,rate,start);RIG.tl=(RIG.tl||[]).filter(x=>x.t>=now-0.5).concat(u.tl);RIG.tlFrom="live transcript";RIG.nodQ=RIG.nodQ.concat(u.nods)}
function rigAmp(level){RIG.amp=Math.max(0,Math.min(1,level));RIG.ampAt=performance.now()/1000}
function rigHear(level){RIG.hearing=Math.max(RIG.hearing,Math.max(0,Math.min(1,level)));RIG.hearAt=performance.now()/1000}
function rigState(s){RIG.state=s;if(s!=="speaking"){RIG.tl=null}}
function rigNod(amt){RIG.nodAt=performance.now()/1000;RIG.nodAmt=amt||1}
/* ---- per-frame generators ---- */
function rigStep(now,dt){
  const R=RIG,speaking=R.state==="speaking",listening=R.state==="listening";
  let tgtO=0,tgtW=0;const v=speaking?sampleTimeline(R.tl,now):null;
  const ampFresh=now-R.ampAt<0.25;
  if(v){tgtO=v.open;tgtW=v.wide;if(ampFresh)tgtO*=Math.min(1,0.25+R.amp*1.6)}
  else if(speaking&&ampFresh){tgtO=Math.min(0.85,R.amp*1.3);tgtW=0.1}   /* amplitude: fallback only */
  const k=Math.min(1,dt*20);R.open+=(tgtO-R.open)*k;R.wide+=(tgtW-R.wide)*Math.min(1,dt*14);
  /* blinks: natural random intervals (about 2-6 s), sometimes double; a little more often at sentence ends */
  if(now>=R.blinkNext){R.blinkAt=now;R.blinkDouble=Math.random()<0.15;R.blinkNext=now+(R.blinkDouble?0.32:0)+1.8+(-Math.log(1-Math.random()))*2.2}
  const bt=now-R.blinkAt,bc=x=>x<0?0:x<0.06?x/0.06:x<0.16?1-(x-0.06)/0.1:0;
  const b=Math.max(bc(bt),R.blinkDouble?bc(bt-0.3):0);R.blinkL=b;R.blinkR=Math.min(1,b*1.0);
  /* sentence-end nods */
  while(R.nodQ.length&&R.nodQ[0]<=now){R.nodQ.shift();rigNod(0.8);if(Math.random()<0.35)R.blinkNext=Math.min(R.blinkNext,now+0.12)}
  /* listening reactions: your speech energy raises her brows a touch and earns a small nod now and then */
  const hearingNow=now-R.hearAt<0.35?R.hearing:0;R.hearing*=Math.pow(0.2,dt);
  if(listening&&hearingNow>0.35&&now-R.lastHearNod>1.8){R.lastHearNod=now;rigNod(0.45)}
  const tb=(listening?0.25:0)+hearingNow*0.5+(speaking?R.open*0.25:0);R.brow+=(tb-R.brow)*Math.min(1,dt*6);
  /* gaze: to camera while listening or speaking; saccades when idle; up-aside while thinking */
  if(now>=R.saccNext){R.saccNext=now+0.6+Math.random()*(listening?2.6:1.8);
    if(listening||speaking)R.gazeT=[(Math.random()-.5)*0.25,(Math.random()-.5)*0.15];
    else if(R.state==="thinking")R.gazeT=[-0.7+(Math.random()-.5)*.2,-0.6];
    else R.gazeT=[(Math.random()-.5)*1.4,(Math.random()-.5)*0.7]}
  R.gaze[0]+=(R.gazeT[0]-R.gaze[0])*Math.min(1,dt*22);R.gaze[1]+=(R.gazeT[1]-R.gaze[1])*Math.min(1,dt*22);
  /* head micro-motion, listening tilt, nods, breathing */
  const t=now-R.t0,np=(now-R.nodAt)/0.42,nod=np>=0&&np<=1?Math.sin(Math.PI*np)*0.0065*R.nodAmt:0;
  R.head=[0.0016*Math.sin(t*0.61)+0.0009*Math.sin(t*1.73)+(speaking?0.0007*Math.sin(t*3.1):0),
          0.0012*Math.sin(t*0.83+1)+nod+(speaking?R.open*0.0012:0),
          0.006*Math.sin(t*0.47)+(listening?0.011:0)];
  R.breath=Math.sin(t*2*Math.PI*0.23)}
function rigFrame(ts){requestAnimationFrame(rigFrame);if(!RIG.ok)return;const now=ts/1000,dt=Math.min(0.05,RIG.last?now-RIG.last:0.016);RIG.last=now;
  rigStep(now,dt);const gl=RIG.gl,c=gl.canvas,dpr=Math.min(window.devicePixelRatio||1,2),w=Math.round(c.clientWidth*dpr),h=Math.round(c.clientHeight*dpr);
  if(!w||!h)return;if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  gl.viewport(0,0,w,h);const u=RIG.u,cv=rigCover(w,h);
  gl.uniform4f(u.uCover,cv[0],cv[1],cv[2],cv[3]);gl.uniform1f(u.uAsp,RIG.img.width/RIG.img.height);
  gl.uniform1f(u.uOpen,RIG.open);gl.uniform1f(u.uWide,RIG.wide);gl.uniform1f(u.uBlinkL,RIG.blinkL);gl.uniform1f(u.uBlinkR,RIG.blinkR);
  gl.uniform1f(u.uBrow,RIG.brow);gl.uniform1f(u.uBreath,RIG.breath);gl.uniform3f(u.uHead,RIG.head[0],RIG.head[1],RIG.head[2]);gl.uniform2f(u.uGaze,RIG.gaze[0],RIG.gaze[1]);
  gl.uniform2f(u.uLE,RIG_LM.le[0],RIG_LM.le[1]);gl.uniform2f(u.uRE,RIG_LM.re[0],RIG_LM.re[1]);gl.uniform2f(u.uMouth,RIG_LM.mouth[0],RIG_LM.mouth[1]);
  gl.uniform2f(u.uNeck,RIG_LM.neck[0],RIG_LM.neck[1]);gl.uniform2f(u.uHeadC,RIG_LM.head[0],RIG_LM.head[1]);gl.uniform2f(u.uHeadR,RIG_LM.headR[0],RIG_LM.headR[1]);
  gl.uniform1f(u.uMouthHW,RIG_LM.mouthHW);gl.uniform1f(u.uChin,RIG_LM.chin);gl.uniform1f(u.uBrowY,RIG_LM.browY);
  gl.drawArrays(gl.TRIANGLES,0,3);if(!RIG.shown){RIG.shown=true;const f=c.parentNode;if(f&&f.classList)f.classList.add("live")}}
/*RIG-END*/
