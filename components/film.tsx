'use client';

import { useEffect, useRef, useState } from 'react';
import { type Scene, scrollFilm } from '@/lib/scroll-film';
import { phoneFilm, roll } from '@/lib/roll';
import { walkHome } from './pitch';

// at: what must stay in view on a narrow screen. aim: where the camera flies to, the place the next scene lives. Both as parts of the picture (build/film.py uses the same `at`).
const S: (Scene & { name: string; a: string; b: string; c: string })[] = [
  { id: 'home', name: 'Tower', at: 0.61, aim: [0.62, 0.83], len: 1.1, a: 'Your next', b: 'tower', c: 'Seen before it is built' },
  { id: 'gate', name: 'Gate', at: 0.55, aim: [0.52, 0.66], len: 1, a: 'Come in', b: 'from the road', c: 'Past the palms, up the drive' },
  { id: 'garden', name: 'Garden', at: 0.74, aim: [0.8, 0.56], len: 1, a: 'A garden', b: 'before the door', c: 'Lawns, a slow path and lamps at dusk' },
  { id: 'lobby', name: 'Lobby', at: 0.5, aim: [0.5, 0.53], len: 1, a: 'A lobby', b: 'two floors tall', c: 'Stone, timber and soft light' },
  { id: 'door', name: 'Front door', at: 0.5025, aim: [0.5, 0.5], len: 2, a: 'Welcome', b: 'home', c: '' },
  { id: 'living', name: 'Living room', at: 0.47, aim: [0.3, 0.5], len: 1.1, a: 'Room for', b: 'everyone', c: 'Living, dining and the sea in one view' },
  { id: 'kitchen', name: 'Kitchen', at: 0.5, aim: [0.5, 0.4], len: 1, a: 'Cook with', b: 'a sea view', c: 'An island big enough for the whole family' },
  { id: 'bedroom', name: 'Bedroom', at: 0.52, aim: [0.47, 0.42], len: 1, a: 'Wake up', b: 'to the water', c: 'Doors that open to the balcony' },
  { id: 'flat', name: 'Balcony', at: 0.62, aim: [0.18, 0.86], len: 1, a: 'Sit out', b: 'in the evening', c: 'The balcony runs round the home' },
  { id: 'pool', name: 'Pool', at: 0.55, aim: [0.26, 0.58], len: 1, a: 'A swim', b: 'before dinner', c: 'Lit from below' },
  { id: 'courts', name: 'Court', at: 0.4, aim: [0.5, 0.42], len: 1, a: 'One more', b: 'game', c: 'Floodlit after dark' },
  { id: 'night', name: 'Night', at: 0.66, aim: [0.67, 0.68], len: 1.2, a: 'Show it', b: 'before you build it', c: 'Your building can open like this too.' },
];
const LONG = S.reduce((a, s) => a + s.len, 0), PER = 115; // screens of scrolling per scene, in percent

