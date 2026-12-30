// The tower: flowing white decks, full-height glass, garden floors and a wave-shaped crown. Original design, drawn by code.
import * as THREE from 'three';
import { mergeGeometries } from './vendor/addons/BufferGeometryUtils.js';

export const GARDENS = [6, 12];
export function makeTower({ scene, U, N, floorY, H, W, D, CORE, POD, flats, small, surface, looks }) {
  const std = o => new THREE.MeshStandardMaterial({ roughness: .6, ...o }), X = CORE + W, M = small.matches ? 132 : 208, TAU = Math.PI * 2;
  const mt = { deck: std({ color: '#f3f2ee', roughness: .42 }), glass: std({ color: '#060a0c', roughness: .12 }), rail: std({ color: '#b7d3da', transparent: true, opacity: .2, roughness: .05, metalness: .2, depthWrite: false, side: 2 }), dark: std({ color: '#23292c', roughness: .4, metalness: .5 }), white: std({ color: '#f1efe9' }), cap: std({ color: '#dcd9d0' }) };
  mt.glass.envMapIntensity = 0; surface(mt.deck, 'deck', looks.deck, U); surface(mt.glass, 'curtain', looks.curtain, U);

  /* Outline of a floor: a rounded rectangle pushed in and out by a wave that travels as you go up */
  const base = (() => { const a = 18.1, b = 13.1, R = 4.4, sx = 2 * (a - R), sz = 2 * (b - R), arc = Math.PI * R / 2, L = 2 * (sx + sz) + 4 * arc, out = [];
    for (let i = 0; i < M; i++) { let s = i / M * L; const t = i / M; let done = false;
      for (const [len, cx, cz, dx, dz, nx, nz] of [[sz, a, -(b - R), 0, 1, 1, 0], [arc, a - R, b - R, 0, 0, 0, 0], [sx, a - R, b, -1, 0, 0, 1], [arc, -(a - R), b - R, 0, 0, 1, 0], [sz, -a, b - R, 0, -1, -1, 0], [arc, -(a - R), -(b - R), 0, 0, 2, 0], [sx, -(a - R), -b, 1, 0, 0, -1], [arc, a - R, -(b - R), 0, 0, 3, 0]]) {
        if (done) break; if (s > len) { s -= len; continue; } done = true;
        if (dx || dz) out.push([cx + dx * s, cz + dz * s, nx, nz, t]); else { const g = nx * Math.PI / 2 + s / R; out.push([cx + Math.cos(g) * R, cz + Math.sin(g) * R, Math.cos(g), Math.sin(g), t]); } } }
    return out; })();
  const wave = (t, f) => { const p = f * .36, e = 1.15 + .4 * Math.sin(f * .55 + 1), o = e * (Math.sin(TAU * 3 * t + p) * .78 + Math.sin(TAU * 5 * t - p * .7 + 1) * .3); return o + .16 * o * o + (GARDENS.includes(f) ? 1.35 : 0) + (f === 0 ? .7 : 0); };
  const ring = (f, off, y, lift) => base.map(([x, z, nx, nz, t]) => { const o = wave(t, f) + off; return [x + nx * o, y + (lift ? lift(t) : 0), z + nz * o]; });
  function sweep(rings, closeTop, closeBottom) {
    const pos = [], idx = []; rings.forEach(r => r.forEach(p => pos.push(...p)));
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < M; i++) { const j = (i + 1) % M, a = k * M + i, b = k * M + j, c = a + M, d = b + M; idx.push(a, b, c, b, d, c); }
    const cap = (r, up) => { const n = pos.length / 3; r.forEach(p => pos.push(...p)); const y = r.reduce((s, p) => s + p[1], 0) / M; pos.push(0, y, 0); for (let i = 0; i < M; i++) { const j = (i + 1) % M; up ? idx.push(n + M, n + j, n + i) : idx.push(n + M, n + i, n + j); } };
    if (closeTop) cap(rings[0], true); if (closeBottom) cap(rings.at(-1), false);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const deckG = (f, y = 0, lift) => sweep([[-.24, -.02], [-.06, .05], [.1, .03], [.2, -.08], [.2, -.24], [.1, -.37], [-.12, -.43], [-.55, -.43], [-1, -.32]].map(([o, h]) => ring(f, o, y + h, lift)), true, true);
  const mesh = (g, m, to, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; to.add(o); return o; };
  const rails = (f, to) => { mesh(sweep([ring(f, -.3, .02), ring(f, -.3, 1.06)]), mt.rail, to, false); mesh(sweep([ring(f, -.34, 1.05), ring(f, -.34, 1.11), ring(f, -.26, 1.11), ring(f, -.26, 1.05)].reverse()), mt.dark, to, false); };

  /* Glass and frames, one flat at a time so a floor can be opened */
  const wallG = (w, h, x, y, z, ry) => new THREE.PlaneGeometry(w, h).rotateY(ry).translate(x, y, z), boxG = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), GH = H - .3;
  const shell = q => { const x = q.sx * X, z = q.sz * D, glass = [wallG(D, GH, x - q.sx * .05, GH / 2, z / 2, q.sx * Math.PI / 2), wallG(X, GH, x / 2, GH / 2, z - q.sz * .05, q.sz > 0 ? 0 : Math.PI)], dark = [], white = [boxG(1.9, GH, .14, x + q.sx * .95, GH / 2, q.sz * .07)];
    for (let i = 0; i <= 7; i++) dark.push(boxG(.12, GH, .055, x, GH / 2, q.sz * D * i / 7)); for (let i = 1; i <= 9; i++) dark.push(boxG(.055, GH, .12, x * i / 9, GH / 2, z));
    dark.push(boxG(.1, .07, D, x, 2.68, z / 2), boxG(X, .07, .1, x / 2, 2.68, z), boxG(.1, .08, D, x, .04, z / 2), boxG(X, .08, .1, x / 2, .04, z)); return { glass, dark, white }; };
  const shells = flats.map(shell), whole = {}; for (const k of ['glass', 'dark', 'white']) whole[k] = mergeGeometries(shells.flatMap(s => s[k]));
  const quads = shells.map((s, i) => { const g = new THREE.Group(), q = flats[i]; for (const k in s) mesh(mergeGeometries(s[k]), mt[k], g); mesh(boxG(X, .12, D, q.sx * X / 2, GH + .02, q.sz * D / 2), mt.cap, g); g.visible = false; scene.add(g); return g; });
  const levels = [], bodies = [];
  for (let f = 1; f <= N; f++) { const g = new THREE.Group(), b = new THREE.Group(); g.position.y = floorY(f); mesh(deckG(f), mt.deck, g); rails(f, g); for (const k in whole) mesh(whole[k], mt[k], b); g.add(b); scene.add(g); levels.push(g); bodies.push(b); }

  /* Lobby floors and the canopy above them */
  const pod = new THREE.Group(); scene.add(pod); mesh(deckG(0, POD - .45), mt.deck, pod);
  { const g = [], d = []; for (const s of [-1, 1]) { g.push(wallG(24, 6.5, s * 16.2, 3.25, 0, s * Math.PI / 2), wallG(32.4, 6.5, 0, 3.25, s * 12, s > 0 ? 0 : Math.PI)); for (let i = 0; i <= 12; i++) d.push(boxG(.14, 6.5, .08, s * 16.2, 3.25, -12 + i * 2)); for (let i = 0; i <= 16; i++) d.push(boxG(.08, 6.5, .14, -16.2 + i * 2.025, 3.25, s * 12)); d.push(boxG(.2, .34, 24, s * 16.2, 3.3, 0), boxG(32.4, .34, .2, 0, 3.3, s * 12)); }
    mesh(mergeGeometries(g), mt.glass, pod); mesh(mergeGeometries(d), mt.dark, pod); const c = []; for (let i = 0; i < M; i += Math.round(M / 26)) { const [x, z, nx, nz, t] = base[i], o = wave(t, 0) - 1.1; c.push(new THREE.CylinderGeometry(.24, .24, 6.4, 14).translate(x + nx * o, 3.2, z + nz * o)); } mesh(mergeGeometries(c), mt.white, pod); }

  /* Crown */
  const roof = new THREE.Group(); roof.position.y = floorY(N + 1); scene.add(roof);
  mesh(deckG(N + 1), mt.deck, roof); rails(N + 1, roof);
  { const g = [], d = []; for (const s of [-1, 1]) { g.push(wallG(13, 3.3, s * 10, 1.65, 0, s * Math.PI / 2), wallG(20, 3.3, 0, 1.65, s * 6.5, s > 0 ? 0 : Math.PI)); for (let i = 0; i <= 8; i++) d.push(boxG(.1, 4, .07, s * 10, 2, -6.5 + i * 1.625)); for (let i = 0; i <= 12; i++) d.push(boxG(.07, 4, .1, -10 + i * 1.667, 2, s * 6.5)); } mesh(mergeGeometries(g), mt.glass, roof); mesh(mergeGeometries(d), mt.dark, roof);
    const lift = t => 1.15 * Math.sin(TAU * 2 * t + .9), c = []; mesh(deckG(N + 2, 4.9, lift), mt.deck, roof); for (let i = 0; i < M; i += Math.round(M / 22)) { const [x, z, nx, nz, t] = base[i], o = Math.min(wave(t, N + 1), wave(t, N + 2)) - 1.2, h = 4.6 + lift(t); c.push(new THREE.CylinderGeometry(.11, .11, h, 8).translate(x + nx * o, h / 2, z + nz * o)); } mesh(mergeGeometries(c), mt.white, roof); }

  const spots = (f, step, inset) => { const r = []; for (let i = 0; i < M; i += step) { const [x, z, nx, nz, t] = base[i], o = wave(t, f) - inset; r.push([x + nx * o, z + nz * o]); } return r; };
  const gardens = [...GARDENS.map(f => ({ to: levels[f - 1], y: 0, trees: spots(f, Math.round(M / 15), 1.5), hedge: spots(f, 2, .85) })), { to: pod, y: POD - .47, trees: spots(0, Math.round(M / 14), 1.5).filter(([x, z]) => Math.abs(x) > 17 || Math.abs(z) > 12), hedge: spots(0, 2, .8) }, { to: roof, y: 0, trees: spots(N + 1, Math.round(M / 12), 3.6), hedge: spots(N + 1, 3, .9) }];
  const bands = []; const bandG = f => bands[f] ||= sweep([ring(f, .32, H - .5), ring(f, .32, .1)].reverse());
  return { mt, levels, bodies, roof, quads, gardens, bandG };
}
