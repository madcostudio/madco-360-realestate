'use client';

import { useEffect, useRef, useState } from 'react';
import { PROJECTS, type Project } from '@/lib/work';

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

/** The walkable house. The files in public/house are built in the MADCo folder: build/house.py, build/geo.py, build/pics.py. */
export function House() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let stop: (() => void) | undefined, gone = false;
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/house/house.css' });
    document.head.append(link);
    const url = '/house/ui.js';
    const off = whenNear(el, () => { import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url).then((m) => m.mount(el, { base: '/house/', embed: true })).then((h) => { if (gone) h?.stop(); else stop = h?.stop; }); });
    return () => { gone = true; off(); stop?.(); link.remove(); };
  }, []);
  return <div ref={box} className="house embed start" />;
}

/** Same camera, same plot: drag from the drawing to the house. */
export function BeforeAfter() {
  const [at, setAt] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  useEffect(() => {
    const el = box.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const go = (now: number) => {
        const t = Math.min(1, (now - t0) / 2200);
        if (touched.current) return;
        setAt(96 - 46 * (1 - (1 - t) ** 4));
        if (t < 1) raf = requestAnimationFrame(go);
      };
      raf = requestAnimationFrame(go);
    }, { threshold: 0.45 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div ref={box} className="ba" style={{ '--at': `${at}%` } as React.CSSProperties}>
      <img src="/work/built.jpg" alt="The finished house at dusk, lights on" width={2400} height={1488} loading="lazy" />
      <img className="ba-top" src="/work/plot.jpg" alt="The same red-earth plot with only the floor plan drawn in chalk" width={2400} height={1488} loading="lazy" />
      <span className="ba-line" aria-hidden="true"><i /></span>
      <input type="range" min={0} max={100} step={0.5} value={at} aria-label="Slide from the drawing to the house" onChange={(e) => { touched.current = true; setAt(+e.target.value); }} />
    </div>
  );
}

type Cell = { id: string; floor: number; flat: 'A' | 'B' | 'C' | 'D' };
type Spin = { select: (id: string, turn?: boolean) => void; pick: Cell | null; stop: () => void };
const WALK = PROJECTS.some((p) => p.id === 'sky' && p.ready);
const FLATS = { A: ['3 bedrooms', 'north west, facing the sea'], B: ['1 bedroom', 'north east'], C: ['1 bedroom', 'south east'], D: ['2 bedrooms', 'south west, facing the sea'] };

/** Opens a flat over the whole screen: the pictures live in public/<id>, made by build/<id>.py. */
export function walkFlat(id: 'sky' | 'compact', plan: string, back?: HTMLElement | null) {
  if (document.querySelector('.house.flat')) return;
  const el = Object.assign(document.createElement('div'), { className: 'house embed flat' });
  if (!document.querySelector('link[href="/house/house.css"]')) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/house/house.css' }));
  document.body.append(el);
  const ui = '/house/ui.js', flats = '/house/flats.js';
  let api: { stop: () => void } | null = null;
  const leave = () => { api?.stop(); el.remove(); document.documentElement.style.overflow = ''; back?.focus({ preventScroll: true }); };
  Promise.all([import(/* webpackIgnore: true */ /* turbopackIgnore: true */ ui), import(/* webpackIgnore: true */ /* turbopackIgnore: true */ flats)])
    .then(([m, f]) => m.mount(el, { base: `/${id}/`, embed: true, flat: f[id], plan, onLeave: leave }))
    .then((h) => { api = h; if (!h) setTimeout(leave, 5000); }, leave);
}

/** The big building. Pictures come from build/tower.py, the turning from house/spin.js in the MADCo folder. */
export function Tower({ plan }: { plan: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let api: Spin | undefined, gone = false, floor = 9;
    const url = '/tower/spin.js';
    const sync = () => {
      const c = api?.pick;
      if (c) floor = c.floor;
      const text = el.querySelector('.s-floor span');
      if (text) text.textContent = `Floor ${floor}`;
      el.querySelectorAll<HTMLElement>('[data-flat]').forEach((b) => b.setAttribute('aria-pressed', String(c?.flat === b.dataset.flat)));
    };
    const click = (e: Event) => {
      const d = (e.target as HTMLElement).dataset;
      if (d.flat) api?.select(`${floor}-${d.flat}`);
      if (d.up) { floor = Math.min(12, Math.max(1, floor + Number(d.up))); if (api?.pick) api.select(`${floor}-${api.pick.flat}`); else sync(); }
    };
    el.addEventListener('click', click);
    el.addEventListener('pick', sync);
    const off = whenNear(el, () => { import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url)
      .then((m) => m.spin(el, {
        base: '/tower/', plan, onWalk: WALK ? () => walkFlat('sky', plan, el.querySelector('canvas')) : null, start: 'dusk',
        choose: `<div class="s-floor" role="group" aria-label="Floor"><button data-up="-1" aria-label="One floor down">−</button><span>Floor 9</span><button data-up="1" aria-label="One floor up">+</button></div><div role="group" aria-label="Flat">${['A', 'B', 'C', 'D'].map((f) => `<button data-flat="${f}" aria-label="Flat ${f}" aria-pressed="false">${f}</button>`).join('')}</div>`,
        label: (c: Cell) => ({ walk: c.flat === 'A' ? 'Walk inside' : 'Walk a 3-bedroom flat', name: `Flat ${c.floor}${c.flat}`, text: `${FLATS[c.flat][0]}, ${FLATS[c.flat][1]}. ${c.floor === 1 ? 'First floor' : `Floor ${c.floor} of 12`}.` }),
      }))
      .then((s: Spin) => { if (gone) s.stop(); else api = s; }); });
    return () => { gone = true; off(); api?.stop(); el.removeEventListener('click', click); el.removeEventListener('pick', sync); };
  }, [plan]);
  return (
    <>
      <div ref={box} />
      <div className="title">
        <h2>Your turn. Pick a flat.</h2>
        <p>Drag the building round, choose a floor, tap a home.</p>
        {WALK && <button type="button" className="go red" onClick={(e) => walkFlat('sky', plan, e.currentTarget)}>Walk inside a flat</button>}
        <p className="note">Artist&apos;s impression of our own concept. Not for sale.</p>
      </div>
    </>
  );
}

