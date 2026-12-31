// The finished pictures, live: the camera follows the cursor (or a sideways drag) and, on the tower, finds the floor under it.
// The tower is a real curved wall in front of a real ground (numbers from build/clouds/align.py); other pictures move by their depth. Files: build/live.py.
const HZ = 881, F = 3072, PV = [15, 112], D = Math.PI / 180;
const EDGE: number[][] = [[1800,1732],[1827,1737],[1848,1755],[1900,1770],[2000,1786],[2100,1799],[2200,1806],[2300,1817],[2400,1828],[2500,1839],[2600,1842],[2655,1839],[2700,1828],[2750,1811],[2800,1789],[2842,1769],[2892,1740],[2930,1726]];
const FLOOR = [2010,1842,1745,1663,1587,1496,1407,1335,1248,1160,1073,994,911,830,740,657,575,490,400,307,150];
export const TOP_FLOOR = 18;

const VERT = `#version 300 es
void main(){ gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.); }`;
const HEAD = `#version 300 es
precision highp float; uniform sampler2D HOME,GROUND,MASK,DEPTH; uniform vec2 size,off,foc,ang; uniform float fit,zoom,sel,glow; out vec4 o; const vec2 S=vec2(3840.,2160.);
vec2 spot(){ vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y); return ((p-off)/fit-S*.5)/zoom+foc; }`;
const TOWER = `${HEAD}
const float HZ=881.,F=3072.; const vec3 PV=vec3(15.,0.,112.); const vec2 E[${EDGE.length}]=vec2[](${EDGE.map((e) => `vec2(${e[0]}.,${((e[1] - HZ) / 961).toFixed(5)})`)}); const float Y[${FLOOR.length}]=float[](${FLOOR.map((v) => `${v}.`)});
float edge(float u){ if(u<=E[0].x) return E[0].y; for(int i=1;i<${EDGE.length};i++) if(u<E[i].x) return mix(E[i-1].y,E[i].y,(u-E[i-1].x)/(E[i].x-E[i-1].x)); return E[${EDGE.length - 1}].y; }
vec2 proj(vec3 p){ return vec2(1920.+F*p.x/p.z,HZ-F*p.y/p.z); }
void main(){ vec2 f=spot(),q=f,t=f; bool still=abs(ang.x)+abs(ang.y)<1e-6; vec3 C,d;
  if(!still){ float c=cos(ang.x),s=sin(ang.x); vec3 r=vec3((f.x-1920.)/F,-(f.y-HZ)/F,1.); d=vec3(c*r.x+s*r.z,r.y,-s*r.x+c*r.z); C=PV+vec3(-c*PV.x-s*PV.z,0.,s*PV.x-c*PV.z); C.y+=ang.y;
    q=vec2(1920.+F*d.x/d.z,HZ-F*d.y/d.z); for(int i=0;i<9;i++){ float z=max(texture(DEPTH,q/S).r/100.,1e-5); q=mix(q,proj(C+d*((1./z-C.z)/d.z)),i<4?1.:.6); }
    float z=108.; for(int i=0;i<9;i++){ t=proj(C+d*((z-C.z)/d.z)); z=mix(z,100./edge(t.x),.8); } }
  float m=texture(MASK,t/S).r; vec3 w=texture(HOME,t/S).rgb, col=still?texture(HOME,f/S).rgb:mix(texture(GROUND,q/S).rgb,w,m);
  if(glow>.003){ float v=HZ+(t.y-HZ)/edge(t.x); int n=int(sel+.5); float lo=Y[n],hi=Y[n+1],in_=smoothstep(hi-3.,hi+1.,v)*(1.-smoothstep(lo-1.,lo+3.,v)),line=max(1.-smoothstep(3.,7.,abs(v-lo)),1.-smoothstep(3.,7.,abs(v-hi)));
    col=mix(col*(1.-.26*glow),col*(1.+.22*glow)+vec3(.05,.03,0.)*glow,in_*m); col=mix(col,vec3(1.,.78,.36),line*m*glow*.9*smoothstep(1800.,1850.,t.x)*(1.-smoothstep(2690.,2800.,t.x))); }
  o=vec4(col,1.); }`;
