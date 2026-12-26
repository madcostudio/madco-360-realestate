// Walking map: openWalk(url) shows places near the project with real walking distances.
const KINDS = { School: '#3b6fb5', Health: '#b5392f', Shops: '#8a4fa3', Food: '#c26a1b', Park: '#3f7d4a', Worship: '#8b6b2c', Bank: '#4c6470', Bus: '#1d7f86' };
const NS = 'http://www.w3.org/2000/svg', esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const mins = m => Math.max(1, Math.round(m / 80)), far = m => m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1) + ' km';
let box, data, kind = 'All', on = -1;
const line = pts => 'M' + pts.map(p => p.join(' ')).join('L');
function pins() {
  const shown = data.places.map((p, i) => [p, i]).filter(([p]) => kind === 'All' || p.k === kind);
  const half = Math.min(1350, Math.max(420, ...shown.map(([p]) => Math.max(Math.abs(p.xy[0]), Math.abs(p.xy[1])))) + 110), svg = box.querySelector('svg'), u = half / 330;
  svg.setAttribute('viewBox', [-half, -half, half * 2, half * 2].join(' '));
  svg.querySelector('.pins').innerHTML = shown.filter(([, i]) => i !== on).concat(shown.filter(([, i]) => i === on)).map(([p, i]) => `<g data-i="${i}" transform="translate(${p.xy}) scale(${u})"><circle r="16" fill="transparent"/><circle r="${i === on ? 11 : 7}" fill="${KINDS[p.k]}" stroke="#fff" stroke-width="2"/></g>`).join('') +
    `<g transform="scale(${u})"><circle r="13" fill="#a63d24" stroke="#fff" stroke-width="3"/><path d="M-5 5V-5H5V5" fill="none" stroke="#fff" stroke-width="2"/></g>`;
  box.querySelector('.kinds').innerHTML = ['All', ...Object.keys(KINDS).filter(k => data.places.some(p => p.k === k))].map(k => `<button data-kind="${k}" aria-pressed="${k === kind}">${k}</button>`).join('');
  box.querySelector('ol').innerHTML = shown.map(([p, i]) => `<li><button data-i="${i}" aria-pressed="${i === on}"><i style="--c:${KINDS[p.k]}"></i><span>${esc(p.n)}</span><b>${mins(p.m)} min</b><small>${far(p.m)}</small></button></li>`).join('');
}
function pick(i, scroll) { on = i === on ? -1 : i; pins(); const b = box.querySelector(`li [data-i="${i}"]`); if (scroll) b?.scrollIntoView({ block: 'nearest' }); else b?.focus({ preventScroll: true }); }
export async function openWalk(url, note = '') {
  if (!box) {
    box = document.createElement('dialog'); box.id = 'walk'; box.setAttribute('aria-labelledby', 'walkh');
    box.addEventListener('click', e => { const t = e.target.closest('[data-kind],[data-i],[data-close]'); if (e.target === box || t?.dataset.close) return box.close(); if (!t) return; if (t.dataset.kind) { kind = t.dataset.kind; on = -1; pins(); box.querySelector(`[data-kind="${kind}"]`).focus(); box.querySelector('ol').scrollTop = 0; } else pick(+t.dataset.i, !t.closest('li')); });
    document.body.append(box);
  }
  if (!data) {
    try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); data = await r.json(); }
    catch (e) { console.warn('Walking map:', e.message); box.innerHTML = '<div class="side"><h1 id="walkh">Map not available</h1><p class="sub">Please check your connection and try again.</p><button data-close="1">Close</button></div>'; box.showModal(); return; }
    box.innerHTML = `<svg role="img" aria-label="Map of ${esc(data.area)}. The list has the same places."><g fill="#c8dcc0">${data.green.map(p => `<path d="${line(p)}Z"/>`).join('')}</g><g fill="#a9d3da">${data.water.map(p => `<path d="${line(p)}Z"/>`).join('')}</g><g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">${[0, 1].map(big => `<path stroke-width="${big ? 17 : 8}" d="${data.roads.filter(r => r[0] === big).map(r => line(r[1])).join('')}"/>`).join('')}</g><g class="pins"></g></svg>
      <div class="side"><div class="head"><h1 id="walkh">On foot from here</h1><button data-close="1">Close</button></div><p class="sub">${esc(data.area)}. ${esc(note)}</p><div class="kinds"></div><ol></ol><p class="note">Walking distances along mapped paths, at about 80 m a minute. Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, ${esc(data.made)}.</p></div>`;
  }
  pins(); box.showModal();
}
