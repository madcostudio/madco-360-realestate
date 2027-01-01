// One camera going forward through still pictures, driven only by a number (how far someone has scrolled), so it runs the same backwards.
// Near things move more than far things (depth pictures from build/film.py). Without WebGL2 a plain 2D canvas draws the same moves, flat.
export type Scene = { id: string; at: number; aim: [number, number]; len: number };
/** sizes on the 1536 x 1024 door picture: the opening, left top right bottom */
const DOOR = [571 / 1536, 84 / 1024, 972 / 1536, 953 / 1024], CROP = 0.68, OPEN = 0.3, ROOMS: Record<string, number> = { living: 0.4, kitchen: 0.05, bedroom: 0.3, lobby: 0.4, flat: 0.4 }; // straight lines close by: bend them less

const VERT = `#version 300 es
out vec2 u; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); u=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 u; out vec4 o;
uniform sampler2D A,Az,B,Bz; uniform vec4 va,vb,pa,pb,la,lb,hole; uniform float mixed,door,asp;
float grain(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
// v: centre and size of the view in the picture. p: aim, depth strength, blur. l: lean, and which part of the wide picture this crop is
vec3 shot(sampler2D T,sampler2D Z,vec4 v,vec4 p,vec4 l){ vec2 f=v.xy+(u-.5)*v.zw,q=f;
  if(p.z>0.) for(int i=0;i<6;i++){ float d=texture(Z,vec2(l.z+q.x*l.w,q.y)).r; q=mix(q,p.xy+(f-p.xy)/(1.+p.z*d)+l.xy*(d-.25),.8); }
  if(p.w<.004) return texture(T,q).rgb;
  vec3 c=vec3(0.); float j=grain(gl_FragCoord.xy); for(int i=0;i<14;i++) c+=texture(T,mix(q,p.xy,p.w*(float(i)+j)/14.)).rgb; return c/14.; }
void main(){ vec3 c;
  if(door<0.) c=shot(A,Az,va,pa,la);
  else { vec2 q=va.xy+(u-.5)*va.zw; c=texture(A,q).rgb;
    if(q.x>hole.x&&q.x<hole.z&&q.y>hole.y&&q.y<hole.w){ float S=sin(door),C=cos(door),D=1.5; c=shot(B,Bz,vb,pb,lb);
      float e=min((q.x-hole.x)*asp,q.y-hole.y); c*=mix(.55,1.,smoothstep(0.,.05,e+.012));                 // shade of the frame
      float X=(q.x-va.x)*asp,H=(hole.z-va.x)*asp,s=D*(H-X)/(X*S+D*C),y=va.y+(q.y-va.y)*(D+s*S)/D;          // the panel turns on its right edge, away from us
      if(s>=0.&&s<=(hole.z-hole.x)*asp&&y>hole.y&&y<hole.w) c=texture(A,vec2(hole.z-s/asp,y)).rgb*mix(.42,1.,C); } }
  if(mixed>0.) c=mix(c,shot(B,Bz,vb,pb,lb),mixed);
  o=vec4(c,1.); }`;

type Pic = { img?: ImageBitmap; tex?: WebGLTexture; z?: WebGLTexture; ok: boolean };
type View = { v: number[]; p: number[]; l: number[] };
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ease = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };

