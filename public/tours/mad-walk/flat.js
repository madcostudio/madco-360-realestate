// One flat, in local metres: u runs from the core to the outer wall, v from the party wall outwards.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/addons/RoundedBoxGeometry.js';

export const H = 3.3, W = 12, D = 10.5, CEIL = 2.95;

// Walls: axis, fixed position, from, to, thickness, openings [from, to, sill, head]
export const outer = [
  ['v', W, 0, D, .2, [[.45, 5, 0, 2.6], [6.1, 9.4, .55, 2.6]]],
  ['u', D, 0, W, .2, [[1.4, 2.2, 1.6, 2.4], [4.6, 7, .75, 2.6]]]
];
const inner = [
  ['u', .06, 0, W, .12, []],
  ['v', .06, 0, D, .12, [[.4, 1.4, 0, 2.2]]],
  ['u', 5.2, 0, W, .12, [[2.45, 3.3, 0, 2.2], [6.4, 7.3, 0, 2.2], [8.2, 9.1, 0, 2.2]]],
  ['v', 3.5, 3.1, 5.2, .12, []],
  ['v', 3.8, 5.2, D, .12, [[9.1, 9.9, 0, 2.2]]],
  ['v', 7.6, 5.2, D, .12, []],
  ['u', 7.6, 0, 3.8, .12, []]
];
export const walk = [[3.4,11.8,.35,4.9],[.4,3.5,.35,3.0],[1.0,3.2,.35,4.9],[11.5,12.6,1.2,4.3],[12.3,13.5,.5,5],
  [8.4,8.9,4.6,5.8],[7.95,11.6,5.6,9.5],[6.6,7.1,4.6,5.8],[4.15,7.3,5.6,10.1],[2.6,3.15,4.6,5.8],[.4,3.45,5.5,7.3]];
export const blocks = [[8.7,11.7,0,1.35],[9.5,10.9,1.9,2.9],[4.6,6.7,1.65,2.75],[7.6,10,6.8,8.8],[3.8,6,7.15,8.85]];
export const rooms = {
  Living:   { at: [6.9, 3.75], look: [12, 2.5], h: -.07 },
  Balcony:  { at: [12.75, 1.5], look: [40, 7], h: -.1 },
  Bedroom:  { at: [8.2, 6.0], look: [11.4, 8.4], h: -.08 },
  'Bedroom 2': { at: [6.95, 5.75], look: [4.6, 10], h: -.1 },
  Kitchen:  { at: [3.3, 1.3], look: [.4, 4.3], h: -.12 }
};
export const styles = {
  Coastal:  { wall:'#f3f3ee', accent:'#4d8f98', wood:'#cfae83', floor:'tile',  tile:'#e4e0d6', cloth:'#e9e6dd', cloth2:'#2f7580', stone:'#eeeeea', cab:'#d9e5e3', metal:'#b99b62' },
  Heritage: { wall:'#f6efe2', accent:'#b5532f', wood:'#7a4726', floor:'oxide', tile:'#8f2f20', cloth:'#efe3cd', cloth2:'#3e6a4b', stone:'#3a3b3b', cab:'#8a5330', metal:'#b08a45' },
  Graphite: { wall:'#d2d3d2', accent:'#30383c', wood:'#5b4636', floor:'wood',  tile:'#6d5442', cloth:'#8d9291', cloth2:'#c0622f', stone:'#26292b', cab:'#3b4347', metal:'#d1d3d3' }
};

