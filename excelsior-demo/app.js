// Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-20. Status: Built; Locally Tested (headless Chromium, software WebGL); not phone-verified.
// Run: served with index.html (ES modules; three.js r160 vendored in ./vendor, MIT). Works with: Android Chrome (WebGL 2).
// Questions or changes: bring them back to Hark. Always in beta. Show the work.
//
// Excelsior Terrain-Clay Engine v0.1. Her body IS the terrain mechanic: no prebuilt character mesh. A procedural rig (joints as groups)
// carries procedural lathe surfaces; each surface is covered by RIGID terraced clay plates with small gaps over a dark synth under-suit.
// Heightfield rule everywhere (skin and island): H = height in clay units, L = floor(H/Δh), Y = L·Δh shaped as plateau + sidewall + contour rim.
// Layer order each animation step: exoskeleton structure (pose) -> muscle deformation (breathing) -> expression rig (face presets, lids, mouth)
// -> terrain surface (plates slide, collide within their gap, settle into seams when she is still). Plates never stretch: no part is ever scaled.
import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";

const $ = id => document.getElementById(id);
const canvas = $("c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 80);
camera.position.set(0.15, 1.02, 3.75);

/* ---------------- sky, fog, light ---------------- */
{
  const c = document.createElement("canvas"); c.width = 4; c.height = 256; const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#2f7fd0"); gr.addColorStop(0.55, "#8fc6ee"); gr.addColorStop(1, "#e9f3f2");
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
}
scene.fog = new THREE.Fog(0xcfe6f2, 9, 30);
scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x5f7a45, 1.05));
const sun = new THREE.DirectionalLight(0xfff0dc, 2.3); sun.position.set(2.5, 4.5, 3.5); scene.add(sun);
const rim = new THREE.DirectionalLight(0x7fe9ff, 1.1); rim.position.set(-3, 2.2, -3.5); scene.add(rim);

/* ---------------- shared state ---------------- */
const S = { mode: "clay", exo: false, expr: "neutral", tool: "gesture", target: "skin", radius: 0.09, intensity: 1, paint: null,
  idle: true, deepBreath: false, lastUser: -1e9, wave: -1e9, blinkAt: 0, lastTouch: null, lastIslandTouch: null };
const SKIN_UNIT = 0.02;     // 1 clay unit on her skin = 2 cm; Δh = 0.25 unit = 5 mm per layer
const ISLAND_UNIT = 0.5;    // 1 clay unit on the island = 0.5 m; Δh = 0.25 unit = 12.5 cm per layer
const G = { uStep: { value: 0.25 }, uTime: { value: 0 }, uBoil: { value: 0 }, uBoilAmt: { value: 0 }, uBreath: { value: 0 }, uSettle: { value: 0 }, uWall: { value: 0.22 } };

/* ---------------- clay material (plates and smooth clay share one shader) ---------------- */
const NOISE = `
float h11(float n){return fract(sin(n*127.1)*43758.5453);}
float h31(vec3 p){p=fract(p*0.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
function clayMat(o) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: o.rough ?? 0.82, metalness: 0.0 });
  const U = Object.assign({}, G, {
    uUnit: { value: o.unit ?? SKIN_UNIT }, uC1: { value: new THREE.Color(o.c1) }, uC2: { value: new THREE.Color(o.c2) },
    uRim: { value: o.rim ?? 0.35 }, uGrain: { value: o.grain ?? 0.16 }, uSlide: { value: new THREE.Vector3() }, uGap: { value: o.gap ?? 0.006 }, uWallDark: { value: o.wallDark ?? 0.62 }
  });
  m.userData.U = U;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
uniform float uStep,uUnit,uBoil,uBoilAmt,uBreath,uSettle,uWall,uGap; uniform vec3 uSlide;
attribute float aDisp; attribute float aBase; attribute float aTop; attribute float aSeed; attribute float aBreathW; attribute vec3 aPN; attribute vec4 aTint; attribute vec2 aST;
varying float vH; varying float vTop; varying float vSeed; varying vec4 vTint; varying vec3 vObj; varying vec2 vST; ${NOISE}
float terraceY(float H){float x=H/uStep; float L=floor(x); float f=x-L; return (L+smoothstep(1.0-uWall,1.0,f))*uStep;}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
float H=aBase+aDisp+uBreath*aBreathW+uBoilAmt*(h11(aSeed*91.7+uBoil)-0.5);
vH=H; vTop=aTop; vSeed=aSeed; vTint=aTint; vObj=position; vST=aST;
transformed+=aPN*(terraceY(H)*uUnit*aTop);
vec3 sl=uSlide*(0.55+0.9*aSeed); sl-=aPN*dot(sl,aPN); float sm=length(sl); float lim=uGap*0.45; if(sm>lim) sl*=lim/sm;   // collide: never past half the gap
transformed+=sl*step(0.001,uGap) - aPN*(0.0009*uSettle*step(0.001,uGap));`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
uniform float uStep,uRim,uGrain,uWallDark,uWall; uniform vec3 uC1,uC2;
varying float vH; varying float vTop; varying float vSeed; varying vec4 vTint; varying vec3 vObj; varying vec2 vST; ${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
{ vec3 col=mix(uC1,uC2,vSeed); col*=1.0-uGrain*0.5+uGrain*vn(vObj*70.0);
  float x=vH/uStep; float f=fract(x); float L=floor(x);
  col*=0.95+0.05*mod(L,2.0);
  float rimLine=smoothstep(1.0-uWall-0.05,1.0-uWall,f)*(1.0-smoothstep(1.0-uWall*0.5,1.0,f));   // contour rim at each plateau edge
  col=mix(col,col*0.72,rimLine*uRim);
  float e=min(min(vST.x,1.0-vST.x),min(vST.y,1.0-vST.y)); col*=mix(1.0,1.07,(1.0-smoothstep(0.0,0.14,e))*step(-0.5,vST.x)*vTop);
  col=mix(col,vTint.rgb,vTint.a);
  col*=mix(uWallDark,1.0,vTop);
  diffuseColor.rgb=col; }`);
  };
  m.customProgramCacheKey = () => "clay-v1";
  return m;
}
function suitMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0x030407, roughness: 0.75, metalness: 0.0, emissive: 0x000000 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = G.uTime;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vObj2;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvObj2=position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uTime; varying vec3 vObj2;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
{ float ln=1.0-smoothstep(0.0,0.03,abs(fract(vObj2.y*3.0)-0.5)); float ln2=1.0-smoothstep(0.0,0.02,abs(fract(atan(vObj2.x,vObj2.z)*0.955)-0.5));
  totalEmissiveRadiance+=vec3(0.15,0.85,1.0)*max(ln,ln2)*(0.55+0.45*sin(uTime*2.2+vObj2.y*6.0))*1.1; }`);
  };
  m.customProgramCacheKey = () => "suit-v1";
  return m;
}
const C = { clay1: 0xd8bda7, clay2: 0xc4a48c, hair1: 0xeeeae6, hair2: 0xcfcbca, skin1: 0xf0c7aa, skin2: 0xeab99b, stone1: 0xe9e2d7, stone2: 0xcfc4b5 };

