// A broken riverbed one slab long. Cut the slab into equal pieces, lay some in
// the gap, and the water shows whether they fit.
import { poly, print, smooth, line, round } from '../engine/sketch.js';
import { frac } from '../engine/notation.js';
import { sound } from '../engine/sound.js';
import { el, at } from './dom.js';

const X0 = 32, W = 376, BED = 96, H = 30, SLAB = 226, MAX = 12;
export function river(host, { gap, old = [], n = 1, lockCuts = false, mist = false, name = true }, emit) {
  // gap is [top, bottom]; kept as whole numbers so "flush" is exact, never rounded
  let k = 0, locked = false, was = '';
  const [gt, gb] = gap, x = f => X0 + W * f;
  const root = el(`<div class="tool river"><svg viewBox="0 0 440 290" class="stage-svg" aria-hidden="true"></svg>
    <div class="controls"><label class="cuts" ${lockCuts ? 'hidden' : ''}><span>Cut the slab</span><input type="range" id="cuts" min="1" max="${MAX}" value="${n}" aria-label="Number of equal pieces"></label>
    <div class="row"><button class="btn" id="lay">Lay a piece</button><button class="btn" id="lift">Take one back</button></div>
    <p class="count" aria-live="polite"></p></div></div>`);
  host.append(root);
  const svg = root.querySelector('svg'), range = root.querySelector('input'), lay = root.querySelector('#lay'), lift = root.querySelector('#lift');
  const diff = () => Math.sign(k * gb - gt * n); // −1 short, 0 flush, 1 too long
  const rect = (a, b, y, h) => poly([[a, y], [b, y], [b, y + h], [a, y + h]], { amp: 0.8 });

  function draw() {
    const g = gt / gb, laid = k / n, d = diff(), hide = mist && !locked, flows = d === 0 && !hide;
    let s = `<g class="banks">${print(smooth([[-20, 92], [10, 90], [X0, 94], [X0 + 1, 128], [20, 168], [-20, 176]]), 'w-rock')}
      ${print(smooth([[460, 92], [424, 91], [X0 + W, 94], [X0 + W - 1, 128], [420, 166], [460, 178]]), 'w-rock')}</g>`;
    // the bed that survives beyond the gap
    if (g < 1 && !hide) s += print(rect(x(g), x(1), BED, H), 'w-rock');
    if (!hide) s += `<path class="ghost" d="M${x(0)} ${BED + H + 12}v12M${x(g)} ${BED + H + 12}v12M${x(0)} ${BED + H + 18}H${x(g)}"/>`;
    let run = 0;
    for (const [a, b] of old) { s += `<g class="worn">${print(rect(x(run), x(run + a / b), BED + H + 32, 15), 'w-rock', { off: 1, w: 1.4 })}</g>`; run += a / b; }
    // pieces laid; too many and the row rides up on the far bed
    let row = '';
    for (let i = 0; i < k; i++) row += `<g data-laid>${print(rect(x(i / n), x((i + 1) / n), BED, H), 'w-slab', { w: 1.9 })}</g>`;
    const proud = d > 0 && !hide;
    s += `<g ${proud ? `transform="rotate(${-Math.min(9, 4 + 60 * (laid - g))} ${X0} ${BED + H})"` : ''}>${row}</g>`;
    // water
    const wave = (a, b, y) => { const p = []; for (let q = a; q < b; q += 16) p.push([q, y + (Math.round(q / 16) % 2 ? 1.2 : -1.2)]); p.push([b, y]); return p; };
    const end = flows ? 470 : hide ? X0 : x(Math.min(laid, g)), y = BED - 12;
    const pts = wave(-20, end, y);
    const fall = flows || hide ? '' : proud
      ? `<path class="water drip" d="M${X0 + 6} ${BED + 2}C${X0 + 12} ${BED + 40} ${X0 + 4} ${BED + 80} ${X0 + 8} ${BED + 116}"/>`
      : `<path class="water fall" d="M${end - 3} ${y + 3}C${end + 12} ${y + 8} ${end + 10} ${y + 60} ${end + 9} ${SLAB - 10}"/>`;
    s += `<path class="water ${flows ? 'flows' : ''}" d="${smooth(pts)}"/>${fall}${flows ? `<path class="water glint" d="${smooth(wave(-20, 470, y - 1))}"/>` : ''}`;
    if (hide) s += `<g class="mist">${[[110, 104, 76, 20], [230, 92, 104, 24], [340, 112, 88, 20], [200, 126, 120, 16]].map(([a, b, c, e]) => print(round(a, b, c, e), 'w-mist', { off: 0, w: 1.3 })).join('')}</g>`;
    // the slab being cut
    for (let i = 0; i < n; i++) {
      const q = rect(x(i / n), x((i + 1) / n), SLAB, H + 6);
      s += i < n - k ? `<g data-piece class="piece">${print(q, 'w-slab', { w: 1.9 })}</g>` : `<path class="ghost" d="${q}"/>`;
    }
    s += line(X0, SLAB + 48, X0 + W, SLAB + 48, { w: 1.2 }) + line(X0, SLAB + 43, X0, SLAB + 53) + line(X0 + W, SLAB + 43, X0 + W, SLAB + 53);
    svg.innerHTML = s;
    lay.disabled = locked || k >= n; lift.disabled = locked || k === 0; range.disabled = locked;
    range.style.setProperty('--at', `${(n - 1) / (MAX - 1) * 100}%`);
    root.querySelector('.count').innerHTML = (n === 1 ? '<span>One whole slab, uncut</span>' : `<span>Cut into <b class="cool">${n}</b> equal pieces, <b class="hot">${k}</b> laid</span>`) + (name && k ? frac(k, n) : '');
    const now = flows ? 'flush' : proud ? 'proud' : 'short';
    if (now === 'flush' && was !== 'flush') sound.water();
    was = now;
  }
  const tell = () => emit({ value: k ? [k, n] : null, k, n, fit: k ? diff() : -1 });
  const change = by => { if (locked || k + by < 0 || k + by > n) return; k += by; sound.stone(); draw(); tell(); };
  lay.addEventListener('click', () => change(1));
  lift.addEventListener('click', () => change(-1));
  range.addEventListener('input', () => { n = +range.value; k = Math.min(k, n); sound.cut(); draw(); tell(); });

  // dragging: a tap sends the piece across, a drag carries it
  let ghost = null;
  svg.addEventListener('pointerdown', e => {
    if (locked) return;
    const from = e.target.closest('[data-piece]') ? 1 : e.target.closest('[data-laid]') ? -1 : 0;
    if (!from) return;
    const [px, py] = at(svg, e), w = W / n;
    ghost = { from, px, py, moved: false, el: document.createElementNS('http://www.w3.org/2000/svg', 'g') };
    ghost.el.innerHTML = print(rect(-w / 2, w / 2, -H / 2, H), 'w-slab'); ghost.el.classList.add('carried');
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', e => {
    if (!ghost) return;
    const [px, py] = at(svg, e);
    if (!ghost.moved && Math.hypot(px - ghost.px, py - ghost.py) > 7) { ghost.moved = true; svg.append(ghost.el); }
    ghost.el.setAttribute('transform', `translate(${px} ${py})`); ghost.y = py;
  });
  const drop = e => {
    if (!ghost) return;
    const g = ghost; ghost = null; g.el.remove();
    if (e.type === 'pointercancel') return;
    if (!g.moved || (g.from > 0 ? g.y < SLAB - 20 : g.y > BED + H + 25)) change(g.from);
  };
  svg.addEventListener('pointerup', drop); svg.addEventListener('pointercancel', drop);
  draw();
  return { lock() { locked = true; draw(); }, /** lift the mist, so a wrong answer can be seen to fail */ reveal() { mist = false; draw(); } };
}
