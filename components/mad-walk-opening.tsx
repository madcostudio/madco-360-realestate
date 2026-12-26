'use client';

import { useEffect, useRef, useState } from 'react';

export function MadWalkOpening() {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTimedOut((prev) => (isReady ? prev : true));
    }, 10000);

    const restoreScroll = () => {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    };

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;

      const type = event.data?.type;
      if (type === 'madwalk:ready') {
        window.clearTimeout(timer);
        setIsReady(true);
        setTimedOut(false);
      } else if (type === 'madwalk:enter') {
        setIsExpanded(true);
        document.documentElement.style.overflow = 'hidden';
        document.body.style.overflow = 'hidden';
      } else if (type === 'madwalk:exit') {
        setIsExpanded(false);
        restoreScroll();
      } else if (type === 'madwalk:homes') {
        setIsExpanded(false);
        restoreScroll();
        document.getElementById('homes')?.scrollIntoView({ behavior: 'smooth' });
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('message', handleMessage);
      restoreScroll();
    };
  }, [isReady]);

  return (
    <section
      id="mad-walk"
      className="relative w-full h-[100svh] bg-[#050508] overflow-hidden select-none"
    >
      {/* Immediate still picture: tall on portrait, wide on landscape */}
      <picture className="absolute inset-0 block w-full h-full pointer-events-none">
        <source
          media="(orientation: portrait)"
          srcSet="/tours/mad-walk/stills/opening-tall.jpg"
        />
        <img
          src="/tours/mad-walk/stills/opening-wide.jpg"
          alt="MAD Walk 3D tower preview"
          className="w-full h-full object-cover"
        />
      </picture>

      {/* Fallback copy if 3D has not signalled ready within 10 seconds */}
      {!isReady && timedOut && (
        <div className="absolute inset-0 z-20 flex flex-col justify-end p-6 sm:p-12 md:p-16 bg-gradient-to-t from-[#050508]/95 via-[#050508]/60 to-transparent text-white">
          <div className="max-w-4xl space-y-5 pb-8">
            <p className="font-sans text-3xl sm:text-5xl font-bold tracking-tight leading-tight">
              Walk through your next home before you visit it.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="#homes"
                className="inline-flex items-center justify-center min-h-[52px] px-7 rounded-[10px] bg-[#d81e0b] hover:bg-[#b81707] text-white font-semibold text-base transition"
              >
                See homes
              </a>
            </div>
            <p className="text-sm text-white/85">
              Concept demo. Not a real project. Prices and availability are samples.
            </p>
          </div>
        </div>
      )}

      {/* Same-origin 3D MAD Walk iframe — CSS-only changes on enter/exit */}
      <iframe
        ref={iframeRef}
        src="/tours/mad-walk/index.html?open"
        title="MAD Walk, 3D walkthrough"
        allow="fullscreen"
        className={[
          'border-0 transition-opacity duration-300',
          isReady ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
          isExpanded
            ? 'fixed inset-0 w-screen h-[100dvh] z-[100]'
            : 'absolute inset-0 w-full h-full z-10',
        ].join(' ')}
      />
    </section>
  );
}