export function wallBoxes([axis, at, a, b, t, holes], h) {
  const out = [], put = (p, q, y0, y1) => { if (q - p > .001 && y1 - y0 > .001) out.push(axis === 'u' ? [p, q, y0, y1, at - t/2, at + t/2] : [at - t/2, at + t/2, y0, y1, p, q]); };
  let c = a;
  for (const [p, q, s, top] of holes) { put(c, p, 0, h); put(p, q, 0, s); put(p, q, top, h); c = q; }
  put(c, b, 0, h);
  return out;
}
function tex(size, rep, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const floors = {
  tile: () => tex(512, [6, 5.4], (g, s) => { g.fillStyle = '#fff'; g.fillRect(0,0,s,s); g.strokeStyle = 'rgba(70,70,60,.4)'; g.lineWidth = 3; g.strokeRect(0,0,s,s); }),
  oxide: () => tex(512, [2, 2], (g, s) => { g.fillStyle = '#fff'; g.fillRect(0,0,s,s); for (let i=0;i<220;i++){ const r=20+rnd()*70,x=rnd()*s,y=rnd()*s,q=g.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,'rgba(60,10,0,.05)'); q.addColorStop(1,'rgba(60,10,0,0)'); g.fillStyle=q; g.fillRect(x-r,y-r,2*r,2*r);} }),
  wood: () => tex(1024, [3, 2.6], (g, s) => { const n=8; for (let i=0;i<n;i++){ let x=-rnd()*400; while(x<s){ const w=300+rnd()*300, l=215+rnd()*40; g.fillStyle=`rgb(${l},${l-6},${l-12})`; g.fillRect(x,i*s/n,w,s/n); g.fillStyle='rgba(30,15,0,.05)'; for(let k=0;k<9;k++) g.fillRect(x,i*s/n+rnd()*s/n,w,1.5); g.fillStyle='rgba(20,10,0,.4)'; g.fillRect(x,i*s/n,2,s/n); x+=w; } g.fillRect(0,i*s/n,s,2);} })
};
function art(kind) {
  return tex(256, [1, 1], (g, s) => {
    const p = kind ? ['#e9d8bd','#a63d24','#0d4f55'] : ['#cfe0df','#2f8794','#f0a35e'];
    g.fillStyle = p[0]; g.fillRect(0,0,s,s); g.fillStyle = p[2]; g.beginPath(); g.arc(s*.62, s*.4, s*.17, 0, 7); g.fill();
    g.fillStyle = p[1]; g.beginPath(); g.moveTo(0,s*.62); g.bezierCurveTo(s*.3,s*.46,s*.6,s*.8,s,s*.58); g.lineTo(s,s); g.lineTo(0,s); g.fill();
  });
}

