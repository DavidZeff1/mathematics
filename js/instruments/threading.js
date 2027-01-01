// Loose stars. Drag through them to thread them; every tenth pulls the string tight.
import { star, print, rng, smooth, stroke } from '../engine/sketch.js';
import { still } from '../engine/motion.js';
import { sound } from '../engine/sound.js';
import { el, at } from './dom.js';

const SIZE = 10;
export function threading(host, { count = 34 }, emit) {
  const r = rng(77), spots = [];
  for (let tries = 0; spots.length < count; tries++) {
    const p = [128 + r() * 292, 26 + r() * 272], gap = tries < 4000 ? 39 : 30;
    if (spots.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > gap)) spots.push(p);
  }
  const stars = spots.map((p, i) => ({ p, i, in: -1 }));
  let current = [], strings = 0, last = [128, 160], dragging = false;

  const root = el(`<div class="tool threading"><svg viewBox="0 0 440 320" class="stage-svg" aria-hidden="true">
    <path class="ghost" d="M104 14V306"/><g class="rack"></g><path class="ink thread" stroke-width="2"/>
    ${stars.map(s => `<g class="star loose" data-i="${s.i}" style="--d:${(s.i % 7) * -0.9}s;transform:translate(${s.p[0]}px,${s.p[1]}px)"><circle r="21" fill="transparent"/><g class="drift">${print(star(0, 0, 14, s.i + 3), 'w-star', { off: 1.6, w: 1.8 })}</g></g>`).join('')}
    <text class="num tally" font-size="26" text-anchor="middle"></text></svg>
    <div class="controls"><button class="btn" id="thread-next">Thread the next star</button></div></div>`);
  host.append(root);
  const svg = root.querySelector('svg'), thread = root.querySelector('.thread'), tally = root.querySelector('.tally'), rack = root.querySelector('.rack');
  const node = s => svg.querySelector(`[data-i="${s.i}"]`);

  function take(s) {
    if (s.in >= 0) return;
    s.in = strings; current.push(s); last = s.p;
    node(s).classList.replace('loose', 'held');
    sound.count(current.length - 1);
    tally.textContent = current.length;
    tally.setAttribute('x', s.p[0]); tally.setAttribute('y', s.p[1] - 20 < 20 ? s.p[1] + 38 : s.p[1] - 20);
    thread.setAttribute('d', current.length > 1 ? smooth(current.map(q => q.p)) : '');
    if (current.length === SIZE) tighten();
    const loose = stars.filter(q => q.in < 0).length + current.length;
    if (loose < SIZE) root.querySelector('#thread-next').disabled = true;
    emit({ strings, current: current.length, loose, value: strings });
  }
  function tighten() {
    const x = 22 + strings * 28;
    current.forEach((s, i) => { node(s).classList.replace('held', 'strung'); node(s).style.transform = `translate(${x}px,${40 + i * 26}px) scale(.72)`; });
    thread.setAttribute('d', ''); tally.textContent = '';
    setTimeout(() => { rack.innerHTML += stroke(smooth([[x, 24], [x + 1.5, 150], [x - 1, 290]]), { w: 1.6 }); }, still() ? 0 : 420);
    strings++; current = []; sound.bundle();
  }
  const hit = e => { const [x, y] = at(svg, e); const s = stars.find(q => q.in < 0 && Math.hypot(q.p[0] - x, q.p[1] - y) < 21); if (s) take(s); };
  svg.addEventListener('pointerdown', e => { dragging = true; svg.setPointerCapture(e.pointerId); hit(e); });
  svg.addEventListener('pointermove', e => { if (dragging) (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]).forEach(hit); });
  for (const n of ['pointerup', 'pointercancel']) svg.addEventListener(n, () => { dragging = false; });
  root.querySelector('button').addEventListener('click', () => {
    const free = stars.filter(q => q.in < 0).sort((a, b) => Math.hypot(a.p[0] - last[0], a.p[1] - last[1]) - Math.hypot(b.p[0] - last[0], b.p[1] - last[1]));
    if (free[0]) take(free[0]);
  });
  return { lock() { root.classList.add('locked'); } };
}
