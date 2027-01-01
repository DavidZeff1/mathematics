// Still pictures, used in explanations, feedback and worked solutions.
// Instruments draw with the same functions, so a picture always looks like
// the thing the learner was just handling.
import { poly, round, star, print, stroke, line, smooth } from '../engine/sketch.js';
import { frac } from '../engine/notation.js';
import * as plots from './plots.js';

const text = (x, y, s, { size = 20, cls = '', anchor = 'middle' } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" class="${cls}">${s}</text>`;
const svg = (w, h, body, label, cls = '') =>
  `<svg viewBox="0 0 ${w} ${h}" class="pic ${cls}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${body}</svg>`;

/* ---------- stars, strings and sheets ---------- */

export const PLACE = { 1: 'loose stars', 5: 'strings of five', 10: 'strings of ten', 100: 'sheets of a hundred' };
const SHELF = { w: 146, h: 190 };

const looseSpot = (i, many) => (many ? [28 + (i % 4) * 30, 168 - Math.floor(i / 4) * 34] : [34 + (i % 3) * 39, 160 - Math.floor(i / 3) * 42]);
const string = (x, size, n, top = 14) => {
  const gap = 166 / (size - 1);
  let s = stroke(smooth([[x, top - 6], [x + 1.5, top + 80], [x - 1, top + 172]]), { w: 1.4 });
  for (let i = 0; i < size; i++) s += `<path class="pig w-star inked" d="${star(x, top + i * gap, size > 5 ? 7 : 9, n * 20 + i)}"/>`;
  return s;
};
const sheet = (x, y) => {
  let dots = '';
  for (let i = 0; i < 100; i++) dots += `M${(x + 4 + (i % 10) * 3.4).toFixed(1)} ${(y + 4 + Math.floor(i / 10) * 3.4).toFixed(1)}h2v2h-2z`;
  return `${print(poly([[x, y], [x + 38, y], [x + 38, y + 38], [x, y + 38]], { amp: 0.8 }), 'w-sheet', { off: 1.5, w: 1.6 })}<path d="${dots}" fill="var(--ink)"/>`;
};
/** One shelf with its contents. `per` is how many make one of the next place. */
export function shelf(value, count, base = 10) {
  const { w, h } = SHELF;
  let s = stroke(poly([[6, h], [w - 6, h]], { closed: false }), { w: 3 }) + line(10, h, 10, h + 8) + line(w - 10, h, w - 10, h + 8);
  for (let i = 0; i < count; i++) {
    if (value === 1) { const [x, y] = looseSpot(i, count > 12); s += `<g data-loose="${i}">${print(star(x, y, count > 12 ? 12 : 15, i * 9 + 4), 'w-star', { off: 1.6, w: 1.8 })}</g>`; }
    else if (value === base) s += `<g data-bundle="${i}">${string(w / 2 + (i - (count - 1) / 2) * Math.min(14, 124 / count), base, i)}</g>`;
    else s += `<g data-bundle="${i}">${sheet(12 + (i % 3) * 42, h - 44 - Math.floor(i / 3) * 44)}</g>`;
  }
  return s;
}
/** counts run from largest place to ones, e.g. [3,4,2] */
export function shelves(counts, { base = 10, digits = true, worth = false } = {}) {
  const places = counts.map((_, i) => base ** (counts.length - 1 - i));
  return counts.map((c, i) => `<g transform="translate(${i * SHELF.w} 0)" data-place="${places[i]}">${shelf(places[i], c, base)}
    ${digits ? text(SHELF.w / 2, 238, c, { size: 44, cls: 'num' }) : ''}
    ${worth ? text(SHELF.w / 2, 264, `${c} × ${places[i]}`, { size: 17 }) : ''}</g>`).join('');
}
export const digitsOf = (n, places) => String(n).padStart(places, '0').split('').map(Number);

const starsPic = ({ n, counts, base = 10, worth = false, digits = true, label }) => {
  counts ??= digitsOf(n, String(n).length);
  const w = counts.length * SHELF.w, h = digits ? (worth ? 272 : 246) : 202;
  return svg(w, h, shelves(counts, { base, worth, digits }),
    label ?? counts.map((c, i) => `${c} ${PLACE[base ** (counts.length - 1 - i)]}`).join(', '), `stars-${counts.length}`);
};

/* ---------- nets of equal rows ---------- */

export const NET = { x: 26, y: 20, s: 30 };
/** hole: [first row, first column, rows, columns], counted from 0. filled: stars there are to go round. */
export function netBody(rows, cols, { filled = rows * cols, cut = 0, cutCol = 0, labels = true, hole } = {}) {
  const { x, y, s } = NET, gapY = r => (cut && r >= cut ? 16 : 0), gapX = c => (cutCol && c >= cutCol ? 16 : 0);
  const torn = (r, c) => hole && r >= hole[0] && r < hole[0] + hole[2] && c >= hole[1] && c < hole[1] + hole[3];
  const px = c => x + (c + 0.5) * s + gapX(c), py = r => y + (r + 0.5) * s + gapY(r);
  let cord = '', out = '', k = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (torn(r, c)) continue;
    if (c + 1 < cols && c + 1 !== cutCol && !torn(r, c + 1)) cord += `M${px(c)} ${py(r)}H${px(c + 1)}`;
    if (r + 1 < rows && r + 1 !== cut && !torn(r + 1, c)) cord += `M${px(c)} ${py(r)}V${py(r + 1)}`;
  }
  // stars go round one to each row in turn, which is what sharing fairly means
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    if (torn(r, c)) continue;
    out += k++ < filled ? print(star(px(c), py(r), 9.5, r * 13 + c), 'w-star', { off: 1.2, w: 1.5 }) : `<path class="ghost" d="${round(px(c), py(r), 8)}"/>`;
  }
  const right = x + cols * s + gapX(cols) + 12, tag = (a, b, tx, ty, anchor) => text(tx, ty, `${a} × ${b}`, { size: 20, cls: 'bold', anchor }) /* the display face has no × */;
  if (cut) out += line(x - 12, y + cut * s + 8, right + 4, y + cut * s + 8, { cls: 'dash' }) + (labels ? tag(cut, cols, right, y + cut * s / 2 + 7, 'start') + tag(rows - cut, cols, right, y + (cut + rows) * s / 2 + 23, 'start') : '');
  if (cutCol) out += line(x + cutCol * s + 8, y - 12, x + cutCol * s + 8, y + rows * s + 8, { cls: 'dash' }) + (labels ? tag(rows, cutCol, x + cutCol * s / 2, y + rows * s + 24, 'middle') + tag(rows, cols - cutCol, x + (cutCol + cols) * s / 2 + 16, y + rows * s + 24, 'middle') : '');
  return `<path class="ink" stroke-width="1.3" opacity=".6" d="${cord}"/>${out}`;
}
const netPic = ({ rows, cols, ...o }) => {
  const w = Math.max(150, cols * NET.s + 2 * NET.x + (o.cut ? 74 : 0) + (o.cutCol ? 16 : 0)), h = rows * NET.s + 2 * NET.y + (o.cut ? 16 : 0) + (o.cutCol ? 14 : 0);
  return `<div style="width:min(100%,${Math.round(w * 0.95)}px);margin-inline:auto">${svg(w, h, netBody(rows, cols, o), `A net with ${rows} rows of ${cols}${o.hole ? `, with a hole ${o.hole[2]} rows by ${o.hole[3]}` : ''}`)}</div>`;
};

