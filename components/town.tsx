'use client';

import { useEffect, useRef, useState } from 'react';
import { ready } from '@/lib/work';
import { openTower, walkHome } from './pitch';

// Five photo-real views of one township (render/town, build/town.py). A tap flies there.
// shortcut: the flight is a zoom with ready-made motion blur; swap in short clips once the owner approves them.
const V = [
  { id: 'home', name: 'Home', h: 'Sell it before it stands.', p: 'Send one floor plan. Your buyers fly round the building and walk through the home, on their phone.', at: '66% 50%', to: [50, 50] },
  { id: 'tower', name: 'Tower', h: 'The tower', p: 'Every flat opens to a balcony. Step into one.', at: '62% 50%', to: [62, 34] },
  { id: 'pool', name: 'Pool', h: 'The pool', p: 'Lit from below, with the palms behind it.', at: '74% 50%', to: [43.5, 81] },
  { id: 'courts', name: 'Court', h: 'The tennis court', p: 'Floodlit, so the evening game goes on.', at: '34% 50%', to: [29, 77] },
  { id: 'garden', name: 'Garden', h: 'The garden', p: 'A slow path, flowering trees and a bench.', at: '34% 50%', to: [36, 91] },
];
/** second at which the building stands and the camera only sways (build/clouds/index.html END) */
const SWAY = 11.5;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function Opening({ plan }: { plan: string }) {
  const box = useRef<HTMLElement>(null), views = useRef<HTMLDivElement>(null), nav = useRef<HTMLElement>(null), fly = useRef<(i: number) => void>(() => {});
  const [here, setHere] = useState(0), [said, setSaid] = useState(0), [quiet, setQuiet] = useState(false);

  useEffect(() => {
    const el = views.current!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const need = Math.max(innerWidth, (innerHeight * 16) / 9) * devicePixelRatio, px = need > 2600 ? 3840 : need > 1500 ? 2560 : 1920;
    let dead = false, busy = false, now = 0, next: number | null = null, seen = true;
    const S = V.map((v, i) => {
      const view = el.children[i] as HTMLElement, [img, rush] = view.children as unknown as HTMLImageElement[];
      let ready: Promise<unknown> | null = null, sharp = false, drift: Animation | undefined;
      return {
        view, rush,
        ready: () => (ready ??= (() => { if (!img.src) img.src = `/town/${v.id}-1920.webp`; rush.src = `/town/${v.id}-blur.webp`; return Promise.all([img.decode(), rush.decode()]).catch(() => { ready = null; }); })()),
        /** the 4K picture replaces the first one only once it is fully decoded, so nothing jumps */
        sharp: async () => { if (sharp || px === 1920) return; sharp = true; const n = new Image(); n.src = `/town/${v.id}-${px}.webp`; try { await n.decode(); if (!dead) img.src = n.src; } catch { sharp = false; } },
        drift: (on: boolean) => { if (!on) { drift?.cancel(); drift = undefined; } else if (!calm && !drift) { drift = view.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.045)' }], { duration: 16000, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }); if (!seen) drift.pause(); } },
        rest: (on: boolean) => { if (on) drift?.pause(); else drift?.play(); },
      };
    });
    const run = (e: HTMLElement, f: Keyframe[], ms: number, easing: string) => e.animate(f, { duration: ms, easing, fill: 'forwards' });
    // down through the clouds, the tower goes up, the camera curves round it. The view under it is the same picture, so a tap can leave it at any time
    const drop = el.querySelector('video')!, size = innerWidth / innerHeight < 0.85 ? 'tall' : need > 2800 && !matchMedia('(pointer: coarse)').matches ? 'big' : 'wide';
    let landed = false, slow = 0;
    const land = () => { if (landed) return; landed = true; clearTimeout(slow); drop.remove(); if (now === 0 && !busy) S[0].drift(true); };
    const go = async (i: number) => {
      land();
      if (i === now) return;
      if (busy) { next = i; return; }
      busy = true; setHere(i); setQuiet(true);
      const a = S[now], b = S[i], back = i === 0;
      await b.ready();
      if (dead) return;
      if (calm) { b.view.classList.add('on'); a.view.classList.remove('on'); setSaid(i); setQuiet(false); } else {
        const from = now === 0 ? V[i].to : back ? [50, 45] : [50, 55], s0 = new DOMMatrix(getComputedStyle(a.view).transform).a;
        a.drift(false);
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
      now = i; b.drift(true); b.sharp(); busy = false;
      const n = next; next = null;
      if (n != null && n !== i) go(n);
    };
    fly.current = go;
    if (calm) land();
    else {
      drop.poster = `/town/drop-${size}.jpg`; drop.src = `/town/drop-${size}.mp4`;
      drop.onended = () => { drop.currentTime = SWAY; drop.play().catch(() => {}); }; drop.onerror = land;
      slow = window.setTimeout(land, 5000); // a slow line gets the picture instead
      drop.onplaying = () => clearTimeout(slow);
      drop.play().catch((e) => { if (e.name === 'NotAllowedError') land(); });
    }
    (async () => { await S[0].ready(); if (dead) return; await S[0].sharp(); for (const s of S.slice(1)) { if (dead) return; await s.ready(); await wait(60); } })();
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; S[now].rest(!seen); if (!landed) { if (seen) drop.play().catch(() => {}); else drop.pause(); } });
    io.observe(box.current!);
    return () => { dead = true; clearTimeout(slow); io.disconnect(); S.forEach((s) => s.drift(false)); };
  }, []);

  // the red pill slides under the chosen name
  useEffect(() => {
    const put = () => { const n = nav.current, b = n?.querySelectorAll('button')[here], pill = n?.querySelector('i'); if (b && pill) { pill.style.width = `${b.offsetWidth}px`; pill.style.transform = `translateX(${b.offsetLeft}px)`; } };
    put(); document.fonts.ready.then(put); addEventListener('resize', put);
    return () => removeEventListener('resize', put);
  }, [here]);

  const v = V[said];
  return (
    <section ref={box} className="town" aria-label="A tower by the sea, seen from the air. Choose a place to fly to.">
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
      <a className="studio" href="https://madco.in">madco.in</a>
      <div className={`words${quiet ? ' out' : ''}`} aria-live="polite">
        {said === 0 ? <h1>{v.h}</h1> : <h2>{v.h}</h2>}
        <p>{v.p}</p>
        <div className="acts">
          {said === 1 && <button type="button" className="go red" onClick={(e) => (ready('sky') ? walkHome('sky', plan, e.currentTarget) : openTower(e.currentTarget))}>{ready('sky') ? 'Walk a sample flat' : 'Open the live tower'}</button>}
          {said === 0 && <a className="go red" href={plan} target="_blank" rel="noopener">Send your floor plan</a>}
        </div>
      </div>
      <div className="low">
        <nav ref={nav} aria-label="Places"><i />{V.map((q, i) => <button key={q.id} type="button" aria-current={here === i} onClick={() => fly.current(i)}>{q.name}</button>)}</nav>
        <small>Artist&rsquo;s impression of our own concept. Not for sale.</small>
      </div>
    </section>
  );
}
