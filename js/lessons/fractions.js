import { int, pick, shuffle } from '../engine/sketch.js';
import { frac, hot, cool, eq, word, some } from '../engine/notation.js';

const bars = (...rows) => ({ type: 'bars', rows: rows.map(([k, n, label, each]) => ({ k, n, label, each })) });
const same = ([a, b], [c, d]) => a * d === b * c;
const size = ([a, b], [c, d]) => Math.sign(a * d - c * b);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const names = { 2: 'halves', 3: 'thirds', 4: 'quarters', 5: 'fifths', 6: 'sixths', 7: 'sevenths', 8: 'eighths', 9: 'ninths', 10: 'tenths', 12: 'twelfths' };
const oneOf = { 2: 'half', 3: 'third', 4: 'quarter', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth', 9: 'ninth', 10: 'tenth', 12: 'twelfth' };
const parts = (k, n) => `${word(k)} ${k === 1 ? oneOf[n] : names[n]}`;
const id = ([k, n]) => `${k}/${n}`;
const choice = (r, list, extra = {}) => ({ options: shuffle(r, list).map(f => ({ v: id(f), label: frac(...f) })), ...extra });
const from = v => v.split('/').map(Number);

/* ---------- practice ---------- */

function wrongLay([k, n], [a, b]) {
  const show = bars([k, n, `${frac(k, n)}`], [a, b, `${frac(a, b)}`]), long = size([k, n], [a, b]) > 0;
  if (n === a && k === b) return { say: 'Top and bottom have traded jobs.', show };
  if (n === a + b && k === a) return { say: `That slab was cut into ${n}: the ${a} and the ${b} added together. But the bottom number already counts <i>all</i> the pieces, including the ${a} you use.`, show };
  if (n !== b && k === a) return { say: `You laid ${some(k, 'piece')}, which matches the top number. But the pieces are ${names[n] ?? `1 of ${n}`}, and the channel calls for ${names[b]}. Cut into ${b}.`, show };
  if (n === b) return { say: `The pieces are the right size. There ${k === 1 ? 'is' : 'are'} ${k} of them, and the top number asks for ${a}, so the water ${long ? 'catches on the far bank' : 'falls short'}.`, show };
  return { say: `${frac(k, n)} of the slab is ${long ? 'longer' : 'shorter'} than ${frac(a, b)}, as the two bars show. The bottom number says how many pieces to cut; the top says how many to lay.`, show };
}
const lay = (a, b) => ({
  key: `lay${a}/${b}`, type: 'river', answer: [a, b], ok: v => same(v, [a, b]),
  prompt: `Mist has covered this break. The old plans say it is ${frac(a, b)} of a slab long. Lay that much, and we’ll see if the water runs.`,
  opts: { gap: [a, b], mist: true, name: false },
  wrong: v => wrongLay(v, [a, b]),
  hints: ['The bottom number is about cutting. The top number is about laying.', `Cut the slab into ${b} equal pieces, then lay ${a} of them.`],
  steps: [{ say: `The bottom number, ${cool(b)}, says to cut the slab into ${b} equal pieces. Each is one ${oneOf[b]}.`, show: bars([0, b, frac(1, b)]) }, { say: `The top number, ${hot(a)}, says to lay ${a} of them.`, show: bars([a, b]) }],
  right: `${b} equal pieces, ${a} laid: ${frac(a, b)} of a slab, flush with both banks.`,
});
const name = (r, a, b) => {
  const c = b - a, list = [[a, b], [c, b], [a, c], [b, a]].filter((f, i, all) => all.findIndex(g => id(g) === id(f)) === i && (i === 0 || !same(f, [a, b])));
  return {
    key: `name${a}/${b}`, type: 'choice', answer: id([a, b]), prompt: 'Part of this slab has been coloured to lay in the river. How much of the slab is that?',
    opts: choice(r, list, { show: bars([a, b, '']) }),
    wrong: v => {
      const [p, q] = from(v);
      if (q === c && p === a) return { say: `That compares ${a} coloured with ${c} plain. The bottom number should count <b>every</b> equal piece in the whole slab, coloured or not. There are ${b}.`, show: bars([a, b]) };
      if (p === c && q === b) return { say: `That’s the plain part, the piece left behind. The coloured part has ${some(a, 'piece')}.`, show: bars([a, b, 'coloured'], [c, b, 'left behind']) };
      return { say: `Upside down. The bottom number is how many equal pieces make the whole: ${b}. The top is how many of them are coloured: ${a}.`, show: bars([a, b]) };
    },
    hints: ['First count every piece in the whole slab, coloured or not.', `There are ${b} equal pieces altogether. That’s the bottom number.`],
    steps: [{ say: `The whole slab is cut into ${cool(b)} equal pieces, so each is one ${oneOf[b]}.`, show: bars([0, b, frac(1, b)]) }, { say: `${hot(a)} of them ${a === 1 ? 'is' : 'are'} coloured: ${frac(a, b)}.`, show: bars([a, b]) }],
    right: `${b} equal pieces in all, ${a} of them coloured.`,
  };
};
const bigger = (r, f, g) => {
  const [big, small] = size(f, g) > 0 ? [f, g] : [g, f], sameTop = f[0] === g[0], m = big[1] * small[1] / gcd(big[1], small[1]);
  const why = sameTop ? `Both use ${some(big[0], 'piece')}. Cutting into ${small[1]} makes smaller pieces than cutting into ${big[1]}, so ${frac(...big)} is longer.`
    : big[1] === small[1] ? `The pieces are the same size, so more pieces is longer: ${big[0]} beats ${small[0]}.`
      : `Cut both into ${names[m] ?? m + 'ths'} to compare like with like: ${frac(...big)} is ${frac(big[0] * m / big[1], m)}, and ${frac(...small)} is ${frac(small[0] * m / small[1], m)}.`;
  return {
    key: `big${id(big)}-${id(small)}`, type: 'choice', answer: id(big), prompt: 'Two broken channels, and one is longer. Which needs more stone?',
    opts: choice(r, [big, small]),
    wrong: () => ({ say: `${sameTop ? `${small[1]} is a bigger number than ${big[1]}, but on the bottom it means <i>more cuts</i>, and more cuts make smaller pieces.` : big[1] === small[1] ? 'Look at the top numbers this time.' : 'Bigger numbers in a fraction don’t always mean more stone. Look at the lengths.'} ${why}`, show: bars(small, big) }),
    hints: sameTop ? ['Both use the same number of pieces. So whose pieces are bigger?', 'Imagine sharing one slab between more and more people. What happens to each share?']
      : big[1] === small[1] ? ['Are the pieces the same size in both?', 'They are. So just compare how many pieces there are.']
        : ['It’s hard to compare pieces of different sizes. Could you cut both slabs so the pieces match?', `Try cutting both into ${m} equal pieces.`],
    steps: [{ say: 'Lay one above the other, starting from the same bank.', show: bars(big, small) }, { say: why, show: big[1] === small[1] || sameTop ? bars(big, small) : bars([big[0] * m / big[1], m], [small[0] * m / small[1], m]) }],
    right: why, rightShow: bars(big, small),
  };
};
const recut = (a, b, t) => {
  const n = b * t, k = a * t;
  return {
    key: `recut${a}/${b}x${t}`, type: 'river', answer: [k, n], ok: v => same(v, [a, b]),
    prompt: `This channel is ${frac(a, b)} of a slab, but the quarry has already cut the slab into ${cool(n)}. How many pieces fill it?`,
    opts: { gap: [a, b], mist: true, n, lockCuts: true, name: false },
    wrong: ([p]) => p === a ? { say: `You laid ${a}, the top number of ${frac(a, b)}. But these pieces are smaller than ${names[b]}, so ${a} of them don’t reach.`, show: bars([p, n], [a, b]) }
      : p === a + n - b ? { say: `The bottom went up by ${n - b}, and it looks as if you added ${n - b} to the top too. Adding the same amount changes the length. Each ${oneOf[b]} was split into ${t}, so the count gets <b>multiplied</b> by ${t}.`, show: bars([p, n], [a, b]) }
        : { say: `${frac(p, n)} is ${p < k ? 'shorter' : 'longer'} than ${frac(a, b)}. See how many of the small pieces sit under each ${oneOf[b]}.`, show: bars([a, b], [p, n]) },
    hints: [`First, how many of these small pieces make up one ${oneOf[b]}?`, `Cutting into ${n} instead of ${b} splits every ${oneOf[b]} into ${t}. You need ${some(a, oneOf[b], names[b])}.`],
    steps: [{ say: `The slab could be cut into ${b}, and you’d need ${a}.`, show: bars([a, b]) }, { say: `Cutting it into ${n} splits each ${oneOf[b]} into ${t}. So you need ${a} × ${t} = ${k} pieces.`, show: bars([a, b], [k, n]) }],
    right: `${t} times as many pieces, each ${t === 2 ? 'half' : `a ${oneOf[t]} of`} the size. ${frac(a, b)} and ${frac(k, n)} are the same length.`, rightShow: bars([a, b], [k, n]),
  };
};
const ofAmount = (a, b, each) => {
  const N = b * each, ans = a * each;
  return {
    key: `of${a}/${b}-${N}`, type: 'pad', answer: ans, prompt: `${cool(N)} barrels of water come down the river. ${frac(a, b)} of them go to the mill. How many barrels is that?`,
    opts: { unit: 'barrels' },
    wrong: v => v === each && a > 1 ? { say: `${each} is just one ${oneOf[b]}. The top number asks for ${a} of them.`, show: bars([1, b, 'one share', each], [a, b, undefined, each]) }
      : v === N - ans ? { say: `That’s what’s left over, the part that doesn’t go to the mill.`, show: bars([a, b, 'to the mill', each]) }
        : v === N - b || v === N - a ? { say: `That takes ${v === N - b ? b : a} away. The ${b} on the bottom tells you to <b>share</b> ${N} into ${b} equal groups.`, show: bars([a, b, undefined, each]) }
          : v > N ? { say: `More than came down the river? ${frac(a, b)} is less than one whole, so the answer has to be less than ${N}.`, show: bars([a, b, undefined, each]) }
            : { say: `Share the ${N} barrels into ${b} equal groups first. Each gets ${each}. Then count ${a} of the groups.`, show: bars([a, b, undefined, each]) },
    hints: [`Treat all ${N} barrels as the whole slab. What does the bottom number tell you to do to it?`, `Shared into ${b} equal groups, ${N} barrels make ${each} in each group. How many groups do you need?`],
    steps: [{ say: `The bottom number shares the whole: ${N} barrels in ${b} equal groups is ${each} each.`, show: bars([0, b, 'shares', each]) }, { say: `The top number takes ${some(a, 'group')}: ${a} × ${each} = ${cool(ans)}.`, show: bars([a, b, undefined, each]) }],
    right: `${b} equal shares of ${each}, and the mill takes ${a}.`, rightShow: bars([a, b, undefined, each]),
  };
};
const proper = (r, lo, hi) => { let a, b; do { b = int(r, lo, hi); a = int(r, 1, b - 1); } while (gcd(a, b) !== 1); return [a, b]; };
const nice = r => pick(r, [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]]);