/* ---------- slabs ---------- */

/** rows: [{n, k, label, each}] n equal pieces, k of them filled */
function barsPic({ rows, mark }) {
  const W = 400, H = 58, body = rows.map(({ n, k, each }, r) => {
    const y = 8 + r * H, w = W / n;
    let s = '';
    for (let i = 0; i < n; i++) {
      const d = poly([[20 + i * w, y], [20 + (i + 1) * w, y], [20 + (i + 1) * w, y + 38], [20 + i * w, y + 38]], { amp: 0.7 });
      s += i < k ? print(d, 'w-slab', { off: 2, w: 1.8 }) : `<path d="${d}" class="ghost"/>`;
      if (each !== undefined) s += text(20 + (i + 0.5) * w, y + 26, each, { size: 18 });
    }
    return s;
  }).join('');
  const g = mark ? `<path class="ghost strong" d="M${20 + W * mark} 0V${rows.length * H}"/>` : '';
  return `<div class="bars">${svg(440, rows.length * H, body + g, rows.map(r => `${r.k} of ${r.n} equal pieces`).join('; '))}
    <div class="bar-names">${rows.map(r => `<span>${r.label ?? frac(r.k, r.n)}</span>`).join('')}</div></div>`;
}

/* ---------- the balance ---------- */

export const BEAM = { x: 220, y: 54, arm: 108, hang: 146, pan: 196 };
export const tiltOf = (l, r) => Math.max(-14, Math.min(14, (r - l) * 2.4));

