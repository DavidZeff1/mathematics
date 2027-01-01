// A net with a star at every knot. Drag its corner and the rows stay equal.
// With `stock` there is a fixed heap of stars to share out along the rows.
import { netBody, NET } from './pictures.js';
import { round, star, print } from '../engine/sketch.js';
import { some } from '../engine/notation.js';
import { sound } from '../engine/sound.js';
import { el, at, hold } from './dom.js';

const MAX = { rows: 9, cols: 12 };
export function net(host, { rows = 1, cols = 1, lockRows = false, lockCols = false, stock = 0, turn = false, cuts = false, total = true }, emit) {
  let cut = 0, turned = false, locked = false;
  const stretch = !turn && !cuts, heap = NET.y + rows * NET.s + 42,
    H = lockRows ? heap + 44 : turn ? Math.max(rows, cols) * NET.s + 44 : cuts ? rows * NET.s + 60 : MAX.rows * NET.s + 50;
  const pair = (id, name) => `<div class="row"><span>${name}</span><button class="btn round" id="${id}-less" aria-label="Fewer: ${name}">−</button><button class="btn round" id="${id}-more" aria-label="More: ${name}">+</button></div>`;
  const root = el(`<div class="tool net"><svg viewBox="0 0 440 ${H}" class="stage-svg" aria-hidden="true"></svg>
    <p class="count" aria-live="polite"></p><div class="controls"><div class="row">
    ${stretch && !lockRows ? pair('row', 'Rows') : ''}${stretch && !lockCols ? pair('col', stock ? 'In each row' : 'Stars in a row') : ''}
    ${turn ? '<button class="btn" id="turn">Turn the net on its side</button>' : ''}${cuts ? pair('cut', 'Move the cut') : ''}</div></div></div>`);
  host.append(root);
  const svg = root.querySelector('svg'), q = s => root.querySelector(s);

  function draw() {
    const used = rows * cols, left = stock - used;
    let s = netBody(rows, cols, { filled: stock ? Math.min(stock, used) : used, cut, labels: cuts });
    if (stock && left > 0) for (let i = 0; i < left; i++) s += print(star(34 + (i % 24) * 16, heap + Math.floor(i / 24) * 22, 7.5, i + 1), 'w-star', { off: 1, w: 1.3 });
    if (stretch && !locked) s += `<g class="grip" data-grip><circle cx="${NET.x + cols * NET.s}" cy="${NET.y + rows * NET.s}" r="26" fill="transparent"/>${print(round(NET.x + cols * NET.s, NET.y + rows * NET.s, 11, 11, 5), 'w2', { off: 1.5 })}</g>`;
    svg.innerHTML = s;
    root.dataset.rows = rows; root.dataset.cols = cols;
    q('.count').innerHTML = `<b class="hot">${rows}</b> ${rows === 1 ? 'row' : 'rows'} of <b class="cool">${cols}</b>`
      + (stock ? left > 0 ? `. ${some(left, 'star')} not used yet` : left < 0 ? `. ${some(-left, 'empty knot')}` : '. Every star used' : total ? `: ${some(used, 'star')}` : '');
    const off = (id, v) => { const b = q(id); if (b) b.disabled = locked || v; };
    off('#row-less', rows <= 1); off('#row-more', rows >= MAX.rows); off('#col-less', cols <= 1); off('#col-more', cols >= MAX.cols);
    off('#turn', false); off('#cut-less', cut <= 1); off('#cut-more', cut >= rows - 1);
  }
  const tell = () => emit({ rows, cols, total: rows * cols, left: stock - rows * cols, turned, cut, value: [rows, cols] });
  function size(r, c) {
    r = lockRows ? rows : Math.max(1, Math.min(MAX.rows, r)); c = lockCols ? cols : Math.max(1, Math.min(MAX.cols, c));
    if (locked || (r === rows && c === cols)) return;
    rows = r; cols = c; sound.tick(); draw(); tell();
  }
  const on = (id, fn) => { const b = q(id); if (b) hold(b, fn); };
  on('#row-less', () => size(rows - 1, cols)); on('#row-more', () => size(rows + 1, cols));
  on('#col-less', () => size(rows, cols - 1)); on('#col-more', () => size(rows, cols + 1));
  const move = by => { const c = Math.max(1, Math.min(rows - 1, cut + by)); if (c === cut) return; cut = c; sound.cut(); draw(); tell(); };
  on('#cut-less', () => move(-1)); on('#cut-more', () => move(1));
  q('#turn')?.addEventListener('click', () => { [rows, cols] = [cols, rows]; turned = true; sound.bundle(); draw(); tell(); });

  let dragging = false;
  svg.addEventListener('pointerdown', e => {
    if (locked) return;
    if (cuts) { const [, y] = at(svg, e), c = Math.round((y - NET.y) / NET.s); if (c > 0 && c < rows && c !== cut) { cut = c; sound.cut(); draw(); tell(); } return; }
    if (!e.target.closest('[data-grip]')) return;
    dragging = true; svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', e => { if (dragging) { const [x, y] = at(svg, e); size(Math.round((y - NET.y) / NET.s), Math.round((x - NET.x) / NET.s)); } });
  for (const n of ['pointerup', 'pointercancel']) svg.addEventListener(n, () => { dragging = false; });
  draw();
  return { lock() { locked = true; dragging = false; draw(); } };
}
