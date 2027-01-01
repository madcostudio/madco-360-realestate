'use client';

import { useEffect, useRef, useState } from 'react';
import { type Live, liveTower, TOP_FLOOR } from '@/lib/live-tower';
import { walkHome, whenNear } from './pitch';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The tower follows the cursor; a click on a floor opens it. */
export function Tower({ plan }: { plan: string }) {
  const box = useRef<HTMLDivElement>(null), tip = useRef<HTMLDivElement>(null), live = useRef<Live | null>(null);
  const [floor, setFloor] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current!, label = tip.current!, canvas = Object.assign(document.createElement('canvas'), { className: 'alive' });
    let dead = false, seen = false;
    const off = whenNear(el, async () => {
      try {
        const t = (live.current = liveTower(canvas, el, '/town/live', (n, x, y) => { el.style.cursor = n ? 'pointer' : ''; label.hidden = !n; if (n) { label.textContent = `Floor ${n}`; label.style.transform = `translate(${Math.min(x + 18, el.clientWidth - 110)}px, ${y - 52}px)`; } }));
        if ((await t.show('home', 0.66)) && !dead) { label.before(canvas); t.run(seen); }
      } catch { live.current = null; /* the still picture stays */ }
    });
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; live.current?.run(seen); }); io.observe(el);
    return () => { dead = true; off(); io.disconnect(); live.current?.stop(); live.current = null; canvas.remove(); };
  }, []);

  useEffect(() => { live.current?.pin(floor); if (floor && tip.current) tip.current.hidden = true; }, [floor]);
  const pick = (e: React.MouseEvent<HTMLElement>) => { if ((e.target as Element).closest('a,button,.card')) return; const b = e.currentTarget.getBoundingClientRect(); setFloor(live.current?.floorAt(e.clientX - b.left, e.clientY - b.top) ?? null); };
  const inside = async (el: HTMLElement) => { live.current?.dive(); if (live.current) await wait(620); walkHome('sky', plan, el); setFloor(null); };

  return (
    <div ref={box} className="town" onClick={pick} onKeyDown={(e) => { if (e.key === 'Escape') setFloor(null); }}>
      <picture><source media="(max-aspect-ratio: 85/100)" srcSet="/film/home-tall.webp" /><img src="/town/home-1920.webp" alt="The tower by the sea at dusk" loading="lazy" /></picture>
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