/* ---------------- geometry helpers ---------------- */
// A profile is [[r,y],...] from top to bottom (or bottom to top); sz squashes depth; u=0 faces front (+z).
function profileSampler(prof, sx = 1, sz = 1) {
  const acc = [0]; for (let i = 1; i < prof.length; i++) acc.push(acc[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const tot = acc[acc.length - 1];
  const at = v => { const s = Math.min(Math.max(v, 0), 1) * tot; let i = 1; while (i < acc.length - 1 && acc[i] < s) i++; const t = (s - acc[i - 1]) / Math.max(1e-9, acc[i] - acc[i - 1]); return [prof[i - 1][0] + (prof[i][0] - prof[i - 1][0]) * t, prof[i - 1][1] + (prof[i][1] - prof[i - 1][1]) * t]; };
  const P = (u, v) => { const [r, y] = at(v); return new THREE.Vector3(r * Math.sin(u) * sx, y, r * Math.cos(u) * sz); };
  const N = (u, v) => { const e = 1e-3; const a = P(u + e, v).sub(P(u - e, v)), b = P(u, v + e).sub(P(u, v - e)); let n = new THREE.Vector3().crossVectors(b, a);
    if (n.lengthSq() < 1e-14) { const p = P(u, v); n.set(p.x, 0, p.z); } n.normalize(); const p = P(u, v); if (n.x * p.x + n.z * p.z < -1e-6) n.negate(); return n; };
  return { P, N, at, tot };
}
// Smooth clay surface (head, hands, terraced domes, locks): per-vertex sculpt; aPN = its own normal; no rigid slide (uGap 0).
function smoothSurface(prof, { sx = 1, sz = 1, nu = 48, nv = 32, base = null, breath = 0 } = {}) {
  const ps = profileSampler(prof, sx, sz); const pos = [], nor = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * Math.PI * 2, v = j / nv; const p = ps.P(u, v), n = ps.N(u, v); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.computeVertexNormals();
  const n = pos.length / 3; const nn = g.getAttribute("normal").array;
  addClayAttrs(g, n, k => ({ base: base ? base(pos[3 * k], pos[3 * k + 1], pos[3 * k + 2]) : 0, top: 1, seed: 0.5 + 0.5 * Math.sin(k * 0.37), pn: [nn[3 * k], nn[3 * k + 1], nn[3 * k + 2]], breath, st: [-1, -1] }));
  return g;
}
function addClayAttrs(g, n, f) {
  const disp = new Float32Array(n), base = new Float32Array(n), top = new Float32Array(n), seed = new Float32Array(n), bw = new Float32Array(n), pn = new Float32Array(3 * n), tint = new Float32Array(4 * n), st = new Float32Array(2 * n);
  for (let k = 0; k < n; k++) { const a = f(k); base[k] = a.base; top[k] = a.top; seed[k] = a.seed; bw[k] = a.breath; pn.set(a.pn, 3 * k); st.set(a.st, 2 * k); }
  g.setAttribute("aDisp", new THREE.BufferAttribute(disp, 1)); g.setAttribute("aBase", new THREE.BufferAttribute(base, 1)); g.setAttribute("aTop", new THREE.BufferAttribute(top, 1));
  g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1)); g.setAttribute("aBreathW", new THREE.BufferAttribute(bw, 1)); g.setAttribute("aPN", new THREE.BufferAttribute(pn, 3));
  g.setAttribute("aTint", new THREE.BufferAttribute(tint, 4)); g.setAttribute("aST", new THREE.BufferAttribute(st, 2));
}
// RIGID PLATES over a lathe surface: brick-laid rows of rounded clay tiles with a gap; each tile is one rigid unit (top pillow + side walls).
function plateSurface(prof, { sx = 1, sz = 1, v0 = 0, v1 = 1, size = 0.07, gap = 0.0045, thick = 0.007, dome = 0.004, k = 5, strata = 3, breath = null, uSkip = null } = {}) {
  const ps = profileSampler(prof, sx, sz); const pos = [], idx = [], A = []; const plates = [];
  const rows = Math.max(1, Math.round((v1 - v0) * ps.tot / size));
  for (let r = 0; r < rows; r++) {
    const va = v0 + (v1 - v0) * r / rows, vb = v0 + (v1 - v0) * (r + 1) / rows, vm = (va + vb) / 2; const rm = ps.at(vm)[0];
    const circ = Math.PI * 2 * rm * (sx + sz) / 2; const cols = Math.max(3, Math.round(circ / (size * 1.15)));
    const off = (r % 2) * 0.5 + (Math.sin(r * 12.9) * 0.08); const jit = c => c + 0.22 * Math.sin(r * 7.31 + c * 3.17) * (c % cols === 0 ? 0 : 1);
    const dv = gap / ps.tot, du = gap / Math.max(0.01, rm * (sx + sz) / 2);
    for (let c = 0; c < cols; c++) {
      const ua = (jit(c) + off) / cols * Math.PI * 2, ub = (jit(c + 1) + off) / cols * Math.PI * 2, um = (ua + ub) / 2;
      if (uSkip && uSkip(um, vm)) continue;
      const u0 = ua + du / 2, u1 = ub - du / 2, w0 = va + dv / 2, w1 = vb - dv / 2;
      const seed = (Math.sin(r * 78.233 + c * 12.9898) * 43758.5453) % 1; const sd = Math.abs(seed);
      const pc = ps.P(um, vm), pnv = ps.N(um, vm);
      const baseH = Math.floor(sd * strata) * 0.25 + 0.02;   // stacked strata: plates sit 0–(strata-1) layers high
      const bw = breath ? breath(pc.x, pc.y, pc.z) : 0;
      const start = pos.length / 3;
      // top pillow k x k
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
        const s = i / (k - 1), t = j / (k - 1); const u = u0 + (u1 - u0) * s, v = w0 + (w1 - w0) * t; const p = ps.P(u, v), n = ps.N(u, v);
        const pill = (1 - Math.pow(2 * s - 1, 8)) * (1 - Math.pow(2 * t - 1, 8)); const h = thick * 0.45 + (thick * 0.55 + dome) * pill;
        pos.push(p.x + n.x * h, p.y + n.y * h, p.z + n.z * h); A.push([1, s, t]);
      }
      for (let j = 0; j < k - 1; j++) for (let i = 0; i < k - 1; i++) { const a = start + j * k + i, b = a + 1, c2 = a + k, d = c2 + 1; idx.push(a, c2, b, b, c2, d); }
      // side walls: border ring (top) + ring on the base surface (bottom)
      const ring = []; for (let i = 0; i < k; i++) ring.push([i, 0]); for (let j = 1; j < k; j++) ring.push([k - 1, j]); for (let i = k - 2; i >= 0; i--) ring.push([i, k - 1]); for (let j = k - 2; j > 0; j--) ring.push([0, j]);
      const wt = pos.length / 3;
      for (const [i, j] of ring) { const s = i / (k - 1), t = j / (k - 1); const u = u0 + (u1 - u0) * s, v = w0 + (w1 - w0) * t; const p = ps.P(u, v), n = ps.N(u, v); const h = thick * 0.45; pos.push(p.x + n.x * h, p.y + n.y * h, p.z + n.z * h); A.push([1, -1, -1]); }
      const wb = pos.length / 3;
      for (const [i, j] of ring) { const s = i / (k - 1), t = j / (k - 1); const u = u0 + (u1 - u0) * s, v = w0 + (w1 - w0) * t; const p = ps.P(u, v), n = ps.N(u, v); pos.push(p.x - n.x * 0.002, p.y - n.y * 0.002, p.z - n.z * 0.002); A.push([0, -1, -1]); }
      const L = ring.length; for (let q = 0; q < L; q++) { const a = wt + q, b = wt + (q + 1) % L, c2 = wb + q, d = wb + (q + 1) % L; idx.push(a, b, c2, b, d, c2); }
      const count = pos.length / 3 - start;
      for (let q = 0; q < count; q++) A[start + q].push(sd, baseH, bw, pnv.x, pnv.y, pnv.z);
      plates.push({ start, count, c: pc, n: pnv, h: 0, base: baseH });
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = pos.length / 3;
  addClayAttrs(g, n, q => { const a = A[q]; return { top: a[0], st: [a[1], a[2]], seed: a[3], base: a[4], breath: a[5], pn: [a[6], a[7], a[8]] }; });
  g.userData.plates = plates; return g;
}
function lathe(prof, sx = 1, sz = 1, nu = 40, nv = 24) { // plain under-suit surface
  const ps = profileSampler(prof, sx, sz); const pos = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = ps.P(i / nu * Math.PI * 2, j / nv); pos.push(p.x, p.y, p.z); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const limb = (len, r0, r1) => [[0.001, 0.0 + r0 * 0.2], [r0 * 0.85, -0.01], [r0, -len * 0.12], [(r0 + r1) / 2 * 1.02, -len * 0.5], [r1, -len * 0.88], [r1 * 0.8, -len + 0.004], [0.001, -len - r1 * 0.2]];
const terracedDome = (R, H, steps) => { const p = [[0.001, H]]; for (let i = 1; i <= steps; i++) { const r = R * Math.sqrt(i / steps), y = H * (1 - i / steps); p.push([r * 0.94, y + H / steps * 0.25]); p.push([r, y + H / steps * 0.12]); p.push([r, y]); } p.push([R * 0.9, -0.004]); p.push([0.001, -0.006]); return p; };

/* ---------------- the rig (exoskeleton structure) ---------------- */
const her = new THREE.Group(); scene.add(her);
const J = {}; const mk = (name, parent, x, y, z) => { const g = new THREE.Group(); g.name = name; g.position.set(x, y, z); parent.add(g); J[name] = g; return g; };
mk("hips", her, 0, 0.92, 0);
mk("chest", J.hips, 0, 0.27, 0); mk("neck", J.chest, 0, 0.22, -0.005); mk("head", J.neck, 0, 0.1, 0.005);
for (const s of [1, -1]) { const L = s > 0 ? "L" : "R";
  mk("shoulder" + L, J.chest, 0.178 * s, 0.185, -0.01); mk("elbow" + L, J["shoulder" + L], 0, -0.28, 0); mk("wrist" + L, J["elbow" + L], 0, -0.25, 0); mk("fingers" + L, J["wrist" + L], 0, -0.15, 0);
  mk("hip" + L, J.hips, 0.088 * s, -0.06, 0); mk("knee" + L, J["hip" + L], 0, -0.405, 0); mk("ankle" + L, J["knee" + L], 0, -0.41, 0); mk("toe" + L, J["ankle" + L], 0, -0.045, 0.16);
}
const parts = []; const pickables = []; const suit = suitMat();
function addPlates(name, parent, geo, cat = "body") {
  const m = clayMat(cat === "body" ? { c1: C.clay1, c2: C.clay2 } : { c1: C.stone1, c2: C.stone2 });
  const mesh = new THREE.Mesh(geo, m); mesh.name = name; parent.add(mesh); parts.push({ mesh, plates: geo.userData.plates, rigid: true, prev: new THREE.Vector3(), slide: new THREE.Vector3() }); pickables.push(mesh); return mesh;
}
function addSmooth(name, parent, geo, o) { const mesh = new THREE.Mesh(geo, clayMat(Object.assign({ gap: 0 }, o))); mesh.name = name; parent.add(mesh); parts.push({ mesh, rigid: false }); pickables.push(mesh); return mesh; }
function addSuit(geo, parent, pos) { const m = new THREE.Mesh(geo, suit); if (pos) m.position.copy(pos); parent.add(m); return m; }

// torso (hips-relative, depth squashed)
const TORSO = [[0.001, 0.535], [0.06, 0.525], [0.115, 0.49], [0.142, 0.45], [0.15, 0.40], [0.155, 0.34], [0.148, 0.29], [0.133, 0.22], [0.124, 0.16], [0.135, 0.09], [0.158, 0.03], [0.168, -0.02], [0.16, -0.07], [0.12, -0.115], [0.05, -0.14], [0.001, -0.145]];
addSuit(lathe(TORSO.map(([r, y]) => [r * 0.97, y]), 1, 0.66, 48, 30), J.hips);
const breathW = (x, y, z) => Math.max(0, Math.min(1, (y - 0.18) / 0.22)) * (z > 0 ? 1 : 0.5);
addPlates("torso", J.hips, plateSurface(TORSO, { sz: 0.68, v0: 0.045, v1: 0.96, size: 0.105, strata: 3, breath: (x, y, z) => breathW(x, y, z) * 0.6 }));
// chest pieces ride the chest joint (breathing moves them, never scales them)
for (const s of [1, -1]) {
  const b = addSmooth("bust" + (s > 0 ? "L" : "R"), J.chest, (() => { const g = smoothSurface(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI / 2; return [Math.max(0.001, 0.082 * Math.sin(a)), 0.052 * Math.cos(a)]; }).concat([[0.07, -0.01], [0.001, -0.012]]), { nu: 36, nv: 26, breath: 0.6, base: (x, y) => y * 9 }); g.rotateX(Math.PI / 2); return g; })(), { c1: C.clay1, c2: C.clay2, rim: 0.5 });
  b.position.set(0.072 * s, 0.05, 0.066); b.rotation.set(-0.18, 0.28 * s, 0);
  const pd = addSmooth("pauldron" + (s > 0 ? "L" : "R"), J["shoulder" + (s > 0 ? "L" : "R")], smoothSurface(terracedDome(0.072, 0.06, 4), { nu: 36, nv: 30 }), { c1: C.clay1, c2: C.clay2, rim: 0.5 });
  pd.position.set(0.012 * s, 0.02, 0); pd.rotation.z = -0.5 * s;
}
// cyan core
const core = new THREE.Group(); core.position.set(0, 0.125, 0.118); J.chest.add(core);
core.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.056, 0.02, 6).rotateX(Math.PI / 2), suit));
const coreHex = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8ff4ff, toneMapped: false })); coreHex.position.z = 0.006; core.add(coreHex);
const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.0045, 8, 6), new THREE.MeshBasicMaterial({ color: 0x35d6ff, toneMapped: false })); coreRing.position.z = 0.009; core.add(coreRing);
const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(160,250,255,1)"); r.addColorStop(0.35, "rgba(60,210,255,.55)"); r.addColorStop(1, "rgba(0,160,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); coreGlow.scale.set(0.13, 0.13, 1); coreGlow.position.z = 0.02; core.add(coreGlow);
// neck (synth)
addSuit(lathe([[0.001, 0.12], [0.05, 0.115], [0.046, 0.05], [0.056, 0.0], [0.07, -0.02], [0.001, -0.03]], 1, 0.95, 28, 10), J.neck);
// limbs
for (const s of [1, -1]) { const L = s > 0 ? "L" : "R";
  addSuit(lathe(limb(0.28, 0.043, 0.036).map(([r, y]) => [r * 0.92, y])), J["shoulder" + L]);
  addPlates("upperArm" + L, J["shoulder" + L], plateSurface(limb(0.28, 0.046, 0.039), { v0: 0.12, v1: 0.9, size: 0.085, strata: 2 }));
  addSuit(new THREE.SphereGeometry(0.038, 20, 14), J["elbow" + L]);
  addSuit(lathe(limb(0.25, 0.036, 0.027).map(([r, y]) => [r * 0.92, y])), J["elbow" + L]);
  addPlates("forearm" + L, J["elbow" + L], plateSurface(limb(0.25, 0.039, 0.03), { v0: 0.12, v1: 0.9, size: 0.075, strata: 2 }));
  addSuit(new THREE.SphereGeometry(0.028, 16, 12), J["wrist" + L]);
  const hand = addSmooth("hand" + L, J["wrist" + L], smoothSurface([[0.001, 0.0], [0.024, -0.01], [0.032, -0.05], [0.03, -0.1], [0.02, -0.14], [0.001, -0.15]], { sz: 0.52, nu: 28, nv: 20 }), { c1: C.clay1, c2: C.clay2 });
  const th = addSmooth("thumb" + L, J["wrist" + L], smoothSurface([[0.001, 0], [0.011, -0.01], [0.01, -0.05], [0.001, -0.058]], { nu: 14, nv: 8 }), { c1: C.clay1, c2: C.clay2 });
  th.position.set(0.012 * -s, -0.035, 0.016); th.rotation.set(0.5, 0, 0.45 * -s); hand.rotation.y = 0;
  addSuit(new THREE.SphereGeometry(0.075, 24, 16), J["hip" + L]);
  addSuit(lathe(limb(0.405, 0.073, 0.05).map(([r, y]) => [r * 0.93, y])), J["hip" + L]);
  addPlates("thigh" + L, J["hip" + L], plateSurface(limb(0.405, 0.079, 0.052), { v0: 0.1, v1: 0.92, size: 0.1, strata: 3 }));
  addSuit(new THREE.SphereGeometry(0.052, 20, 14), J["knee" + L]);
  addSuit(lathe(limb(0.41, 0.05, 0.031).map(([r, y]) => [r * 0.93, y])), J["knee" + L]);
  addPlates("shin" + L, J["knee" + L], plateSurface(limb(0.41, 0.054, 0.034), { v0: 0.1, v1: 0.92, size: 0.085, strata: 2 }));
  addSuit(new THREE.SphereGeometry(0.036, 16, 12), J["ankle" + L]);
  const foot = addSmooth("foot" + L, J["ankle" + L], (() => { const g = smoothSurface(terracedDome(0.05, 0.05, 3).map(([r, y]) => [r, y]), { sz: 1, nu: 28, nv: 24 }); g.rotateX(Math.PI / 2); g.scale(0.85, 0.75, 2.1); return g; })(), { c1: C.clay1, c2: C.clay2, rim: 0.5 });
  foot.position.set(0, -0.038, 0.035);
}

