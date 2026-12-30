'use client';

import { useEffect, useRef, useState } from 'react';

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
    import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url).then((m) => m.mount(el, { base: '/house/', embed: true })).then((h) => { if (gone) h?.stop(); else stop = h?.stop; });
    return () => { gone = true; stop?.(); link.remove(); };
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
