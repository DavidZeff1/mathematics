// Short ways to write lessons. Nothing here is about a particular topic.
import { shuffle } from '../engine/sketch.js';
import { frac, eq, X } from '../engine/notation.js';
export { int, pick, shuffle } from '../engine/sketch.js';
export { frac, hot, cool, X, Y, eq, some, word, mat } from '../engine/notation.js';

/* ---------- writing numbers ---------- */
export const round = (n, d = 6) => +(+n).toFixed(d);
export const N = n => String(round(n)).replace('-', '−');
/** + 3 or − 3, for the middle of a line */
export const pm = n => `${n < 0 ? '−' : '+'} ${N(Math.abs(n))}`;
/** a number that is being added to or multiplied, in brackets when negative */
export const br = n => (n < 0 ? `(${N(n)})` : N(n));
export const sup = (b, e) => `${b}<sup>${typeof e === 'number' ? N(e) : e}</sup>`;
export const v = s => `<i class="var">${s}</i>`;
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** k/n in lowest terms */
export const fr = (k, n) => { const g = gcd(k, n) * Math.sign(n); k /= g; n /= g; return n === 1 ? N(k) : `${k < 0 ? '−' : ''}${frac(Math.abs(k), n)}`; };
/** [2, −3, 1] → 2x² − 3x + 1 */
export const poly = (cs, x = X) => {
  const out = []; cs.forEach((c, i) => { if (!c) return; const e = cs.length - 1 - i, a = Math.abs(c), body = `${a === 1 && e ? '' : N(a)}${e ? (e > 1 ? sup(x, e) : x) : ''}`; out.push(out.length ? `${c < 0 ? '−' : '+'} ${body}` : `${c < 0 ? '−' : ''}${body}`); });
  return out.join(' ') || '0';
};
export const at = (cs, x) => cs.reduce((t, c) => t * x + c, 0);
/** (x − 3) */
export const factor = (root, x = X) => (root ? `(${x} ${pm(-root)})` : x);

/* ---------- pictures ---------- */
export const big = html => ({ type: 'big', html: eq(html) });
export const plane = (x, y, items, o) => ({ type: 'plane', x, y, items, ...o });
export const line = (lo, hi, o) => ({ type: 'line', lo, hi, ...o });
export const table = (head, rows, mark) => ({ type: 'table', head, rows, mark });
export const chart = (bars, o) => ({ type: 'chart', bars, ...o });
export const bars = (...rows) => ({ type: 'bars', rows: rows.map(([k, n, label]) => ({ k, n, label })) });
export const pair = (a, ca, b, cb) => ({ type: 'pair', items: [{ show: a, caption: ca }, { show: b, caption: cb }] });
export const curve = (f, lo, hi, o) => ({ curve: Array.from({ length: 121 }, (_, i) => { const x = lo + (hi - lo) * i / 120, y = f(x); return [round(x, 4), Number.isFinite(y) ? round(y, 4) : null]; }), ...o });
export const rad = d => d * Math.PI / 180;

/* ---------- drawing shapes ---------- */
export const turn = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
export const polar = (p, r, d) => [round(p[0] + r * Math.cos(rad(d)), 4), round(p[1] + r * Math.sin(rad(d)), 4)];
export const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
/** the angle at p, between the arms to q and s, drawn on its inner side */
export const angle = (p, q, s, label, r = 0.9, c = 'yellow', o) => { let a = turn(p, q), b = turn(p, s), d = ((b - a) % 360 + 360) % 360; if (d > 180) { a = b; d = 360 - d; } return { arc: [...p, r, a, a + d], label, c, ...o }; };
export const shape = (x, y, items, o) => plane(x, y, items, { axes: false, ...o });
/** a triangle with its corners and sides labelled; side 0 joins corners 0 and 1 */
export const tri = (P, corners = [], sides = [], { c = 'paper', r = 0.9, out } = {}) => {
  const cx = (P[0][0] + P[1][0] + P[2][0]) / 3, cy = (P[0][1] + P[1][1] + P[2][1]) / 3;
  return [{ poly: P, c }, ...corners.map((l, i) => l && angle(P[i], P[(i + 1) % 3], P[(i + 2) % 3], l, r, ['hot', 'cool', 'yellow'][i], out ? { out } : {})),
    ...sides.map((l, i) => { if (!l) return null; const a = P[i], b = P[(i + 1) % 3], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = Math.hypot(m[0] - cx, m[1] - cy); return { txt: [m[0] + (m[0] - cx) / L * 0.5, m[1] + (m[1] - cy) / L * 0.5, l] }; })].filter(Boolean);
};

/* ---------- questions ---------- */
const same = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-9 : a === b);
const stepList = l => l.map(s => (Array.isArray(s) ? { say: s[0], show: s[1] } : { say: s }));
const reply = w => (typeof w === 'string' ? { say: w } : Array.isArray(w) ? { say: w[0], show: w[1] } : w);
/** A typed number. slips: [wrong value, what it shows, picture]. other: v => words for anything else.
 *  proof: works the answer out a different way; the tests insist that it agrees. */
export const num = ({ slips = [], other, show, unit, lead, neg, dec, steps, answer, yes, ...q }) => ({
  type: 'pad', answer: round(answer), ok: a => typeof a === 'number' && Math.abs(a - answer) < 1e-9, ...q, steps: stepList(steps), right: yes,
  opts: { show, unit, lead, neg, dec },
  wrong: a => { const s = slips.find(([x]) => same(round(x), a)); return s ? { say: s[1], show: s[2] } : reply(other(a)); },
});
/** Pick one. yes: the right label. no: [label, why it fails, picture]. */
export const choose = (r, { yes, no, show, steps, right, ...q }) => ({
  type: 'choice', answer: yes, ...q, steps: stepList(steps), right,
  opts: { show, options: shuffle(r, [yes, ...no.map(n => n[0])]).map(l => ({ v: l, label: l })) },
  wrong: a => { const n = no.find(o => o[0] === a); return { say: n[1], show: n[2] }; },
});
/** Answer by adjusting the drawing. set: a right answer's state; miss: a wrong one, for the tests. */
export const adjust = ({ steps, yes, other, ...q }) => ({ type: 'lab', ...q, steps: stepList(steps), right: yes, wrong: a => reply(other(a)) });

/* ---------- lesson steps ---------- */
/** solve: changes and button numbers that finish it, used by the tests */
export const lab = (part, say, opts, goal, done, solve, during) => ({ type: 'explore', part, tool: 'lab', say, opts, goal, done, solve, during });
export const why = (...beats) => ({ type: 'explain', part: 'Why it works', beats: beats.map(([say, show]) => ({ say, show })) });
export const practise = say => ({ type: 'practice', part: 'Practise', say });
export const challenge = (say, ...questions) => ({ type: 'challenge', part: 'Challenge', say, questions });