/* ---------------- head: smooth warm skin (expression terrain presets), eyes, lids, brows, mouth ---------------- */
const HEAD = [[0.001, 0.235], [0.045, 0.228], [0.078, 0.205], [0.097, 0.17], [0.103, 0.13], [0.1, 0.095], [0.092, 0.06], [0.077, 0.03], [0.055, 0.0], [0.03, -0.018], [0.001, -0.024]];
const headGeo = smoothSurface(HEAD, { sz: 1.06, nu: 56, nv: 40 });
J.head.scale.setScalar(1.12);   // stylized proportion, set once (never animated)
const headMesh = addSmooth("head", J.head, headGeo, { c1: C.skin1, c2: C.skin2, rim: 0.18, grain: 0.05, rough: 0.62, wallDark: 1 });
const face = new THREE.Group(); J.head.add(face);
const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.25 });
const irisMat = new THREE.MeshBasicMaterial({ color: 0x3fdcff, toneMapped: false }), pupilMat = new THREE.MeshBasicMaterial({ color: 0x061820 }), hiMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const lidMat = new THREE.MeshStandardMaterial({ color: 0xe8b597, roughness: 0.6 }), lashMat = new THREE.MeshStandardMaterial({ color: 0x2a2226, roughness: 0.6 });
const eyes = {}, lids = {};
for (const s of [1, -1]) { const L = s > 0 ? "L" : "R"; const eg = new THREE.Group(); eg.position.set(0.04 * s, 0.106, 0.075); face.add(eg); J["eye" + L] = eg;
  eg.add(new THREE.Mesh(new THREE.SphereGeometry(0.0285, 24, 18), eyeWhite));
  const ir = new THREE.Group(); eg.add(ir); eyes[L] = ir;
  const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0185, 28), irisMat); iris.position.z = 0.0282; ir.add(iris);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.0172, 0.0192, 28), new THREE.MeshBasicMaterial({ color: 0x0a5f7a })); ring.position.z = 0.02825; ir.add(ring);
  const pu = new THREE.Mesh(new THREE.CircleGeometry(0.0072, 20), pupilMat); pu.position.z = 0.0284; ir.add(pu);
  const hi = new THREE.Mesh(new THREE.CircleGeometry(0.0034, 12), hiMat); hi.position.set(0.005, 0.006, 0.0286); ir.add(hi);
  const lid = new THREE.Group(); eg.add(lid); lids[L] = lid;
  lid.add(new THREE.Mesh(new THREE.SphereGeometry(0.0303, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidMat));
  const lash = new THREE.Mesh(new THREE.TorusGeometry(0.0303, 0.0026, 6, 20, Math.PI), lashMat); lash.rotation.x = Math.PI / 2; lid.add(lash);
  const lower = new THREE.Mesh(new THREE.SphereGeometry(0.0296, 20, 8, 0, Math.PI * 2, Math.PI * 0.74, Math.PI * 0.26), lidMat); eg.add(lower);
  const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0042, 0.03, 4, 8), new THREE.MeshStandardMaterial({ color: 0x6d6670, roughness: 0.7 }));
  brow.rotation.z = Math.PI / 2 + 0.16 * s; brow.position.set(0.042 * s, 0.148, 0.094); face.add(brow); J["brow" + L] = brow;
}
const nose = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), new THREE.MeshStandardMaterial({ color: 0xecbd9f, roughness: 0.6 })); nose.scale.set(0.8, 1.1, 0.9); nose.position.set(0, 0.075, 0.104); face.add(nose);
const lipMat = new THREE.MeshStandardMaterial({ color: 0x7a5248, roughness: 0.5 }); const mouthInMat = new THREE.MeshBasicMaterial({ color: 0x2a1614 });
let mouthMesh = null, mouthIn = null, mouthKey = "";
const mouthJ = new THREE.Group(); mouthJ.position.set(0, 0.044, 0.0915); face.add(mouthJ); J.mouth = mouthJ;
function buildMouth(smile, open) {
  const key = smile.toFixed(2) + "|" + open.toFixed(2); if (key === mouthKey) return; mouthKey = key;
  if (mouthMesh) { mouthJ.remove(mouthMesh); mouthMesh.geometry.dispose(); } if (mouthIn) { mouthJ.remove(mouthIn); mouthIn.geometry.dispose(); mouthIn = null; }
  const w = 0.021 - open * 0.008; const pts = [];
  if (open > 0.15) { for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * (0.009 + 0.004 * open), Math.sin(a) * 0.014 * open - 0.004 * open, -Math.abs(Math.cos(a)) * 0.004)); }
    mouthMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 40, 0.0028, 6, true), lipMat);
    mouthIn = new THREE.Mesh(new THREE.CircleGeometry(1, 24), mouthInMat); mouthIn.scale.set(0.009 + 0.004 * open, 0.014 * open, 1); mouthIn.position.set(0, -0.004 * open, -0.002); mouthJ.add(mouthIn);
  } else { for (let i = 0; i <= 12; i++) { const t = i / 12 * 2 - 1; pts.push(new THREE.Vector3(t * w, smile * 0.009 * (t * t) - smile * 0.004, -t * t * 0.009)); }
    mouthMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0036, 8, false), lipMat); }
  mouthJ.add(mouthMesh);
}
J.jaw = new THREE.Group(); J.jaw.position.set(0, 0.02, 0.02); face.add(J.jaw);

