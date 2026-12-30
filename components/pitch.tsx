'use client';

import { useEffect, useRef, useState } from 'react';
import { PROJECTS, type Project, ready } from '@/lib/work';

/** Loads a heavy section only when the reader is close, and in a pause between scrolls, so the film never has to share. */
function whenNear(el: Element, run: () => void) {
  let quiet = 0, late = 0, done = false;
  const stop = () => { done = true; io.disconnect(); clearTimeout(quiet); clearTimeout(late); removeEventListener('scroll', wait); };
  const go = () => { if (!done) { stop(); run(); } };
  const wait = () => { clearTimeout(quiet); quiet = window.setTimeout(go, 250); };
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) { removeEventListener('scroll', wait); clearTimeout(quiet); clearTimeout(late); return; }
    addEventListener('scroll', wait, { passive: true }); wait(); late = window.setTimeout(go, 1500);
  }, { rootMargin: '150% 0px' });
  io.observe(el);
  return stop;
}

/** The right film for this screen: tall for phones, true 4K for big screens, 1440p for the rest. */
const kind = () => (innerWidth / innerHeight < 0.85 ? 'tall' : innerWidth * devicePixelRatio > 2800 && !matchMedia('(pointer: coarse)').matches ? 'big' : 'wide');
const calmed = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A film that plays by itself while you look at it. Scrolling never drives it, so scrolling stays light. */
function useFilm(folder: string, opts: { loopFrom?: number; onTime?: (t: number, v: HTMLVideoElement) => void; onEnd?: () => void; eager?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null), o = useRef(opts);
  useEffect(() => { o.current = opts; });
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    let on = false, dead = false, raf = 0;
    const k = kind();
    v.poster = `${folder}/${k}.jpg`;
    const play = () => { if (on && !v.ended && !v.dataset.hold) v.play().catch(() => {}); };
    const go = () => { if (dead) return; v.src = `${folder}/${k}.mp4`; if (calmed()) v.currentTime = o.current.loopFrom ?? 0; else play(); };
    const off = o.current.eager ? (go(), () => {}) : whenNear(v, go);
    const tick = () => { raf = requestAnimationFrame(tick); if (on) o.current.onTime?.(v.currentTime, v); };
    if (o.current.onTime) raf = requestAnimationFrame(tick);
    const io = new IntersectionObserver(([e]) => { on = e.intersectionRatio > 0.35; if (on) { if (!calmed()) play(); } else v.pause(); }, { threshold: [0, 0.4, 0.8] });
    io.observe(v);
    const end = () => { if (o.current.loopFrom != null) { v.currentTime = o.current.loopFrom; play(); } else o.current.onEnd?.(); };
    v.addEventListener('ended', end);
    addEventListener('pointerdown', play); // phones in low-power mode wait for a touch
    return () => { dead = true; off(); cancelAnimationFrame(raf); io.disconnect(); v.removeEventListener('ended', end); removeEventListener('pointerdown', play); };
  }, [folder]);
  return ref;
}
const NOTE = 'Artist\u2019s impression of our own concept. Not for sale.';

/** Opens something over the whole page and gives the page back afterwards. */
function overlay(cls: string, back?: Element | null) {
  if (document.querySelector('.over')) return null;
  const el = Object.assign(document.createElement('div'), { className: `over ${cls}` });
  document.body.append(el);
  document.documentElement.style.overflow = 'hidden';
  document.querySelectorAll('.pitch video').forEach((v) => (v as HTMLVideoElement).pause());
  const close = () => { el.remove(); document.documentElement.style.overflow = ''; (back as HTMLElement | null)?.focus({ preventScroll: true }); document.querySelectorAll<HTMLVideoElement>('.pitch video').forEach((v) => { const b = v.getBoundingClientRect(); if (v.src && !v.ended && !calmed() && b.top < innerHeight * 0.6 && b.bottom > innerHeight * 0.4) v.play().catch(() => {}); }); };
  return { el, close };
}

/** Kadalu Heights itself, live: pick a floor, pick a flat, step inside. The files are in public/kadalu. */
export function openTower(back?: Element | null) {
  const o = overlay('tower-live', back);
  if (!o) return;
  const frame = Object.assign(document.createElement('iframe'), { src: '/kadalu/index.html', title: 'Kadalu Heights, live. Choose a floor and a flat, then step inside.' });
  const shut = Object.assign(document.createElement('button'), { className: 'shut', type: 'button', textContent: 'Close the building' });
  shut.onclick = o.close;
  o.el.append(frame, shut);
  frame.onload = () => frame.contentWindow?.focus();
}

