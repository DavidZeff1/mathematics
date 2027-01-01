// Hand-drawn SVG. Every function returns a string, so drawings can be made
// anywhere (including tests) and dropped in with innerHTML.
// The house style: pigment is printed slightly off-register from its ink line.

export const rng = seed => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
export const pick = (r, list) => list[Math.floor(r() * list.length)];
export const shuffle = (r, list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

const f = n => Math.round(n * 10) / 10;
const seedOf = pts => pts.reduce((s, p) => (s * 31 + p[0] * 7 + p[1] * 13) | 0, 17);

/** Crisp corners, slightly bowed sides. */
export function poly(pts, { closed = true, amp = 1.4, seed = seedOf(pts) } = {}) {
  const r = rng(seed), j = () => (r() - 0.5) * 2 * amp;
  const p = pts.map(([x, y]) => [x + j() * 0.5, y + j() * 0.5]);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  const n = closed ? p.length : p.length - 1;
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const k = Math.min(2.2, 0.5 + len / 90), nx = -dy / len, ny = dx / len;
    const c = t => { const o = j() * k; return `${f(a[0] + dx * t + nx * o)} ${f(a[1] + dy * t + ny * o)}`; };
    d += `C${c(0.33)} ${c(0.67)} ${f(b[0])} ${f(b[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
/** A smooth curve through the points. */
export function smooth(pts, { closed = false } = {}) {
  const n = pts.length, at = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
export function round(cx, cy, rx, ry = rx, seed = (cx * 13 + cy * 7) | 0) {
  const r = rng(seed), n = 9, a0 = r() * 6;
  return smooth(Array.from({ length: n }, (_, i) => {
    const a = a0 + i / n * Math.PI * 2, w = 1 + (r() - 0.5) * 0.07;
    return [cx + Math.cos(a) * rx * w, cy + Math.sin(a) * ry * w];
  }), { closed: true });
}
export function star(cx, cy, R, seed = (cx * 3 + cy * 5) | 0) {
  const r = rng(seed), t = (r() - 0.5) * 0.35;
  return poly(Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + t + i * Math.PI / 5, q = i % 2 ? R * 0.47 : R * (0.95 + r() * 0.1);
    return [cx + Math.cos(a) * q, cy + Math.sin(a) * q];
  }), { amp: R * 0.05, seed });
}
/** Pigment plus ink. `off` is the misregistration. */
export const print = (d, pig, { off = 2.5, w = 2.2, cls = '' } = {}) =>
  `<g class="${cls}">${pig ? `<path class="pig ${pig}" d="${d}" transform="translate(${off} ${off})"/>` : ''}<path class="ink" d="${d}" stroke-width="${w}"/></g>`;
export const stroke = (d, { w = 2.2, cls = '' } = {}) => `<path class="ink ${cls}" d="${d}" stroke-width="${w}"/>`;
export const line = (x1, y1, x2, y2, o) => stroke(poly([[x1, y1], [x2, y2]], { closed: false }), o);

/** The wren who writes the margin notes. Faces right. */
export const wren = () => `<svg class="wren" viewBox="0 0 84 76" aria-hidden="true">
  ${stroke('M34 58L31 71M31 71l-6 1M31 71l6 1M44 58L45 71M45 71l-6 1M45 71l7 1', { w: 2 })}
  ${print('M20 34C12 26 9 15 11 5C18 10 25 18 29 27Z', 'w2', { off: 1.5 })}
  ${print('M18 36C22 22 36 20 45 17C52 9 67 11 69 23C70 33 64 38 62 45C57 59 40 64 29 57C20 52 15 44 18 36Z', 'w1', { off: 2 })}
  <path class="pig w3" d="M40 58C51 57 59 50 61 40C56 41 48 44 44 50C41 54 40 56 40 58Z"/>
  ${stroke('M25 37C32 33 42 35 47 42C41 50 31 50 24 45M30 41C35 40 39 42 42 44', { w: 1.8 })}
  ${stroke('M69 21L80 20L69 26', { w: 2 })}
  <circle cx="60" cy="21" r="2.6" fill="var(--ink)"/>${stroke('M52 16C56 13 62 13 66 15', { w: 1.6 })}
</svg>`;

/** Uneven boxes for buttons and notes, handed to CSS as custom properties. */
export function boxes() {
  const box = (fill, line, seed, off = 1.6, tall = false) => {
    // tall boxes stretch the drawing, so their edges sit closer to the rim
    const d = poly(tall ? [[1, 1], [99, 0.5], [98.8, 99], [1.2, 99.5]] : [[1, 3.5], [99, 2], [98.8, 96], [1.2, 97]], { amp: tall ? 0.15 : 0.35, seed });
    return `url("data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${d}" fill="${fill}" transform="translate(${off * 0.4} ${off})"/><path d="${d}" fill="none" stroke="${line}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`)}")`;
  };
  const ink = '#16233b', s = document.documentElement.style;
  s.setProperty('--box-paper', box('#f2f4ef', ink, 3, 0));
  s.setProperty('--tall-paper', box('#f2f4ef', ink, 3, 0, true));
  s.setProperty('--tall-aqua', box('#9fdcdc', ink, 12, 0, true));
  s.setProperty('--box-yellow', box('#ffc933', ink, 5));
  s.setProperty('--box-plain', box('#f2f4ef', ink, 8, 1.4));
  s.setProperty('--box-aqua', box('#9fdcdc', ink, 12));
  s.setProperty('--box-off', box('#dcdfdb', '#70757a', 15));
}
