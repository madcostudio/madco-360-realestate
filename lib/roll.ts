// Plays an opening video and never leaves it stuck: starts it again when the phone paused it, and gives up when it is not allowed or stops moving.
export function roll(v: HTMLVideoElement, wanted: () => boolean, giveUp: () => void) {
  let at = -1, still = 0;
  for (const k of ['muted', 'playsinline']) v.setAttribute(k, ''); // some phones read the tag itself, and React leaves `muted` off it
  const play = () => { v.play().catch((e) => { if (e.name === 'NotAllowedError' && wanted()) giveUp(); }); };
  const t = window.setInterval(() => {
    if (document.hidden || !wanted()) { still = 0; return; }
    if (v.currentTime !== at) { at = v.currentTime; still = 0; return; }
    still++; if (v.paused) play();
    if (still >= (at > 0 ? 8 : 16)) giveUp(); // 4 s without moving, or 8 s without starting
  }, 500);
  play();
  return () => clearInterval(t);
}