/* ---------------- hair: chunky rigid clay locks that sway (rotation only) ---------------- */
const hair = new THREE.Group(); J.head.add(hair); const locks = [];
const hairMat = () => clayMat({ c1: C.hair1, c2: C.hair2, unit: 0.006, gap: 0, rim: 0.45, grain: 0.1, rough: 0.7 });
{ const capG = smoothSurface([[0.001, 0.25], [0.06, 0.24], [0.095, 0.21], [0.112, 0.16], [0.116, 0.11], [0.11, 0.06], [0.001, 0.05]], { sz: 1.08, nu: 48, nv: 20, base: (x, y) => y * 4 });
  // cut the face window out of the cap: drop triangles in front below the hairline
  const p = capG.getAttribute("position"), ix = capG.getIndex().array, keep = [];
  for (let i = 0; i < ix.length; i += 3) { let front = 0; for (let q = 0; q < 3; q++) { const v = ix[i + q]; const x = p.getX(v), y = p.getY(v), z = p.getZ(v); if (z > 0.035 && y < 0.185 && Math.abs(x) < 0.088) front++; } if (front < 1) keep.push(ix[i], ix[i + 1], ix[i + 2]); }
  capG.setIndex(keep); addSmooth("hairCap", hair, capG, { c1: C.hair1, c2: C.hair2, unit: 0.006, rim: 0.45, grain: 0.1, rough: 0.7 }); }
function lockGeo(len, r0, bendOut, bendSide) {
  const g = smoothSurface([[0.001, 0.004], [r0 * 0.9, -0.006], [r0, -len * 0.15], [r0 * 0.85, -len * 0.55], [r0 * 0.55, -len * 0.85], [0.002, -len]], { sz: 0.6, nu: 10, nv: 11, base: (x, y) => -y / len * 1.6 });
  const p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const t = -p.getY(i) / len; p.setZ(i, p.getZ(i) + bendOut * t * t); p.setX(i, p.getX(i) + bendSide * t * t); } g.computeVertexNormals(); return g;
}
function addLock(phi, theta, len, r0, tilt, bendOut, bendSide, phase) {
  const piv = new THREE.Group(); const R = 0.108; piv.position.set(R * Math.sin(theta) * Math.sin(phi), 0.12 + R * Math.cos(theta) * 0.9, R * Math.sin(theta) * Math.cos(phi) * 1.08);
  piv.rotation.order = "YXZ"; piv.rotation.y = phi; piv.rotation.x = -tilt; hair.add(piv);
  const m = new THREE.Mesh(lockGeo(len, r0, bendOut, bendSide), hairMat()); piv.add(m); parts.push({ mesh: m, rigid: false }); pickables.push(m);
  locks.push({ piv, phase, bx: piv.rotation.x, bz: piv.rotation.z });
}
for (let i = 0; i < 34; i++) { const phi = Math.PI * (0.36 + 1.28 * i / 33); addLock(phi, 0.75 + 0.3 * Math.abs(Math.sin(i * 1.7)), 0.24 + 0.05 * Math.sin(i * 2.3), 0.04, 0.16 + 0.06 * Math.sin(i), 0.03, 0.012 * Math.sin(i * 3.1), i * 0.7); }
for (let i = 0; i < 12; i++) { const phi = Math.PI * (-0.42 + 0.84 * i / 11) + Math.PI; addLock(phi, 0.4 + 0.1 * Math.sin(i * 1.3), 0.2 + 0.04 * Math.cos(i), 0.044, 0.3, 0.035, 0.0, i * 1.3 + 3); }
for (const s of [1, -1]) for (let i = 0; i < 3; i++) addLock(s * (0.95 + i * 0.16), 0.75 + i * 0.12, 0.2 - i * 0.02, 0.034, 0.1, 0.02, -s * 0.012, i + (s > 0 ? 0 : 2));
for (let i = 0; i < 6; i++) { const phi = (i / 5 - 0.5) * 1.2; addLock(phi, 0.3 + 0.08 * Math.abs(phi), 0.13 + 0.02 * Math.sin(i), 0.03, 0.9, 0.02, (phi > 0 ? 1 : -1) * 0.04, i * 0.9 + 5); }

/* ---------------- island (heightfield H(x,z), terraced) ---------------- */
const ISL = { n: 100, size: 7.0 }; const ivn = (ISL.n + 1) * (ISL.n + 1);
const iH = new Float32Array(ivn), iH0 = new Float32Array(ivn);
const iGeo = new THREE.PlaneGeometry(ISL.size, ISL.size, ISL.n, ISL.n); iGeo.rotateX(-Math.PI / 2);
const ipos = iGeo.getAttribute("position"); const iCol = new Float32Array(ivn * 3); iGeo.setAttribute("color", new THREE.BufferAttribute(iCol, 3));
const hsh = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn2 = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy; const a = hsh(ix, iy), b = hsh(ix + 1, iy), c = hsh(ix, iy + 1), d = hsh(ix + 1, iy + 1); const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
for (let i = 0; i < ivn; i++) { const x = ipos.getX(i), z = ipos.getZ(i); const r = Math.hypot(x, z * 1.15) * (1 + 0.12 * (vn2(x * 1.3, z * 1.3) - 0.5));
  const mask = 1 - smooth(2.0, 3.2, r);
  let h = 0.16 + 0.35 * (vn2(x * 0.9 + 5, z * 0.9) - 0.5) + 2.3 * Math.exp(-((x - 0.6) ** 2 + (z + 3.2) ** 2) / 0.9) + 1.5 * Math.exp(-((x + 1.6) ** 2 + (z + 1.8) ** 2) / 0.7) + 0.7 * Math.exp(-((x + 2.0) ** 2 + (z - 0.3) ** 2) / 0.5);
  const plateau = smooth(0.55, 0.95, Math.hypot(x, z)); h = 0.1 * (1 - plateau) + h * plateau;
  iH0[i] = iH[i] = mask * h - (1 - mask) * 1.2; }