export function scrollFilm(canvas: HTMLCanvasElement, S: Scene[], base: string, flatOnly = false) {
  const g = flatOnly ? null : canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  const c2 = g ? null : canvas.getContext('2d', { alpha: false });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
  const from = S.map((_, i) => S.slice(0, i).reduce((a, s) => a + s.len, 0)), total = from[S.length - 1] + S[S.length - 1].len;
  let dead = false, tall = innerWidth / innerHeight < 0.8, pics = new Map<number, Pic>(), pos = 0, drawn = '', fresh = 0, res = 1, slow = 0, last = 0, moved = 0, was = '';
  const lean = [0, 0], want = [0, 0];

  const at: Record<string, WebGLUniformLocation | null> = {};
  let prog: WebGLProgram | null = null; const un = (n: string) => (at[n] ??= g!.getUniformLocation(prog!, n));
  if (g) {
    prog = g.createProgram()!;
    for (const [k, s] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) { const h = g.createShader(k)!; g.shaderSource(h, s); g.compileShader(h); g.attachShader(prog, h); }
    g.linkProgram(prog); if (!g.getProgramParameter(prog, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(prog) ?? 'shader');
    g.useProgram(prog); ['A', 'Az', 'B', 'Bz'].forEach((n, i) => g.uniform1i(un(n), i));
  }
  const file = (i: number) => `${base}/${S[i].id}-${tall ? 'tall' : Math.max(innerWidth, innerHeight * 1.5) * devicePixelRatio > 3000 && g ? 'big' : 2560}.webp`;
  const get = async (u: string) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return createImageBitmap(await r.blob()); };
  const next = () => new Promise((r) => { requestAnimationFrame(r); setTimeout(r, 120); });
  const texture = (w: number, h: number, mip: boolean) => { const t = g!.createTexture()!; g!.activeTexture(g!.TEXTURE7); g!.bindTexture(g!.TEXTURE_2D, t); g!.texStorage2D(g!.TEXTURE_2D, mip ? Math.floor(Math.log2(w)) + 1 : 1, g!.RGBA8, w, h); for (const k of [g!.TEXTURE_WRAP_S, g!.TEXTURE_WRAP_T]) g!.texParameteri(g!.TEXTURE_2D, k, g!.MIRRORED_REPEAT); g!.texParameteri(g!.TEXTURE_2D, g!.TEXTURE_MIN_FILTER, mip ? g!.LINEAR_MIPMAP_LINEAR : g!.LINEAR); return t; };
  const drop = (p: Pic) => { p.ok = false; p.img?.close(); if (g) { if (p.tex) g.deleteTexture(p.tex); if (p.z) g.deleteTexture(p.z); } };
  const load = (i: number) => {
    if (i < 0 || i >= S.length || pics.has(i)) return;
    const p: Pic = { ok: false }, mine = pics; pics.set(i, p); const gone = () => dead || mine !== pics || pics.get(i) !== p;
    (async () => {
      if (!g) { p.img = await get(file(i)); if (gone()) return drop(p); p.ok = true; fresh++; return; }
      const [b, z] = await Promise.all([get(file(i)), get(`${base}/${S[i].id}-depth.webp`)]); if (gone()) return;
      p.z = texture(z.width, z.height, false); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, z); z.close();
      p.tex = texture(b.width, b.height, true); const step = Math.ceil(b.height / 8); // one slice per frame, so scrolling never stutters
      for (let y = 0; y < b.height; y += step) { const s = await createImageBitmap(b, 0, y, b.width, Math.min(step, b.height - y)); await next(); if (gone()) return drop(p); g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, p.tex); g.texSubImage2D(g.TEXTURE_2D, 0, 0, y, g.RGBA, g.UNSIGNED_BYTE, s); s.close(); }
      b.close(); await next(); if (gone()) return drop(p); g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, p.tex); g.generateMipmap(g.TEXTURE_2D); p.ok = true; fresh++;
    })().catch(() => { if (pics.get(i) === p) setTimeout(() => { if (pics.get(i) === p) pics.delete(i); }, 1500); });
  };

  const wide = (i: number) => (S[i].id === 'home' || ['garden', 'flat', 'pool', 'courts'].includes(S[i].id) ? 16 / 9 : 1.5);
  /** the part of the wide picture that the upright crop shows */
  const crop = (i: number) => { const w = tall ? CROP / wide(i) : 1; return { x: tall ? Math.min(Math.max(0, S[i].at - w / 2), 1 - w) : 0, w }; };
  const hole = (i: number) => { const c = crop(i); return [(DOOR[0] - c.x) / c.w, DOOR[1], (DOOR[2] - c.x) / c.w, DOOR[3]]; };
  const door = S.findIndex((s) => s.id === 'door');
  /** where the camera is in scene i when the film is at `pos` */
  const view = (i: number): View => {
    const s = S[i], c = crop(i), a = tall ? CROP : wide(i), scr = canvas.clientWidth / canvas.clientHeight, W = Math.min(1, scr / a), H = Math.min(1, a / scr);
    const soft = ROOMS[s.id] ?? 1, t = (pos - from[i]) / s.len, d = pos - from[i] - s.len, end = i === S.length - 1;
    let aim = [(s.aim[0] - c.x) / c.w, s.aim[1]], z: number, go: number, blur = 0, par: number;
    if (i === door) {
      const h = hole(i), u = clamp((t - 0.12) / 0.88), far = 1.12 * Math.max(W / (h[2] - h[0]), H / (h[3] - h[1])), y = clamp((pos - from[i] + 0.12) / 0.42);
      aim = [(h[0] + h[2]) / 2, (h[1] + h[3]) / 2]; z = Math.exp(Math.log(far) * Math.pow(u, 2.1)) * (1 + 0.05 * (1 - Math.pow(1 - y, 3))); go = ease(u * 1.6); par = 0; blur = 0.2 * (1 - y) * (1 - y);
    } else {
      const x = end ? 0 : clamp((d + 0.3) / 0.36), y = i === 0 || i === door + 1 ? 1 : clamp((pos - from[i] + 0.12) / 0.42), k = clamp(t);
      z = ((i === 0 ? 1 : 1.04) + (i === 0 ? 0.1 : 0.07) * k + (i === door + 1 ? 0 : 0.05 * (1 - Math.pow(1 - y, 3)))) * (1 + 0.85 * Math.pow(x, 2.6)); go = end ? 0 : ease(k * 0.55 + x * 0.6); par = (0.06 + 0.17 * k) * soft + 0.5 * soft * Math.pow(x, 2.2); blur = 0.34 * x * x + 0.2 * (1 - y) * (1 - y);
    }
    if (calm) { z = 1.02; go = 0; blur = 0; par = 0; }
    const w = W / z, h = H / z, mid = tall ? 0.5 : s.at, X = mid + (aim[0] - mid) * go, Y = 0.5 + (aim[1] - 0.5) * go, k = i === 0 ? 0.05 : 0.026 * soft;
    return { v: [Math.min(Math.max(w / 2, X), 1 - w / 2), Math.min(Math.max(h / 2, Y), 1 - h / 2), w, h], p: [aim[0], aim[1], par, blur], l: [lean[0] * k, lean[1] * k * 0.6, c.x, c.w] };
  };

  const flat = (i: number, V: View, alpha: number, W: number, H: number) => {
    const im = pics.get(i)!.img!, n = V.p[3] > 0.01 ? 7 : 1, cx = V.v[0] - V.l[0] * 0.5, cy = V.v[1] - V.l[1] * 0.5;
    for (let j = 0; j < n; j++) { const k = 1 - (V.p[3] * j) / n, w = V.v[2] * k, h = V.v[3] * k, x = V.p[0] + (cx - V.p[0]) * k - w / 2, y = V.p[1] + (cy - V.p[1]) * k - h / 2; c2!.globalAlpha = alpha / (j + 1); c2!.drawImage(im, Math.min(Math.max(0, x), 1 - w) * im.width, Math.min(Math.max(0, y), 1 - h) * im.height, w * im.width, h * im.height, 0, 0, W, H); }
    c2!.globalAlpha = 1;
  };
  const flatDoor = (V: View, B: View, turn: number, W: number, H: number) => {
    const im = pics.get(door)!.img!, h = hole(door), a = tall ? CROP : 1.5, X = (x: number) => ((x - V.v[0]) / V.v[2] + 0.5) * W, Y = (y: number) => ((y - V.v[1]) / V.v[3] + 0.5) * H, N = 60, D = 1.5, w = (h[2] - h[0]) * a, C = Math.cos(turn), Q = Math.sin(turn);
    flat(door, V, 1, W, H); c2!.save(); c2!.beginPath(); c2!.rect(X(h[0]), Y(h[1]), X(h[2]) - X(h[0]), Y(h[3]) - Y(h[1])); c2!.clip(); flat(door + 1, B, 1, W, H);
    const spot = (s: number, y: number) => { const f = D / (D + s * Q); return [X(V.v[0] + (((h[2] - V.v[0]) * a - s * C) * f) / a), Y(V.v[1] + (y - V.v[1]) * f)]; };
    for (let j = 0; j < N; j++) { const s1 = (w * (N - j)) / N, s0 = (w * (N - j - 1)) / N, p = spot(s1, h[1]), q = spot(s1, h[3]), r = spot(s0, h[1]); c2!.drawImage(im, (h[2] - s1 / a) * im.width, h[1] * im.height, (w / N / a) * im.width, (h[3] - h[1]) * im.height, p[0], p[1], r[0] - p[0] + 0.7, q[1] - p[1]); }
    c2!.restore();
  };

  /** draws the film at `p` (0 to total); returns the scene on screen */
  const draw = (p: number, now: number) => {
    pos = Math.min(total, Math.max(0, p));
    const t = innerWidth / innerHeight < 0.8; if (t !== tall) { tall = t; pics.forEach(drop); pics = new Map(); }
    let i = S.length - 1; while (i > 0 && pos < from[i]) i--;
    load(i); if (pics.get(i)?.ok || i) for (const k of [i + 1, i - 1, i + 2, i + 3]) load(k);
    pics.forEach((q, k) => { if (k < i - 2 || k > i + 3) { drop(q); pics.delete(k); } });
    const dt = now - last; last = now; for (const k of [0, 1]) lean[k] += (want[k] - lean[k]) * Math.min(1, dt / 180);
    const spot = [pos.toFixed(4), lean[0].toFixed(2), lean[1].toFixed(2)].join(); if (spot !== was) { was = spot; moved = now; }
    const rest = now - moved > 220; // standing still: draw once at full sharpness
    const cssW = canvas.clientWidth, cssH = canvas.clientHeight, dpr = Math.min(devicePixelRatio, Math.sqrt((g ? (touch ? 3e6 : 9e6) : rest ? 6e6 : 1e6) / (cssW * cssH))) * (rest ? 1 : res), W = Math.round(cssW * dpr), H = Math.round(cssH * dpr);
    const key = [pos.toFixed(4), lean[0].toFixed(2), lean[1].toFixed(2), W, H, fresh].join(); if (key === drawn) { slow = 0; return i; } drawn = key;
    if (dt < 100) { slow = dt > 22 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 12 && res > 0.45) { res *= 0.8; slow = 0; } }
    // near a join both pictures are there
    let a = i, b = -1, m = 0; const out = pos - from[i] - S[i].len, came = pos - from[i];
    if (i < S.length - 1 && i !== door && out > -0.11) { b = i + 1; m = ease((out + 0.11) / 0.17); } else if (i > 0 && i !== door + 1 && came < 0.06) { a = i - 1; b = i; m = ease((came + 0.11) / 0.17); }
    const have = (k: number) => !!pics.get(k)?.ok; if (b >= 0 && !have(b)) { b = -1; m = 0; } if (!have(a)) { if (b < 0) return i; a = b; b = -1; m = 0; }
    const opening = a === door && b < 0 && have(door + 1), turn = opening ? 1.5 * ease((came / S[door].len - OPEN) / 0.45) : -1; if (opening) b = door + 1;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const VA = view(a), VB = b >= 0 ? view(b) : VA;
    if (!g) { if (opening) flatDoor(VA, VB, turn, W, H); else { flat(a, VA, 1, W, H); if (m > 0) flat(b, VB, m, W, H); } return i; }
    g.viewport(0, 0, W, H); const A = pics.get(a)!, B = pics.get(b >= 0 ? b : a)!; [A.tex!, A.z!, B.tex!, B.z!].forEach((x, k) => { g.activeTexture(g.TEXTURE0 + k); g.bindTexture(g.TEXTURE_2D, x); });
    g.uniform4fv(un('va'), VA.v); g.uniform4fv(un('pa'), VA.p); g.uniform4fv(un('la'), VA.l); g.uniform4fv(un('vb'), VB.v); g.uniform4fv(un('pb'), VB.p); g.uniform4fv(un('lb'), VB.l);
    g.uniform1f(un('mixed'), opening ? 0 : m); g.uniform1f(un('door'), turn); if (door >= 0) g.uniform4fv(un('hole'), hole(door)); g.uniform1f(un('asp'), tall ? CROP : 1.5); g.drawArrays(g.TRIANGLES, 0, 3);
    return i;
  };
  return {
    draw, from, total, webgl: !!g, first: () => !!pics.size && [...pics.values()].some((p) => p.ok),
    look: (x: number, y: number) => { want[0] = calm ? 0 : x; want[1] = calm ? 0 : y; },
    stop: () => { dead = true; pics.forEach(drop); g?.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