/* ---------- older ideas inside new ones ---------- */

const tenthOf = r => {
  const h = int(r, 1, 7), t = int(r, 1, 9), n = h * 100 + t * 10, a = n / 10;
  return {
    key: `tenth${n}`, from: 'place-value', type: 'pad', answer: a, opts: { unit: 'buckets', show: { type: 'stars', n } },
    prompt: `${cool(n)} buckets of starlit water. The water-keeper is owed ${frac(1, 10)} of them. How many buckets? <i>(The shelves may help.)</i>`,
    wrong: v => v === n - 10 ? { say: `That takes away 10. A tenth means sharing into 10 equal parts and keeping one.`, show: { type: 'stars', n: a } }
      : v === n * 10 % 10000 || v > n ? { say: 'That’s more than there were to begin with. A tenth is a small part of the whole.', show: { type: 'stars', n: a } }
        : { say: `A tenth of a sheet is one string. A tenth of a string is one loose star. So every bundle moves one shelf to the right.`, show: { type: 'pair', items: [{ show: { type: 'stars', n }, caption: `${n}` }, { show: { type: 'stars', n: a }, caption: `${frac(1, 10)} of it: ${a}` }] } },
    hints: ['What is a tenth of one sheet of a hundred?', 'A tenth of a sheet is a string. A tenth of a string is a loose star. Do that to every shelf.'],
    steps: [{ say: `A tenth of each sheet is one string, so ${some(h, 'sheet gives', 'sheets give')} ${some(h, 'string')}.`, show: { type: 'stars', n } }, { say: `A tenth of each string is one star, so ${some(t, 'string gives', 'strings give')} ${some(t, 'loose star')}. That’s ${cool(a)}.`, show: { type: 'stars', n: a } }],
    right: `Every digit moved one place to the right, because each place is worth a tenth of the one before it.`, rightShow: { type: 'stars', n: a },
  };
};