export function makeFlat() {
  const root = new THREE.Group(), furn = new THREE.Group(), lid = new THREE.Group(), lamps = [];
  const M = o => new THREE.MeshStandardMaterial({ roughness: .75, ...o });
  const m = { wall:M({roughness:.95}), accent:M({roughness:.95}), wood:M({roughness:.55}), floor:M({roughness:.35}), cloth:M({roughness:1}), cloth2:M({roughness:1}), stone:M({roughness:.25}), cab:M({roughness:.45}), metal:M({roughness:.3,metalness:.8}),
    white:M({color:'#f5f5f2',roughness:.6}), dark:M({color:'#15191a',roughness:.25}), steel:M({color:'#a9b0b1',roughness:.35,metalness:.7}), leaf:M({color:'#3c6e3a',side:2}), pot:M({color:'#a9573a'}), sheer:M({color:'#fbfaf5',transparent:true,opacity:.72,side:2}), bulb:M({color:'#fff3d9',emissive:'#ffcf8a',emissiveIntensity:0}), glass:M({color:'#bfe0e3',transparent:true,opacity:.16,roughness:.05,depthWrite:false}) };
  const add = (g, mat, x, y, z, to = furn, ry = 0) => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = !mat.transparent; o.receiveShadow = true; to.add(o); return o; };
  const box = (mat, u0, u1, y0, y1, v0, v1, to = furn, r = 0) => { const w=u1-u0,h=y1-y0,d=v1-v0; return add(r ? new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2.01,h/2.01,d/2.01)) : new THREE.BoxGeometry(w,h,d), mat, (u0+u1)/2, (y0+y1)/2, (v0+v1)/2, to); };
  const cyl = (mat, r, h, x, y, z, to = furn, r2 = r) => add(new THREE.CylinderGeometry(r2, r, h, 28), mat, x, y, z, to);

  // Shell
  box(m.floor, 0, W, -.02, .02, 0, D, root).castShadow = false;
  box(m.stone, W, 13.9, -.02, .01, .15, 5.4, root);
  for (const w of [...outer, ...inner]) for (const b of wallBoxes(w, CEIL)) box(m.wall, ...b, root);
  box(m.accent, 9.25, 11.85, 0, CEIL, 5.10, 5.135, root);          // TV wall
  box(m.accent, 7.665, 7.70, 0, CEIL, 5.3, 9.85, root);            // headboard wall
  for (const [a,b,y0,y1,ax] of [[.45,5,0,2.6,1],[6.1,9.4,.55,2.6,1],[4.6,7,.75,2.6,0],[1.4,2.2,1.6,2.4,0]]) {
    const n = Math.max(1, Math.round((b-a)/1.55));
    for (let i=0;i<=n;i++){ const p=a+(b-a)*i/n, q=.03; if (ax && a===.45 && i===1) continue; ax ? box(m.dark,W-.05,W+.05,y0,y1,p-q,p+q,root) : box(m.dark,p-q,p+q,y0,y1,D-.05,D+.05,root); }
    ax ? box(m.dark,W-.05,W+.05,y1-.05,y1,a,b,root) : box(m.dark,a,b,y1-.05,y1,D-.05,D+.05,root);
    if (a !== .45) ax ? box(m.glass,W-.01,W+.01,y0,y1,a,b,root) : box(m.glass,a,b,y0,y1,D-.01,D+.01,root);
    else box(m.glass,W-.01,W+.01,y0,y1,3.5,b,root);
  }
  box(m.glass, 13.82, 13.85, .05, 1.08, .15, 5.4, root); box(m.dark, 13.79, 13.88, 1.08, 1.12, .15, 5.4, root);
  box(m.glass, W+.1, 13.85, .05, 1.08, 5.36, 5.39, root); box(m.dark, W+.1, 13.88, 1.08, 1.12, 5.34, 5.4, root);
  box(m.wall, W, 13.9, 0, CEIL, .02, .14, root);
  box(m.white, -.1, 13.9, CEIL-.01, H-.02, -.1, D+.12, lid);
  box(m.wood, .02, .1, 0, 2.2, .4, 1.4, root);

  // Living
  box(m.cloth2, 8.75, 11.55, .02, .035, 1.2, 4.1);
  box(m.cloth, 8.9, 11.5, .14, .42, .25, 1.2, furn, .07); box(m.cloth, 8.9, 11.5, .3, .84, .2, .46, furn, .08);
  box(m.cloth, 8.85, 9.08, .14, .62, .22, 1.2, furn, .07); box(m.cloth, 11.32, 11.55, .14, .62, .22, 1.2, furn, .07);
  for (const [x,c] of [[9.4,'cloth2'],[9.85,'accent'],[11,'cloth2']]) { const o=box(m[c], x-.22, x+.22, .43, .85, .47, .6, furn, .06); o.rotation.x=-.2; }
  cyl(m.wood,.48,.045,10,.4,2.35); cyl(m.wood,.36,.045,10.5,.31,2.65); cyl(m.dark,.05,.38,10,.2,2.35); cyl(m.dark,.05,.3,10.5,.16,2.65);
  box(m.wood, 9.4, 11.7, .22, .52, 4.72, 5.08, furn, .02); box(m.dark, 9.75, 11.35, .92, 1.84, 5.04, 5.08);
  add(new THREE.PlaneGeometry(1.5,1), new THREE.MeshStandardMaterial({map:art(0),roughness:.9}), 10.2, 1.62, .145); box(m.wood, 9.43,10.97,1.1,2.14,.125,.14);
  // Armchair
  box(m.accent, 8.0, 8.75, .16, .44, 2.9, 3.65, furn, .08); box(m.accent, 7.95, 8.15, .3, .86, 2.9, 3.65, furn, .08);
  // Dining
  box(m.wood, 4.75, 6.55, .72, .765, 1.75, 2.65, furn, .02); for (const x of [4.9,6.4]) for (const z of [1.87,2.53]) box(m.wood,x-.03,x+.03,0,.72,z-.03,z+.03);
  for (const x of [5.2,6.1]) for (const s of [-1,1]) { const z=2.2+s*.72; box(m.cloth,x-.22,x+.22,.42,.48,z-.22,z+.22,furn,.03); box(m.wood,x-.22,x+.22,.55,.88,z+s*.2-.02,z+s*.2+.02,furn,.02); for (const a of [-.19,.19]) for (const b of [-.19,.19]) box(m.wood,x+a-.015,x+a+.015,0,.42,z+b-.015,z+b+.015); }
  cyl(m.pot,.1,.16,5.65,.85,2.2,furn,.13);
  for (const x of [5.2,6.1]) { cyl(m.dark,.006,.95,x,CEIL-.47,2.2,lid); cyl(m.metal,.17,.18,x,CEIL-1.02,2.2,lid,.07); add(new THREE.SphereGeometry(.06,16,12),m.bulb,x,CEIL-1.08,2.2,lid); }
  // Kitchen
  box(m.cab,.13,.72,.1,.86,2.35,5.13); box(m.cab,.72,2.3,.1,.86,4.54,5.13); box(m.stone,.12,.75,.86,.9,2.35,5.14); box(m.stone,.75,2.33,.86,.9,4.51,5.14);
  box(m.cab,.13,.48,1.5,2.35,2.35,5.13); box(m.stone,.121,.135,.9,1.5,2.35,5.13); box(m.steel,.14,.78,0,1.85,1.6,2.28,furn,.03);
  box(m.dark,.2,.66,.9,.912,3.0,3.6); box(m.steel,1.2,1.75,.895,.905,4.62,5.0); cyl(m.steel,.012,.28,1.48,1.03,5.05);
  for (let i=1;i<5;i++) box(m.dark,.716,.724,.12,.84,2.35+i*.55,2.36+i*.55);
  // Bedroom
  box(m.wood,7.72,9.85,.12,.3,6.9,8.7,furn,.03); box(m.white,7.8,9.82,.3,.54,6.93,8.67,furn,.08); box(m.cloth2,8.75,9.86,.44,.585,6.9,8.7,furn,.05); box(m.wood,7.7,7.78,.2,1.15,6.6,9.0,furn,.03);
  for (const z of [7.36,8.24]) box(m.cloth,7.86,8.28,.54,.68,z-.34,z+.34,furn,.07);
  for (const z of [6.62,8.98]) { box(m.wood,7.75,8.15,.1,.5,z-.2,z+.2,furn,.02); cyl(m.metal,.05,.24,7.95,.62,z); cyl(m.bulb,.13,.2,7.95,.83,z,furn,.09); }
  box(m.cab,7.72,10.9,.05,2.5,9.86,10.38); for (let i=1;i<6;i++) box(m.dark,7.72+i*.53,7.728+i*.53,.08,2.46,9.852,9.862);
  box(m.accent,10.75,11.4,.16,.44,5.45,6.05,furn,.08);
  // Bedroom 2
  box(m.wood,3.9,5.95,.12,.3,7.25,8.75,furn,.03); box(m.white,3.96,5.92,.3,.52,7.28,8.72,furn,.08); box(m.accent,4.9,5.96,.42,.56,7.25,8.75,furn,.05); box(m.wood,3.87,3.95,.2,1.05,7.1,8.9,furn,.03);
  for (const z of [7.65,8.35]) box(m.cloth,4.02,4.42,.52,.65,z-.3,z+.3,furn,.07);
  box(m.wood,6.98,7.52,.72,.755,7.6,9.1,furn,.01); for (const z of [7.65,9.05]) box(m.dark,7.0,7.5,0,.72,z-.02,z+.02); box(m.dark,7.38,7.42,.85,1.25,8.0,8.7); box(m.cloth2,6.35,6.8,.42,.5,8.1,8.6,furn,.03); box(m.cloth2,6.35,6.42,.5,.95,8.1,8.6,furn,.03); cyl(m.dark,.03,.42,6.58,.21,8.35);
  add(new THREE.PlaneGeometry(.9,1.1), new THREE.MeshStandardMaterial({map:art(1),roughness:.9}), 3.875, 1.75, 8, furn, Math.PI/2);
  // Baths
  for (const [z,w] of [[5.3,0],[7.7,1]]) { box(m.stone,.15,1.35,.78,.84,z+.05,z+.55); box(m.cab,.18,1.32,.3,.78,z+.05,z+.52); box(m.white,.5,1,.84,.95,z+.1,z+.48,furn,.05); box(m.white,2.0-w*.2,2.4-w*.2,0,.42,z+.05,z+.7,furn,.1); }
  // Curtains and plants
  const curtain = (ax, at, a, b, h) => { const n=40, g=new THREE.PlaneGeometry(b-a,h,n,1), p=g.attributes.position; for(let i=0;i<p.count;i++) p.setZ(i, Math.sin(p.getX(i)*24)*.045); g.computeVertexNormals(); add(g, m.sheer, ax?at:(a+b)/2, h/2+.03, ax?(a+b)/2:at, furn, ax?-Math.PI/2:0); };
  curtain(1,11.78,.3,.95,2.7); curtain(1,11.78,4.45,5.08,2.7); curtain(1,11.78,5.65,6.35,2.7); curtain(1,11.78,9.2,9.8,2.7); curtain(0,10.28,4.1,4.75,2.7); curtain(0,10.28,6.85,7.45,2.7);
  const plant = (x,z,s) => { cyl(m.pot,.15*s,.32*s,x,.16*s,z,furn,.2*s); for(let i=0;i<11;i++){ const g=new THREE.PlaneGeometry(.13*s,.95*s,1,5), p=g.attributes.position; for(let k=0;k<p.count;k++){ const t=(p.getY(k)+.475*s)/(.95*s); p.setX(k,p.getX(k)*Math.sin(Math.PI*(t*.88+.1))*1.5); p.setZ(k,t*t*.45*s); p.setY(k,t*.9*s-t*t*.25*s);} g.computeVertexNormals(); const o=add(g,m.leaf,x,.3*s,z,furn,i*2.4); o.scale.y=.7+rnd()*.6; } };
  plant(11.35,4.75-.35,1.15); plant(4.0,.55,1.3); plant(13.35,4.8,1); plant(12.5,5.0,.75); plant(7.3,5.75,.8);
  for (const z of [1.6,3.4]) { box(m.wood,12.95,13.5,.36,.42,z-.28,z+.28,furn,.02); box(m.wood,12.4+.5,12.96,.42,.9,z-.28,z+.28,furn,.02); for (const a of [12.98,13.46]) for (const b of [-.25,.25]) box(m.wood,a-.02,a+.02,0,.36,z+b-.02,z+b+.02); }
  cyl(m.metal,.22,.03,13.2,.45,2.5); cyl(m.dark,.02,.44,13.2,.22,2.5);

  for (const [x,z,p] of [[10.2,2.6,9],[5.7,2.2,7],[1.7,3.4,5],[9.7,7.6,7],[5.6,7.6,6],[1.8,6.4,3]]) {
    const l = new THREE.PointLight('#ffd2a0', 0, 9, 1.7); l.position.set(x, 1.95, z); l.userData.p = p; root.add(l); lamps.push(l);
    cyl(m.bulb, .09, .02, x + .6, CEIL - .01, z, lid);
  }
  root.add(furn, lid);
  const maps = {};
  const setStyle = name => {
    const bare = name === 'Bare', s = styles[bare ? 'Coastal' : name];
    furn.visible = !bare;
    for (const k of ['wall','wood','cloth','cloth2','stone','cab','metal']) m[k].color.set(s[k]);
    m.accent.color.set(bare ? s.wall : s.accent); m.floor.color.set(s.tile); m.floor.roughness = s.floor === 'wood' ? .5 : .28;
    m.floor.map = maps[s.floor] ||= floors[s.floor](); m.floor.needsUpdate = true;
  };
  const setNight = n => { for (const l of lamps) l.intensity = l.userData.p * n; m.bulb.emissiveIntensity = n * 2.2; };
  return { root, lid, setStyle, setNight };
}