function smooth(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
const iStep = { value: 0.25 };
const tY = H => { const x = H / iStep.value, L = Math.floor(x), f = x - L; return (L + smooth(1 - G.uWall.value, 1, f)) * iStep.value * ISLAND_UNIT; };
const levelOf = H => Math.floor(H / iStep.value);
function islandRefresh(list) {
  const n1 = ISL.n + 1; const all = !list;
  const idx = all ? null : new Set(); if (!all) for (const i of list) { idx.add(i); for (const d of [1, -1, n1, -n1]) if (i + d >= 0 && i + d < ivn) idx.add(i + d); }
  const go = i => { ipos.setY(i, tY(iH[i])); const L = levelOf(iH[i]); let lower = false; for (const d of [1, -1, n1, -n1]) { const j = i + d; if (j >= 0 && j < ivn && levelOf(iH[j]) < L) lower = true; }
    const y = tY(iH[i]); let c;
    if (y < -0.36) c = [0.62, 0.5, 0.3]; else { const g = 0.08 * ((L % 2 + 2) % 2); c = [0.07 + g * 0.3, 0.26 + g, 0.05]; }
    if (lower && y >= -0.36) c = [0.22, 0.42, 0.1];    // contour rim: the plateau edge
    iCol.set(c, 3 * i); };
  if (all) for (let i = 0; i < ivn; i++) go(i); else for (const i of idx) go(i);
  ipos.needsUpdate = true; iGeo.getAttribute("color").needsUpdate = true;
}
const islandMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true });
islandMat.onBeforeCompile = sh => {
  sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP2;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWP2=(modelMatrix*vec4(transformed,1.0)).xyz;");
  sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP2;")
    .replace("#include <color_fragment>", `#include <color_fragment>
{ vec3 nW=normalize(cross(dFdx(vWP2),dFdy(vWP2))); float side=1.0-smoothstep(0.55,0.8,abs(nW.y));
  vec3 cliff=mix(vec3(0.46,0.29,0.17),vec3(0.36,0.21,0.12),step(0.5,fract(vWP2.y*16.0)));
  diffuseColor.rgb=mix(diffuseColor.rgb,cliff,side); }`);
};
islandMat.customProgramCacheKey = () => "island-v1";
const island = new THREE.Mesh(iGeo, islandMat); scene.add(island); islandRefresh();
const water = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3f9fc4, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.93 }));
water.position.y = -0.4; scene.add(water);
const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.34, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(0,0,0,.45)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(), transparent: true, depthWrite: false }));
shadow.position.y = 0.006; scene.add(shadow);
function groundAt(x, z) { const n1 = ISL.n + 1; const i = Math.round((x / ISL.size + 0.5) * ISL.n), j = Math.round((z / ISL.size + 0.5) * ISL.n); const k = Math.max(0, Math.min(ivn - 1, j * n1 + i)); return tY(iH[k]); }
// lighthouse (terraced stone clay) + trees
const lh = new THREE.Group(); scene.add(lh);
{ const tower = smoothSurface([[0.001, 1.3], [0.13, 1.3], [0.13, 1.26], [0.09, 1.25], [0.1, 0.9], [0.115, 0.5], [0.15, 0.08], [0.18, 0.02], [0.001, 0.0]], { nu: 28, nv: 22, base: (x, y) => y * 3.2 });
  const tm = new THREE.Mesh(tower, clayMat({ c1: C.stone1, c2: C.stone2, unit: 0.03, gap: 0, rim: 0.55 })); lh.add(tm);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 12), new THREE.MeshBasicMaterial({ color: 0x9ff6ff, toneMapped: false })); lamp.position.y = 1.39; lh.add(lamp);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.2, 12), suit); roof.position.y = 1.57; lh.add(roof);
  const lg = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); lg.scale.set(0.9, 0.9, 1); lg.position.y = 1.39; lh.add(lg); lh.userData.glow = lg; }
const trees = new THREE.Group(); scene.add(trees);
const treeSpots = [[-1.3, -0.6], [-0.9, -1.4], [0.5, -1.5], [1.9, -0.9], [-2.2, -0.9], [2.3, 0.3], [-1.9, 0.9], [0.4, -2.6], [-0.4, -2.4], [-1.5, -2.9]];
const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f8f3a, roughness: 0.8, flatShading: true }), trunkMat = new THREE.MeshStandardMaterial({ color: 0x7a5a3c, roughness: 0.9 });
for (const [x, z] of treeSpots) { const t = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.22, 7), trunkMat); tr.position.y = 0.11; t.add(tr);
  for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13 - k * 0.025, 0), leafMat); l.position.y = 0.26 + k * 0.1; t.add(l); } t.userData.xz = [x, z]; trees.add(t); }
function placeProps() { lh.position.set(0.6, groundAt(0.6, -3.2) - 0.02, -3.2); lh.scale.setScalar(0.75); for (const t of trees.children) { const [x, z] = t.userData.xz; t.position.set(x, groundAt(x, z), z); t.visible = groundAt(x, z) > -0.3; } her.position.y = groundAt(0, 0); shadow.position.y = her.position.y + 0.006; }
placeProps();

/* ---------------- Exoshear (cyan exoskeleton wireframe; hidden by default) ---------------- */
const EXO_POINTS = { cervical: "neck", "shoulder L": "shoulderL", "shoulder R": "shoulderR", "spinal (lumbar)": "hips", "spinal (thoracic)": "chest", "hip L": "hipL", "hip R": "hipR", "knee L": "kneeL", "knee R": "kneeR", "ankle L": "ankleL", "ankle R": "ankleR", "eye L": "eyeL", "eye R": "eyeR", mouth: "mouth", jaw: "jaw" };
const EXO_LINKS = [["hips", "chest"], ["chest", "neck"], ["neck", "head"], ["chest", "shoulderL"], ["chest", "shoulderR"], ["shoulderL", "elbowL"], ["elbowL", "wristL"], ["wristL", "fingersL"], ["shoulderR", "elbowR"], ["elbowR", "wristR"], ["wristR", "fingersR"],
  ["hips", "hipL"], ["hips", "hipR"], ["hipL", "kneeL"], ["kneeL", "ankleL"], ["ankleL", "toeL"], ["hipR", "kneeR"], ["kneeR", "ankleR"], ["ankleR", "toeR"], ["head", "eyeL"], ["head", "eyeR"], ["head", "jaw"], ["jaw", "mouth"], ["hipL", "hipR"], ["shoulderL", "shoulderR"]];
const exo = new THREE.Group(); exo.visible = false; scene.add(exo);
const exoMatL = new THREE.LineBasicMaterial({ color: 0x46e6ff, transparent: true, opacity: 0.95, depthTest: false, toneMapped: false });
const exoLinePos = new Float32Array(EXO_LINKS.length * 6); const exoLines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(exoLinePos, 3)), exoMatL); exoLines.renderOrder = 999; exoLines.frustumCulled = false; exo.add(exoLines);
const exoNodes = []; const nodeMat = new THREE.MeshBasicMaterial({ color: 0x7ff3ff, wireframe: true, depthTest: false, transparent: true, toneMapped: false });
for (const [label, j] of Object.entries(EXO_POINTS)) { const big = !/eye|mouth|jaw/.test(label); const m = new THREE.Mesh(new THREE.OctahedronGeometry(big ? 0.028 : 0.014, 0), nodeMat); m.renderOrder = 1000; m.userData.j = j; exo.add(m); exoNodes.push(m); }
const ribs = []; for (let i = 0; i < 4; i++) { const r = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(new THREE.EllipseCurve(0, 0, 0.13 - i * 0.008, 0.085 - i * 0.004).getPoints(28).map(p => new THREE.Vector3(p.x, 0, p.y))), exoMatL); r.position.set(0, 0.02 + i * 0.045, 0); r.renderOrder = 999; J.chest.add(r); ribs.push(r); r.visible = false; }
const spineDots = []; for (let i = 0; i < 9; i++) { const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.009, 0), nodeMat); d.renderOrder = 1000; exo.add(d); spineDots.push(d); }
const wp = new THREE.Vector3(), wq = new THREE.Vector3();
function updateExo() {
  if (!exo.visible) return;
  EXO_LINKS.forEach(([a, b], i) => { J[a].getWorldPosition(wp); J[b].getWorldPosition(wq); exoLinePos.set([wp.x, wp.y, wp.z, wq.x, wq.y, wq.z], i * 6); });
  exoLines.geometry.getAttribute("position").needsUpdate = true;
  for (const m of exoNodes) { J[m.userData.j].getWorldPosition(m.position); m.rotation.y += 0.02; }
  J.hips.getWorldPosition(wp); J.neck.getWorldPosition(wq); spineDots.forEach((d, i) => d.position.lerpVectors(wp, wq, i / 8));
}
function setExo(on) { S.exo = on; exo.visible = on; ribs.forEach(r => r.visible = on); sel("exo", on ? "overlay" : "hidden"); }

/* ---------------- sculpt units: rigid plates (per plate) and smooth clay (per vertex) ---------------- */
const units = [];   // {mesh, start, count, c(local), h, base, tint:[r,g,b,a], disp attr}
for (const p of parts) { const g = p.mesh.geometry; if (p.rigid) for (const pl of p.plates) units.push({ mesh: p.mesh, start: pl.start, count: pl.count, c: pl.c, h: 0, tint: [0, 0, 0, 0] });
  else { const pos = g.getAttribute("position"); for (let i = 0; i < pos.count; i++) units.push({ mesh: p.mesh, start: i, count: 1, c: new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)), h: 0, tint: [0, 0, 0, 0] }); } }
const headUnits = units.filter(u => u.mesh === headMesh);
function writeUnit(u) { const d = u.mesh.geometry.getAttribute("aDisp"), t = u.mesh.geometry.getAttribute("aTint"); for (let q = 0; q < u.count; q++) { d.array[u.start + q] = u.h; t.array.set(u.tint, 4 * (u.start + q)); } d.needsUpdate = true; t.needsUpdate = true; }
function unitsNear(worldP, R) { const out = []; const lp = new THREE.Vector3(); const inv = new Map();
  for (const u of units) { let m = inv.get(u.mesh); if (!m) { m = u.mesh.matrixWorld; inv.set(u.mesh, m); } lp.copy(u.c).applyMatrix4(m); const d = lp.distanceTo(worldP); if (d < R) out.push({ u, w: Math.pow(1 - d / R, 2), p: lp.clone() }); } return out; }