const staysBehind = r => {
  const b = pick(r, [3, 4, 5]), each = int(r, 6, 12), N = b * each, ans = N - each;
  return {
    key: `stays${b}-${N}`, from: 'add-subtract', type: 'pad', answer: ans, opts: { unit: 'barrels' },
    prompt: `${cool(N)} barrels come down the river and ${frac(1, b)} of them turn off to the mill. The rest carry on to the sea. How many is that?`,
    wrong: v => v === each ? { say: `That’s what goes to the mill. The question is about the ones that carry on.`, show: bars([1, b, 'to the mill', each], [b - 1, b, 'to the sea', each]) }
      : v === N - b ? { say: `That takes ${b} barrels away. But ${frac(1, b)} isn’t ${b} barrels: it’s one of ${b} equal shares, and each share is ${each}.`, show: bars([1, b, 'to the mill', each]) }
        : v === N + each ? { say: `That adds the mill’s share on. Those barrels leave the river.`, show: bars([b - 1, b, 'to the sea', each]) }
          : { say: `Put them back to check: ${v} and the mill’s ${each} make ${v + each}, but ${N} came down.`, show: bars([1, b, 'to the mill', each], [b - 1, b, 'to the sea', each]) },
    hints: [`There are two steps. How many barrels go to the mill?`, `Shared into ${b} equal groups, ${N} barrels make ${each} in each. The mill takes one group away.`],
    steps: [{ say: `${frac(1, b)} of ${N}: share it into ${b} equal groups of ${each}. One group goes to the mill.`, show: bars([1, b, 'to the mill', each]) }, { say: `The rest: ${N} − ${each} = ${cool(ans)}.`, show: bars([b - 1, b, 'to the sea', each]) }],
    right: `${N} − ${each} = ${ans}. That’s also ${frac(b - 1, b)} of ${N}.`, rightShow: bars([b - 1, b, 'to the sea', each]),
  };
};

