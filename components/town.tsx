'use client';

import { useEffect, useRef, useState } from 'react';
import { type Live, liveTower, TOP_FLOOR } from '@/lib/live-tower';
import { ready } from '@/lib/work';
import { openTower, walkHome } from './pitch';

// Five photo-real views of one township (render/town, build/town.py). A tap flies there.
const V = [
  { id: 'home', name: 'Home', h: 'Sell it before it stands.', p: 'Send one floor plan. Your buyers fly round the building and walk through the home, on their phone.', at: '66% 50%', to: [50, 50] },
  { id: 'tower', name: 'Tower', h: 'The tower', p: 'Every flat opens to a balcony. Step into one.', at: '62% 50%', to: [62, 34] },
  { id: 'pool', name: 'Pool', h: 'The pool', p: 'Lit from below, with the palms behind it.', at: '74% 50%', to: [43.5, 81] },
  { id: 'courts', name: 'Court', h: 'The tennis court', p: 'Floodlit, so the evening game goes on.', at: '34% 50%', to: [29, 77] },
  { id: 'garden', name: 'Garden', h: 'The garden', p: 'A slow path, flowering trees and a bench.', at: '34% 50%', to: [36, 91] },
];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function Opening({ plan }: { plan: string }) {
  const box = useRef<HTMLElement>(null), views = useRef<HTMLDivElement>(null), nav = useRef<HTMLElement>(null), fly = useRef<(i: number) => void>(() => {}), live = useRef<Live | null>(null), tip = useRef<HTMLDivElement>(null);
  const [here, setHere] = useState(0), [said, setSaid] = useState(0), [quiet, setQuiet] = useState(false), [floor, setFloor] = useState<number | null>(null);

  useEffect(() => {
    const el = views.current!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const need = Math.max(innerWidth, (innerHeight * 16) / 9) * devicePixelRatio, px = need > 2600 ? 3840 : need > 1500 ? 2560 : 1920;
    let dead = false, busy = false, now = 0, next: number | null = null, seen = true;
    const S = V.map((v, i) => {
      const view = el.children[i] as HTMLElement, [img, rush] = view.children as unknown as HTMLImageElement[];
      let ready: Promise<unknown> | null = null, sharp = false;
      return {
        view, rush,
        ready: () => (ready ??= (() => { if (!img.src) img.src = `/town/${v.id}-1920.webp`; rush.src = `/town/${v.id}-blur.webp`; return Promise.all([img.decode(), rush.decode()]).catch(() => { ready = null; }); })()),
        /** the 4K picture replaces the first one only once it is fully decoded, so nothing jumps */
        sharp: async () => { if (sharp || px === 1920) return; sharp = true; const n = new Image(); n.src = `/town/${v.id}-${px}.webp`; try { await n.decode(); if (!dead) img.src = n.src; } catch { sharp = false; } },
      };
    });
    // the picture on screen, live: it follows the cursor, and on the tower it knows the floors
    const canvas = document.createElement('canvas'); canvas.className = 'alive';
    const label = tip.current!;
    try {
      live.current = calm ? null : liveTower(canvas, box.current!, '/town/live', (n, x, y) => {
        box.current!.style.cursor = n ? 'pointer' : ''; label.hidden = !n;
        if (n) { label.textContent = `Floor ${n}. Click to choose`; label.style.transform = `translate(${Math.min(x + 18, innerWidth - 230)}px, ${y - 52}px)`; }
      });
    } catch { live.current = null; }
    const alive = async (i: number) => { const l = live.current; if (!l) return; try { if ((await l.show(V[i].id, parseFloat(V[i].at) / 100)) && !dead && now === i && !busy) { S[i].view.append(canvas); l.run(seen); } else l.run(false); } catch { /* the still picture stays */ } };
    const run = (e: HTMLElement, f: Keyframe[], ms: number, easing: string) => e.animate(f, { duration: ms, easing, fill: 'forwards' });
    // down through the clouds, the tower goes up, the camera curves round it. The view under it is the same picture, so a tap can leave it at any time
    const drop = el.querySelector('video')!, size = innerWidth / innerHeight < 0.85 ? 'tall' : need > 2800 && !matchMedia('(pointer: coarse)').matches && drop.canPlayType('video/mp4; codecs="hvc1.1.6.L156.B0"') ? 'big' : 'wide';
    let landed = false, slow = 0, asked = false;
    const land = () => { if (landed) return; landed = true; clearTimeout(slow); if (now === 0 && !busy) alive(0).then(() => requestAnimationFrame(() => drop.remove())); else drop.remove(); };
    const go = async (i: number) => {
      if (i === now && !busy) { setFloor(null); return; }
      if (busy) { next = i; return; }
      busy = true; land(); setHere(i); setQuiet(true); setFloor(null); label.hidden = true; box.current!.style.cursor = '';
      const a = S[now], b = S[i], back = i === 0;
      await b.ready();
      if (dead) return;
      live.current?.run(false);
      if (calm) { b.view.classList.add('on'); a.view.classList.remove('on'); setSaid(i); setQuiet(false); } else {
        const from = now === 0 ? V[i].to : back ? [50, 45] : [50, 55], s0 = new DOMMatrix(getComputedStyle(a.view).transform).a;
        a.view.style.transformOrigin = `${from[0]}% ${from[1]}%`;
        b.view.style.transformOrigin = back ? `${V[now].to[0]}% ${V[now].to[1]}%` : '50% 50%';
        b.view.style.zIndex = '1'; b.view.classList.add('on');
        run(a.view, [{ transform: `scale(${s0})` }, { transform: `scale(${back ? 1.35 : 2.7})` }], 900, 'cubic-bezier(.6,0,.9,.6)');
        run(a.rush, [{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1 }], 900, 'linear');
        const fade = run(b.view, [{ opacity: 0 }, { opacity: 1 }], 260, 'linear');
        fade.pause(); fade.currentTime = 0;
        run(b.rush, [{ opacity: 1 }, { opacity: 1 }], 1, 'linear');
        await wait(680);
        if (dead) return;
        fade.play();
        const land = run(b.view, [{ transform: `scale(${back ? 2.4 : 1.3})` }, { transform: 'scale(1)' }], 1500, 'cubic-bezier(.12,.75,.2,1)');
        run(b.rush, [{ opacity: 1 }, { opacity: 1, offset: 0.12 }, { opacity: 0, offset: 0.6 }, { opacity: 0 }], 1500, 'linear');
        setTimeout(() => { setSaid(i); setQuiet(false); }, 500);
        await land.finished;
        a.view.classList.remove('on');
        for (const x of [a.view, a.rush, b.view, b.rush]) x.getAnimations().forEach((q) => q.cancel());
        a.view.style.zIndex = b.view.style.zIndex = '';
        b.view.style.transformOrigin = '50% 60%';
      }
      canvas.remove(); now = i; b.sharp(); busy = false;
      const n = next; next = null;
      if (n != null && n !== i) go(n); else alive(i);
    };
    fly.current = go;
    if (calm) land();
    else {
      drop.poster = `/town/drop-${size}.jpg`; drop.src = `/town/drop-${size}.mp4`;
      drop.onended = land; drop.onerror = () => { if (size === 'big' && !drop.src.includes('wide')) { drop.src = '/town/drop-wide.mp4'; drop.play().catch(() => {}); } else land(); };
      slow = window.setTimeout(land, 5000); // a slow line gets the picture instead
      drop.onplaying = () => clearTimeout(slow);
      drop.play().catch((e) => { if (e.name === 'NotAllowedError') land(); });
    }
    (async () => { await S[0].ready(); if (dead) return; if (!live.current) await S[0].sharp(); })();
    // the other four views load once someone moves or touches here, so a quick look stays light
    const more = async () => { for (const s of S.slice(1)) { if (dead) return; await s.ready(); await wait(60); } };
    for (const n of ['pointermove', 'pointerdown', 'focusin']) box.current!.addEventListener(n, () => { if (!asked) { asked = true; more(); } }, { passive: true });
    live.current?.load('home').catch(() => {});
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (landed && !busy) live.current?.run(seen); if (!landed) { if (seen) drop.play().catch(() => {}); else drop.pause(); } });
    io.observe(box.current!);
    return () => { dead = true; clearTimeout(slow); io.disconnect(); live.current?.stop(); live.current = null; };
  }, []);

  useEffect(() => { live.current?.pin(floor); if (floor && tip.current) tip.current.hidden = true; }, [floor]);
  // a click or tap on the tower chooses that floor
  const pick = (e: React.MouseEvent<HTMLElement>) => { if (here || (e.target as Element).closest('a,button,.card')) return; const b = e.currentTarget.getBoundingClientRect(); setFloor(live.current?.floorAt(e.clientX - b.left, e.clientY - b.top) ?? null); };
  const inside = async (el: HTMLElement) => { live.current?.dive(); if (live.current) await wait(620); walkHome('sky', plan, el); setFloor(null); };

  // the red pill slides under the chosen name
  useEffect(() => {
    const put = () => { const n = nav.current, b = n?.querySelectorAll('button')[here], pill = n?.querySelector('i'); if (b && pill) { pill.style.width = `${b.offsetWidth}px`; pill.style.transform = `translateX(${b.offsetLeft}px)`; } };
    put(); document.fonts.ready.then(put); addEventListener('resize', put);
    return () => removeEventListener('resize', put);
  }, [here]);

  const v = V[said];
  return (
    <section ref={box} className="town" onClick={pick} onKeyDown={(e) => { if (e.key === 'Escape') setFloor(null); }} aria-label="A tower by the sea, seen from the air. Choose a place to fly to.">
      <div ref={views} aria-hidden="true">
        {V.map((q, i) => (
          <div key={q.id} className={`view${i ? '' : ' on'}`} style={{ '--at': q.at } as React.CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" src={i ? undefined : '/town/home-1920.webp'} fetchPriority={i ? undefined : 'high'} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" className="rush" />
            {!i && <video muted playsInline preload="auto" poster="/town/drop-wide.jpg" tabIndex={-1} />}
          </div>
        ))}
      </div>
      <div className="shade" />
      <div ref={tip} className="tip" aria-hidden="true" hidden />
      <a className="studio" href="https://madco.in">madco.in</a>
      <div className={`words${quiet || floor ? ' out' : ''}`} aria-live="polite">
        {said === 0 ? <h1>{v.h}</h1> : <h2>{v.h}</h2>}
        <p>{v.p}</p>
        <div className="acts">
          {said === 1 && <button type="button" className="go red" onClick={(e) => (ready('sky') ? walkHome('sky', plan, e.currentTarget) : openTower(e.currentTarget))}>{ready('sky') ? 'Walk a sample flat' : 'Open the live tower'}</button>}
          {said === 0 && <a className="go red" href={plan} target="_blank" rel="noopener">Send your floor plan</a>}
          {said === 0 && <button type="button" className="go pale" onClick={() => setFloor(12)}>Pick a floor</button>}
        </div>
      </div>
      {floor != null && (
        <div className="card" aria-live="polite">
          <b>Floor {floor}</b>
          <p>3 bedrooms and a long balcony. In this demo the same flat opens on every floor.</p>
          <div className="acts">
            <button type="button" className="go red" onClick={(e) => inside(e.currentTarget)}>Go inside</button>
            <span><button type="button" aria-label="One floor down" disabled={floor <= 1} onClick={() => setFloor(floor - 1)}>&darr;</button><button type="button" aria-label="One floor up" disabled={floor >= TOP_FLOOR} onClick={() => setFloor(floor + 1)}>&uarr;</button></span>
          </div>
          <button type="button" className="x" aria-label="Close" onClick={() => setFloor(null)}>&times;</button>
        </div>
      )}
      <div className="low">
        <nav ref={nav} aria-label="Places"><i />{V.map((q, i) => <button key={q.id} type="button" aria-current={here === i} onClick={() => fly.current(i)}>{q.name}</button>)}</nav>
        <small>Artist&rsquo;s impression of our own concept. Not for sale.</small>
      </div>
    </section>
  );
}
