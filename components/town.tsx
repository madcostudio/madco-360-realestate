'use client';

import { useEffect, useRef, useState } from 'react';
import { type Live, liveTower, TOP_FLOOR } from '@/lib/live-tower';
import { walkHome, whenNear } from './pitch';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The tower goes up by itself when someone reaches it; then it follows the cursor, and a click on a floor opens it. */
export function Tower({ plan }: { plan: string }) {
  const box = useRef<HTMLDivElement>(null), film = useRef<HTMLVideoElement>(null), tip = useRef<HTMLDivElement>(null), live = useRef<Live | null>(null);
  const [floor, setFloor] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current!, v = film.current!, label = tip.current!, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, r = innerWidth / innerHeight;
    const size = r < 0.85 ? 'tall' : innerWidth * devicePixelRatio > 2800 && !matchMedia('(pointer: coarse)').matches && v.canPlayType('video/mp4; codecs="hvc1.1.6.L156.B0"') ? 'big' : 'wide';
    const canvas = Object.assign(document.createElement('canvas'), { className: 'alive' });
    let dead = false, seen = false, near = false, landed = false, slow = 0;
    const land = async () => {
      if (landed) return; landed = true; clearTimeout(slow);
      try { if (live.current && (await live.current.show('home', 0.66)) && !dead) { v.after(canvas); live.current.run(seen); } } catch { /* the still picture stays */ }
    };
    const play = () => { if (near && seen && !landed) v.play().then(() => clearTimeout(slow)).catch((e) => { if (e.name === 'NotAllowedError') land(); }); };
    const off = whenNear(el, () => {
      near = true;
      try {
        live.current = liveTower(canvas, el, '/town/live', (n, x, y) => { el.style.cursor = n ? 'pointer' : ''; label.hidden = !n; if (n) { label.textContent = `Floor ${n}`; label.style.transform = `translate(${Math.min(x + 18, el.clientWidth - 110)}px, ${y - 52}px)`; } });
        live.current.load('home').catch(() => {});
      } catch { live.current = null; }
      if (calm) { land(); return; }
      v.poster = `/town/drop-${size}.jpg`; v.src = `/town/drop-${size}.mp4`; v.onended = land;
      v.onerror = () => { if (size === 'big' && !v.src.includes('wide')) { v.src = '/town/drop-wide.mp4'; play(); } else land(); };
      play();
    });
    const io = new IntersectionObserver(([e]) => { seen = e.intersectionRatio > 0.35; if (landed) live.current?.run(e.isIntersecting); else if (seen) { play(); clearTimeout(slow); slow = window.setTimeout(() => { if (!v.currentTime) land(); }, 6000); } else v.pause(); }, { threshold: [0, 0.35, 0.6] });
    io.observe(el);
    return () => { dead = true; clearTimeout(slow); off(); io.disconnect(); live.current?.stop(); live.current = null; canvas.remove(); };
  }, []);

  useEffect(() => { live.current?.pin(floor); if (floor && tip.current) tip.current.hidden = true; }, [floor]);
  const pick = (e: React.MouseEvent<HTMLElement>) => { if ((e.target as Element).closest('a,button,.card')) return; const b = e.currentTarget.getBoundingClientRect(); setFloor(live.current?.floorAt(e.clientX - b.left, e.clientY - b.top) ?? null); };
  const inside = async (el: HTMLElement) => { live.current?.dive(); if (live.current) await wait(620); walkHome('sky', plan, el); setFloor(null); };

  return (
    <div ref={box} className="town" onClick={pick} onKeyDown={(e) => { if (e.key === 'Escape') setFloor(null); }}>
      <picture><source media="(max-aspect-ratio: 85/100)" srcSet="/film/home-tall.webp" /><img src="/town/home-1920.webp" alt="The tower by the sea at dusk" loading="lazy" /></picture>
      <video ref={film} muted playsInline preload="none" tabIndex={-1} aria-hidden="true" />
      <div ref={tip} className="tip" aria-hidden="true" hidden />
      {floor != null ? (
        <div className="card" aria-live="polite">
          <b>Floor {floor}</b>
          <p>3 bedrooms, sea view</p>
          <div className="acts">
            <button type="button" className="go red" onClick={(e) => inside(e.currentTarget)}>Go inside</button>
            <span><button type="button" aria-label="One floor down" disabled={floor <= 1} onClick={() => setFloor(floor - 1)}>&darr;</button><button type="button" aria-label="One floor up" disabled={floor >= TOP_FLOOR} onClick={() => setFloor(floor + 1)}>&uarr;</button></span>
          </div>
          <button type="button" className="x" aria-label="Close" onClick={() => setFloor(null)}>&times;</button>
        </div>
      ) : <button type="button" className="sr" onClick={() => setFloor(12)}>Choose a floor</button>}
      <small>Artist&rsquo;s impression of our own concept. Not for sale.</small>
    </div>
  );
}
