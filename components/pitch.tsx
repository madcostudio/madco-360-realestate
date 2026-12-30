'use client';

import { useEffect, useRef } from 'react';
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

/** Goes to the house and lets it rise again in front of the reader. */
const goHouse = () => {
  document.getElementById('walk')?.scrollIntoView();
  document.querySelector('#walk .house')?.dispatchEvent(new Event('replay'));
};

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
        <p>Tap any home, then walk inside it.</p>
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
        base: '/villas/', plan, start: 'day', onWalk: goHouse,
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
        <p>Tap a villa, then watch it come up from the ground.</p>
        <p className="note">Artist&apos;s impression of our own concept. Not for sale.</p>
      </div>
    </>
  );
}

/** Plan on one side, the finished place on the other. */
export function Projects({ plan }: { plan: string }) {
  const open = (p: Project, el: HTMLElement) => {
    if (p.id === 'sky' || p.id === 'compact') walkFlat(p.id, plan, el);
    else if (p.id === 'house') goHouse();
    else document.getElementById(p.id)?.scrollIntoView();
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

const tall = () => innerWidth / innerHeight < 0.85;

/** The first screen. The tower rises by itself, then the evening city keeps moving: the end of the film melts back to LOOP. */
const LOOP = 7;
export function Opening({ plan }: { plan: string }) {
  const film = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = film.current;
    if (!v) return;
    const kind = tall() ? 'tall' : 'wide';
    v.poster = `/open/${kind}.jpg`;
    v.src = `/open/${kind}.mp4`;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { v.currentTime = LOOP; return; }
    const play = () => { v.play().catch(() => {}); }, again = () => { v.currentTime = LOOP; play(); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) play(); else v.pause(); });
    io.observe(v);
    v.addEventListener('ended', again);
    addEventListener('pointerdown', play, { once: true }); // phones in low-power mode wait for a touch
    return () => { io.disconnect(); v.removeEventListener('ended', again); removeEventListener('pointerdown', play); };
  }, []);
  return (
    <section className="opening" aria-label="A tower rises beside the sea">
      <video ref={film} muted playsInline preload="auto" aria-hidden="true" tabIndex={-1} />
      <div className="say">
        <h1>Sell it before it stands.</h1>
        <p>Send one floor plan. Your buyers walk through the home on their phone.</p>
        <a className="go red" href={plan} target="_blank" rel="noopener">Send your floor plan</a>
      </div>
      <p className="tag">Artist&apos;s impression of our own concept. Not for sale.</p>
    </section>
  );
}

const LINES = [
  { from: -1, to: 0.07, h: 'You have a plot and a drawing.', p: 'Scroll, and watch it become a building.' },
  { from: 0.2, to: 0.33, h: 'One floor plan.', p: 'Twelve floors, four homes on each, drawn from a real plan.' },
  { from: 0.42, to: 0.5, h: 'Pick a flat.', p: 'Your buyer chooses the floor, the side and the view.' },
  { from: 0.57, to: 0.64, h: 'Now go in.', p: 'Straight through the balcony door.' },
  { from: 0.72, to: 0.82, h: 'They know the room before you pour it.', p: 'Real sizes, real light, evening view of the city.' },
  { from: 0.93, to: 2, h: 'Your building is next.', p: 'Send us your floor plan and yours can move like this.' },
];
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** The scroll film (build/rise.py, build/risefilm.sh). Going forward the video really plays, faster or slower, until it reaches the reader; going back it steps. */
export function Rise({ plan }: { plan: string }) {
  const track = useRef<HTMLDivElement>(null), film = useRef<HTMLVideoElement>(null), lines = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    const el = track.current, v = film.current;
    if (!el || !v) return;
    const kind = tall() ? 'tall' : 'wide', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    v.poster = `/rise/${kind}.jpg`;
    let raf = 0, last = 0, s = -1, on = false, url = '', dead = false, canPlay = true;
    // the whole film is fetched first, so jumping about never waits for the network
    fetch(`/rise/${kind}.mp4`).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => { if (!dead) v.src = url = URL.createObjectURL(b); }).catch(() => { if (!dead) v.src = `/rise/${kind}.mp4`; });
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!on) { last = 0; if (!v.paused) v.pause(); return; }
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const box = el.getBoundingClientRect(), goal = clamp(-box.top / Math.max(1, box.height - innerHeight));
      s = s < 0 || calm ? goal : s + (goal - s) * (1 - Math.exp(-dt * 11));
      if (v.readyState >= 1 && v.duration) {
        const at = clamp((s - 0.02) / 0.94) * (v.duration - 0.05), gap = at - v.currentTime;
        if (canPlay && !calm && gap > 0.05 && gap < 2.5) {
          v.playbackRate = Math.min(8, Math.max(0.25, gap * 6));
          if (v.paused) v.play().catch((e: Error) => { if (e.name === 'NotAllowedError') canPlay = false; });
        } else {
          if (!v.paused) v.pause();
          if ((gap < -0.03 || gap >= 2.5 || ((!canPlay || calm) && gap > 0.03)) && !v.seeking) v.currentTime = at;
        }
      }
      lines.current.forEach((q, k) => {
        if (!q) return;
        const L = LINES[k], o = Math.min(clamp((s - L.from) / 0.03), clamp((L.to + 0.03 - s) / 0.03));
        q.style.opacity = String(o);
        q.style.visibility = o < 0.01 ? 'hidden' : 'visible';
        q.style.transform = `translate3d(0,${(1 - o) * (s < L.from + 0.04 ? 44 : -44)}px,0)`;
      });
    };
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; });
    io.observe(el);
    raf = requestAnimationFrame(frame);
    return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); if (url) URL.revokeObjectURL(url); };
  }, []);
  return (
    <section ref={track} className="rise" aria-label="A building rises from an empty plot, then we go inside">
      <div className="stage">
        <video ref={film} muted playsInline preload="auto" aria-hidden="true" tabIndex={-1} />
        {LINES.map((l, i) => (
          <div key={l.h} ref={(q) => { lines.current[i] = q; }} className="say" style={i ? { opacity: 0, visibility: 'hidden' } : undefined}>
            <h2>{l.h}</h2>
            <p>{l.p}</p>
            {i === LINES.length - 1 && <a className="go red" href={plan} target="_blank" rel="noopener">Send your floor plan</a>}
          </div>
        ))}
        <p className="tag">Artist&apos;s impression of our own concept. Not for sale.</p>
      </div>
    </section>
  );
}