const PLACE = `${HEAD}
void main(){ vec2 f=spot(),q=f; for(int i=0;i<7;i++) q=mix(q,f+ang*(texture(DEPTH,q/S).r-.3),.75); o=vec4(texture(HOME,q/S).rgb,1.); }`;

type Tex = { flat?: Flat; home?: WebGLTexture; depth?: WebGLTexture; ground?: WebGLTexture; mask?: WebGLTexture };
export type Live = ReturnType<typeof liveTower>;

type Layer = { home: CanvasImageSource & { width: number; height: number }; ground?: ImageBitmap | HTMLCanvasElement; cut?: HTMLCanvasElement };
type Flat = { still: Layer; moving: Layer };
/** The same turn without WebGL: the tower is a wall of upright strips, the land is a floor of flat strips. */
function flatTower(canvas: HTMLCanvasElement, base: string) {
  const g = canvas.getContext('2d', { alpha: false })!, L = 1780, R = 2960;
  const pic = async (n: string) => { const r = await fetch(`${base}/${n}`); if (!r.ok) throw new Error(n); return createImageBitmap(await r.blob()); };
  const small = (im: CanvasImageSource & { width: number; height: number }) => { const c = Object.assign(document.createElement('canvas'), { width: Math.round(im.width * 0.4), height: Math.round(im.height * 0.4) }); c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height); return c; };
  const load = async (id: string): Promise<Flat> => {
    if (id !== 'home') { const home = await pic(`${id}-2560.webp`); return { still: { home }, moving: { home: small(home) } }; }
    const [home, ground, m] = await Promise.all([pic('home-2560.webp'), pic('ground-2560.webp'), pic('mask.png')]), k = home.width / 3840;
    const cut = Object.assign(document.createElement('canvas'), { width: Math.round((R - L) * k), height: home.height }), c = cut.getContext('2d')!;
    c.drawImage(m, (L * m.width) / 3840, 0, ((R - L) * m.width) / 3840, m.height, 0, 0, cut.width, cut.height);
    const a = c.getImageData(0, 0, cut.width, cut.height); for (let i = 0; i < a.data.length; i += 4) a.data[i + 3] = a.data[i]; c.putImageData(a, 0, 0);
    c.globalCompositeOperation = 'source-in'; c.drawImage(home, L * k, 0, cut.width, cut.height, 0, 0, cut.width, cut.height);
    return { still: { home, ground, cut }, moving: { home: small(home), ground: small(ground), cut: small(cut) } };
  };
  const draw = (t: Layer, tower: boolean, w: number, h: number, ox: number, oy: number, s: number, fx: number, now: { a: number; r: number; zoom: number; fy: number; glow: number; sel: number }, edge: (u: number) => number) => {
    const K = s * now.zoom, X0 = ox + s * 1920 - fx * K, Y0 = oy + s * 1080 - now.fy * K;
    g.setTransform(K, 0, 0, K, X0, Y0);
    if (!tower || !t.cut || !t.ground) { g.setTransform(K, 0, 0, K, X0 - now.a * 0.3 * K, Y0 - now.r * 0.3 * K); g.drawImage(t.home, 0, 0, 3840, 2160); return; }
    const c = Math.cos(now.a), q = Math.sin(now.a), Cx = PV[0] - c * PV[0] - q * PV[1], Cz = PV[1] + q * PV[0] - c * PV[1], k = t.ground.width / 3840;
    // where a point of the photo at 1/distance i lands after the turn
    const to = (x: number, y: number, i: number) => { const X = (x - 1920) / F - Cx * i, Z = 1 - Cz * i, z = q * X + c * Z; return [1920 + (F * (c * X - q * Z)) / z, HZ + (y - HZ + F * now.r * i) / z]; };
    const left = -X0 / K, right = (w - X0) / K, row = (y0: number, y1: number) => {
      const i0 = Math.max(0, (y0 - HZ) / 96100), i1 = Math.max(0, (y1 - HZ) / 96100), a = Math.min(left, to(0, y0, i0)[0]), b = Math.max(right, to(3840, y0, i0)[0]), t0 = to(2330, y0, i0)[1], t1 = to(2330, y1, i1)[1];
      g.drawImage(t.ground!, 0, y0 * k, 3840 * k, (y1 - y0) * k, a, t0, b - a, t1 - t0 + 1.5);
    };
    g.fillStyle = '#5a6488'; g.fillRect(left, -Y0 / K, right - left, 3000); row(0, HZ); for (let y = HZ; y < 2160; y += 12) row(y, Math.min(2160, y + 12));
    for (let x = L; x < R; x += 10) { const i = edge(x) / 100, i1 = edge(x + 10) / 100, a = to(x, 0, i), b = to(x, 2160, i), e = to(x + 10, 0, i1); g.drawImage(t.cut, (x - L) * k, 0, 10 * k, t.cut.height, a[0], a[1], e[0] - a[0] + 0.8, b[1] - a[1]); }
    if (now.glow < 0.01) return;
    const line = (f: number) => { const p: number[][] = []; for (let x = 1836; x <= 2888; x += 20) p.push(to(x, HZ + (FLOOR[f] - HZ) * edge(x), edge(x) / 100)); return p; }, lo = line(now.sel), hi = line(now.sel + 1);
    g.lineJoin = 'round'; g.beginPath(); [...hi, ...lo.slice().reverse()].forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
    g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,190,90,${0.24 * now.glow})`; g.fill(); g.globalCompositeOperation = 'source-over'; g.strokeStyle = `rgba(255,200,92,${0.95 * now.glow})`; g.lineWidth = 6; for (const e of [lo, hi]) { g.beginPath(); e.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); }
  };
  return { load, draw };
}

/** Draws into `canvas`, which covers `stage`. Uses WebGL2 where it is there and flatTower where it is not, so the building always moves. */
export function liveTower(canvas: HTMLCanvasElement, stage: HTMLElement, base: string, onFloor?: (n: number | null, x: number, y: number) => void) {
  const g = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' })!, flat = g ? null : flatTower(canvas, base);
  const program = (src: string) => {
    const p = g.createProgram()!;
    for (const [k, s] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, src]] as const) { const h = g.createShader(k)!; g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); }
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) ?? 'shader');
    const at: Record<string, WebGLUniformLocation | null> = {};
    return { p, u: (n: string) => (at[n] ??= g.getUniformLocation(p, n)) };
  };
  const tower = g && program(TOWER), place = g && program(PLACE), touch = matchMedia('(pointer: coarse)').matches;
  const need = Math.max(innerWidth, (innerHeight * 16) / 9) * devicePixelRatio, px = Math.min(screen.width, screen.height) < 600 ? 2560 : need > 4300 && !touch ? 5120 : need > 2700 ? 3840 : 2560;
  const texture = (put: () => void) => {
    const t = g.createTexture()!; g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, t); put();
    for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.MIRRORED_REPEAT);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); return t;
  };
  const get = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(url); return r; };
  // a big picture goes to the graphics chip in thin slices, one per frame, and never while someone scrolls
  let dead = false, scrolled = -1e9; const onScroll = () => { scrolled = performance.now(); }; addEventListener('scroll', onScroll, { passive: true });
  const calm = async () => { do await new Promise((r) => { requestAnimationFrame(r); setTimeout(r, 200); }); while (!dead && performance.now() - scrolled < 250); };
  const photo = async (n: string) => {
    const blob = await (await get(`${base}/${n}-${px}.webp`)).blob(), H = (px * 9) / 16, step = H / 12;
    const t = texture(() => g.texStorage2D(g.TEXTURE_2D, Math.floor(Math.log2(px)) + 1, g.RGBA8, px, H));
    const whole = await createImageBitmap(blob);
    for (let y = 0; y < H; y += step) { await calm(); if (dead) return t; const b = await createImageBitmap(whole, 0, y, px, step); g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, y, g.RGBA, g.UNSIGNED_BYTE, b); b.close(); }
    whole.close(); await calm(); if (dead) return t;
    g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, t); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); return t;
  };
  const depth = async (n: string) => { const b = new Uint16Array(await (await get(`${base}/${n}.depth`)).arrayBuffer()); return texture(() => { g.pixelStorei(g.UNPACK_ALIGNMENT, 2); g.texImage2D(g.TEXTURE_2D, 0, g.R16F, 640, 360, 0, g.RED, g.HALF_FLOAT, b); }); };
  let solid: Uint8ClampedArray | null = null; // small copy of the tower's outline, to know whether the cursor is on it
  const mask = async () => {
    const b = await createImageBitmap(await (await get(`${base}/mask.png`)).blob()), c = Object.assign(document.createElement('canvas'), { width: 480, height: 270 }).getContext('2d')!;
    c.drawImage(b, 0, 0, 480, 270); solid = c.getImageData(0, 0, 480, 270).data;
    if (flat) return null as unknown as WebGLTexture;
    return texture(() => { g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, b); b.close(); });
  };
  const sets = new Map<string, Promise<Tex>>();
  const load = (id: string) => { let s = sets.get(id); if (!s) { s = (async () => flat ? { flat: await flat.load(id), ...(id === 'home' && (await mask(), {})) } : id === 'home' ? { depth: await depth(id), mask: await mask(), home: await photo(id), ground: await photo('ground') } : { depth: await depth(id), home: await photo(id) })(); s.catch(() => sets.delete(id)); sets.set(id, s); } return s; };

  let id = '', tex: Tex | null = null, at = 0.5, raf = 0, last = 0, on = false, slow = 0, res = 1;
  let mx = 0, my = 0, px_ = -1, py_ = -1, moved = -1e9, began = 0, drag = 0, turn = 0, over: number | null = null, pinned: number | null = null, dive = false;
  const now = { a: 0, r: 0, zoom: 1, fx: 1920, fy: 1080, glow: 0, sel: 1 };
  let before = [9, 9, 9, 9, 9], drawn = '';
  let eye = 1920; // where the camera looks, turn included
  const fit = () => { const W = stage.clientWidth, H = stage.clientHeight, s = Math.max(W / 3840, H / 2160); return { W, H, s, ox: (W - 3840 * s) * at, oy: (H - 2160 * s) / 2 }; };
  const edge = (u: number) => { const e = EDGE; if (u <= e[0][0]) return (e[0][1] - HZ) / 961; for (let i = 1; i < e.length; i++) if (u < e[i][0]) return (e[i - 1][1] + ((e[i][1] - e[i - 1][1]) * (u - e[i - 1][0])) / (e[i][0] - e[i - 1][0]) - HZ) / 961; return (e[e.length - 1][1] - HZ) / 961; };
  /** the floor at a point of the stage, or null */
  const floorAt = (x: number, y: number) => {
    if (id !== 'home' || !solid) return null;
    const v = fit(), fx = ((x - v.ox) / v.s - 1920) / now.zoom + eye, fy = ((y - v.oy) / v.s - 1080) / now.zoom + now.fy, c = Math.cos(now.a), s = Math.sin(now.a), rx = (fx - 1920) / F, ry = -(fy - HZ) / F;
    const d = [c * rx + s, ry, -s * rx + c], C = [PV[0] - c * PV[0] - s * PV[1], now.r, PV[1] + s * PV[0] - c * PV[1]]; let z = 108, tx = fx, ty = fy;
    for (let i = 0; i < 12; i++) { const k = (z - C[2]) / d[2], X = C[0] + d[0] * k, Yy = C[1] + d[1] * k, Z = C[2] + d[2] * k; tx = 1920 + (F * X) / Z; ty = HZ - (F * Yy) / Z; z += (100 / edge(tx) - z) * 0.8; }
    if (tx < 0 || tx >= 3840 || ty < 0 || ty >= 2160 || solid[(Math.floor(ty / 8) * 480 + Math.floor(tx / 8)) * 4] < 128) return null;
    const h = HZ + (ty - HZ) / edge(tx); let n = 0; for (let i = 1; i < FLOOR.length; i++) if (h < FLOOR[i]) n = i;
    return n >= 1 && n <= TOP_FLOOR ? n : null;
  };
  const draw = (t: number) => {
    raf = 0;
    if (!on || dead || !tex) return;
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016), v = fit(), home = id === 'home'; last = t;
    // too heavy for this device: draw fewer points
    slow = dt > 0.021 && drawn === '' ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 14 && res > 0.5) { res *= 0.8; slow = 0; }
    const rest = !!flat && Math.abs(now.a - before[0]) < 4e-5 && Math.abs(now.r - before[1]) < 2e-3 && Math.abs(now.zoom - before[2]) < 1e-3 && Math.abs(now.glow - before[3]) < 0.01 && now.sel === before[4], cap = Math.sqrt((flat ? (rest ? 4e6 : 5.5e5) : touch ? 4.2e6 : 1.5e7) / (v.W * v.H)), dpr = Math.min(devicePixelRatio, cap) * (rest ? 1 : res), w = Math.round(v.W * dpr), h = Math.round(v.H * dpr);
    const key = rest ? `${w},${h},${now.sel},${id}` : ''; before = [now.a, now.r, now.zoom, now.glow, now.sel];
    const skip = rest && key === drawn; drawn = key; // at rest the sharp picture is drawn once
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    // where the camera wants to be
    const idle = t - moved > 9000 && over == null, wake = Math.min(1, (t - began) / 700), sway = Math.sin((t - began) / 3400);
    if (idle && !drag) turn *= Math.exp(-dt * 0.5);
    let x = touch || idle ? sway * 0.55 + turn : mx, y = touch || idle ? 0 : my, zoom = home ? 1.12 : 1.05, gx = 1920, gy = 1080;
    if (pinned != null && home) { x = x * 0.35; y *= 0.3; zoom = dive ? 9 : v.W < v.H ? 1.5 : 2; const ty = HZ + ((FLOOR[pinned] + FLOOR[pinned + 1]) / 2 - HZ) * edge(2330), c0 = [((v.W * (v.W < v.H ? 0.5 : dive ? 0.5 : 0.58)) - v.ox) / v.s, (v.H * (v.W < v.H && !dive ? 0.42 : 0.5) - v.oy) / v.s]; gx = 2330 - (c0[0] - 1920) / zoom; gy = ty - (c0[1] - 1080) / zoom; }
    x = Math.max(-1, Math.min(1, x));
    const k = 1 - Math.exp(-dt * 6 * wake), kz = 1 - Math.exp(-dt * (dive ? 5.5 : 3.2) * wake), to = home ? { a: x * 4.6 * D, r: -y * 3.6 } : { a: x * 62, r: y * 28 };
    now.a += (to.a - now.a) * k; now.r += (to.r - now.r) * k; now.zoom += (zoom - now.zoom) * kz;
    // half of the turn is panned back, so the building itself moves too and the picture never runs out at the side
    const pan = home ? -Math.tan(now.a) * F * 0.5 : 0; now.fx += (gx - now.fx) * kz; now.fy += (gy - now.fy) * kz;
    const keep = 1920 - 1920 / now.zoom, fx = pinned == null ? 1920 + Math.max(-keep, Math.min(keep, now.fx - 1920 + pan)) : now.fx; eye = fx;
    if (onFloor && home && px_ >= 0 && !touch && pinned == null) { const f = floorAt(px_, py_); if (f !== over) { over = f; onFloor(f, px_, py_); } }
    const lit = pinned ?? over; if (lit != null) now.sel = lit; now.glow += ((lit != null && !dive ? 1 : 0) - now.glow) * (1 - Math.exp(-dt * 12));
    if (flat && tex.flat) { const e = w / v.W; if (!skip) flat.draw(rest ? tex.flat.still : tex.flat.moving, home, w, h, v.ox * e, v.oy * e, v.s * e, fx, now, edge); raf = requestAnimationFrame(draw); return; }
    const q = home ? tower : place; g.viewport(0, 0, w, h); g.useProgram(q.p);
    ([['HOME', tex.home], ['GROUND', tex.ground], ['MASK', tex.mask], ['DEPTH', tex.depth]] as const).forEach(([n, u], i) => { if (u) { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, u); g.uniform1i(q.u(n), i); } });
    const e = w / v.W; g.uniform2f(q.u('size'), w, h); g.uniform2f(q.u('off'), v.ox * e, v.oy * e); g.uniform1f(q.u('fit'), v.s * e); g.uniform2f(q.u('foc'), fx, now.fy); g.uniform2f(q.u('ang'), now.a, now.r); g.uniform1f(q.u('zoom'), now.zoom); g.uniform1f(q.u('sel'), now.sel); g.uniform1f(q.u('glow'), now.glow);
    g.drawArrays(g.TRIANGLES, 0, 3);
    raf = requestAnimationFrame(draw);
  };
  const run = (yes: boolean) => { on = yes; if (on && !raf && tex) { last = performance.now(); raf = requestAnimationFrame(draw); } };
  const move = (e: PointerEvent) => {
    const b = stage.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if (e.pointerType === 'mouse') { mx = (x / b.width) * 2 - 1; my = (y / b.height) * 2 - 1; const free = !(e.target as Element).closest('a,button,.card'); px_ = free ? x : -1; py_ = y; if (!free && over != null) { over = null; onFloor?.(null, 0, 0); } moved = performance.now(); if (over != null) onFloor?.(over, x, y); }
    else if (drag) { turn = Math.max(-1.4, Math.min(1.4, turn - (x - drag) / (b.width * 0.35))); drag = x; moved = performance.now(); }
  };
  const down = (e: PointerEvent) => { if (e.pointerType !== 'mouse') drag = Math.max(1, e.clientX - stage.getBoundingClientRect().left); };
  const up = () => { drag = 0; };
  const out = () => { px_ = -1; if (over != null) { over = null; onFloor?.(null, 0, 0); } moved = -1e9; };
  stage.addEventListener('pointermove', move); stage.addEventListener('pointerdown', down); stage.addEventListener('pointerleave', out); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const lost = (e: Event) => { e.preventDefault(); dead = true; canvas.remove(); };
  canvas.addEventListener('webglcontextlost', lost);
  return {
    load, run, floorAt,
    /** starts exactly on the still picture, then comes alive */
    show: async (name: string, x: number) => { const t = await load(name); if (dead) return false; tex = t; id = name; at = x; Object.assign(now, { a: 0, r: 0, zoom: 1, fx: 1920, fy: 1080, glow: 0 }); turn = 0; over = pinned = null; dive = false; began = performance.now(); on = true; cancelAnimationFrame(raf); draw(began); return true; },
    pin: (n: number | null) => { pinned = n; dive = false; over = null; },
    dive: () => { dive = true; },
    stop: () => { dead = true; cancelAnimationFrame(raf); removeEventListener('scroll', onScroll); stage.removeEventListener('pointermove', move); stage.removeEventListener('pointerdown', down); stage.removeEventListener('pointerleave', out); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); canvas.removeEventListener('webglcontextlost', lost); g?.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