export function load({ x = 0, y = 0, n = 0 }, crate) {
  const crates = x + y, cols = crates > 4 ? 3 : Math.min(crates, 2), wC = cols * 41;
  const nCols = Math.max(1, Math.floor((BEAM.pan - 12 - wC) / 21)), wN = Math.min(n, nCols) * 21;
  const x0 = -(wC + wN) / 2;
  let s = '<g data-kind="crates">';
  for (let i = 0; i < crates; i++) {
    const cx = x0 + (i % cols) * 41 + 2, cy = -40 - Math.floor(i / cols) * 40, isY = i >= x;
    const d = isY ? round(cx + 19, cy + 19, 19) : poly([[cx, cy], [cx + 37, cy], [cx + 37, cy + 38], [cx, cy + 38]], { amp: 0.9 });
    s += `<g data-item="${isY ? 'y' : 'x'}">${print(d, isY ? 'w-barrel' : 'w-crate', { off: 2, w: 2 })}${text(cx + 18.5, cy + 27, isY ? 'y' : crate ?? 'x', { size: crate !== undefined && String(crate).length > 2 ? 17 : 24, cls: crate === undefined ? 'var' : 'num' })}</g>`;
  }
  s += '</g><g data-kind="stones">';
  for (let i = 0; i < n; i++) {
    const cx = x0 + wC + (i % nCols) * 21 + 10.5, cy = -11 - Math.floor(i / nCols) * 20;
    s += `<g data-item="n">${print(round(cx, cy, 9.4, 9, i * 5 + 1), 'w-stone', { off: 1.5, w: 1.6 })}</g>`;
  }
  return s + '</g>';
}
const pan = (inner, name) => `<g data-pan="${name}"><path class="ink" stroke-width="1.5" d="M0 ${-BEAM.hang}L${-BEAM.pan / 2 + 6} 0M0 ${-BEAM.hang}L${BEAM.pan / 2 - 6} 0"/>
  ${print(poly([[-BEAM.pan / 2, 0], [BEAM.pan / 2, 0], [BEAM.pan / 2 - 16, 13], [-BEAM.pan / 2 + 16, 13]]), 'w-pan', { off: 2 })}<g data-load>${inner}</g></g>`;

export function balanceBody(left, right, crate) {
  return `${print(poly([[216, 54], [224, 54], [226, 270], [214, 270]]), 'w-post')}
    ${print(poly([[160, 270], [280, 270], [296, 284], [144, 284]]), 'w-post')}
    <g data-beam>${print(poly([[106, 50], [334, 50], [334, 58], [106, 58]]), 'w-pan', { off: 2 })}
    <path class="ink" stroke-width="2" d="M220 58V88"/></g>
    ${line(220, 96, 220, 104, { w: 3 })}${print(round(220, 54, 8), 'w-star', { off: 1 })}${pan(load(left, crate), 'left')}${pan(load(right, crate), 'right')}`;
}
/** Where everything sits at a given tilt (degrees, positive = right side down). */
export function pose(deg) {
  const a = deg * Math.PI / 180, dx = Math.cos(a) * BEAM.arm, dy = Math.sin(a) * BEAM.arm;
  return { beam: `rotate(${deg} ${BEAM.x} ${BEAM.y})`, left: `translate(${BEAM.x - dx} ${BEAM.y - dy + BEAM.hang})`, right: `translate(${BEAM.x + dx} ${BEAM.y + dy + BEAM.hang})` };
}
const weigh = (s, v) => (s.x ?? 0) * v.x + (s.y ?? 0) * (v.y ?? 0) + (s.n ?? 0);
const sum = (s, v) => {
  const t = [];
  if (s.x) t.push(s.x > 1 ? `${s.x} × ${v}` : `${v}`);
  if (s.n || !t.length) t.push(s.n ?? 0);
  return t.join(' + ') + (t.length > 1 || s.x > 1 ? ` = ${weigh(s, { x: v })}` : '');
};
/** With `tryX`, the learner's own value is put in every crate. */
function balancePic({ left, right, tryX, x, y }) {
  const v = { x: tryX ?? x ?? 1, y };
  const level = tryX === undefined && x === undefined;
  const p = pose(level ? 0 : tiltOf(weigh(left, v), weigh(right, v)));
  const body = balanceBody(left, right, tryX)
    .replace('<g data-beam>', `<g transform="${p.beam}">`)
    .replace('<g data-pan="left">', `<g transform="${p.left}">`).replace('<g data-pan="right">', `<g transform="${p.right}">`);
  const cap = tryX === undefined ? '' : text(112, 316, sum(left, tryX), { size: 23 }) + text(328, 316, sum(right, tryX), { size: 23 });
  return svg(440, tryX === undefined ? 292 : 326, body + cap,
    tryX === undefined ? 'A level balance' : `With ${tryX} in each crate: left ${weigh(left, v)}, right ${weigh(right, v)}`);
}

/* ---------- plain notation, large ---------- */
const bigPic = ({ html }) => `<div class="big">${html}</div>`;
const pairPic = ({ items }) => `<div class="pair">${items.map(i => `<figure>${picture(i.show)}<figcaption>${i.caption}</figcaption></figure>`).join('')}</div>`;

const kinds = { stars: starsPic, net: netPic, bars: barsPic, balance: balancePic, big: bigPic, pair: pairPic,
  line: plots.linePic, plane: plots.planePic, chart: plots.chartPic, crowd: plots.crowdPic, hundred: plots.hundredPic, tiles: plots.tilesPic, cubes: plots.cubesPic, dice: plots.dicePic, table: plots.tablePic, machine: plots.machinePic };
export const picture = show => (show ? kinds[show.type](show) : '');
