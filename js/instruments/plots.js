// Pictures with coordinates: number lines, planes, charts, tiles, cubes.
// Every one is described by plain data, so lessons can pass them around and
// tests can draw them without a browser.
import { poly, round, star } from '../engine/sketch.js';

export const TINT = { hot: '#f58c6b', cool: '#74d3dc', yellow: '#ffc933', rose: '#f2a3a5', green: '#9ecb8d', grey: '#c3c8c5', paper: '#f2f4ef' };
const f = n => Math.round(n * 10) / 10;
const num = n => String(+n.toFixed(4)).replace('-', '−');
const esc = s => String(s).replace(/<[^>]+>/g, '').replace(/"/g, '&quot;');
const text = (x, y, s, { size = 18, cls = '', anchor = 'middle' } = {}) => `<text x="${f(x)}" y="${f(y)}" font-size="${size}" text-anchor="${anchor}" class="${cls}">${String(s).replace(/<[^>]+>/g, '')}</text>`;
const ink = (d, w = 2, cls = '') => `<path class="ink ${cls}" stroke-width="${w}" d="${d}"/>`;
const fill = (d, c, o = 2) => `<path d="${d}" fill="${TINT[c] ?? c}" transform="translate(${o} ${o})"/>`;
// fixed seeds: a line that is being dragged must not shimmer
const straight = (pts, seed, closed = false, amp = 0.8) => poly(pts, { closed, seed, amp });
const svg = (w, h, body, label) => `<svg viewBox="0 0 ${w} ${Math.ceil(h)}" class="pic plot-pic" role="img" aria-label="${esc(label)}">${body}</svg>`;
const nice = span => { const raw = span / 7, p = 10 ** Math.floor(Math.log10(raw)); return [1, 2, 5, 10].map(k => k * p).find(k => k >= raw - 1e-9); };
const W = 440, PAD = 24;

/** Where things are: maps lesson coordinates to the drawing and back. */
export function frameOf(p) {
  if (p.type === 'line') { const u = (W - 2 * PAD) / (p.hi - p.lo); return { X: x => PAD + (x - p.lo) * u, Y: () => LINE_Y, x: px => (px - PAD) / u + p.lo, y: () => 0, h: 0 }; }
  const [x0, x1] = p.x, [y0, y1] = p.y, ux = (W - 2 * PAD) / (x1 - x0), h = p.h ?? ux * (y1 - y0) + 2 * PAD, uy = (h - 2 * PAD) / (y1 - y0);
  return { X: x => PAD + (x - x0) * ux, Y: y => h - PAD - (y - y0) * uy, x: px => (px - PAD) / ux + x0, y: py => (h - PAD - py) / uy + y0, h, ux, uy };
}

const head = (x1, y1, x2, y2, w) => { const a = Math.atan2(y2 - y1, x2 - x1), q = 11; return ink(`M${f(x2 - Math.cos(a - 0.45) * q)} ${f(y2 - Math.sin(a - 0.45) * q)}L${f(x2)} ${f(y2)}L${f(x2 - Math.cos(a + 0.45) * q)} ${f(y2 - Math.sin(a + 0.45) * q)}`, w); };

/* ---------- number line ---------- */
const LINE_Y = 104;
/** hops: [from, to, label]; marks: [x, label, colour]; shade: [from|null, to|null, fromIncluded, toIncluded] */
export function linePic({ lo, hi, tick = 1, every = tick, hops = [], marks = [], shade, names }) {
  const { X } = frameOf({ type: 'line', lo, hi }), y = LINE_Y;
  let s = '';
  for (const [a, b, ia, ib] of shade ? [shade].flatMap(z => (Array.isArray(z[0]) ? z : [z])) : []) {
    const xa = a === null ? 6 : X(a), xb = b === null ? W - 6 : X(b);
    s += `<path d="M${f(xa)} ${y}H${f(xb)}" stroke="${TINT.hot}" stroke-width="13" stroke-linecap="butt" fill="none"/>`;
    for (const [v, inc] of [[a, ia], [b, ib]]) if (v !== null) s += `<path d="${round(X(v), y, 9)}" fill="${inc ? TINT.hot : TINT.paper}" class="inked"/>`;
  }
  const line = ink(`M6 ${y}H${W - 6}`, 2.4) + head(20, y, 4, y, 2.2) + head(W - 20, y, W - 4, y, 2.2);
  let ticks = '', n = Math.round((hi - lo) / tick);
  for (let i = 0; i <= n; i++) {
    const v = lo + i * tick, major = Math.abs(v / every - Math.round(v / every)) < 1e-6;
    ticks += ink(`M${f(X(v))} ${y - (major ? 8 : 5)}V${y + (major ? 8 : 5)}`, Math.abs(v) < 1e-9 ? 3.4 : 1.6);
    if (major) ticks += text(X(v), y + 31, names?.[num(v)] ?? num(v), { size: 17, cls: Math.abs(v) < 1e-9 ? 'bold' : '' });
  }
  hops.forEach(([a, b, label], i) => {
    const xa = X(a), xb = X(b), lift = Math.min(58, 20 + Math.abs(xb - xa) * 0.28), m = (xa + xb) / 2, top = y - 10;
    s += `<path d="M${f(xa)} ${top}Q${f(m)} ${f(top - lift * 2)} ${f(xb)} ${top}" fill="none" stroke="${b < a ? TINT.hot : TINT.cool}" stroke-width="7" stroke-linecap="round"/>`
      + ink(`M${f(xa)} ${top}Q${f(m)} ${f(top - lift * 2)} ${f(xb)} ${top}`, 1.8) + head(xb - Math.sign(xb - xa) * 5, top - 12, xb, top, 2) + (label ? text(m, top - lift - 7, label, { size: 18, cls: 'bold' }) : '');
  });
  s += line + ticks;
  marks.forEach(([x, label, c = 'yellow'], i) => { s += `<path d="${star(X(x), y, 12, i + 3)}" fill="${TINT[c]}" class="inked"/>${label ? text(Math.max(30, Math.min(W - 30, X(x))), y + 54, label, { size: 17, cls: 'bold' }) : ''}`; });
  return svg(W, marks.some(m => m[1]) ? 166 : 146, s, `Number line from ${num(lo)} to ${num(hi)}${hops.map(h => `, jump from ${num(h[0])} to ${num(h[1])}`).join('')}${marks.map(m => `, mark at ${num(m[0])}`).join('')}`);
}

/* ---------- the plane ---------- */
/** items: seg, arrow, curve, poly, circ, arc, square, pt, txt. Colours are names in TINT. */
export function planePic(p) {
  const { x: [x0, x1], y: [y0, y1], items, axes = true, ticks = axes, grid = axes, label = 'A drawing' } = p, F = frameOf(p), { X, Y, h } = F;
  let s = '';
  const sx = p.step?.[0] ?? nice(x1 - x0), sy = p.step?.[1] ?? (p.h ? nice(y1 - y0) : sx);
  const from = (a, b) => Math.ceil(a / b - 1e-9) * b;
  if (grid) {
    const g = typeof grid === 'number' ? grid : null; let d = '';
    for (let v = from(x0, g ?? sx); v <= x1 + 1e-9; v += g ?? sx) d += `M${f(X(v))} ${f(Y(y0))}V${f(Y(y1))}`;
    for (let v = from(y0, g ?? sy); v <= y1 + 1e-9; v += g ?? sy) d += `M${f(X(x0))} ${f(Y(v))}H${f(X(x1))}`;
    s += `<path d="${d}" class="gridline"/>`;
  }
  const ax = Math.max(x0, Math.min(x1, 0)), ay = Math.max(y0, Math.min(y1, 0));
  let top = '';
  if (axes) {
    s += ink(`M${X(x0) - 6} ${f(Y(ay))}H${X(x1) + 6}M${f(X(ax))} ${f(Y(y0) + 6)}V${f(Y(y1) - 6)}`, 2.2);
    if (ticks) for (let v = from(x0, sx); v <= x1 + 1e-9; v += sx) if (Math.abs(v) > 1e-9 || y0 >= 0) top += text(X(v), Y(ay) + 17, p.xnames?.[num(v)] ?? num(v), { size: 13.5, cls: 'tick' });
    if (ticks) for (let v = from(y0, sy); v <= y1 + 1e-9; v += sy) if (Math.abs(v) > 1e-9) top += text(X(ax) - 6, Y(v) + 5, num(v), { size: 13.5, anchor: 'end', cls: 'tick' });
    if (p.names) top += text(X(x1) + 4, Y(ay) - 9, p.names[0], { size: 16, cls: 'bold', anchor: 'end' }) + text(X(ax) + 9, Y(y1) + 2, p.names[1], { size: 16, cls: 'bold', anchor: 'start' });
  }
  const P = ([a, b]) => [X(a), Y(b)], path = pts => pts.map((q, i) => `${i ? 'L' : 'M'}${f(X(q[0]))} ${f(Y(q[1]))}`).join('');
  items.forEach((it, i) => {
    const w = it.w ?? 2.4, dash = it.dash ? 'dash' : '', c = it.c;
    if (it.thin) { const [a, b, a2, b2] = it.seg; s += `<path d="M${f(X(a))} ${f(Y(b))}L${f(X(a2))} ${f(Y(b2))}" class="gridline"/>`; } else if (it.seg || it.arrow) {
      const [a, b, a2, b2] = it.seg ?? it.arrow, pts = [P([a, b]), P([a2, b2])], d = straight(pts, i + 7);
      s += (c ? `<path d="${d}" fill="none" stroke="${TINT[c]}" stroke-width="8" stroke-linecap="round"/>` : '') + ink(d, w, dash);
      if (it.arrow && Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) > 3) s += head(...pts[0], ...pts[1], w);
      if (it.label) { const dx = pts[1][0] - pts[0][0], dy = pts[1][1] - pts[0][1], L = Math.hypot(dx, dy) || 1, k = (it.side ?? 1) * 17; top += text((pts[0][0] + pts[1][0]) / 2 + dy / L * k, (pts[0][1] + pts[1][1]) / 2 - dx / L * k + 6, it.label, { cls: 'bold' }); }
    } else if (it.curve) {
      const runs = [[]]; for (const q of it.curve) { if (q[1] === null || q[1] > y1 + 1e-6 || q[1] < y0 - 1e-6) { if (runs.at(-1).length) runs.push([]); } else runs.at(-1).push(q); }
      const d = runs.filter(r => r.length > 1).map(path).join('');
      if (d) s += (it.dash ? '' : `<path d="${d}" fill="none" stroke="${TINT[c ?? 'hot']}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`) + ink(d, w, dash);
    } else if (it.poly) {
      const d = it.exact ? `${path(it.poly)}Z` : straight(it.poly.map(P), i + 11, true);
      s += it.ghost ? `<path class="ghost" d="${d}"/>` : (c ? fill(d, c, it.exact ? 0 : 2) : '') + (it.w === 0 ? '' : ink(d, it.w ?? 2));
      if (it.label) { const m = it.poly.reduce((q, r) => [q[0] + r[0] / it.poly.length, q[1] + r[1] / it.poly.length], [0, 0]); top += text(X(m[0]), Y(m[1]) + 6, it.label, { cls: 'bold' }); }
    } else if (it.circ) {
      const [a, b, r] = it.circ, d = `M${f(X(a - r))} ${f(Y(b))}a${f(r * F.ux)} ${f(r * F.uy)} 0 1 0 ${f(2 * r * F.ux)} 0a${f(r * F.ux)} ${f(r * F.uy)} 0 1 0 ${f(-2 * r * F.ux)} 0Z`;
      s += it.ghost ? `<path class="ghost" d="${d}"/>` : (c ? fill(d, c) : '') + ink(d, w, dash);
    } else if (it.arc) { // [x, y, radius, from, to] in degrees, anticlockwise
      const [a, b, r, t0, t1] = it.arc, n = Math.max(2, Math.ceil(Math.abs(t1 - t0) / 6)), pts = Array.from({ length: n + 1 }, (_, k) => { const t = (t0 + (t1 - t0) * k / n) * Math.PI / 180; return [a + r * Math.cos(t), b + r * Math.sin(t)]; });
      s += (c ? `<path d="${path([[a, b], ...pts])}Z" fill="${TINT[c]}"/>` : '') + ink(path(pts), w, dash);
      if (it.label) { const t = (t0 + t1) / 2 * Math.PI / 180, q = r + (it.out ?? 20) / F.ux; top += text(X(a + q * Math.cos(t)), Y(b + q * Math.sin(t)) + 6, it.label, { size: 17, cls: 'bold' }); }
    } else if (it.square) { // right-angle mark: [x, y, direction of one arm, the other 90 degrees on]
      const [a, b, t] = it.square, q = 12 / F.ux, u = [Math.cos(t * Math.PI / 180) * q, Math.sin(t * Math.PI / 180) * q], v = [-u[1], u[0]];
      s += ink(path([[a + u[0], b + u[1]], [a + u[0] + v[0], b + u[1] + v[1]], [a + v[0], b + v[1]]]), 1.7);
    } else if (it.pt) {
      const [a, b] = it.pt, r = it.r ?? 6.5;
      top += it.open ? `<path d="${round(X(a), Y(b), r, r, 5)}" fill="${TINT.paper}" class="inked"/>` : `<path d="${round(X(a), Y(b), r, r, 5)}" fill="${TINT[c ?? 'yellow']}" class="inked"/>`;
      if (it.label) { const [ox, oy] = it.at ?? [10, -10]; top += text(X(a) + ox, Y(b) + oy, it.label, { size: 17, cls: 'bold', anchor: ox < 0 ? 'end' : ox > 0 ? 'start' : 'middle' }); }
    } else if (it.txt) top += text(X(it.txt[0]), Y(it.txt[1]) + 6, it.txt[2], { size: it.size ?? 18, cls: it.cls ?? 'bold', anchor: it.anchor ?? 'middle' });
  });
  return svg(W, h, s + top, label);
}