/** Walks a home. The films and pictures live in public/walk/<id>, made by build/stroll.py. */
export function walkHome(id: 'sky' | 'compact' | 'house', plan: string, back?: Element | null) {
  const o = overlay('house', back);
  if (!o) return;
  if (!document.querySelector('link[href="/walk/house.css"]')) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/walk/house.css' }));
  const url = '/walk/stroll.js', title = PROJECTS.find((p) => p.id === id)?.name ?? '';
  let api: { stop: () => void } | null = null, gone = false;
  const leave = () => { gone = true; api?.stop(); o.close(); };
  import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url)
    .then((m) => m.walk(o.el, { base: `/walk/${id}/`, title, plan, onLeave: leave }))
    .then((a) => { if (gone) a.stop(); else api = a; })
    .catch(() => { if (!gone) { o.el.textContent = 'This walk could not open here. Please try again on a good connection.'; setTimeout(leave, 4000); } });
}

const LINES = [
  { from: 0, to: 0.13, h: 'You have a plot and a drawing.', p: 'Watch it become a building.' },
  { from: 0.2, to: 0.4, h: 'One floor plan.', p: 'Twelve floors, four homes on each, drawn from a real plan.' },
  { from: 0.6, to: 0.82, h: 'They know the room before you pour it.', p: 'Real sizes, real light, evening view of the sea.' },
  { from: 0.9, to: 2, h: 'Your building is next.', p: 'Send us your floor plan and yours can move like this.' },
];

/** The building film (build/rise.py, build/films.sh): plot, tower, in through the balcony, out again. */
export function Rise({ plan }: { plan: string }) {
  const [line, setLine] = useState(0), [done, setDone] = useState(false);
  const film = useFilm('/rise', {
    onTime: (t, v) => { if (!v.duration) return; const s = t / v.duration, i = LINES.findIndex((l) => s >= l.from && s < l.to); setLine(i); },
    onEnd: () => { setLine(LINES.length - 1); setDone(true); },
  });
  const again = () => { const v = film.current; if (!v) return; setDone(false); v.currentTime = 0; v.play().catch(() => {}); };
  return (
    <section className="rise" aria-label="A building rises from an empty plot, then we go inside">
      <video ref={film} muted playsInline preload="none" aria-hidden="true" tabIndex={-1} />
      {LINES.map((l, i) => (
        <div key={l.h} className={`say line${line === i ? ' on' : ''}`}>
          <h2>{l.h}</h2>
          <p>{l.p}</p>
          {i === LINES.length - 1 && <div className="acts"><a className="go red" href={plan} target="_blank" rel="noopener" tabIndex={line === i ? 0 : -1}>Send your floor plan</a>{done && <button type="button" className="go pale" onClick={again}>Play it again</button>}</div>}
        </div>
      ))}
      <p className="tag">{NOTE}</p>
    </section>
  );
}

/** The live tower: a still of it, and the door in. */
export function Tower() {
  return (
    <>
      <picture><source media="(max-aspect-ratio: 85/100)" srcSet="/town/flat-tall.webp" /><img className="fill" src="/town/flat-2560.webp" srcSet="/town/flat-1920.webp 1920w, /town/flat-3840.webp 3840w" sizes="100vw" alt="A lit living room behind an open balcony, high above palms and the sea" loading="lazy" /></picture>
      <div className="title">
        <h2>Pick any floor. Step into any flat.</h2>
        <p>Open the live model. Turn the tower, choose a flat, walk its rooms and move the sun. It is drawn more simply than this picture, so it runs on a phone.</p>
        <button type="button" className="go red" onClick={(e) => openTower(e.currentTarget)}>Open the tower</button>
        <p className="note">Concept demo. Nothing here is for sale.</p>
      </div>
    </>
  );
}

type Cell = { id: string; no: number; b: number[] };
type Swing = { n: number; mid: number; half: number; r: number; h: number; c: number[]; lens: number; cells: Cell[] };

