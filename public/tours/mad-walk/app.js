import * as THREE from 'three';
import { OrbitControls } from './vendor/addons/OrbitControls.js';
import { mergeGeometries } from './vendor/addons/BufferGeometryUtils.js';
import { project as P } from './config.js';
import { openWalk } from './walk.js';
import { H, W, D, CEIL, outer, wallBoxes, makeFlat, rooms, styles, walk, blocks } from './flat.js';

const $ = s => document.querySelector(s), N = P.floors, POD = 7, CORE = 2.5;
const small = matchMedia('(max-width:760px)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
const canvas = $('#view');
$('#pname').textContent = P.name; $('#pplace').textContent = P.place;

let gl;
try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch { $('#loadmsg').textContent = 'This browser cannot show 3D. Please try Chrome or Safari on another device.'; throw new Error('no webgl'); }
gl.toneMapping = THREE.ACESFilmicToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .08, 6000);
scene.fog = new THREE.Fog('#cfe3ec', 260, 2600);
const std = o => new THREE.MeshStandardMaterial({ roughness: .85, ...o });
let seed = 42; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const floorY = f => POD + (f - 1) * H;

/* Sky, sun and sea */
const tone = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const U = { top:{value:new THREE.Color()}, hor:{value:new THREE.Color()}, sunCol:{value:new THREE.Color()}, sun:{value:new THREE.Vector3()}, night:{value:0}, t:{value:0}, deep:{value:new THREE.Color()} };
const sky = new THREE.Mesh(new THREE.SphereGeometry(4500, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 top,hor,sunCol,sun;uniform float night;
  float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.54);}
  void main(){vec3 n=normalize(d);float y=max(n.y,0.);float s=max(dot(n,sun),0.);
  vec3 c=mix(hor,top,pow(y,.48));c+=sunCol*(pow(s,6.)*.22+pow(s,60.)*.35)*(1.-night);c+=sunCol*smoothstep(.9996,.9998,s)*6.*(1.-night);
  vec3 q=n*420.;c+=vec3(.75)*step(.9985,h(floor(q)))*smoothstep(.42,.08,length(fract(q)-.5))*night*smoothstep(.05,.4,y);
  gl_FragColor=vec4(c,1.);${tone}}` }));
scene.add(sky);
const sea = new THREE.Mesh(new THREE.PlaneGeometry(4200, 8400), new THREE.ShaderMaterial({ uniforms: U,
  vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `varying vec3 w;uniform vec3 top,hor,sunCol,sun,deep;uniform float t,night;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec3 v=cameraPosition-w;float dist=length(v);v/=dist;vec2 p=w.xz;float k=1./(1.+dist*.0022);
  vec2 g=vec2(n(p*.09+t*.25)-n(p*.09+vec2(3.1,-t*.2)),n(p*.13-t*.2)-n(p*.11+vec2(t*.22,7.)))*.32+vec2(n(p*.55+t*.6)-.5,n(p*.6-t*.5)-.5)*.13;
  vec3 nn=normalize(vec3(g.x*k,1.,g.y*k));float f=.04+.96*pow(1.-max(dot(nn,v),0.),5.);
  vec3 r=reflect(-v,nn);vec3 s=mix(hor,top,pow(max(r.y,0.),.48));
  float shore=smoothstep(-150.,-330.,w.x);vec3 body=mix(deep*1.9+vec3(.02,.09,.08)*(1.-night),deep,shore);
  vec3 c=mix(body,s,f*.85);c+=sunCol*pow(max(dot(r,sun),0.),140.)*2.6*(1.-night);
  float foam=smoothstep(.62,.8,n(vec2(p.x*.11+t*.35,p.y*.02))*(1.-smoothstep(4.,42.,-140.-w.x)+.02));c=mix(c,hor*.9+.1*(1.-night),foam*.7);
  c=mix(c,hor,smoothstep(500.,3600.,dist)*.92);gl_FragColor=vec4(c,1.);${tone}}` }));
sea.rotation.x = -Math.PI / 2; sea.position.set(-2240, -.6, 0); scene.add(sea);
const sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.setScalar(small.matches ? 1536 : 2560); sun.shadow.bias = -.0004; sun.shadow.normalBias = .04;
const hemi = new THREE.HemisphereLight('#fff', '#998', 1); scene.add(sun, sun.target, hemi);

/* Land */
const put = (g, m, x, y, z, to = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; to.add(o); return o; };
const flatPlane = (w, d, m, x, y, z) => { const o = put(new THREE.PlaneGeometry(w, d), m, x, y, z); o.rotation.x = -Math.PI / 2; return o; };
flatPlane(3000, 6000, std({ color: '#7f9a58', roughness: 1 }), 1372, -.12, 0);
flatPlane(26, 6000, std({ color: '#dcc79d', roughness: 1 }), -136, -.08, 0);
const tar = std({ color: '#4c5152', roughness: .95 });
flatPlane(9, 1600, tar, 48, 0, 0); flatPlane(7, 1600, tar, -112, 0, 0); flatPlane(160, 7, tar, -32, .01, 46);
flatPlane(68, 62, std({ color: '#c4bfb2' }), 0, .02, 2);
flatPlane(15, 40, std({ color: '#6c8f4c' }), -24, .05, 0);
const pool = flatPlane(7, 20, std({ color: '#2fa3ad', roughness: .08 }), -24, .09, 0); flatPlane(9.4, 22.4, std({ color: '#e7e2d4' }), -24, .07, 0);
for (let i = 0; i < 9; i++) { const g = new THREE.SphereGeometry(1, 28, 10, 0, 7, 0, 1.57); const o = put(g, std({ color: ['#587450','#64805a','#789078'][i % 3], roughness: 1 }), 900 + (i % 3) * 420, -6, -1900 + i * 480); o.scale.set(420, 70 + (i % 3) * 65 + rnd() * 30, 620); }
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), col = new THREE.Color();
const inst = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); return o; };
const homes = 520, wallI = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), std({}), homes), roofI = inst(new THREE.ConeGeometry(.76, 1, 4).rotateY(Math.PI / 4).translate(0, .5, 0), std({ flatShading: true }), homes);
const winI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: '#000' }), homes); winI.frustumCulled = false; scene.add(winI);
for (let i = 0; i < homes; i++) {
  let x, z; do { x = -104 + Math.pow(rnd(), 1.5) * 760; z = (rnd() - .5) * 1150; } while ((Math.abs(x) < 42 && Math.abs(z) < 44) || Math.abs(x - 48) < 14 || Math.abs(x + 112) < 11 || (Math.abs(z - 46) < 11 && x < 50));
  const tall = rnd() > .9 && Math.hypot(x, z) > 95, w = tall ? 15 + rnd() * 8 : 8 + rnd() * 8, d = tall ? 15 : 8 + rnd() * 7, h = tall ? 16 + rnd() * 24 : 3.4 + Math.floor(rnd() * 3) * 3;
  Q.setFromAxisAngle(UP, (rnd() - .5) * .4);
  wallI.setMatrixAt(i, M4.compose(V(x, 0, z), Q, V(w, h, d))); wallI.setColorAt(i, col.set(['#ece6d6','#dfd9c9','#d8c7a5','#cfd8d4','#e6cfb4','#b9c9c6'][i % 6]));
  roofI.setMatrixAt(i, M4.compose(V(x, h, z), Q, V(w * 1.12, tall ? .5 : 2.6, d * 1.12))); roofI.setColorAt(i, col.set(tall ? '#b7b2a4' : ['#a8492c','#b65a37','#953c25','#a9553c'][i % 4]));
  winI.setMatrixAt(i, M4.compose(V(x, h * .34, z), Q, V(w * .55, rnd() > .35 ? 1.1 : .001, d * 1.012)));
}
const leafG = []; for (let i = 0; i < 9; i++) { const g = new THREE.PlaneGeometry(.95, 4.6, 2, 5), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = (p.getY(k) + 2.3) / 4.6, x = p.getX(k) * Math.sin(Math.PI * (t * .9 + .08)); p.setXYZ(k, x, t * 1.5 - t * t * 3.4 - Math.abs(x) * .55, t * 4.1); } g.rotateY(i * .698 + (i % 2) * .2); g.translate(0, 9, 0); g.computeVertexNormals(); leafG.push(g); }
const palms = 330, trunkI = inst(new THREE.CylinderGeometry(.13, .24, 9, 7).translate(0, 4.5, 0), std({ color: '#84715a' }), palms), leafI = inst(mergeGeometries(leafG), std({ color: '#4c7a3a', side: 2, roughness: .8 }), palms);
for (let i = 0; i < palms; i++) {
  let x, z; if (i < 120) { x = -121 + rnd() * 7; z = (rnd() - .5) * 900; } else if (i < 134) { x = -33 + (i % 2) * 17; z = -19 + (i - 120) * 2.9; } else do { x = -100 + rnd() * 430; z = (rnd() - .5) * 640; } while (Math.abs(x) < 40 && Math.abs(z) < 42 || Math.abs(x - 48) < 6);
  const s = .75 + rnd() * .6; Q.setFromEuler(new THREE.Euler((rnd() - .5) * .16, rnd() * 7, (rnd() - .5) * .16)); M4.compose(V(x, 0, z), Q, V(s, s, s)); trunkI.setMatrixAt(i, M4); leafI.setMatrixAt(i, M4);
}

/* Tower */
const mt = { wall: std({ color: '#f1eee6' }), slab: std({ color: '#fbfaf6' }), red: std({ color: '#a44a30' }), glass: std({ color: '#2c5058', roughness: .06, metalness: .75 }), rail: std({ color: '#a9cdd1', transparent: true, opacity: .32, roughness: .05, metalness: .3, depthWrite: false }), dark: std({ color: '#2a3334', roughness: .5 }) };
const boxG = (u0, u1, y0, y1, v0, v1, q) => { const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, v1 - v0); g.translate(q.sx * (CORE + (u0 + u1) / 2), (y0 + y1) / 2, q.sz * (v0 + v1) / 2); return g; };
function facade(q) {
  const g = { wall: [], slab: [], red: [], glass: [], rail: [], dark: [] }, b = (k, ...a) => g[k].push(boxG(...a, q));
  for (const w of outer) for (const x of wallBoxes(w, H - .02)) b('wall', ...x);
  b('slab', -.1, W + .22, -.3, 0, 0, D + .22); b('slab', W, 14, -.3, 0, 0, 5.5);
  b('glass', W - .06, W - .02, 0, 2.6, .45, 5); b('glass', W - .06, W - .02, .55, 2.6, 6.1, 9.4); b('glass', 4.6, 7, .75, 2.6, D - .06, D - .02); b('glass', 1.4, 2.2, 1.6, 2.4, D - .06, D - .02);
  for (const v of [.45, 1.97, 3.48, 5]) b('dark', W - .03, W + .06, 0, 2.6, v - .035, v + .035);
  for (const v of [6.1, 7.75, 9.4]) b('dark', W - .03, W + .06, .55, 2.6, v - .03, v + .03);
  for (const u of [4.6, 5.8, 7]) b('dark', u - .03, u + .03, .75, 2.6, D - .03, D + .06);
  b('rail', 13.86, 13.9, 0, 1.08, .1, 5.4); b('rail', W, 13.9, 0, 1.08, 5.36, 5.4); b('dark', 13.83, 13.93, 1.08, 1.13, .1, 5.43);
  b('red', 13.55, 14, 0, H - .3, 5.42, 5.6); b('red', W + .1, 14, 0, H - .3, 0, .12);
  for (let i = 0; i < 7; i++) b('red', 8.5 + i * .42, 8.58 + i * .42, 0, H - .3, D + .1, D + .3);
  return g;
}
const parts = P.flats.map(facade), whole = {}, quads = P.flats.map(() => new THREE.Group());
for (const k in mt) { const all = parts.flatMap(p => p[k]); if (all.length) whole[k] = mergeGeometries(all); }
parts.forEach((p, i) => { for (const k in p) if (p[k].length) { const o = new THREE.Mesh(mergeGeometries(p[k]), mt[k]); o.castShadow = k !== 'rail'; o.receiveShadow = true; quads[i].add(o); } const cap = new THREE.Mesh(boxG(-.1, W + .2, H - .1, H, 0, D + .2, P.flats[i]), std({ color: '#ddd9cd' })); cap.castShadow = cap.receiveShadow = true; quads[i].add(cap); quads[i].visible = false; scene.add(quads[i]); });
const core = new THREE.Mesh(new THREE.BoxGeometry(CORE * 2, H, D * 2 - 1.6).translate(0, H / 2, 0), mt.red);
const levels = [];
for (let f = 1; f <= N; f++) {
  const g = new THREE.Group(); g.position.y = floorY(f);
  for (const k in whole) { const o = new THREE.Mesh(whole[k], mt[k]); o.castShadow = k !== 'rail'; o.receiveShadow = true; g.add(o); }
  const c = core.clone(); c.castShadow = c.receiveShadow = true; g.add(c); scene.add(g); levels.push(g);
}
const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: 2 }), N * 12); glow.frustumCulled = false;
{ let i = 0; const Y = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 2), Z = new THREE.Quaternion();
  for (let f = 1; f <= N; f++) for (const q of P.flats) { const home = rnd() > .22;
    for (const [ax, a, b, y0, y1] of [[1, .45, 5, 0, 2.6], [1, 6.1, 9.4, .55, 2.6], [0, 4.6, 7, .75, 2.6]]) {
      const y = floorY(f) + (y0 + y1) / 2, m = (a + b) / 2; glow.setMatrixAt(i, M4.compose(ax ? V(q.sx * (CORE + W - .01), y, q.sz * m) : V(q.sx * (CORE + m), y, q.sz * (D - .01)), ax ? Y : Z, V(b - a, y1 - y0, 1)));
      const on = home && rnd() > .3 ? .35 + rnd() * .65 : .02; glow.setColorAt(i++, col.setRGB(1 * on, .66 * on, .32 * on)); } } }
scene.add(glow);
const roof = new THREE.Group(); roof.position.y = floorY(N + 1); scene.add(roof);
{ const b = (m, w, h, d, x, y, z) => { const o = put(new THREE.BoxGeometry(w, h, d), m, x, y, z, roof); o.castShadow = true; };
  b(mt.slab, 30, .3, 22, 0, -.15, 0); for (const s of [-1, 1]) { b(mt.wall, 30, 1.2, .2, 0, .6, s * 10.9); b(mt.wall, .2, 1.2, 22, s * 14.9, .6, 0); }
  b(mt.red, 6, 4.4, 14, 0, 2.2, 0); b(mt.slab, 9, .3, 17, 0, 4.5, 0); for (const z of [-7.5, -2.5, 2.5, 7.5]) b(mt.dark, .16, 3, .16, -12.5, 1.5, z), b(mt.dark, .16, 3, .16, -7, 1.5, z); for (let i = 0; i < 17; i++) b(mt.red, 6.4, .14, .14, -9.75, 3.05, -8 + i); }
{ const b = (m, w, h, d, x, y, z) => { const o = put(new THREE.BoxGeometry(w, h, d), m, x, y, z); o.castShadow = true; };
  b(mt.wall, 34, 6.7, 25, 0, 3.35, 0); b(mt.slab, 36, .4, 27, 0, 6.6, 0); b(mt.glass, 34.2, 3.6, 13, 0, 2.2, 0); b(mt.red, 7, .4, 9, 19.5, 4.4, 0); for (const z of [-4, 4]) b(mt.dark, .3, 4.2, .3, 22.5, 2.1, z);
  for (let i = -5; i <= 5; i++) b(mt.red, .3, 5.8, .4, i * 3, 3.2, 12.6), b(mt.red, .3, 5.8, .4, i * 3, 3.2, -12.6);
  for (const [w, d, x, z] of [[.4, 62, -33.8, 2], [68, .4, 0, -28.8]]) b(mt.wall, w, 1.7, d, x, .85, z); }

/* Floor highlight */
const band = new THREE.Mesh(new THREE.BoxGeometry(33.4, H - .1, 22.2), new THREE.MeshBasicMaterial({ color: '#ff9d57', transparent: true, opacity: .5, depthWrite: false }));
const cell = new THREE.Mesh(new THREE.BoxGeometry(W + 2.2, H, D + .4), new THREE.MeshBasicMaterial({ color: '#ff9d57', transparent: true, opacity: .55, depthWrite: false }));
scene.add(band, cell); cell.visible = false;
const picks = ['#ff8a3d', '#19c3d6'].map(color => { const m = new THREE.Mesh(cell.geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .85, depthTest: false, depthWrite: false })); m.renderOrder = 9; m.visible = false; scene.add(m); return m; });
const seat = (m, f, q) => m.position.set(q.sx * (CORE + (W + 2) / 2), floorY(f) + H / 2 - .15, q.sz * D / 2);
const flat = makeFlat(), holder = new THREE.Group(); holder.add(flat.root); holder.visible = false; scene.add(holder);

/* State */
const S = { mode: 'tower', f: 14, q: null, room: 'Living', style: 'Coastal', t: 17.6, first: null, pair: null };
const whole3d = () => S.mode === 'tower' || S.mode === 'compare';
const live = { rows: null, at: null, failed: false };
const status = (f, q) => live.rows?.get(f + q.id)?.status || (P.sold.includes(f + q.id) ? 'Sold' : 'Available');
const sold = (f, q) => status(f, q) !== 'Available', code = () => S.f + S.q.id;
const price = (f, q) => live.rows?.get(f + q.id)?.price || P.basePriceLakh + (f - 1) * P.perFloorLakh + (q.sx < 0 ? P.seaPremiumLakh : 0);
const money = l => l >= 100 ? '₹' + (l / 100).toFixed(2) + ' crore' : '₹' + l.toFixed(1) + ' lakh';
const local = (u, y, v, q = S.q) => V(q.sx * (CORE + u), floorY(S.f) + y, q.sz * v);

/* Camera */
const orb = new OrbitControls(cam, canvas); orb.enableDamping = true; orb.dampingFactor = .08; orb.enablePan = false; orb.rotateSpeed = .6; orb.maxPolarAngle = 1.55;
let dirty = 3, tween = null, yaw = 0, pitch = 0; const poke = (n = 3) => { dirty = Math.max(dirty, n); }; orb.addEventListener('change', () => poke());
const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
function fly(pos, tgt, fov, done) {
  const from = tween ? tween.look.clone() : S.last || orb.target.clone(); orb.enabled = false;
  tween = { p0: cam.position.clone(), p1: pos, t0: from, t1: tgt, f0: cam.fov, f1: fov, s: performance.now(), ms: calm.matches ? 1 : 1500, done, look: from.clone() };
}
function towerView(go = true) {
  const p = small.matches ? 255 : 138, mid = floorY(N) / 2 + 4, pos = V(p * .42, mid + 16, p * .9), tgt = V(0, mid, 0);
  orb.minDistance = 48; orb.maxDistance = 330; const end = () => { orb.target.copy(tgt); orb.enabled = true; };
  if (go) fly(pos, tgt, 38, end); else { cam.position.copy(pos); cam.lookAt(tgt); end(); }
}
function flatView() {
  const q = S.q, tgt = local(6.6, .4, 5), k = small.matches ? 1.85 : 1; orb.minDistance = 9; orb.maxDistance = 46;
  fly(tgt.clone().add(V(q.sx * 9 * k, 17.5 * k, q.sz * 13 * k)), tgt, 38, () => { orb.target.copy(tgt); orb.enabled = true; });
}
function stand(name) {
  const r = rooms[name], pos = local(r.at[0], 1.55, r.at[1]), a = local(r.look[0], 1.55, r.look[1]).sub(pos).normalize(); a.y = r.h; a.normalize();
  const tgt = pos.clone().add(a);
  fly(pos, tgt, small.matches ? 74 : 62, () => { yaw = Math.atan2(-a.x, -a.z); pitch = Math.asin(a.y); });
}

/* What is visible in each mode */
function dress() {
  const cut = !whole3d();
  levels.forEach((g, i) => g.visible = cut ? i < S.f - 1 : true); roof.visible = !cut; holder.visible = cut; band.visible = S.mode === 'tower' && !S.open; picks.forEach((m, i) => { m.visible = S.mode === 'compare'; if (m.visible) seat(m, ...S.pair[i]); }); glow.count = (cut ? S.f - 1 : N) * 12;
  quads.forEach((g, i) => { g.visible = cut && P.flats[i] !== S.q; g.position.y = floorY(S.f); });
  band.position.y = floorY(S.f) + H / 2 - .15;
  if (cut) { holder.position.set(S.q.sx * CORE, floorY(S.f), 0); holder.scale.set(S.q.sx, 1, S.q.sz); flat.lid.visible = S.mode === 'inside'; }
  light();
}

/* Time of day */
const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const pm = new THREE.PMREMGenerator(gl), envScene = new THREE.Scene(), envSky = sky.clone(); envScene.add(envSky); let env = null, envAt = -9;
function light() {
  const a = Math.PI * (S.t - 6.2) / 12.2, e = Math.sin(a), dir = V(Math.cos(a), e, .62).normalize(), day = sm(.02, .42, e), night = 1 - sm(-.24, .02, e), low = 1 - day;
  U.sun.value.copy(dir); U.night.value = night;
  U.top.value.copy(mix(mix('#4f93dc', '#3d86cc', day), '#0a1630', night)); U.hor.value.copy(mix(mix('#ffab66', '#d6ebf4', day), '#2a3f63', night));
  U.sunCol.value.copy(mix('#ff8a3d', '#fff3da', day)); U.deep.value.copy(mix(mix('#1f4a58', '#0f5a6e', day), '#050d18', night));
  scene.fog.color.copy(U.hor.value);
  sun.color.copy(mix('#ffb070', '#fff4e2', day)); sun.intensity = sm(-.03, .12, e) * (3.1 + .7 * day) + night * .75; if (night > .9) sun.color.set('#7f9cd0');
  hemi.color.copy(mix(mix('#f0c9ad', '#dcecf5', day), '#4d6a9c', night)); hemi.groundColor.copy(mix(mix('#84624d', '#8d8872', day), '#11161f', night));
  const inside = S.mode === 'inside'; if (inside) hemi.groundColor.lerp(new THREE.Color('#fff1df'), .75 * (1 - night)); hemi.intensity = (inside ? 2.3 : 1.5) * (1 - night * .45) * (.75 + .25 * day); gl.toneMappingExposure = inside ? 1.0 - .1 * day : 1.02 + low * .1;
  glow.material.color.setScalar(sm(.75, 1, low) * .12 + night * .95); winI.material.color.copy(mix('#4a5d62', '#d99a55', night)); flat.setNight(sm(.35, 1, low) * .45 + night * .55); pool.material.emissive.set('#1b8f9c'); pool.material.emissiveIntensity = night * .8;
  const lit = night > .9 ? V(-.4, .8, .45).normalize() : dir.clone().setY(Math.max(dir.y, .05)).normalize(), c = whole3d() ? V(0, 28, 0) : local(6.5, 0, 5), r = whole3d() ? 95 : 15, s = sun.shadow.camera;
  sun.target.position.copy(c); sun.position.copy(c).addScaledVector(lit, 260); s.left = s.bottom = -r; s.right = s.top = r; s.near = 60; s.far = 520; s.updateProjectionMatrix(); sun.shadow.normalBias = whole3d() ? .12 : .02; gl.shadowMap.needsUpdate = true;
  if (Math.abs(envAt - S.t) > .3) { envAt = S.t; const old = env; env = pm.fromScene(envScene, 0, 1, 6000); scene.environment = env.texture; old?.dispose(); }
  scene.environmentIntensity = inside ? .35 : .5;
  const h = Math.floor(S.t), m = Math.floor((S.t - h) * 60 / 5) * 5; $('#clock').textContent = (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); poke();
}

/* Panel */
const panel = $('#panel'), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' })[c]);
const styleHtml = () => `<div><h2>Interior</h2><div class="opts">${[...Object.keys(styles), 'Bare'].map(s => `<button class="style" data-style="${s}" aria-pressed="${s === S.style}"><s style="--a:${styles[s]?.wood || '#fff'};--b:${styles[s]?.accent || '#d8d8d2'}"></s>${s === 'Bare' ? 'Empty flat' : s}</button>`).join('')}</div></div>`;
const fresh = () => live.failed ? '<p class="note warn">The live list could not be loaded. Please confirm availability with the sales team.</p>' : live.at ? `<p class="note">Availability checked at ${live.at.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</p>` : '';
const shareUrl = hash => self === top ? location.href.split('#')[0] + hash : '';
const pairHash = () => '#compare-' + S.pair.map(([f, q]) => f + q.id.toLowerCase()).join('-');
function compareHtml() {
  const [a, b] = S.pair, gap = price(...a) - price(...b), name = ([f, q]) => f + q.id, up = a[0] - b[0];
  const rows = [['Price', x => money(price(...x))], ['Per sq ft', x => '₹' + Math.round(price(...x) * 1e5 / P.areaSqFt).toLocaleString('en-IN')], ['Status', x => status(...x)], ['Floor', x => x[0]], ['Height', x => Math.round(floorY(x[0]) + 1.6) + ' m'], ['Outlook', x => x[1].view], ['Corner', x => x[1].side], ['Balcony sun', x => x[1].sx < 0 ? 'Afternoon' : 'Morning'], ['Type', () => P.type], ['Carpet area', () => P.areaSqFt.toLocaleString('en-IN') + ' sq ft']];
  const sum = [Math.abs(gap) < .05 ? 'Both cost the same.' : `${name(gap > 0 ? a : b)} costs ${money(Math.abs(gap))} more.`, up ? `${name(up > 0 ? a : b)} is ${Math.abs(up)} floor${Math.abs(up) > 1 ? 's' : ''} higher.` : ''].join(' ');
  return `<div><h1>${name(a)} or ${name(b)}</h1><p class="sub">${sum}</p></div><table><thead><tr><td></td><th scope="col"><i style="--c:#ff8a3d"></i>${name(a)}</th><th scope="col"><i style="--c:#19c3d6"></i>${name(b)}</th></tr></thead><tbody>${rows.map(([k, v]) => `<tr${v(a) === v(b) ? ' class="same"' : ''}><th scope="row">${k}</th><td>${esc(v(a))}</td><td>${esc(v(b))}</td></tr>`).join('')}</tbody></table><div class="opts"><button data-open="0">See ${name(a)}</button><button data-open="1">See ${name(b)}</button></div><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${P.name}: ${name(a)} or ${name(b)}? ${sum} ${shareUrl(pairHash())}`.trim())}">Send comparison on WhatsApp</a>`;
}
function draw() {
  const note = fresh() + `<p class="note">${esc(P.notice)}${P.rera ? ' RERA ' + esc(P.rera) : ''}</p>`; $('#back').hidden = S.mode === 'tower'; $('#back').textContent = S.mode === 'inside' ? 'Back to layout' : 'Back to tower';
  if (S.mode === 'compare') panel.innerHTML = compareHtml() + note;
  else if (S.mode === 'tower') {
    const free = P.flats.filter(q => !sold(S.f, q)).length;
    panel.innerHTML = `<div><h1>${S.first ? 'Choose the second flat' : 'Choose your floor'}</h1>${S.first ? `<p class="sub">Comparing with ${S.first[0]}${S.first[1].id}</p><button class="stop" data-stop="1">Stop comparing</button>` : ''}</div><div><div class="fl"><button data-step="-1" aria-label="One floor down">−</button><b id="fname">Floor ${S.f}</b><button data-step="1" aria-label="One floor up">+</button></div><input id="floor" type="range" min="1" max="${N}" value="${S.f}" aria-label="Floor"><p class="sub">${free} of 4 flats free, about ${Math.round(floorY(S.f) + 1.6)} m above the ground</p></div>
      <div><h2>Choose a flat</h2><div class="plan"><i>Sea</i>${['A', 'C', 'B', 'D'].map(id => { const q = P.flats.find(x => x.id === id), s = sold(S.f, q), one = S.first && S.first[0] === S.f && S.first[1] === q; return `<button data-flat="${id}" class="${s ? 'sold' : ''}" ${s || one ? 'disabled' : ''}><b>${S.f}${id}</b><span>${one ? 'First choice' : s ? status(S.f, q) : money(price(S.f, q))}</span></button>`; }).join('')}<i>Hills</i></div></div>${P.walk ? '<button data-walk="1">What is nearby on foot</button>' : ''}${note}`;
  } else if (S.mode === 'flat') {
    panel.innerHTML = `<div><h1>Flat ${code()}</h1><p class="sub">${S.q.side} corner, floor ${S.f}</p></div><button class="main" data-go="inside">Step inside</button><dl><dt>Type</dt><dd>${P.type}</dd><dt>Carpet area</dt><dd>${P.areaSqFt.toLocaleString('en-IN')} sq ft</dd><dt>Outlook</dt><dd>${S.q.view}</dd><dt>Sample price</dt><dd>${money(price(S.f, S.q))}</dd><dt>Status</dt><dd>${status(S.f, S.q)}</dd></dl><button data-compare="1">Compare with another flat</button>${styleHtml()}<a class="btn" id="share" target="_blank" rel="noopener">Send this flat on WhatsApp</a>${note}`;
    $('#share').href = 'https://wa.me/?text=' + encodeURIComponent(`${P.name}, flat ${code()}: ${P.type}, floor ${S.f}, ${S.q.view.toLowerCase()}. ${shareUrl('#flat-' + code().toLowerCase())}`.trim());
  } else {
    panel.innerHTML = `<div><h1>Inside ${code()}</h1><p class="sub">${small.matches ? 'Drag to look around.' : 'Drag to look. Walk with the arrow keys or W A S D.'}</p></div><div><h2>Go to</h2><div class="opts">${Object.keys(rooms).map(r => `<button data-room="${r}" aria-pressed="${r === S.room}">${r}</button>`).join('')}</div></div>${styleHtml()}`;
  }
  resize();
}
function setFloor(f) { S.f = Math.min(N, Math.max(1, f)); band.position.y = floorY(S.f) + H / 2 - .15; const foc = document.activeElement?.id === 'floor' || document.activeElement?.dataset?.step; draw(); if (foc === true) $('#floor').focus(); else if (foc) $(`[data-step="${foc}"]`)?.focus(); poke(); }
function go(mode, extra = {}) {
  const was = S.mode; Object.assign(S, extra); S.mode = mode; cell.visible = false; $('#tip').hidden = true; dress(); draw(); $('#hint').style.opacity = 0;
  if (whole3d()) towerView(); else if (mode === 'flat') flatView(); else stand(S.room);
  const h = mode === 'tower' ? '' : mode === 'compare' ? pairHash() : '#flat-' + code().toLowerCase(); if (was !== mode && (location.hash || '') !== h) { try { history.replaceState(null, '', h || location.pathname); } catch {} }
  panel.scrollTop = 0;
}
function style(s) { S.style = s; flat.setStyle(s); gl.shadowMap.needsUpdate = true; poke(); }
panel.addEventListener('input', e => { if (e.target.id === 'floor') setFloor(+e.target.value); });
panel.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.walk) openWalk(P.walk, P.walkNote);
  else if (d.step) setFloor(S.f + +d.step); else if (d.flat) { const q = P.flats.find(q => q.id === d.flat); S.first ? go('compare', { pair: [S.first, [S.f, q]], first: null }) : go('flat', { q }); }
  else if (d.compare) go('tower', { first: [S.f, S.q] }); else if (d.stop) { S.first = null; draw(); } else if (d.open) go('flat', { f: S.pair[d.open][0], q: S.pair[d.open][1] }); else if (d.go) go('inside', { room: 'Living' });
  else if (d.room) { S.room = d.room; draw(); stand(d.room); $(`[data-room="${d.room}"]`).focus({ preventScroll: true }); } else if (d.style) { const y = panel.scrollTop; style(d.style); draw(); panel.scrollTop = y; $(`[data-style="${d.style}"]`).focus({ preventScroll: true }); } });
