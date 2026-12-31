'use client';

import { useEffect, useRef, useState } from 'react';
import { PROJECTS, type Project, ready } from '@/lib/work';

/** Loads a heavy section only when the reader is close, and in a pause between scrolls, so the film never has to share. */
export function whenNear(el: Element, run: () => void) {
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

const calmed = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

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

/** Walks a home. The films and pictures live in public/walk/<id>, made by build/stroll.py. */
export function walkHome(id: Project['id'], plan: string, back?: Element | null) {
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

type Cell = { id: string; no: number; b: number[] };
type Layout = { mid: number; r: number; h: number; c: number[]; lens: number; cells: Cell[] };

/** The gated layout at dusk. The camera of the picture is known (build/villas.py, half way round), so a tap finds the real villa under it. */
export function Villas({ plan }: { plan: string }) {
  const box = useRef<HTMLDivElement>(null), top = useRef<HTMLCanvasElement>(null), hot = useRef<(x: number, y: number, tap: boolean) => boolean>(() => false);
  const [chosen, setChosen] = useState<Cell | null>(null);
  useEffect(() => {
    const c = top.current!, g = c.getContext('2d')!;
    let m: Layout | null = null, pick: Cell | null = null, over: Cell | null = null, used = false, seen = false, dead = false;
    const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cam = (q: Layout) => {
      const a = 2 * Math.PI * q.mid, p = [q.c[0] + q.r * Math.cos(a), q.c[1] + q.r * Math.sin(a), q.h], l = q.c.map((v, k) => v - p[k]), n = Math.hypot(...l), F = l.map((v) => v / n), w = Math.hypot(F[0], F[1]);
      const R = [F[1] / w, -F[0] / w, 0], U = [R[1] * F[2], -R[0] * F[2], R[0] * F[1] - R[1] * F[0]], W = c.clientWidth, H = c.clientHeight;
      return { p, F, R, U, W, H, f: (Math.max(W / 16, H / 9) * 16 * q.lens) / 36 }; // the picture covers the box, centred
    };
    const paint = () => {
      if (!m) return;
      const C = cam(m), { W, H, f } = C, d = Math.min(2, devicePixelRatio);
      if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = 'round';
      const at = (q: number[]) => { const e = q.map((x, k) => x - C.p[k]), z = dot(e, C.F); return [W / 2 + (f * dot(e, C.R)) / z, H / 2 - (f * dot(e, C.U)) / z]; };
      for (const [b, fill, line, w] of [[over !== pick ? over : null, 'rgba(255,255,255,.12)', 'rgba(255,255,255,.95)', 2], [pick, 'rgba(235,163,42,.30)', '#ffc65c', 3]] as const) {
        if (!b) continue;
        const [x0, x1, y0, y1, z0, z1] = b.b, X = C.p[0] > x1 ? x1 : C.p[0] < x0 ? x0 : null, Y = C.p[1] > y1 ? y1 : C.p[1] < y0 ? y0 : null;
        const faces = [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]];
        if (X != null) faces.push([[X, y0, z0], [X, y1, z0], [X, y1, z1], [X, y0, z1]]);
        if (Y != null) faces.push([[x0, Y, z0], [x1, Y, z0], [x1, Y, z1], [x0, Y, z1]]);
        g.fillStyle = fill; g.strokeStyle = line; g.lineWidth = w;
        for (const q of faces) { g.beginPath(); q.forEach((r, k) => { const [x, y] = at(r); if (k) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.fill(); g.stroke(); }
      }
    };
    hot.current = (x, y, tap) => {
      if (!m) return false;
      const C = cam(m), d = [0, 1, 2].map((k) => C.F[k] * C.f + C.R[k] * (x - C.W / 2) + C.U[k] * (C.H / 2 - y));
      let best: Cell | null = null, bt = 1e9;
      for (const q of m.cells) { let a = 0, b = 1e9; for (let k = 0; k < 3; k++) { const s = (q.b[k * 2] - C.p[k]) / d[k], t = (q.b[k * 2 + 1] - C.p[k]) / d[k]; a = Math.max(a, Math.min(s, t)); b = Math.min(b, Math.max(s, t)); } if (a < b && a < bt) { bt = a; best = q; } }
      used = true;
      if (tap) { pick = best; over = null; setChosen(best); paint(); } else if (best !== over) { over = best; paint(); }
      return !!best;
    };
    const off = whenNear(box.current!, () => { fetch('/villas/film.json').then((r) => r.json()).then((q) => { if (!dead) { m = q; paint(); } }).catch(() => {}); });
    // until someone touches it, one villa after another lights up to show they can be chosen
    const hint = calmed() ? 0 : window.setInterval(() => { if (m && seen && !used) { over = m.cells[Math.floor(Math.random() * m.cells.length)]; paint(); } }, 1800);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }), ro = new ResizeObserver(paint);
    io.observe(box.current!); ro.observe(c);
    return () => { dead = true; off(); clearInterval(hint); io.disconnect(); ro.disconnect(); };
  }, []);
  const at = (e: React.MouseEvent, tap: boolean) => { const b = e.currentTarget.getBoundingClientRect(); return hot.current(e.clientX - b.left, e.clientY - b.top, tap); };
  return (
    <div ref={box}>
      <img className="fill" src="/villas/dusk-2560.webp" srcSet="/villas/dusk-1920.webp 1920w, /villas/dusk-2560.webp 2560w, /villas/dusk-3840.webp 3840w, /villas/dusk-5120.webp 5120w" sizes="max(100vw, 178vh)" alt="Twenty-two villas in a walled layout at dusk, with a clubhouse and a pool in the middle" loading="lazy" />
      <canvas ref={top} className="marks" aria-hidden="true" onClick={(e) => at(e, true)} onPointerMove={(e) => { if (e.pointerType === 'mouse') e.currentTarget.style.cursor = at(e, false) ? 'pointer' : 'default'; }} />
      {chosen && (
        <div className="card" aria-live="polite">
          <b>Villa {chosen.no}</b>
          <p>2 bedrooms, 84 m², with its own garden.</p>
          {ready('house') && <div className="acts"><button type="button" className="go red" onClick={(e) => walkHome('house', plan, e.currentTarget)}>Walk this house</button></div>}
        </div>
      )}
      <div className="title">
        <h2>Or choose <em>a villa</em></h2>
        <p className="note">{NOTE}</p>
      </div>
    </div>
  );
}

/** The homes as pictures that lean with the cursor. The whole picture opens the walk. */
export function Homes({ plan }: { plan: string }) {
  const lean = (e: React.PointerEvent<HTMLElement>) => { if (e.pointerType !== 'mouse') return; const b = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--x', `${(0.5 - (e.clientX - b.left) / b.width) * 7}%`); e.currentTarget.style.setProperty('--y', `${(0.5 - (e.clientY - b.top) / b.height) * 5}%`); };
  const rest = (e: React.PointerEvent<HTMLElement>) => { e.currentTarget.style.removeProperty('--x'); e.currentTarget.style.removeProperty('--y'); };
  return <div className="cards">{PROJECTS.filter((p) => p.ready).map((p, i) => (
    <button key={p.id} id={i ? undefined : 'walk'} type="button" className="home" onClick={(e) => walkHome(p.id, plan, e.currentTarget)} onPointerMove={lean} onPointerLeave={rest}>
      <span className="pic"><img src={p.image} alt="" width={1600} height={1000} loading="lazy" /></span>
      <span className="name"><b>{p.name}</b>{p.size}</span><span className="in">Walk in</span>
    </button>
  ))}</div>;
}