const challenge = [{
  key: 'join', type: 'river', answer: [5, 6], ok: v => same(v, [5, 6]),
  prompt: `The worst break in the delta. Two old stones once filled it: one was ${frac(1, 2)} of a slab, the other ${frac(1, 3)}. You have one new slab, and every cut must be the same size. Find pieces that fill the break exactly.`,
  opts: { gap: [5, 6], old: [[1, 2], [1, 3]] },
  wrong: ([k, n]) => n === 5 && k === 2 ? { say: `${frac(2, 5)} comes from adding tops and adding bottoms. But ${frac(2, 5)} is shorter than the ${frac(1, 2)} stone by itself, so it can’t fill the whole break.`, show: bars([2, 5], [1, 2]) }
    : n % 6 === 0 ? { say: `This cut works: the pieces line up with both old stones. You just need a different number of them.`, show: bars([k, n], [5, 6]) }
      : { say: `Pieces this size ${n % 2 === 0 ? `fit the ${frac(1, 2)} stone exactly, but not the ${frac(1, 3)} one` : n % 3 === 0 ? `fit the ${frac(1, 3)} stone exactly, but not the ${frac(1, 2)} one` : 'don’t line up with either old stone'}. You need a piece that measures both.`, show: bars([k, n], [1, 2], [1, 3]) },
  hints: [`A half and a third are different-sized pieces, so you can’t just count them together. Look for one smaller piece that fits evenly into both.`, `Halves can be split into 2, 4, 6, 8… Thirds can be split into 3, 6, 9… Which number of cuts is in both lists?`],
  steps: [{ say: `Cut into 6. The ${frac(1, 2)} stone is exactly three of those pieces.`, show: bars([1, 2], [3, 6]) }, { say: `The ${frac(1, 3)} stone is exactly two of them.`, show: bars([1, 3], [2, 6]) }, { say: `Now they’re all the same size, so you can count them: 3 + 2 = 5 pieces, ${frac(5, 6)} of a slab.`, show: bars([5, 6]) }],
  right: `You just added fractions: ${eq(`${frac(1, 2)} + ${frac(1, 3)} = ${frac(3, 6)} + ${frac(2, 6)} = ${frac(5, 6)}`)} The trick was to find a piece that measures both. After that, it’s only counting.`, rightShow: bars([3, 6, frac(1, 2)], [2, 6, frac(1, 3)], [5, 6]),
}];