const dH = () => G.uStep.value;
function applyTool(list, tool, amt, nbR) {
  if (!list.length) return;
  const mean = list.reduce((a, x) => a + x.u.h * x.w, 0) / list.reduce((a, x) => a + x.w, 0);
  const nb = (x) => { let s = 0, n = 0, mx = -1e9, mn = 1e9; for (const y of list) { if (y === x) continue; const d = y.p.distanceTo(x.p); if (d < nbR) { s += y.u.h; n++; mx = Math.max(mx, y.u.h); mn = Math.min(mn, y.u.h); } } return n ? { avg: s / n, mx, mn } : { avg: x.u.h, mx: x.u.h, mn: x.u.h }; };
  const next = list.map(x => { const h = x.u.h, w = x.w * amt; switch (tool) {
    case "raise": return h + 0.09 * w; case "lower": return h - 0.09 * w;
    case "flatten": return h + (mean - h) * Math.min(1, 0.35 * w);
    case "smooth": return h + (nb(x).avg - h) * Math.min(1, 0.5 * w);
    case "terrace": return h + (Math.round(h / dH()) * dH() - h) * Math.min(1, 0.6 * w);
    case "erode": { const n = nb(x); return h > n.avg ? h - Math.min(h - n.avg, 0.05 * w) - 0.01 * w * Math.random() : h - 0.004 * w * Math.random(); }
    case "expand": { const n = nb(x); return h + Math.max(0, n.mx - h) * Math.min(1, 0.45 * w); }
    case "contract": { const n = nb(x); return h - Math.max(0, h - n.mn) * Math.min(1, 0.45 * w); }
    default: return h; } });
  list.forEach((x, i) => { x.u.h = Math.max(-0.8, Math.min(2.5, next[i])); writeUnit(x.u); });
}
function paintUnits(list, col) { for (const x of list) { const a = Math.min(1, x.u.tint[3] + 0.4 * x.w); x.u.tint = [col.r, col.g, col.b, a]; writeUnit(x.u); } }
function resetSkin() { for (const u of units) { u.h = 0; u.tint = [0, 0, 0, 0]; writeUnit(u); } exprDisp.fill(0); }
// island tools on the grid
function islandNear(worldP, R) { const out = []; const n1 = ISL.n + 1; const cell = ISL.size / ISL.n; const ci = Math.round((worldP.x / ISL.size + 0.5) * ISL.n), cj = Math.round((worldP.z / ISL.size + 0.5) * ISL.n); const rc = Math.ceil(R / cell);
  for (let j = cj - rc; j <= cj + rc; j++) for (let i = ci - rc; i <= ci + rc; i++) { if (i < 0 || j < 0 || i > ISL.n || j > ISL.n) continue; const k = j * n1 + i; const x = ipos.getX(k), z = ipos.getZ(k); const d = Math.hypot(x - worldP.x, z - worldP.z); if (d < R) out.push({ k, w: Math.pow(1 - d / R, 2) }); } return out; }
function islandTool(list, tool, amt) {
  if (!list.length) return; const n1 = ISL.n + 1; const mean = list.reduce((a, x) => a + iH[x.k] * x.w, 0) / list.reduce((a, x) => a + x.w, 0);
  const nb = k => { let s = 0, n = 0, mx = -1e9, mn = 1e9; for (const d of [1, -1, n1, -n1, n1 + 1, n1 - 1, -n1 + 1, -n1 - 1]) { const j = k + d; if (j >= 0 && j < ivn) { s += iH[j]; n++; mx = Math.max(mx, iH[j]); mn = Math.min(mn, iH[j]); } } return { avg: s / n, mx, mn }; };
  const next = list.map(({ k, w: w0 }) => { const h = iH[k], w = w0 * amt; switch (tool) {
    case "raise": return h + 0.08 * w; case "lower": return h - 0.08 * w; case "flatten": return h + (mean - h) * Math.min(1, 0.3 * w);
    case "smooth": return h + (nb(k).avg - h) * Math.min(1, 0.5 * w); case "terrace": return h + ((Math.floor(h / iStep.value) + 0.5) * iStep.value - h) * Math.min(1, 0.5 * w);
    case "erode": { const n = nb(k); return h > n.avg ? h - Math.min(h - n.avg, 0.04 * w) - 0.01 * w * Math.random() : h; }
    case "expand": return h + Math.max(0, nb(k).mx - h) * Math.min(1, 0.4 * w); case "contract": return h - Math.max(0, h - nb(k).mn) * Math.min(1, 0.4 * w);
    case "restore": return h + (iH0[k] - h) * Math.min(1, 0.25 * w); default: return h; } });
  list.forEach((x, i) => iH[x.k] = Math.max(-1.6, Math.min(4.5, next[i]))); islandRefresh(list.map(x => x.k));
  const ctr = list.reduce((a, b) => (b.w > a.w ? b : a)); showMath(ctr.k);
}
function showMath(k) { const n1 = ISL.n + 1; const H = iH[k], L = levelOf(H), Y = L * iStep.value; let D = 0; for (const d of [1, -1, n1, -n1]) { const j = k + d; if (j >= 0 && j < ivn) D = Math.max(D, Math.abs(levelOf(iH[j]) - L) * iStep.value); }
  $("math").textContent = `H = H(x,z) = ${H.toFixed(3)} u   (x ${ipos.getX(k).toFixed(2)} m, z ${ipos.getZ(k).toFixed(2)} m)\nΔh = ${iStep.value.toFixed(2)} u   (1 u = ${ISLAND_UNIT} m on the island)\nL = floor(H/Δh) = ${L}\nY = L·Δh = ${Y.toFixed(2)} u = ${(Y * ISLAND_UNIT).toFixed(3)} m\ncliff D = max |Li − Lj|·Δh = ${D.toFixed(2)} u (4 neighbours)\nshape: plateau, sidewall (last ${(G.uWall.value * 100).toFixed(0)}% of a layer), contour rim`; }
function showSkinMath(list) { if (!list.length) return; const x = list.reduce((a, b) => (b.w > a.w ? b : a)); const H = x.u.h; const L = Math.floor(H / dH());
  $("math").textContent = `her skin (rigid plates + smooth clay)\nH (sculpt) = ${H.toFixed(3)} u + plate strata   (1 u = ${SKIN_UNIT * 100} cm on her skin)\nΔh = ${dH().toFixed(3)} u = ${(dH() * SKIN_UNIT * 1000).toFixed(1)} mm\nL = floor(H/Δh) = ${L}\nY = L·Δh = ${(L * dH()).toFixed(3)} u\nplates touched: ${list.length}`; }

/* ---------------- touch: slide on her skin (up raises, down lowers); elsewhere turns the view ---------------- */
const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2(); let drag = null; const downs = new Set();
function pick(e, objs) { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); return ray.intersectObjects(objs, false)[0] || null; }
canvas.addEventListener("pointerdown", e => {
  downs.add(e.pointerId); S.lastUser = performance.now();
  if (downs.size > 1) { drag = null; controls.enabled = true; return; }
  const herHit = pick(e, pickables); const islHit = pick(e, [island]);
  if (S.target === "island" && islHit && (!herHit || islHit.distance < herHit.distance)) { drag = { kind: "island", id: e.pointerId, y: e.clientY }; controls.enabled = false; stroke(e, 0); return; }
  if (herHit) { drag = { kind: "skin", id: e.pointerId, y: e.clientY }; controls.enabled = false; stroke(e, 0); }
}, { capture: true });
canvas.addEventListener("pointermove", e => { if (!drag || e.pointerId !== drag.id) return; const dy = drag.y - e.clientY; drag.y = e.clientY; stroke(e, dy); });
const endDrag = e => { downs.delete(e.pointerId); if (drag && e.pointerId === drag.id) { drag = null; controls.enabled = true; } };
canvas.addEventListener("pointerup", endDrag); canvas.addEventListener("pointercancel", endDrag);
function stroke(e, dy) {
  S.lastUser = performance.now(); let tool = S.tool, amt = S.intensity;
  if (tool === "gesture") { if (Math.abs(dy) < 0.5) return; tool = dy > 0 ? "raise" : "lower"; amt = S.intensity * Math.min(3, Math.abs(dy) / 6); }
  if (drag.kind === "island") { const h = pick(e, [island]); if (!h) return; S.lastIslandTouch = h.point.clone(); if (tool === "paint") return; islandTool(islandNear(h.point, S.radius * 7), tool, amt); placeProps(); return; }
  const h = pick(e, pickables); if (!h) return; S.lastTouch = h.point.clone(); her.updateMatrixWorld(true);
  const list = unitsNear(h.point, S.radius);
  if (tool === "paint") { if (S.paint) paintUnits(list, S.paint); return; }
  applyTool(list, tool, amt, S.radius * 0.45); showSkinMath(list);
}
function voiceStroke(tool) {
  her.updateMatrixWorld(true);
  if (S.target === "island") { const p = S.lastIslandTouch || new THREE.Vector3(0.8, 0, 0.7); for (let i = 0; i < 4; i++) islandTool(islandNear(p, S.radius * 7), tool, 1.2); placeProps(); return; }
  const p = S.lastTouch || (() => { const v = new THREE.Vector3(); J.chest.localToWorld(v.set(0.0, 0.08, 0.1)); return v; })();
  for (let i = 0; i < 4; i++) applyTool(unitsNear(p, S.radius), tool, 1.2, S.radius * 0.45); showSkinMath(unitsNear(p, S.radius));
}

/* ---------------- controls (user orbit/pinch only; no camera animation) ---------------- */
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.95, 0); controls.enableDamping = true; controls.dampingFactor = 0.08; controls.minDistance = 1.2; controls.maxDistance = 8; controls.maxPolarAngle = 1.62; controls.enablePan = false; controls.update();

