// Notation helpers for lesson text. The colours match the things on the stage:
// vermilion = pieces used / sealed crates, teal = size of cut / loose stones.
export const frac = (k, n) =>
  `<span class="frac" role="img" aria-label="${words(k)} over ${words(n)}"><span class="hot">${k}</span><span class="cool">${n}</span></span>`;
export const hot = s => `<b class="hot">${s}</b>`;
export const cool = s => `<b class="cool">${s}</b>`;
export const X = '<i class="var">x</i>';
export const Y = '<i class="var">y</i>';
export const eq = s => `<span class="eq">${s}</span>`;

/** One side of a balance written as algebra: {x:2,y:0,n:3} → 2x + 3 */
export function side({ x = 0, y = 0, n = 0 }) {
  const t = [];
  if (x) t.push(hot((x > 1 ? x : '') + X));
  if (y) t.push(hot((y > 1 ? y : '') + Y));
  if (n || !t.length) t.push(cool(n));
  return t.join(' + ');
}
export const equation = (l, r, sign = '=') => eq(`${side(l)} ${sign} ${side(r)}`);
const ones = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
/** a grid of numbers in square brackets, given by rows */
export const mat = rows => `<span class="mat" role="img" aria-label="the matrix with rows ${rows.map(r => words(r.join(', '))).join(' and ')}" style="--n:${rows[0].length}">${rows.flat().map(v => `<i>${v}</i>`).join('')}</span>`;
export const word = n => ones[n] ?? String(n);
export const some = (n, thing, many = thing + 's') => `${n} ${n === 1 ? thing : many}`;

/** markup as plain words, for labels that are only read aloud */
function words(s) { return String(s).replace(/ over [^"]*">/g, '').replace(/<[^>]+>/g, '').replace(/"/g, ''); }