export default {
  id: 'fractions', title: 'Fractions', paint: '#86c4ae', token: 'wave',
  hook: 'The river stops dead at a break in its bed. All you have is a slab, and it’s too long.',
  restored: 'Water finds its way off the edge of the Delta again.',
  steps: [
    { type: 'explore', part: 'A puzzle', say: `<p>The riverbed is broken. You have one slab of stone, and it’s too long for the gap.</p><p><b>Cut it into equal pieces and lay some in the gap.</b> The water will tell you when it’s right.</p>`,
      tool: 'river', opts: { gap: [3, 4], name: false }, goal: s => s.fit === 0,
      during: [[s => s.n === 1 && s.k === 1, 'Whole, it sticks up on the far bank and the water leaks under it. Slide to cut it.'], [s => s.k && s.fit > 0, 'Too long: it’s riding up on the bank.'], [s => s.k === s.n - 1 && s.n > 1 && s.fit < 0, 'Just short. Smaller gap left over if you change the cuts?'], [s => s.k && s.fit < 0, 'The water gets as far as your last piece, then falls. Lay more, or cut differently.']],
      done: s => `It runs. You cut the slab into <b>${s.n}</b> equal pieces and used <b>${s.k}</b> of them.` },
    { type: 'explore', part: 'Discover', say: `<p>The same gap again. This time the quarry will only sell you a slab cut into <b>8</b>.</p><p><b>How many pieces fill it now?</b></p>`,
      tool: 'river', opts: { gap: [3, 4], n: 8, lockCuts: true, name: false }, goal: s => s.fit === 0,
      during: [[s => s.k === 3, 'Three pieces were enough when you cut into 4. These pieces are smaller.'], [s => s.k && s.fit > 0, 'One too many.']],
      done: 'Six small pieces reach exactly as far as three bigger ones. The gap didn’t change. Only the cutting did.' },
    { type: 'explore', part: 'Discover', say: `<p>This gap is narrow, and <b>one piece</b> should fill it.</p><p>Lay a single piece, then slide the cuts and watch it change size.</p>`,
      tool: 'river', opts: { gap: [1, 6], n: 2, name: false }, goal: s => s.fit === 0 && s.k === 1,
      during: [[s => s.k > 1 && s.fit === 0, 'That fits, but with more than one piece. Can you do it with just one?'], [s => s.k === 1 && s.fit > 0, 'Still too long. Should you cut into more pieces, or fewer?'], [s => s.k === 1 && s.fit < 0, 'Now it’s too short. You’ve cut it too fine.'], [s => s.k > 1, 'Take some back: use just one piece.']],
      done: 'Six cuts for the smallest gap yet. The <b>more</b> pieces you cut, the <b>smaller</b> each one gets, because they all share the same slab.' },
    { type: 'explain', part: 'Why it works', beats: [
      { say: `You’ve been using <b>fractions</b>. A fraction is written with two numbers, and each has its own job.`, show: { type: 'big', html: frac(3, 4) } },
      { say: `The ${cool('bottom')} number says how many <b>equal</b> pieces the whole is cut into. It tells you the <i>size</i> of a piece. Here the slab is in 4, so each piece is a quarter.`, show: bars([0, 4, frac(1, 4)]) },
      { say: `The ${hot('top')} number says how many of those pieces you have. Three quarters: three pieces, each a quarter of the slab.`, show: bars([3, 4]) },
      { say: `That’s why ${frac(1, 8)} is smaller than ${frac(1, 3)}, even though 8 is bigger than 3. A bigger bottom number means more cuts, and more cuts mean smaller pieces.`, show: bars([1, 3], [1, 8]) },
      { say: `And it’s why ${frac(3, 4)} and ${frac(6, 8)} filled the same gap. Every quarter was split in two. That makes <b>twice as many</b> pieces, each <b>half as big</b>, so the length stays the same. These are called <b>equivalent fractions</b>.`, show: bars([3, 4], [6, 8]) },
      { say: `In symbols, multiply the top and bottom by the same number:<br>${eq(`${frac(3, 4)} = ${frac('3 × 2', '4 × 2')} = ${frac(6, 8)}`)}<br>The top counts more pieces; the bottom says they’re that much smaller.`, show: bars([3, 4], [6, 8]) }] },
    { type: 'practice', part: 'Practise', say: 'The Delta has more breaks than this one. Mend them one at a time.' },
    { type: 'challenge', part: 'Challenge', say: 'The deepest channel.', questions: challenge },
  ],
  levels: [
    [r => lay(...proper(r, 3, 6)), r => { let a, b; do [a, b] = proper(r, 3, 6); while (a * 2 === b); return name(r, a, b); }],
    [r => { const k = int(r, 1, 2), a = int(r, k + 1, 5); return bigger(r, [k, a], [k, a + int(r, 1, 4)]); }, r => { const b = pick(r, [5, 7, 8, 9]), a = int(r, 1, b - 2); return bigger(r, [a, b], [int(r, a + 1, b - 1), b]); }, r => lay(...proper(r, 5, 9))],
    [r => { const [a, b] = nice(r); return recut(a, b, int(r, 2, Math.min(4, Math.floor(12 / b)))); }, r => recut(...pick(r, [[2, 3, 2], [3, 4, 2], [2, 5, 2], [3, 4, 3], [2, 3, 4], [5, 6, 2], [3, 5, 2]]))],
    [r => ofAmount(...pick(r, [[2, 3], [3, 4], [2, 5], [3, 5]]), int(r, 3, 8)), r => bigger(r, ...pick(r, [[[2, 3], [3, 4]], [[1, 2], [3, 8]], [[3, 4], [5, 8]], [[1, 2], [5, 9]], [[2, 3], [7, 12]], [[2, 5], [1, 2]]]))],
  ],
  weave: [tenthOf, staysBehind],
};