panel.addEventListener('pointerover', e => { const id = e.target.closest?.('[data-flat]')?.dataset.flat, q = P.flats.find(x => x.id === id); cell.visible = !!q && S.mode === 'tower'; if (q) seat(cell, S.f, q); poke(); });
panel.addEventListener('pointerleave', () => { cell.visible = false; poke(); });
$('#back').onclick = () => go(S.mode === 'inside' ? 'flat' : 'tower');
$('#time').oninput = e => { S.t = +e.target.value; light(); };

/* Pointer: click a floor, or look around inside */
const ray = new THREE.Raycaster(), hull = new THREE.Box3(V(-16.6, POD, -11), V(16.6, floorY(N + 1), 11)), hit = V(0, 0, 0); let down = null;
const floorAt = e => { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); return ray.ray.intersectBox(hull, hit) ? Math.min(N, 1 + Math.floor((hit.y - POD) / H)) : 0; };
canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, far: 0, px: e.clientX, py: e.clientY }; if (S.mode === 'inside') canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (down) { down.far = Math.max(down.far, Math.hypot(e.clientX - down.x, e.clientY - down.y)); if (S.mode === 'inside' && !tween) { yaw += (e.clientX - down.px) * .0042; pitch = Math.max(-1.2, Math.min(1.2, pitch + (e.clientY - down.py) * .0042)); poke(); } down.px = e.clientX; down.py = e.clientY; }
  else if (S.mode === 'tower' && e.pointerType === 'mouse' && !tween) { const f = S.open ? 0 : floorAt(e), t = $('#tip'); t.hidden = !f; canvas.style.cursor = f ? 'pointer' : ''; if (f) { t.textContent = `Floor ${f}: ${P.flats.filter(q => !sold(f, q)).length} free`; t.style.left = e.clientX + 'px'; t.style.top = e.clientY + 'px'; } }
});
addEventListener('pointerup', e => { if (!S.open && down && down.far < 7 && e.target === canvas && S.mode === 'tower' && !tween) { const f = floorAt(e); if (f) { setFloor(f); $('#hint').textContent = 'Now choose a flat in the panel.'; } } down = null; });
addEventListener('pointercancel', () => down = null); canvas.addEventListener('pointerleave', () => { $('#tip').hidden = true; });
const keys = new Set(), kmap = { ArrowUp: 'w', ArrowDown: 's', ArrowLeft: 'q', ArrowRight: 'e' };
addEventListener('keydown', e => { if ($('#walk')?.open) return; if (e.key === 'Escape' && S.mode !== 'tower') return $('#back').click(); if (S.mode !== 'inside' || e.target.matches?.('input')) return; const k = kmap[e.key] || e.key.toLowerCase(); if ('wasdqe'.includes(k) && k.length === 1) { keys.add(k); e.preventDefault(); poke(); } });
addEventListener('keyup', e => keys.delete(kmap[e.key] || e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
const within = (r, u, v) => u >= r[0] && u <= r[1] && v >= r[2] && v <= r[3], free = (u, v) => walk.some(r => within(r, u, v)) && (S.style === 'Bare' || !blocks.some(r => within(r, u, v)));
function step(dt) {
  if (keys.has('q')) yaw += dt * 1.5; if (keys.has('e')) yaw -= dt * 1.5;
  const f = keys.has('w') - keys.has('s'), s = keys.has('d') - keys.has('a'); if (f || s) {
    const k = 2.2 * dt, dx = (-Math.sin(yaw) * f + Math.cos(yaw) * s) * k, dz = (-Math.cos(yaw) * f - Math.sin(yaw) * s) * k, q = S.q, p = cam.position, u = q.sx * p.x - CORE, v = q.sz * p.z, nu = u + q.sx * dx, nv = v + q.sz * dz;
    if (free(nu, nv)) { p.x += dx; p.z += dz; } else if (free(nu, v)) p.x += dx; else if (free(u, nv)) p.z += dz; }
}

/* Loop: draws only when something changes, plus a slow sea */
function resize() {
  const w = innerWidth, h = innerHeight; gl.setPixelRatio(Math.min(devicePixelRatio, small.matches ? 1.75 : 2)); gl.setSize(w, h, false); cam.aspect = w / h;
  if (S.open) { S.fit?.(); cam.clearViewOffset(); poke(); return; }
  const r = panel.getBoundingClientRect(); small.matches ? cam.setViewOffset(w, h, 0, Math.min(r.height, h * .5) * .5, w, h) : cam.setViewOffset(w, h, S.mode === 'inside' ? 0 : 165, 0, w, h); cam.updateProjectionMatrix(); poke();
}
addEventListener('resize', resize);
let last = performance.now(), seaAt = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (S.tick?.(now)) {}
  else if (tween) { const T = tween, k = Math.min(1, (now - T.s) / T.ms), e = ease(k); cam.position.lerpVectors(T.p0, T.p1, e); T.look.lerpVectors(T.t0, T.t1, e); cam.lookAt(T.look); cam.fov = T.f0 + (T.f1 - T.f0) * e; cam.updateProjectionMatrix(); poke(); if (k === 1) { tween = null; S.last = null; T.done?.(); } }
  else if (S.mode === 'inside') { if (keys.size) { step(dt); poke(); } cam.rotation.set(pitch, yaw, 0, 'YXZ'); S.last = cam.position.clone().add(cam.getWorldDirection(V(0, 0, 0))); }
  else if (orb.enabled) orb.update();
  if (!calm.matches && now - seaAt > 50) { U.t.value += (now - seaAt) / 1000 < 1 ? (now - seaAt) / 1000 : .05; seaAt = now; poke(1); }
  if (dirty > 0 && !document.hidden && !(S.open && !S.seen)) { dirty--; sky.position.copy(cam.position); gl.render(scene, cam); }
}
function fromHash() {
  const c = /^#compare-(\d+)([a-d])-(\d+)([a-d])$/i.exec(location.hash);
  if (c) { const pair = [[+c[1], c[2]], [+c[3], c[4]]].map(([f, id]) => [f, P.flats.find(x => x.id === id.toUpperCase())]); if (pair.some(([f, q]) => f < 1 || f > N || !q) || (pair[0][0] === pair[1][0] && pair[0][1] === pair[1][1])) return false; if (S.mode !== 'compare' || pairHash() !== location.hash.toLowerCase()) go('compare', { pair, first: null }); return true; }
  const m = /^#flat-(\d+)([a-d])$/i.exec(location.hash); if (!m) return false; const f = +m[1], q = P.flats.find(x => x.id === m[2].toUpperCase()); if (f < 1 || f > N || !q) return false; if (S.mode !== 'tower' && S.f === f && S.q === q) return true; go('flat', { f, q }); return true; }
addEventListener('hashchange', () => { if (!fromHash() && S.mode !== 'tower') go('tower'); });
/* Live availability: a Google Sheet published as CSV, or the sample file next to this page */
function readSheet(text) {
  const rows = text.replace(/^\uFEFF/, '').split(/\r?\n/).map(l => [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map(m => m[1].replace(/^"|"$/g, '').replace(/""/g, '"').trim()));
  const head = rows.shift().map(h => h.toLowerCase()), at = k => head.findIndex(h => h.startsWith(k)), F = at('flat'), T = at('status'), R = at('price'); if (F < 0 || T < 0) throw new Error('sheet needs Flat and Status columns');
  const out = new Map(); for (const r of rows) { const id = (r[F] || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); if (!id) continue; const w = (r[T] || '').toLowerCase(); out.set(id, { status: /^(available|free|open|unsold)/.test(w) ? 'Available' : /sold|booked/.test(w) ? 'Sold' : /hold|held|reserved/.test(w) ? 'On hold' : 'Ask us', price: R < 0 ? 0 : parseFloat((r[R] || '').replace(/[^\d.]/g, '')) || 0 }); }
  if (!out.size) throw new Error('sheet is empty'); return out;
}
async function refresh() {
  if (!P.sheet) return; const was = JSON.stringify([...(live.rows || [])]) + live.failed;
  try { const res = await fetch(P.sheet + (P.sheet.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' }); if (!res.ok) throw new Error(res.status); live.rows = readSheet(await res.text()); live.at = new Date(); live.failed = false; }
  catch (e) { live.failed = true; console.warn('Live list:', e.message); }
  if (was !== JSON.stringify([...(live.rows || [])]) + live.failed) { const y = panel.scrollTop, a = document.activeElement, k = panel.contains(a) && (a.id ? '#' + a.id : Object.entries(a.dataset).map(([k, v]) => `[data-${k}="${v}"]`)[0]); draw(); panel.scrollTop = y; if (k) panel.querySelector(k)?.focus({ preventScroll: true }); }
}
refresh(); setInterval(() => { if (!document.hidden) refresh(); }, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

flat.setStyle(S.style); dress(); draw(); towerView(false); fromHash();
if (document.documentElement.classList.contains('opening')) {
  S.dress = dress; S.settle = () => { S.mode = 'tower'; dress(); draw(); towerView(false); $('#hint').style.opacity = 1; }; S.stop = () => { tween = null; S.last = null; orb.enabled = false; }; orb.enabled = false;
  const { open } = await import('./opening.js');
  S.film = await open({ S, scene, cam, levels, roof, glow, light, go, resize, poke, floorY, N, flats: P.flats, calm, small, notice: esc(P.notice) }); dress(); S.tick(performance.now()); sky.position.copy(cam.position);
}
requestAnimationFrame(frame);
gl.render(scene, cam); performance.mark('ready'); $('#load').classList.add('done'); setTimeout(() => $('#load').remove(), 700);
window.__demo = { S, gl, scene, go, cam, free, live, refresh, readSheet, step, keys, turn: a => { yaw = a; } };