/** The gated layout: same viewer as the tower, pictures from build/villas.py. */
export function Villas({ plan }: { plan: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let api: Spin | undefined, gone = false;
    const url = '/villas/spin.js';
    const off = whenNear(el, () => { import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url)
      .then((m) => m.spin(el, {
        base: '/villas/', plan, start: 'day', onWalk: () => document.getElementById('walk')?.scrollIntoView(),
        label: (c: { no: number }) => ({ walk: 'Walk this house', name: `Villa ${c.no}`, text: '2 bedrooms, 84 m², with its own garden.' }),
      }))
      .then((s: Spin) => { if (gone) s.stop(); else api = s; }); });
    return () => { gone = true; off(); api?.stop(); };
  }, [plan]);
  return (
    <>
      <div ref={box} />
      <div className="title">
        <h2>Selling plots? Show the whole layout.</h2>
        <p>Drag it round, tap a villa.</p>
        <p className="note">Artist&apos;s impression of our own concept. Not for sale.</p>
      </div>
    </>
  );
}

/** Plan on one side, the finished place on the other. */
export function Projects({ plan }: { plan: string }) {
  const open = (p: Project, el: HTMLElement) => {
    if (p.id === 'sky' || p.id === 'compact') walkFlat(p.id, plan, el);
    else document.getElementById(p.id === 'house' ? 'walk' : p.id)?.scrollIntoView();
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

// The opening film: one picture per step of the scroll, from build/rise.py. a = plot and tower, b = in through the balcony, c = back out.
const REEL = [...Array.from({ length: 98 }, (_, i) => ['a', i]), ...Array.from({ length: 61 }, (_, i) => ['b', i]), ...Array.from({ length: 27 }, (_, i) => ['c', i])] as [string, number][];
const CUTS = [98, 159], FADE = 5;
const LINES = [
  { from: -1, to: 0.07, h: 'Sell it before it stands.', p: 'You have a plot and a drawing. Scroll, and watch it become a building.' },
  { from: 0.2, to: 0.33, h: 'One floor plan.', p: 'Twelve floors, four homes on each, drawn from a real plan.' },
  { from: 0.42, to: 0.5, h: 'Pick a flat.', p: 'Your buyer chooses the floor, the side and the view.' },
  { from: 0.57, to: 0.64, h: 'Now go in.', p: 'Straight through the balcony door.' },
  { from: 0.72, to: 0.82, h: 'They know the room before you pour it.', p: 'Real sizes, real light, evening view of the city.' },
  { from: 0.93, to: 2, h: 'None of this exists yet.', p: 'Send us your floor plan and yours can look like this.' },
];
const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function Rise({ plan }: { plan: string }) {
  const track = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), lines = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    const el = track.current, cv = canvas.current, ctx = cv?.getContext('2d');
    if (!el || !cv || !ctx) return;
    const phone = innerWidth < 760, dir = phone ? 's' : 'l', skip = phone ? 2 : 1, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Files stay packed; only the steps around the reader are unpacked, off the main thread, so scrolling never waits for a picture.
    const files: (Blob | undefined)[] = [], pics: (ImageBitmap | undefined)[] = [], busy = new Set<number>(), REACH = (phone ? 8 : 14) * skip;
    let raf = 0, last = 0, s = -1, dirty = true, dead = false, on = true, mid = 0;
    const keep = (i: number) => i % 16 === 0 || Math.abs(i - mid) <= REACH;
    const unpack = (i: number) => {
      const f = files[i];
      if (!f || pics[i] || busy.has(i) || busy.size > 3) return;
      busy.add(i);
      createImageBitmap(f).then((b) => { if (dead || !keep(i)) b.close(); else { pics[i] = b; dirty = true; } }).catch(() => {}).finally(() => { busy.delete(i); fill(); });
    };
    const fill = () => {
      if (dead) return;
      pics.forEach((b, i) => { if (b && !keep(i)) { b.close(); pics[i] = undefined; } });
      for (let d = 0; d <= REACH; d++) { unpack(mid + d); unpack(mid - d); }
      for (let i = 0; i < REEL.length; i += 16) unpack(i);
    };
    const load = async (i: number, again = false): Promise<void> => {
      if (files[i]) return;
      try {
        const r = await fetch(`/rise/${dir}/${REEL[i][0]}-${String(REEL[i][1]).padStart(3, '0')}.webp`);
        if (r.ok) { files[i] = await r.blob(); if (keep(i)) unpack(i); }
      } catch { if (!again) { await new Promise((ok) => setTimeout(ok, 800)); return load(i, true); } /* else the nearest step stays on screen */ }
    };
    // rough first, then every step, so a fast scroll always has something to show
    const order = [16, 8, 4, 2, 1].filter((k) => k >= skip).flatMap((k) => REEL.map((_, i) => i).filter((i) => i % k === 0));
    let n = 0;
    const work = async () => { while (n < order.length && !dead) await load(order[n++]); };
    load(0).then(() => { for (let i = 0; i < 5; i++) work(); });
    const scene = (i: number) => (i < CUTS[0] ? 0 : i < CUTS[1] ? 1 : 2);
    const near = (i: number, k: number) => { for (let d = 0; d < REEL.length; d++) for (const j of [i - d, i + d]) if (pics[j] && scene(j) === k) return pics[j]; };
    const paint = (im: ImageBitmap, a: number) => {
      const w = cv.width, h = cv.height, wide = w > h ? 0.25 * (1 - clamp(s / 0.12)) : 0, k = Math.max(w / im.width, h / im.height) * (1 + wide); // opens with the plan pushed right, clear of the headline
      ctx.globalAlpha = a;
      ctx.drawImage(im, ((w - im.width * k) / 2) * (1 - wide * 4), (h - im.height * k) * 0.5, im.width * k, im.height * k);
      ctx.globalAlpha = 1;
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!on) { last = 0; return; }
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const box = el.getBoundingClientRect(), goal = clamp(-box.top / Math.max(1, box.height - innerHeight));
      const next = s < 0 || calm ? goal : s + (goal - s) * (1 - Math.exp(-dt * 11));
      if (Math.abs(next - s) > 0.00005) { s = next; dirty = true; }
      const r = Math.min(phone ? 1.6 : 1.25, devicePixelRatio || 1), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; dirty = true; }
      if (!dirty) return;
      dirty = false;
      const at = clamp((s - 0.02) / 0.94) * (REEL.length - 1), i = Math.round(at), here = scene(i), im = near(i, here);
      if (i !== mid) { mid = i; fill(); }
      if (im) paint(im, 1);
      CUTS.forEach((c, k) => { // the two cuts melt into each other
        const d = at - (c - 0.5);
        if (Math.abs(d) > FADE) return;
        const other = d < 0 ? near(c, k + 1) : near(c - 1, k);
        if (other) paint(other, (1 - Math.abs(d) / FADE) * 0.5);
      });
      lines.current.forEach((q, k) => {
        if (!q) return;
        const L = LINES[k], o = Math.min(clamp((s - L.from) / 0.03), clamp((L.to + 0.03 - s) / 0.03));
        q.style.opacity = String(o);
        q.style.visibility = o < 0.01 ? 'hidden' : 'visible';
        q.style.transform = `translate3d(0,${(1 - o) * (s < L.from + 0.04 ? 44 : -44)}px,0)`;
      });
    };
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; dirty = true; });
    io.observe(el);
    raf = requestAnimationFrame(frame);
    return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); pics.forEach((b) => b?.close()); };
  }, []);
  return (
    <section ref={track} className="rise" aria-label="A building rises from an empty plot, then we go inside">
      <div className="stage">
        <canvas ref={canvas} aria-hidden="true" />
        {LINES.map((l, i) => (
          <div key={l.h} ref={(q) => { lines.current[i] = q; }} className="say" style={i ? { opacity: 0, visibility: 'hidden' } : undefined}>
            {i ? <h2>{l.h}</h2> : <h1>{l.h}</h1>}
            <p>{l.p}</p>
            {(i === 0 || i === LINES.length - 1) && <a className="go red" href={plan} target="_blank" rel="noopener">Send your floor plan</a>}
          </div>
        ))}
        <p className="tag">Artist&apos;s impression of our own concept. Not for sale.</p>
      </div>
    </section>
  );
}
