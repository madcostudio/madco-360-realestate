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

type Tex = { home: WebGLTexture; depth: WebGLTexture; ground?: WebGLTexture; mask?: WebGLTexture };
export type Live = ReturnType<typeof liveTower>;

/** Draws into `canvas`, which covers `stage`. Throws when the device has no WebGL2; the page then keeps its still picture. */
export function liveTower(canvas: HTMLCanvasElement, stage: HTMLElement, base: string, onFloor?: (n: number | null, x: number, y: number) => void) {
  const g = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!g) throw new Error('no webgl2');
  const program = (src: string) => {
    const p = g.createProgram()!;
    for (const [k, s] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, src]] as const) { const h = g.createShader(k)!; g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); }
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) ?? 'shader');
    const at: Record<string, WebGLUniformLocation | null> = {};
    return { p, u: (n: string) => (at[n] ??= g.getUniformLocation(p, n)) };
  };
  const tower = program(TOWER), place = program(PLACE), touch = matchMedia('(pointer: coarse)').matches;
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
    return texture(() => { g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, b); b.close(); });
  };
  const sets = new Map<string, Promise<Tex>>();
  const load = (id: string) => { let s = sets.get(id); if (!s) { s = (async () => id === 'home' ? { depth: await depth(id), mask: await mask(), home: await photo(id), ground: await photo('ground') } : { depth: await depth(id), home: await photo(id) })(); s.catch(() => sets.delete(id)); sets.set(id, s); } return s; };

  let id = '', tex: Tex | null = null, at = 0.5, raf = 0, last = 0, on = false, slow = 0, res = 1;
  let mx = 0, my = 0, px_ = -1, py_ = -1, moved = -1e9, began = 0, drag = 0, turn = 0, over: number | null = null, pinned: number | null = null, dive = false;
  const now = { a: 0, r: 0, zoom: 1, fx: 1920, fy: 1080, glow: 0, sel: 1 };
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
    slow = dt > 0.021 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 14 && res > 0.5) { res *= 0.8; slow = 0; }
    const cap = Math.sqrt((touch ? 4.2e6 : 1.5e7) / (v.W * v.H)), dpr = Math.min(devicePixelRatio, cap) * res, w = Math.round(v.W * dpr), h = Math.round(v.H * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    // where the camera wants to be
    const idle = t - moved > 2600, wake = Math.min(1, (t - began) / 1400), sway = Math.sin((t - began) / 3400);
    if (idle && !drag) turn *= Math.exp(-dt * 0.5);
    let x = touch || idle ? sway * 0.55 + turn : mx, y = touch || idle ? 0 : my, zoom = home ? 1.1 : 1.05, gx = 1920, gy = 1080;
    if (pinned != null && home) { x = x * 0.35; y *= 0.3; zoom = dive ? 9 : v.W < v.H ? 1.5 : 2; const ty = HZ + ((FLOOR[pinned] + FLOOR[pinned + 1]) / 2 - HZ) * edge(2330), c0 = [((v.W * (v.W < v.H ? 0.5 : dive ? 0.5 : 0.58)) - v.ox) / v.s, (v.H * (v.W < v.H && !dive ? 0.42 : 0.5) - v.oy) / v.s]; gx = 2330 - (c0[0] - 1920) / zoom; gy = ty - (c0[1] - 1080) / zoom; }
    x = Math.max(-1, Math.min(1, x));
    const k = 1 - Math.exp(-dt * 4.2 * wake), kz = 1 - Math.exp(-dt * (dive ? 5.5 : 3.2) * wake), to = home ? { a: x * 4.8 * D, r: -y * 3.2 } : { a: x * 62, r: y * 28 };
    now.a += (to.a - now.a) * k; now.r += (to.r - now.r) * k; now.zoom += (zoom - now.zoom) * kz;
    // half of the turn is panned back, so the building itself moves too and the picture never runs out at the side
    const pan = home ? -Math.tan(now.a) * F * 0.5 : 0; now.fx += (gx - now.fx) * kz; now.fy += (gy - now.fy) * kz;
    const keep = 1920 - 1920 / now.zoom, fx = pinned == null ? 1920 + Math.max(-keep, Math.min(keep, now.fx - 1920 + pan)) : now.fx; eye = fx;
    if (onFloor && home && px_ >= 0 && !touch && pinned == null) { const f = floorAt(px_, py_); if (f !== over) { over = f; onFloor(f, px_, py_); } }
    const lit = pinned ?? over; if (lit != null) now.sel = lit; now.glow += ((lit != null && !dive ? 1 : 0) - now.glow) * (1 - Math.exp(-dt * 12));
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
    stop: () => { dead = true; cancelAnimationFrame(raf); removeEventListener('scroll', onScroll); stage.removeEventListener('pointermove', move); stage.removeEventListener('pointerdown', down); stage.removeEventListener('pointerleave', out); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); canvas.removeEventListener('webglcontextlost', lost); g.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