export function Film({ plan }: { plan: string }) {
  const box = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), bar = useRef<HTMLElement>(null), intro = useRef<HTMLVideoElement>(null), jump = useRef<(i: number) => void>(() => {}), play = useRef<() => void>(() => {});
  const [here, setHere] = useState(0), [say, setSay] = useState(0), [playing, setPlaying] = useState(false), [sky, setSky] = useState(true);

  useEffect(() => {
    const el = box.current!, st = stage.current!; let film: ReturnType<typeof scrollFilm>, canvas: HTMLCanvasElement, raf = 0, pos = -1, last = 0, seen = true, rolling = 0, quiet = false, opening = false;
    const start = (flat: boolean) => {
      canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); st.prepend(canvas);
      try { film = scrollFilm(canvas, S, '/film', flat); } catch { canvas.remove(); if (!flat) start(true); return; }
      canvas.addEventListener('webglcontextlost', () => { if (quiet) return; canvas.remove(); start(true); }); // the graphics chip gave up: carry on without it
    };
    start(false);
    // First the drone film: clouds, the bare mud, the tower going up. Its last picture is the first picture of the scroll film.
    const v = intro.current!, land = () => { if (!opening) return; opening = false; stop(); v.pause(); setSky(false); };
    let stop = () => {}, missed = false; // missed: the phone did not let it start by itself, so the Play button shows it first
    const open = () => { opening = true; setSky(true); v.classList.remove('gone'); stop = roll(v, () => opening, () => { missed = v.currentTime === 0; land(); }); };
    if (scrollY < 40 && !location.hash && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const tall = innerWidth / innerHeight < 0.8, big = !tall && innerWidth * devicePixelRatio > 2000 && v.canPlayType('video/mp4; codecs="hvc1.1.6.L156.B0"');
      v.onended = land; v.onerror = () => { if (/big|tall/.test(v.src)) { v.src = v.src.replace('big', 'wide').replace('tall', 'lite'); } else land(); };
      opening = true;
      (async () => { const k = tall ? await phoneFilm() : big ? 'big' : 'wide'; if (quiet || !opening) return; v.src = `/town/rise-${k}.mp4`; open(); })();
    } else { v.classList.add('gone'); setSky(false); }
    const room = () => el.offsetHeight - 2 * innerHeight, where = () => (Math.min(1, Math.max(0, -el.getBoundingClientRect().top / room())) * LONG), to = (p: number) => el.offsetTop + (p / LONG) * room();
    const halt = () => { if (rolling) { rolling = 0; setPlaying(false); } };
    const frame = (now: number) => {
      raf = seen ? requestAnimationFrame(frame) : 0; const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (rolling) { rolling = Math.min(LONG, rolling + dt * (LONG / 29)); scrollTo({ top: to(rolling), behavior: 'instant' }); if (rolling >= LONG) halt(); }
      const goal = where(); if (opening && goal > 0.02) land(); pos = pos < 0 ? goal : pos + (goal - pos) * (1 - Math.exp(-dt * 8)); if (Math.abs(goal - pos) < 0.0004) pos = goal;
      if (!film || (opening && !(v.duration && v.buffered.length && v.buffered.end(v.buffered.length - 1) > v.duration - 0.5))) return; // the video gets the whole line first, then the pictures
      if (!opening && film.first()) v.classList.add('gone'); // its last picture stays until the next one is there
      const i = film.draw(opening ? 0 : pos, now), t = (pos - film.from[i]) / S[i].len; st.classList.toggle('live', film.first());
      setHere(i); bar.current!.style.transform = `scaleX(${pos / LONG})`;
      const on = i === 0 ? t < 0.5 : i === S.length - 1 ? t > 0.3 : S[i].id === 'door' ? t > 0.08 && t < 0.42 : t > 0.14 && t < 0.72; setSay(on ? i : -1);
    };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }); io.observe(el);
    const look = (e: PointerEvent) => { if (e.pointerType === 'mouse') film?.look((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); };
    const key = (e: KeyboardEvent) => { if (e.key !== 'Tab' && e.key !== 'Shift') halt(); }, touchy = (e: Event) => { if (!(e.target as Element).closest?.('.play')) halt(); };
    addEventListener('pointermove', look, { passive: true }); addEventListener('wheel', halt, { passive: true }); addEventListener('pointerdown', touchy, { passive: true }); addEventListener('keydown', key);
    jump.current = (i) => { halt(); land(); scrollTo({ top: to(film.from[i] + (i ? S[i].len * 0.36 : 0)), behavior: 'instant' }); };
    play.current = () => { if (opening) return land(); if (rolling) return halt(); if (missed && scrollY < 40) { missed = false; return open(); } rolling = where() > LONG - 0.3 ? 0.001 : Math.max(0.001, where()); setPlaying(true); };
    return () => { quiet = true; stop(); v.onended = v.onerror = null; cancelAnimationFrame(raf); io.disconnect(); film?.stop(); canvas.remove(); removeEventListener('pointermove', look); removeEventListener('wheel', halt); removeEventListener('pointerdown', touchy); removeEventListener('keydown', key); };
  }, []);

  return (
    <section ref={box} className="film" style={{ height: `${LONG * PER + 200}svh` }} aria-label="A walk from the gate to the balcony. Scroll to move.">
      <div ref={stage} className="stage">
        <picture><source media="(max-aspect-ratio: 80/100)" srcSet="/town/rise-tall.jpg" /><img src="/town/rise-wide.jpg" alt="Above the clouds at dusk" fetchPriority="high" /></picture>
        <video ref={intro} muted playsInline preload="auto" tabIndex={-1} aria-hidden="true" />
        <div className="veil" />
        <div className="ui">
          <a className="brand" href="https://madco.in">MAD.Co Estates</a>
          <a className="pill" href={plan} target="_blank" rel="noopener">Send a floor plan</a>
          {S.map((s, i) => {
            const T = i ? 'h2' : 'h1', end = i === S.length - 1;
            return (
              <div key={s.id} className={`say${i === 0 ? ' opens' : end ? ' ends' : ''}${say === i && !sky ? ' on' : ''}`} inert={say !== i || sky}>
                <T><span><i>{s.a}</i></span> <span><em>{s.b}</em></span></T>
                {s.c && <p><span><i>{s.c}</i></span></p>}
                {end && <div className="acts"><a className="go red" href={plan} target="_blank" rel="noopener">Send your floor plan</a><button type="button" className="go plain" onClick={(e) => walkHome('sky', plan, e.currentTarget)}>Walk through a home</button></div>}
              </div>
            );
          })}
          <nav aria-label="Scenes">{S.map((s, i) => <button key={s.id} type="button" aria-label={s.name} aria-current={here === i} onClick={() => jump.current(i)}><span>{s.name}</span></button>)}</nav>
          <button type="button" className="play" onClick={() => play.current()}>{sky ? 'Skip' : playing ? 'Stop' : 'Play the film'}</button>
          <small>Artist&rsquo;s impression of our own concept. Not for sale.</small>
        </div>
        <b ref={bar} className="bar" />
      </div>
    </section>
  );
}
