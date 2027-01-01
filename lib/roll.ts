/** 'tall', or 'lite' (smaller, 30 pictures a second) for a phone that says it cannot play the sharp one smoothly */
export async function phoneFilm() {
  try {
    const c = await navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType: 'video/mp4; codecs="avc1.64002a"', width: 1080, height: 1590, bitrate: 4800000, framerate: 60 } });
    return c.supported && c.smooth && c.powerEfficient ? 'tall' : 'lite'; // not powerEfficient: no video chip for it
  } catch { return 'lite'; }
}

// Plays an opening video and never leaves it stuck: starts it again when the phone paused it, and gives up when it is not allowed or stops moving.
export function roll(v: HTMLVideoElement, wanted: () => boolean, giveUp: () => void) {
  let at = -1, still = 0;
  for (const k of ['muted', 'playsinline']) v.setAttribute(k, ''); // some phones read the tag itself, and React leaves `muted` off it
  const play = () => { v.play().catch((e) => { if (e.name === 'NotAllowedError' && wanted()) giveUp(); }); };
  const t = window.setInterval(() => {
    if (document.hidden || !wanted()) { still = 0; return; }
    if (v.currentTime !== at) { at = v.currentTime; still = 0; return; }
    still++; if (v.paused) play();
    if (still < (at > 0 ? 6 : 10)) return; // 3 s without moving, or 5 s without starting
    if (!v.src.endsWith('-tall.mp4')) return giveUp();
    const from = Math.max(0, at); v.src = v.src.replace('-tall', '-lite'); v.currentTime = from; at = -1; still = 0; play(); // the lighter one, from the same moment
  }, 500);
  play();
  return () => clearInterval(t);
}
