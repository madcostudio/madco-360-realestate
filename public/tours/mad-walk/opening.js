// MAD Walk opening. Runs only when the page is opened with ?open
// Talks to the page around it with messages: madwalk:ready, madwalk:enter, madwalk:exit, madwalk:homes
import * as THREE from 'three';

export async function open({ S, scene, cam, levels, roof, glow, light, go, resize, poke, floorY, N, flats, calm, small, notice }) {
  const root = document.documentElement, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const tell = type => { if (parent !== self) parent.postMessage({ type }, location.origin); };
  const clamp = k => Math.min(1, Math.max(0, k)), out = k => 1 - Math.pow(1 - clamp(k), 4), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const land = k => { k = clamp(k) - 1; return 1 + 2.1 * k * k * k + 1.1 * k * k; }; // settles with a small bounce

  const ui = document.createElement('section'); ui.id = 'open';
  ui.innerHTML = `<div class="copy"><h1>Walk through your next home before you visit it.</h1><div class="acts"><button class="enter">Walk in</button><a class="homes" href="#homes">See homes</a></div></div><p class="concept">${notice}</p>`;
  const shut = document.createElement('button'); shut.id = 'shut'; shut.className = 'float'; shut.textContent = 'Close MAD Walk';
  const skip = document.createElement('button'); skip.id = 'skip'; skip.textContent = 'Choose a floor now';
  document.body.append(ui, shut, skip);

  /* Giant letters that stand up out of the ground behind the tower */
  await Promise.race([document.fonts.load('400 200px Anton'), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
  const letters = [], sign = new THREE.Group(); scene.add(sign);
  const pen = document.createElement('canvas').getContext('2d'); pen.font = '400 400px Anton, Impact, sans-serif';
  const cap = pen.measureText('M').actualBoundingBoxAscent;
  for (const ch of 'MADWALK') {
    const w = pen.measureText(ch).width, c = document.createElement('canvas'); c.width = Math.ceil(w) + 8; c.height = Math.ceil(cap) + 8;
    const x = c.getContext('2d'); x.font = pen.font; x.fillStyle = '#fff'; x.fillText(ch, 4, cap + 4);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(c.width / cap, c.height / cap).translate(0, .5, 0), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .4, fog: false, toneMapped: false }));
    m.userData.w = w / cap; sign.add(m); letters.push(m);
  }

  /* Framing: tower between the words on a wide screen, words stacked above it on a phone */
  const dir = V(.42, 0, .9).normalize(), side = V(dir.z, 0, -dir.x); let F;
  function frame() {
    const tall = innerWidth / innerHeight < .9, asp = innerWidth / innerHeight, half = Math.tan(cam.userData.fov * Math.PI / 360);
    const back = tall ? 30 : 46, dist = tall ? Math.max(262, 121 / asp) : Math.max(150, 272 / asp), wide = 2 * (dist + back) * half * asp;
    const width = s => s.reduce((a, m) => a + m.userData.w + .03, -.03), mad = letters.slice(0, 3), walk = letters.slice(3);
    F = { tall, dist, y: tall ? 40 : 30, look: tall ? 63 : 36 };
    sign.position.copy(dir).multiplyScalar(-back); sign.rotation.y = Math.atan2(dir.x, dir.z);
    const place = (set, x, base, h) => set.forEach(m => { m.scale.set(h, h, 1); m.position.x = x + m.userData.w * h / 2; m.userData.y = base; m.userData.h = h; x += (m.userData.w + .03) * h; });
    if (tall) { const h = Math.min(wide * .86 / width(walk), 41); place(walk, -width(walk) * h / 2, 66, h); place(mad, -width(walk) * h / 2, 66 + h * 1.07, h); }
    else { const gap = 62, h = Math.min((wide * .92 - gap) / (width(mad) + width(walk)), 62), all = (width(mad) + width(walk)) * h + gap; const x = -width(mad) * h - gap / 2; place(mad, x, 19, h); place(walk, gap / 2 + 3, 19, h); F.aim = (width(walk) - width(mad)) * h / 2 + 3; }
  }
  cam.userData.fov = 38;

  /* The film: 0 to 1 over LONG milliseconds */
  const LONG = 6200, T0 = 17.35, T1 = 19.02; let start = 0, shown = -1, frames = 0, px = 0, py = 0, sx = 0, sy = 0, mode = 'open', seen = true, ready = false, held = null;
  const height = levels.map((_, i) => floorY(i + 1)), top = floorY(N + 1);
  function pose(k, now) {
    const rise = k * LONG / 1000; let up = 0;
    levels.forEach((g, i) => { const a = (rise - .15 - i * .115) / .75, e = land(a); g.visible = a > 0; g.position.y = height[i] - (1 - e) * 26; if (a >= .8) up = i + 1; });
    const r = (rise - .15 - N * .115) / .8; roof.visible = r > 0; roof.position.y = top + (1 - land(r)) * 30;
    glow.count = up * 12;
    letters.forEach((m, i) => { const a = out((rise - 2.1 - i * .11) / 1.25); m.visible = a > 0; m.position.y = m.userData.y - (1 - a) * (m.userData.y + m.userData.h + 4); });
    const e = soft(rise / 5.2), idle = clamp((rise - 4.6) / 1.6) * (calm.matches ? 0 : 1);
    sx += (px - sx) * .045; sy += (py - sy) * .045;
    const turn = (1 - e) * -.95 + idle * (Math.sin(now / 5200) * .045 + sx * .05), d = 46 + (F.dist - 46) * e, a = Math.atan2(dir.x, dir.z) + turn;
    cam.position.set(Math.sin(a) * d, 3.5 + (F.y - 3.5) * e + idle * sy * 7, Math.cos(a) * d);
    cam.fov = 62 + (cam.userData.fov - 62) * e; cam.updateProjectionMatrix(); const aim = (F.aim || 0) * .72 * e; cam.lookAt(side.x * aim, 30 + (F.look - 30) * e, side.z * aim);
    const t = T0 + (T1 - T0) * soft((rise - .3) / 4.6); if (Math.abs(t - shown) > .004 && (frames++ % 2 === 0 || k === 1)) { shown = t; S.t = t; light(); }
    if (rise > 3.9 && !ready) { ready = true; root.classList.add('open-ready'); }
    poke();
  }
  S.open = true; S.f = 14; frame(); resize();

  /* Walk in: one slow turn around the building, evening back to sunset, then the visitor chooses a floor */
  const PAN = 8500, panel = document.querySelector('#panel'); let pan = null;
  function circle(now) {
    const k = clamp((now - pan.s) / PAN), e = soft(k), low = Math.sin(Math.PI * k), p = small.matches ? 255 : 138, mid = floorY(N) / 2 + 4;
    const end = p * .9932, near = small.matches ? 150 : 82, d = pan.d + (end - pan.d) * e - (Math.max(pan.d, end) - near) * .85 * low * low;
    const a = pan.a + (Math.atan2(.42, .9) + Math.PI * 2 - pan.a) * e, y = pan.y + (mid + 16 - pan.y) * e - (small.matches ? 4 : 20) * Math.sin(Math.PI * clamp(k * 1.7)) * (k < .59 ? 1 : 0) + 12 * Math.sin(Math.PI * clamp((k - .45) / .55));
    cam.position.set(Math.sin(a) * d, y, Math.cos(a) * d); cam.fov = 38 + 8 * low; cam.updateProjectionMatrix();
    const g = soft((k - .62) / .38), r = panel.getBoundingClientRect(), w = innerWidth, h = innerHeight;
    small.matches ? cam.setViewOffset(w, h, 0, Math.min(r.height, h * .5) * .5 * g, w, h) : cam.setViewOffset(w, h, 165 * g, 0, w, h);
    const look = pan.look.clone().lerp(V(0, mid, 0), soft(k * 1.8)); cam.lookAt(look);
    letters.forEach((m, i) => { const s = clamp((k * PAN / 1000 - i * .05) / .9); m.position.y = m.userData.y - s * s * s * (m.userData.y + m.userData.h + 4); m.visible = s < 1; });
    const t = T1 + (17.75 - T1) * soft((k - .1) / .75); if (Math.abs(t - shown) > .004 && frames++ % 2 === 0) { shown = t; S.t = t; light(); }
    poke(); if (k === 1) choose();
  }
  function choose() {
    if (mode !== 'pan') return; mode = 'walk'; S.open = false; sign.visible = false; root.classList.remove('panning');
    S.t = 17.75; document.querySelector('#time').value = S.t; S.settle();
  }
  S.fit = () => { if (mode === 'open') frame(); };
  S.tick = now => { if (mode === 'walk') return false; if (mode === 'pan') { circle(now); return true; } if (!start) start = now; if (seen) pose(held ?? (calm.matches ? 1 : clamp((now - start) / LONG)), now); return true; };
  new IntersectionObserver(e => { seen = S.seen = e[0].isIntersecting; }).observe(document.querySelector('#view')); S.seen = true;
  addEventListener('pointermove', e => { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; });

  const enter = () => {
    if (mode !== 'open') return; const now = performance.now(); pose(1, now); const c = cam.position, aim = (F.aim || 0) * .72;
    pan = { s: now, a: Math.atan2(c.x, c.z), d: Math.hypot(c.x, c.z), y: c.y, look: V(side.x * aim, F.look, side.z * aim) }; mode = 'pan';
    root.classList.remove('opening', 'open-ready'); root.classList.add('walking', 'panning'); tell('madwalk:enter'); skip.focus({ preventScroll: true });
    if (calm.matches) choose();
  };
  const leave = () => {
    if (mode === 'open') return; document.querySelector('#walk[open]')?.close?.(); if (mode === 'walk') go('tower'); S.stop();
    root.classList.remove('walking', 'panning'); root.classList.add('opening'); S.mode = 'tower'; mode = 'open'; sign.visible = true; S.open = true; start = performance.now() - LONG; shown = -1; ready = false; resize(); S.dress(); tell('madwalk:exit'); ui.querySelector('.enter').focus({ preventScroll: true });
  };
  skip.onclick = choose;
  ui.querySelector('.enter').onclick = enter; shut.onclick = leave;
  ui.querySelector('.homes').onclick = e => { if (parent !== self) { e.preventDefault(); tell('madwalk:homes'); } };
  requestAnimationFrame(() => tell('madwalk:ready'));
  return { enter, leave, hold: k => { held = k; }, replay: () => { held = null; start = 0; } };
}