/* ---------------- expressions (expression rig + terrain presets on her face) ---------------- */
const exprDisp = new Float32Array(headUnits.length);
const EXPR = { neutral: { smile: 0.15, open: 0, brow: 0, lidL: 0, lidR: 0 }, smile: { smile: 1, open: 0, brow: 0.25, lidL: 0.12, lidR: 0.12 }, surprise: { smile: 0, open: 1, brow: 1, lidL: -0.35, lidR: -0.35 }, wink: { smile: 0.7, open: 0, brow: 0.1, lidL: 1, lidR: 0.05 }, blink: { smile: 0.15, open: 0, brow: 0, lidL: 0, lidR: 0 } };
const cur = Object.assign({}, EXPR.neutral); let exprUntil = 0;
// terrain presets: gaussian hills on her face, in clay units (terraced by the same L = floor(H/Δh))
const bump = (c, s, a) => (x, y, z) => a * Math.exp(-((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) / (s * s));
const PRESET = { smile: [bump([0.05, 0.068, 0.08], 0.022, 0.55), bump([-0.05, 0.068, 0.08], 0.022, 0.55), bump([0.028, 0.045, 0.092], 0.01, 0.25), bump([-0.028, 0.045, 0.092], 0.01, 0.25)],
  surprise: [bump([0.04, 0.15, 0.09], 0.02, 0.45), bump([-0.04, 0.15, 0.09], 0.02, 0.45), bump([0, 0.02, 0.07], 0.025, -0.3)],
  wink: [bump([0.05, 0.075, 0.08], 0.024, 0.7), bump([-0.05, 0.068, 0.08], 0.02, 0.3)], neutral: [], blink: [] };
function setExpr(name, hold) { S.expr = name; sel("expr", name); if (name === "blink") { S.blinkAt = clock; exprUntil = 0; return; } exprUntil = hold ? clock + hold : 0; }
function exprStep(dt) {
  const target = EXPR[S.expr] || EXPR.neutral; const k = Math.min(1, dt * 9);
  for (const key of ["smile", "open", "brow", "lidL", "lidR"]) cur[key] += (target[key] - cur[key]) * k;
  const bt = clock - S.blinkAt; const blink = bt >= 0 && bt < 0.18 ? Math.sin(bt / 0.18 * Math.PI) : 0;
  for (const s of ["L", "R"]) { const c = Math.max(cur["lid" + s], blink); lids[s].rotation.x = -0.62 + (1.62 + 0.62) * Math.max(-0.3, c) + (c < 0 ? 0.25 * c : 0); }
  J.browL.position.y = J.browR.position.y = 0.148 + cur.brow * 0.012;
  buildMouth(Math.round(cur.smile * 20) / 20, Math.round(cur.open * 20) / 20);
  const pre = PRESET[S.expr] || []; for (let i = 0; i < headUnits.length; i++) { const u = headUnits[i]; let t = 0; for (const f of pre) t += f(u.c.x, u.c.y, u.c.z); exprDisp[i] += (t - exprDisp[i]) * k; }
  const d = headMesh.geometry.getAttribute("aDisp"); for (let i = 0; i < headUnits.length; i++) d.array[headUnits[i].start] = headUnits[i].h + exprDisp[i]; d.needsUpdate = true;
  if (exprUntil && clock > exprUntil) { exprUntil = 0; S.expr = "neutral"; sel("expr", "neutral"); }
}

/* ---------------- pose (exoskeleton structure), muscle (breathing), plates (slide/settle) ---------------- */
let clock = 0;
function poseStep(t) {
  const P = S.mode === "playful"; const wv = t - S.wave; const waving = wv >= 0 && wv < 3.2;
  const br = Math.sin(t * (S.deepBreath ? 0.9 : 1.35));
  J.hips.position.set(Math.sin(t * 0.55) * 0.012, 0.92 + (P ? Math.abs(Math.sin(t * 3.0)) * 0.025 : 0), 0); J.hips.rotation.set(0, Math.sin(t * 0.4) * 0.06, Math.sin(t * 0.55) * 0.02);
  J.chest.rotation.set(-br * 0.012 + (P ? Math.sin(t * 3) * 0.04 : 0), Math.sin(t * 0.4 + 1) * -0.04, -Math.sin(t * 0.55) * 0.025);
  J.chest.position.y = 0.27 + br * (S.deepBreath ? 0.006 : 0.0025);
  J.neck.rotation.set(0.04, 0, 0); J.head.rotation.set(Math.sin(t * 0.7) * 0.03 + (P ? Math.sin(t * 3 + 0.6) * 0.09 : 0), Math.sin(t * 0.33) * 0.28, Math.sin(t * 0.5) * 0.04);
  for (const s of [1, -1]) { const L = s > 0 ? "L" : "R"; const sw = Math.sin(t * 0.55 + (s > 0 ? 0 : Math.PI)) * 0.03 + (P ? Math.sin(t * 3 + s) * 0.3 : 0);
    J["shoulder" + L].rotation.set(sw, 0, 0.13 * s); J["elbow" + L].rotation.set(-0.15 - (P ? Math.abs(Math.sin(t * 3)) * 0.3 : 0), 0, 0); J["wrist" + L].rotation.set(0, -0.2 * s, 0.05 * s);
    J["hip" + L].rotation.set(0, 0, 0.03 * s); J["knee" + L].rotation.set(0.02, 0, 0); J["ankle" + L].rotation.set(-0.02, 0, -0.03 * s); }
  if (waving) { const e = Math.min(1, wv / 0.5) * Math.min(1, (3.2 - wv) / 0.5);
    J.shoulderR.rotation.set(-0.25 * e, 0, -0.13 - 2.25 * e); J.elbowR.rotation.set(-0.15, 0, -(0.35 + 0.4 * Math.sin(wv * 9)) * e); J.wristR.rotation.set(0, 0, -0.2 * e); }
  for (const l of locks) { l.piv.rotation.x = l.bx + Math.sin(t * 1.25 + l.phase) * 0.05 + (P ? Math.sin(t * 3 + l.phase) * 0.08 : 0); l.piv.rotation.z = l.bz + Math.sin(t * 0.9 + l.phase * 1.3) * 0.04; }
  for (const L of ["L", "R"]) eyes[L].rotation.set(Math.sin(t * 0.37) * 0.06, -Math.sin(t * 0.33) * 0.18, 0);
  G.uBreath.value = (0.5 + 0.5 * br) * (S.deepBreath ? 1.0 : 0.45);   // muscle deformation: chest plates rise through layers, never stretch
  core.scale.setScalar(1); coreGlow.material.opacity = 0.7 + 0.3 * Math.sin(t * 2.2); lh.userData.glow.material.opacity = 0.6 + 0.4 * Math.sin(t * 1.4);
}
let energy = 0, still = 0;
function plateStep(dt) {
  her.updateMatrixWorld(true); const tmp = new THREE.Vector3(), q = new THREE.Quaternion(); let E = 0; const gain = S.mode === "playful" ? 3.2 : 1;
  for (const p of parts) { if (!p.rigid) continue; p.mesh.getWorldPosition(tmp); const v = tmp.clone().sub(p.prev); p.prev.copy(tmp); if (dt <= 0 || v.lengthSq() > 0.01) continue;
    p.mesh.getWorldQuaternion(q); v.applyQuaternion(q.invert()); E += v.length() / dt;
    p.slide.multiplyScalar(0.82).addScaledVector(v, -0.9 * gain); p.mesh.material.userData.U.uSlide.value.copy(p.slide); }
  energy = energy * 0.8 + E * 0.2; still = energy < 0.25 ? Math.min(1, still + dt * 0.8) : Math.max(0, still - dt * 3); G.uSettle.value = still;   // idle: plates settle into their seams
}

/* ---------------- background idle director ---------------- */
const IDLE = ["blink", "smile", "raise", "surprise", "lower", "wink", "flatten", "breathe"]; let idleI = 0, idleNext = 3, idleOp = null;
const IDLE_SPOT = new THREE.Vector3(0.75, 0, 0.55);
function idleStep(dt) {
  if (idleOp) { idleOp.t += dt; const L = islandNear(IDLE_SPOT, 0.55); if (idleOp.kind === "raise") islandTool(L, "raise", dt * 3); else if (idleOp.kind === "lower") islandTool(L, "lower", dt * 3); else islandTool(L, "restore", dt * 6);
    placeProps(); if (idleOp.t > 1.4) idleOp = null; }
  if (!S.idle || performance.now() - S.lastUser < 20000) return;
  idleNext -= dt; if (idleNext > 0) return; idleNext = 4.5 + Math.random() * 2; const a = IDLE[idleI++ % IDLE.length];
  if (a === "blink") setExpr("blink"); else if (["smile", "surprise", "wink"].includes(a)) setExpr(a, 2.6);
  else if (a === "breathe") { S.deepBreath = true; setTimeout(() => { S.deepBreath = $("breathBtn").classList.contains("on"); }, 6000); }
  else idleOp = { kind: a, t: 0 };
}

/* ---------------- main loop: stepped animation in Claymation (24 fps + boil) and Stop Motion (12 fps) ---------------- */
let last = performance.now(), lastStep = -1, frames = 0, fpsT = 0, fps = 0;
const FPS = { clay: 24, stop: 12, playful: 0, smooth: 0 };
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; clock += dt;
  const f = FPS[S.mode]; const tA = f ? Math.floor(clock * f) / f : clock;
  if (tA !== lastStep) { const sdt = lastStep < 0 ? 0 : tA - lastStep; lastStep = tA;
    poseStep(tA); exprStep(Math.max(sdt, 1 / 60)); plateStep(sdt);
    if (S.mode === "clay") { G.uBoil.value = Math.floor(clock * f) % 3; G.uBoilAmt.value = 0.06; } else if (S.mode === "stop") { G.uBoil.value = Math.floor(clock * f) % 2; G.uBoilAmt.value = 0.03; } else G.uBoilAmt.value = 0;
    G.uTime.value = tA; }
  if (!idleOp && Math.random() < dt / 4 && clock - S.blinkAt > 2.5) S.blinkAt = clock;   // natural blinks
  idleStep(dt); controls.update(); updateExo(); renderer.render(scene, camera);
  frames++; fpsT += dt; if (fpsT >= 1) { fps = frames / fpsT; frames = 0; fpsT = 0; window.__exc.fps = fps;
    const inf = renderer.info.render; $("perf").textContent = `${fps.toFixed(0)} fps · ${inf.calls} draw calls · ${(inf.triangles / 1000).toFixed(1)}k triangles · pixel ratio ${renderer.getPixelRatio().toFixed(2)}\nrigid plates ${units.filter(u => u.count > 1).length} · sculpt units ${units.length}`; }
  requestAnimationFrame(frame);
}
function resize() { const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = w / h < 0.75 ? 34 : 30; camera.updateProjectionMatrix(); }
window.addEventListener("resize", resize); resize();