/* ---------- charts and counters ---------- */
/** bars: [label, value, colour]; `mark` draws a level across */
export function chartPic({ bars, max = Math.max(1, ...bars.map(b => b[1])), mark, unit = '', values = true, h = 210 }) {
  const w = (W - 30) / bars.length, base = h - 30, H = base - 30; let s = '';
  bars.forEach(([label, v, c = 'cool'], i) => {
    const x = 20 + i * w, y = base - v / max * H, g = Math.min(8, w * 0.12), d = straight([[x + g, y], [x + w - g, y], [x + w - g, base], [x + g, base]], i + 3, true, 0.5);
    if (v > 0) s += fill(d, c) + ink(d, 1.7);
    if (values && w > 21) s += text(x + w / 2, mark !== undefined && base - y > 30 ? y + 20 : y - 7, `${num(v)}${unit}`, { size: 15, cls: 'bold' });
    if (w > 21 || i % 2 === 0) s += text(x + w / 2, base + 20, label, { size: w > 34 ? 16 : 13 });
  });
  s += ink(`M12 ${base}H${W - 8}`, 2.4); if (mark !== undefined) s += `<path class="ghost strong" d="M12 ${f(base - mark / max * H)}H${W - 8}"/>`;
  return svg(W, h, s, `Chart: ${bars.map(b => `${b[0]}: ${num(b[1])}${unit}`).join(', ')}`);
}
/** n counters, the first k coloured; `marks` may instead give a colour name for each */
export function crowdPic({ n, k = 0, cols = 10, c = 'hot', marks }) {
  const u = Math.min(40, (W - 20) / cols), rows = Math.ceil(n / cols), ox = (W - Math.min(n, cols) * u) / 2; let s = '';
  for (let i = 0; i < n; i++) { const d = round(ox + (i % cols + 0.5) * u, 8 + (Math.floor(i / cols) + 0.5) * u, u * 0.36, u * 0.36, i + 1), t = marks ? marks[i] : i < k ? c : null; s += `<path d="${d}" fill="${t ? TINT[t] : TINT.paper}" class="inked"/>`; }
  return svg(W, rows * u + 16, s, marks ? `${n} counters` : `${k} of ${n} counters coloured`);
}
/** A square of 100 cells, filled a strip of ten at a time. `n` may pass 100. */
export function hundredPic({ n, c = 'cool' }) {
  const sheets = Math.max(1, Math.ceil(n / 100)), u = sheets > 1 ? 19 : 22, w = sheets * (u * 10 + 24); let s = '';
  for (let q = 0; q < sheets; q++) {
    const x = 12 + q * (u * 10 + 24), m = Math.min(100, n - q * 100), full = Math.floor(m / 10), rest = m % 10;
    if (full) s += `<rect x="${x + 2}" y="12" width="${full * u}" height="${10 * u}" fill="${TINT[c]}"/>`;
    if (rest) s += `<rect x="${x + full * u + 2}" y="12" width="${u}" height="${rest * u}" fill="${TINT.yellow}"/>`;
    let d = ''; for (let i = 1; i < 10; i++) d += `M${x + i * u} 10v${10 * u}`; let e = ''; for (let i = 1; i < 10; i++) e += `M${x} ${10 + i * u}h${10 * u}`;
    s += `<path d="${e}" class="gridline"/>` + ink(d, 1.2) + ink(straight([[x, 10], [x + 10 * u, 10], [x + 10 * u, 10 + 10 * u], [x, 10 + 10 * u]], q + 5, true), 2.4);
  }
  return `<div class="narrow" style="max-width:${sheets > 1 ? 400 : 250}px">${svg(w, 10 * u + 20, s, `${n} hundredths shaded`)}</div>`;
}
/** A rectangle cut into pieces. rows and cols are [label, drawn length]; cells label the pieces. */
export function tilesPic({ rows, cols, cells, tints }) {
  const tw = cols.reduce((t, c) => t + c[1], 0), th = rows.reduce((t, c) => t + c[1], 0), u = Math.min(330 / tw, 230 / th), ox = (W - tw * u) / 2 + 10; let s = '', y = 36;
  rows.forEach(([rl, rh], r) => {
    let x = ox;
    cols.forEach(([cl, cw], c) => {
      const d = straight([[x, y], [x + cw * u, y], [x + cw * u, y + rh * u], [x, y + rh * u]], r * 5 + c + 2, true);
      s += fill(d, tints?.[r]?.[c] ?? ['hot', 'yellow', 'yellow', 'cool'][Math.min(3, (r ? 2 : 0) + (c ? 1 : 0))]) + ink(d, 2) + text(x + cw * u / 2, y + rh * u / 2 + 6, cells?.[r]?.[c] ?? '', { size: 19, cls: 'bold' });
      if (!r) s += text(x + cw * u / 2, 24, cl, { size: 20, cls: 'bold' });
      x += cw * u;
    });
    s += text(ox - 12, y + rh * u / 2 + 6, rl, { size: 20, cls: 'bold', anchor: 'end' }); y += rh * u;
  });
  return svg(W, y + 10, s, `Rectangle ${rows.map(r => r[0]).join(' + ')} by ${cols.map(r => r[0]).join(' + ')}`);
}
/** l × w × h unit cubes, seen from a corner. `up` colours only the first few layers. */
export function cubesPic({ l, w, h, up = h }) {
  const u = Math.min(38, 380 / ((l + w) * 0.87), 230 / (h + (l + w) / 2)), a = 0.866 * u, b = u / 2, ox = 220 - (l - w) * a / 2, oy = 14 + (h + 0) * u;
  const Q = (x, y, z) => [ox + (x - y) * a, oy + (x + y) * b - z * u], face = (pts, c, i) => { const d = straight(pts.map(q => Q(...q)), i, true, 0.3); return fill(d, c, 0) + ink(d, 1.4); };
  let s = '', i = 1;
  for (let x = 0; x < l; x++) for (let y = 0; y < w; y++) s += face([[x, y, h], [x + 1, y, h], [x + 1, y + 1, h], [x, y + 1, h]], up >= h ? 'yellow' : 'paper', i++);
  for (let z = 0; z < h; z++) { for (let x = 0; x < l; x++) s += face([[x, w, z], [x + 1, w, z], [x + 1, w, z + 1], [x, w, z + 1]], z < up ? 'hot' : 'paper', i++); for (let y = 0; y < w; y++) s += face([[l, y, z], [l, y + 1, z], [l, y + 1, z + 1], [l, y, z + 1]], z < up ? 'cool' : 'paper', i++); }
  return svg(W, oy + (l + w) * b + 12, s, `A block ${l} by ${w} by ${h}`);
}
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
export function dicePic({ d }) {
  const w = d.length * 84; return `<div class="narrow" style="max-width:${w}px">${svg(w, 84, d.map((v, i) => { const x = i * 84 + 10, p = straight([[x, 10], [x + 62, 10], [x + 62, 72], [x, 72]], i + 2, true); return fill(p, i % 2 ? 'cool' : 'yellow') + ink(p, 2.2) + PIPS[v].map(([a, b]) => `<circle cx="${x + 31 + a * 17}" cy="${41 + b * 17}" r="5" fill="var(--ink)"/>`).join(''); }).join(''), `Dice showing ${d.join(' and ')}`)}</div>`;
}

/* ---------- words and numbers in rows ---------- */
export const tablePic = ({ head: h, rows, mark = [] }) => `<table class="tab">${h ? `<thead><tr>${h.map(c => `<th>${c}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map((r, i) => `<tr>${r.map((c, j) => `<td${mark.some(([a, b]) => (a === null || a === i) && (b === null || b === undefined || b === j)) ? ' class="lit"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
/** vals has one more entry than steps: what goes in, what each box hands on */
export const machinePic = ({ steps, vals }) => `<div class="machine">${vals.map((v, i) => `${v === '' ? '' : `<b>${v}</b>`}${steps[i] === undefined ? '' : `<span class="go"><i>→</i><span class="box">${steps[i]}</span>${vals[i + 1] === '' && steps[i + 1] !== undefined ? '' : '<i>→</i>'}</span>`}`).join('')}</div>`;