/** The gated layout: a real film that swings round it (build/villas.py film). Tap a villa to choose it, drag to swing it yourself. */
export function Villas({ plan }: { plan: string }) {
  const top = useRef<HTMLCanvasElement>(null), meta = useRef<Swing | null>(null), pick = useRef<Cell | null>(null), hot = useRef<Cell | null>(null), used = useRef(false), hint = useRef(0), drawn = useRef('');
  const [chosen, setChosen] = useState<Cell | null>(null);
  /** where the camera of picture i stands, the same sum as in build/villas.py */
  const cam = (m: Swing, i: number) => {
    const a = 2 * Math.PI * (m.mid - m.half * Math.cos((Math.PI * i) / (m.n - 1)));
    const p = [m.c[0] + m.r * Math.cos(a), m.c[1] + m.r * Math.sin(a), m.h], l = m.c.map((v, k) => v - p[k]), n = Math.hypot(...l), F = l.map((v) => v / n), q = Math.hypot(F[0], F[1]);
    const R = [F[1] / q, -F[0] / q, 0], U = [R[1] * F[2], -R[0] * F[2], R[0] * F[1] - R[1] * F[0]];
    return { p, F, R, U };
  };
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /** film pictures go there and back: 0..n-1, then n-1..0 */
  const index = (m: Swing, t: number) => { const f = Math.floor(t * 30 + 0.01) % (2 * m.n); return f < m.n ? f : 2 * m.n - 1 - f; };
  const fit = (v: HTMLVideoElement) => { const W = v.clientWidth, H = v.clientHeight, s = Math.max(W / 16, H / 9); return { W, H, f: (s * 16 * (meta.current?.lens ?? 38)) / 36 }; };
  const paint = (t: number, v: HTMLVideoElement) => {
    const m = meta.current, c = top.current;
    if (!m || !c) return;
    const now = performance.now();
    if (!used.current && !pick.current && !calmed() && now - hint.current > 1800) { hint.current = now; hot.current = m.cells[Math.floor(Math.random() * m.cells.length)]; }
    const i = index(m, t), key = `${i}|${pick.current?.id}|${hot.current?.id}|${v.clientWidth}`;
    if (key === drawn.current) return;
    drawn.current = key;
    const { W, H, f } = fit(v), d = Math.min(2, devicePixelRatio), g = c.getContext('2d')!, C = cam(m, i);
    if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = 'round';
    const at = (q: number[]) => { const e = q.map((x, k) => x - C.p[k]), z = dot(e, C.F); return [W / 2 + (f * dot(e, C.R)) / z, H / 2 - (f * dot(e, C.U)) / z]; };
    for (const [b, fill, line, w] of [[hot.current !== pick.current ? hot.current : null, 'rgba(255,255,255,.12)', 'rgba(255,255,255,.95)', 2], [pick.current, 'rgba(235,163,42,.30)', '#ffc65c', 3]] as const) {
      if (!b) continue;
      const [x0, x1, y0, y1, z0, z1] = b.b, X = C.p[0] > x1 ? x1 : C.p[0] < x0 ? x0 : null, Y = C.p[1] > y1 ? y1 : C.p[1] < y0 ? y0 : null;
      const faces = [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]];
      if (X != null) faces.push([[X, y0, z0], [X, y1, z0], [X, y1, z1], [X, y0, z1]]);
      if (Y != null) faces.push([[x0, Y, z0], [x1, Y, z0], [x1, Y, z1], [x0, Y, z1]]);
      g.fillStyle = fill; g.strokeStyle = line; g.lineWidth = w;
      for (const q of faces) { g.beginPath(); q.forEach((r, k) => { const [x, y] = at(r); if (k) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.fill(); g.stroke(); }
    }
  };
  const film = useFilm('/villas', { loopFrom: 0, onTime: paint });
  useEffect(() => { fetch('/villas/film.json').then((r) => r.json()).then((m) => { meta.current = m; }).catch(() => {}); }, []);
  const hit = (x: number, y: number) => {
    const m = meta.current, v = film.current;
    if (!m || !v) return null;
    const { W, H, f } = fit(v), C = cam(m, index(m, v.currentTime)), d = [0, 1, 2].map((k) => C.F[k] * f + C.R[k] * (x - W / 2) + C.U[k] * (H / 2 - y));
    let best: Cell | null = null, bt = 1e9;
    for (const c of m.cells) { let a = 0, b = 1e9; for (let k = 0; k < 3; k++) { const p = (c.b[k * 2] - C.p[k]) / d[k], q = (c.b[k * 2 + 1] - C.p[k]) / d[k]; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); } if (a < b && a < bt) { bt = a; best = c; } }
    return best;
  };
  const drag = useRef<{ x: number; t: number; far: number; want: number } | null>(null);
  const seek = () => { const v = film.current, d = drag.current; if (v && d && !v.seeking && Math.abs(v.currentTime - d.want) > 0.02) v.currentTime = d.want; };
  const pt = (e: React.PointerEvent) => { const b = e.currentTarget.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] as const; };
  const up = (e: React.PointerEvent) => {
    const d = drag.current, v = film.current;
    drag.current = null;
    if (!v || !d) return;
    if (d.far < 8 && e.type === 'pointerup') { pick.current = hit(...pt(e)); setChosen(pick.current); drawn.current = ''; }
    delete v.dataset.hold;
    if (!calmed()) v.play().catch(() => {});
  };
  return (
    <>
      <video ref={film} muted playsInline preload="none" aria-hidden="true" tabIndex={-1} onSeeked={seek} />
      <canvas ref={top} className="marks" aria-hidden="true"
        onPointerDown={(e) => { const v = film.current, m = meta.current; if (!v || !m) return; e.currentTarget.setPointerCapture(e.pointerId); const t = index(m, v.currentTime) / 30; drag.current = { x: e.clientX, t, far: 0, want: t }; used.current = true; hot.current = null; }}
        onPointerMove={(e) => { const d = drag.current, v = film.current, m = meta.current; if (d && v && m) { d.far = Math.max(d.far, Math.abs(e.clientX - d.x)); if (d.far > 7) { v.dataset.hold = '1'; v.pause(); d.want = Math.min((m.n - 1) / 30, Math.max(0, d.t + ((d.x - e.clientX) / v.clientWidth) * (m.n / 30))); seek(); } } else if (e.pointerType === 'mouse') { used.current = true; hot.current = hit(...pt(e)); e.currentTarget.style.cursor = hot.current ? 'pointer' : 'grab'; } }}
        onPointerUp={up} onPointerCancel={up} onPointerLeave={() => { hot.current = null; used.current = false; hint.current = performance.now(); }} />
      {chosen && (
        <div className="card" aria-live="polite">
          <b>Villa {chosen.no}</b>
          <p>2 bedrooms, 84 m², with its own garden.</p>
          <div className="acts">{ready('house') && <button type="button" className="go red" onClick={(e) => walkHome('house', plan, e.currentTarget)}>Walk this house</button>}</div>
        </div>
      )}
      <div className="title">
        <h2>Selling plots? Show the whole layout.</h2>
        <p>Tap a villa to choose it. Drag to look from the side.</p>
        <p className="note">{NOTE}</p>
      </div>
    </>
  );
}