/* ---------------- MENU, voice ---------------- */
function sel(group, v) { const g = $(group); if (!g) return; for (const b of g.querySelectorAll("button")) b.classList.toggle("on", b.dataset.v === v); }
const toastEl = $("toast"); let toastT = 0; function toast(t) { toastEl.textContent = t; toastEl.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("show"), 2600); }
const bind = (group, fn) => $(group).addEventListener("click", e => { const b = e.target.closest("button"); if (!b || !b.dataset.v) return; S.lastUser = performance.now(); fn(b.dataset.v); });
bind("target", v => { S.target = v; sel("target", v); });
bind("tools", v => { S.tool = v; sel("tools", v); });
bind("modes", v => { S.mode = v; sel("modes", v); lastStep = -1; });
bind("exo", v => setExo(v === "overlay"));
bind("expr", v => setExpr(v, v === "neutral" ? 0 : 0));
const slider = (id, out, fn, fmt) => { const el = $(id); const go = () => { fn(+el.value); $(out).textContent = fmt(+el.value); }; el.addEventListener("input", go); go(); };
slider("rad", "radv", v => S.radius = v, v => (v * 100).toFixed(1) + " cm");
slider("int", "intv", v => S.intensity = v, v => v.toFixed(2) + "×");
slider("step", "stepv", v => G.uStep.value = v, v => v.toFixed(2) + " u");
slider("istep", "istepv", v => { iStep.value = v; islandRefresh(); placeProps(); }, v => v.toFixed(2) + " u");
const PAL = [["sand", 0xd8bda7], ["ochre", 0xc99a5b], ["sage", 0x9fb38a], ["slate", 0x6f7f8c], ["bone", 0xf1ece3], ["umber", 0x7b5b45], ["teal", 0x4fb6b8], ["lilac", 0xb3a6c9]];
for (const [n, hex] of PAL) { const b = document.createElement("button"); b.className = "sw"; b.style.background = "#" + hex.toString(16).padStart(6, "0"); b.title = n; b.dataset.v = n;
  b.onclick = () => { S.paint = new THREE.Color(hex); S.tool = "paint"; sel("tools", "paint"); for (const x of $("pal").children) x.classList.toggle("on", x === b); }; $("pal").appendChild(b); }
$("resetSkin").onclick = () => { resetSkin(); toast("Skin reset"); };
$("resetIsland").onclick = () => { iH.set(iH0); islandRefresh(); placeProps(); toast("Island reset"); };
$("wave").onclick = () => { S.wave = clock; };
{ const r = document.createElement("div"); r.className = "row"; r.style.marginTop = "6px";
  r.innerHTML = '<button id="breathBtn">Breathing cycle</button><button id="idleBtn" class="on">Background idle</button>'; $("wave").parentNode.after(r);
  $("breathBtn").onclick = e => { S.deepBreath = !S.deepBreath; e.target.classList.toggle("on", S.deepBreath); };
  $("idleBtn").onclick = e => { S.idle = !S.idle; e.target.classList.toggle("on", S.idle); }; }
{ const t = $("tools"); for (const [v, n] of [["erode", "Erode"], ["expand", "Expand"], ["contract", "Contract"]]) { const b = document.createElement("button"); b.dataset.v = v; b.textContent = n; t.insertBefore(b, t.querySelector('[data-v="paint"]')); } }
{ const h = document.createElement("div"); h.className = "small"; h.style.marginTop = "6px"; h.textContent = "Exoshear points: " + Object.keys(EXO_POINTS).join(" · "); $("expr").before(h); }
const menu = $("menu"); $("menuBtn").onclick = () => { const o = !menu.classList.contains("open"); menu.classList.toggle("open", o); $("menuBtn").classList.toggle("on", o); $("menuBtn").setAttribute("aria-expanded", o); };
// voice: words she acts on (Chrome speech recognition; tap always works)
const SR = window.SpeechRecognition || window.webkitSpeechRecognition; let rec = null, hands = false, listening = false;
function command(text) {
  const t = " " + text.toLowerCase().replace(/[^a-z0-9 ]/g, " ") + " "; const has = w => t.includes(" " + w + " "); let did = "";
  if (has("hide skeleton") || has("hide bones") || has("skeleton off") || has("hide exoshear")) { setExo(false); did = "skeleton hidden"; }
  else if (has("skeleton") || has("bones") || has("exoskeleton") || has("exoshear") || has("show skeleton")) { setExo(true); did = "skeleton shown"; }
  else if (has("stop motion")) { S.mode = "stop"; sel("modes", "stop"); did = "Stop Motion"; }
  else if (has("claymation") || has("clay mation") || has("clay")) { S.mode = "clay"; sel("modes", "clay"); did = "Claymation"; }
  else if (has("playful")) { S.mode = "playful"; sel("modes", "playful"); did = "Playful Clay"; }
  else if (has("smooth motion") || has("smooth mode") || has("3d smooth") || has("three d") || has("full motion")) { S.mode = "smooth"; sel("modes", "smooth"); did = "3D Smooth"; }
  else if (has("smile")) { setExpr("smile", 3); did = "smile"; } else if (has("blink")) { setExpr("blink"); did = "blink"; } else if (has("wink")) { setExpr("wink", 3); did = "wink"; }
  else if (has("surprise") || has("surprised")) { setExpr("surprise", 3); did = "surprise"; } else if (has("neutral")) { setExpr("neutral"); did = "neutral"; }
  else if (has("wave") || has("hello") || has("hi")) { S.wave = clock; did = "wave"; }
  else if (has("reset island") || has("reset terrain")) { iH.set(iH0); islandRefresh(); placeProps(); did = "island reset"; }
  else if (has("reset")) { resetSkin(); setExpr("neutral"); did = "skin reset"; }
  else if (has("breathing") || has("breathe")) { S.deepBreath = !S.deepBreath; $("breathBtn").classList.toggle("on", S.deepBreath); did = "breathing cycle " + (S.deepBreath ? "on" : "off"); }
  else if (has("island") || has("terrain") || has("land")) { S.target = "island"; sel("target", "island"); did = "sculpting the island"; }
  else if (has("skin") || has("body")) { S.target = "skin"; sel("target", "skin"); did = "sculpting her skin"; }
  else { for (const w of ["raise", "lower", "flatten", "smooth", "terrace", "erode", "expand", "contract"]) if (has(w) || (w === "flatten" && has("flat"))) { S.tool = w; sel("tools", w); voiceStroke(w); did = w; break; } }
  if (has("menu") && !did) { $("menuBtn").click(); did = "menu"; }
  S.lastUser = performance.now(); toast(did ? "“" + text.trim() + "” → " + did : "“" + text.trim() + "” (not a word she knows yet)"); return did;
}
function startRec() { if (!SR) { toast("Voice needs Chrome's speech recognition. Touch and MENU always work."); return false; }
  if (listening) return true; rec = new SR(); rec.lang = "en-US"; rec.interimResults = false; rec.continuous = hands; rec.maxAlternatives = 1;
  rec.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) command(e.results[i][0].transcript); };
  rec.onerror = e => { if (e.error === "not-allowed" || e.error === "service-not-allowed") { hands = false; $("hf").classList.remove("on"); toast("Microphone not allowed. Touch and MENU still work."); } };
  rec.onend = () => { listening = false; $("mic").classList.remove("on"); if (hands) setTimeout(startRec, 250); };
  try { rec.start(); listening = true; $("mic").classList.add("on"); } catch (e) { listening = false; } return true; }
$("mic").onclick = () => { S.lastUser = performance.now(); if (listening && !hands) { rec.stop(); return; } if (startRec()) toast("Listening… say smile, raise, show skeleton…"); };
$("hf").onclick = () => { hands = !hands; $("hf").classList.toggle("on", hands); $("hf").setAttribute("aria-pressed", hands); if (hands) { if (startRec()) toast("Hands-free on: just talk"); } else if (rec) rec.stop(); };

window.__exc = { setExo, setExpr, command, S, G, units, fps: 0, setMode: m => { S.mode = m; sel("modes", m); }, ready: true };
buildMouth(0.15, 0); requestAnimationFrame(t => { last = t; frame(t); });
setTimeout(() => { S.wave = clock; }, 1800);