/** The single house: it comes up from the ground, then the door opens (build/housefilm.py). */
export function House({ plan }: { plan: string }) {
  const [done, setDone] = useState(false);
  const film = useFilm('/housefilm', { onEnd: () => setDone(true) });
  return (
    <>
      <video ref={film} muted playsInline preload="none" aria-hidden="true" tabIndex={-1} />
      <div className="title">
        <h2>From a line drawing to the living room.</h2>
        <div className="acts">
          <button type="button" className="go red" onClick={(e) => walkHome('house', plan, e.currentTarget)}>Walk this house</button>
          {done && <button type="button" className="go pale" onClick={() => { const v = film.current; if (v) { setDone(false); v.currentTime = 0; v.play().catch(() => {}); } }}>Play it again</button>}
        </div>
        <p className="note">{NOTE}</p>
      </div>
    </>
  );
}

/** Plan on one side, the finished place on the other. */
export function Projects({ plan }: { plan: string }) {
  const open = (p: Project, el: HTMLElement) => {
    if (p.id === 'tower') openTower(el);
    else if (p.id === 'villas') document.getElementById(p.id)?.scrollIntoView({ behavior: 'smooth' });
    else walkHome(p.id, plan, el);
  };
  return PROJECTS.filter((p) => p.ready).map((p) => (
    <article key={p.id} className="project">
      <button type="button" className="shot" onClick={(e) => open(p, e.currentTarget)} aria-label={`${p.name}: ${p.go}`}><img src={p.image} alt="" width={1600} height={1000} loading="lazy" /></button>
      <div>
        <img className="plan" src={`/work/plan-${p.id}.svg`} alt={`Floor plan of ${p.name.toLowerCase()}`} loading="lazy" />
        <h3>{p.name}</h3><b>{p.size}</b><p>{p.line}</p>
        <button type="button" className="go red" onClick={(e) => open(p, e.currentTarget)}>{p.go}</button>
      </div>
    </article>
  ));
}
