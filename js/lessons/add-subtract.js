import { int, pick } from '../engine/sketch.js';
import { hot, cool, eq, some } from '../engine/notation.js';

const sky = (n, opts) => ({ type: 'stars', n, ...opts });
const shelf = counts => ({ type: 'stars', counts });
const pair = (a, ca, b, cb) => ({ type: 'pair', items: [{ show: a, caption: ca }, { show: b, caption: cb }] });
const digits = (n, places) => String(n).padStart(places, '0').split('').map(Number);
const NAMES = [['sheet', 'sheets'], ['string', 'strings'], ['loose star', 'loose stars']];
const list = counts => {
  const names = NAMES.slice(-counts.length), t = counts.map((c, i) => c && some(c, ...names[i])).filter(Boolean);
  return t.length > 1 ? `${t.slice(0, -1).join(', ')} and ${t.at(-1)}` : t[0] ?? 'nothing';
};
const sum = (a, b) => eq(`${hot(a)} + ${cool(b)}`);
const less = (a, b) => eq(`${hot(a)} − ${cool(b)}`);

/** Column totals before any trading, e.g. 37 + 25 → [5, 12] */
const heap = (a, b) => { const p = String(Math.max(a, b)).length, B = digits(b, p); return digits(a, p).map((d, i) => d + B[i]); };
/** a's shelves with just enough bundles untied that b can be lifted off, e.g. 42 − 18 → [3, 12] */
function untie(a, b) {
  const p = String(a).length, c = digits(a, p), B = digits(b, p);
  for (let i = p - 1; i > 0; i--) if (c[i] < B[i]) {
    let j = i - 1; while (c[j] === 0) j--;
    c[j]--; for (let k = j + 1; k < i; k++) c[k] += 9; c[i] += 10;
  }
  return c;
}
const compare = (v, n) => (v > 0 && v <= 999 ? pair(sky(v), `${v}, your number`, sky(n), `${n}`) : sky(n));

function wrongSum(v, a, b) {
  const n = a + b, h = heap(a, b), over = h.slice(1).some(c => c > 9), lost = n - v;
  if (over && v === +h.join('')) return { say: `That writes ${list(h)} side by side. But a shelf shows one digit, so ten or more can’t stay on it: ten of them trade for one of the next bundle.`, show: shelf(h) };
  if (over && [10, 100, 110].includes(lost)) return { say: `You’re ${lost} short. Ten of a bundle were traded, but the new ${lost === 100 ? 'sheet' : lost === 10 ? 'string' : 'string and sheet'} never got counted. That’s what the small carried 1 is for.`, show: compare(v, n) };
  if (v === Math.abs(a - b)) return { say: `That’s what’s left if you take one away from the other. These two are being put together, so there must be more than ${Math.max(a, b)}.`, show: pair(sky(a), `${a}`, sky(b), `and ${b}`) };
  if (v === a || v === b) return { say: `That’s only one of the two patches. Count them both.`, show: pair(sky(a), `${a}`, sky(b), `and ${b}`) };
  return { say: `${v} is ${Math.abs(lost)} ${lost > 0 ? 'too few' : 'too many'}. Put matching shelves together, one shelf at a time${over ? ', and watch for one that reaches ten' : ''}.`, show: pair(sky(a), `${a}`, sky(b), `and ${b}`) };
}
function wrongLess(v, a, b) {
  const n = a - b, p = String(a).length, A = digits(a, p), B = digits(b, p), u = untie(a, b), untied = A.some((d, i) => d !== u[i]);
  const flipped = +A.map((d, i) => Math.abs(d - B[i])).join(''), i = A.findIndex((d, k) => d < B[k] && k > 0);
  if (untied && v === flipped) return { say: `On the ${i === p - 1 ? 'loose' : 'strings'} shelf there are only ${A[i]}, and ${B[i]} must come off. It looks as if you took ${A[i]} from ${B[i]} instead, because that way round was possible. Untie a bundle to get enough.`, show: pair(shelf(A), 'before', shelf(u), 'after untying') };
  if (untied && [10, 100, 110].includes(v - n)) return { say: `You’re ${v - n} over. When a bundle is untied, its own shelf goes down by one. That one was counted twice.`, show: pair(shelf(A), 'before', shelf(u), 'after untying') };
  if (v === a + b) return { say: `That puts them together. Here ${b} has to come off ${a}, so the answer must be less than ${a}.`, show: sky(a) };
  if (v === a || v === b) return { say: `${v} is one of the numbers you began with. You’re after the difference between ${a} and ${b}.`, show: pair(sky(a), `${a}`, sky(b), `${b}`) };
  return { say: `Check it by putting them back: ${v} + ${b} = ${v + b}, but you started with ${a}.`, show: pair(sky(a), `${a}, at the start`, sky(b), `${b}, to take off`) };
}

/* ---------- practice ---------- */

const adding = (a, b) => {
  const n = a + b, h = heap(a, b), over = h.map((c, i) => c > 9 && i > 0), trades = over.some(Boolean);
  const bundle = h.map((c, i) => over[i] && `ten of the ${c} ${NAMES.slice(-h.length)[i][1]} become one ${NAMES.slice(-h.length)[i - 1][0]}`).filter(Boolean).reverse();
  return {
    answer: n, wrong: v => wrongSum(v, a, b),
    hints: ['Put like with like: loose stars with loose stars, strings with strings.', trades ? `Before any trading you have ${list(h)}. Which shelf is too full?` : `The loose stars come to ${h.at(-1)}. Now do the next shelf along.`],
    steps: [{ say: `Put matching shelves together. That’s ${list(h)}.`, show: shelf(h) },
      { say: trades ? `Starting from the right, ${bundle.join(', and then ')}. That leaves ${cool(n)}.` : `No shelf has reached ten, so nothing trades. That’s ${cool(n)}.`, show: sky(n) }],
    right: `${eq(`${a} + ${b} = ${n}`)}${trades ? ` A full shelf traded up, and not one star was lost.` : ' Each shelf added up by itself.'}`, rightShow: sky(n),
  };
};
const taking = (a, b) => {
  const n = a - b, u = untie(a, b), A = digits(a, u.length), untied = A.some((d, i) => d !== u[i]);
  return {
    answer: n, wrong: v => wrongLess(v, a, b),
    hints: [untied ? 'Start with the loose stars. Are there enough to take away what you need?' : 'Take like from like: loose stars from loose stars, strings from strings.',
      untied ? `There aren’t enough on every shelf, so untie. ${a} can also be ${list(u)}. It’s the same number of stars.` : `${b} is ${list(digits(b, String(b).length))}. Lift those off ${a}.`],
    steps: [{ say: `${a} is ${list(A)}. You need to take away ${list(digits(b, String(b).length))}.`, show: sky(a) },
      ...(untied ? [{ say: `There aren’t enough on every shelf, so untie. Now it’s ${list(u)}, which is still ${a}.`, show: shelf(u) }] : []),
      { say: `Now lift ${b} off. What’s left is ${cool(n)}.`, show: sky(n) }],
    right: `${eq(`${a} − ${b} = ${n}`)} Put them back to check: ${n} + ${b} = ${a}.`, rightShow: sky(n),
  };
};
const plusPaper = (a, b, r) => ({ ...adding(a, b), key: `add${a}+${b}`, type: 'pad',
  prompt: pick(r, [`${hot(a)} stars hang over the north shore and ${cool(b)} over the south. How many altogether?`, `There are ${hot(a)} stars up, and ${cool(b)} more are hung beside them. How many now?`]),
  opts: { show: { type: 'big', html: sum(a, b) }, unit: 'stars' } });
const plusSky = (a, b) => ({ ...plusPaper(a, b, () => 0), opts: { show: pair(sky(a), `${a}`, sky(b), `and ${b}`), unit: 'stars' } });
const plusBoard = (a, b) => ({ ...adding(a, b), key: `add${a}+${b}`, type: 'board', prompt: `${hot(a)} stars are already on the shelves. Hang ${cool(b)} more.`, opts: { places: String(a + b).length, start: a, digits: false } });
const minusPaper = (a, b, r) => ({ ...taking(a, b), key: `sub${a}-${b}`, type: 'pad',
  prompt: pick(r, [`${hot(a)} stars were up, and ${cool(b)} have fallen. How many are still there?`, `There were ${hot(a)} stars before the storm and ${cool(b)} after it. How many fell?`, `A constellation needs ${hot(a)} stars and has ${cool(b)}. How many more does it need?`]),
  opts: { show: { type: 'big', html: less(a, b) }, unit: 'stars' } });
const minusBoard = (a, b) => ({ ...taking(a, b), key: `sub${a}-${b}`, type: 'board', prompt: `${hot(a)} stars are on the shelves. Take ${cool(b)} of them down.`, opts: { places: String(a).length, start: a, digits: false } });

const easyAdd = r => { const t = int(r, 1, 7), o = int(r, 1, 7); return [t * 10 + o, int(r, 1, 8 - t) * 10 + int(r, 1, 9 - o)]; };
const easyTake = r => { const t = int(r, 3, 9), o = int(r, 2, 9); return [t * 10 + o, int(r, 1, t - 1) * 10 + int(r, 1, o - 1)]; };
const tradeAdd = r => { const t = int(r, 1, 6), o = int(r, 3, 9); return [t * 10 + o, int(r, 1, 8 - t) * 10 + int(r, 10 - o, 9)]; };
const untieTake = r => { const t = int(r, 3, 9), o = int(r, 0, 7); return [t * 10 + o, int(r, 1, t - 2) * 10 + int(r, o + 1, 9)]; };
const bigAdd = r => { const h = int(r, 1, 5), t = int(r, 4, 9), o = int(r, 3, 9); return [h * 100 + t * 10 + o, int(r, 1, 8 - h) * 100 + int(r, 10 - t, 9) * 10 + int(r, 10 - o, 9)]; };
const overZero = r => { const h = int(r, 2, 7), o = int(r, 0, 5); return [h * 100 + o, int(r, 0, h - 2) * 100 + int(r, 1, 8) * 10 + int(r, o + 1, 9)]; };

/* ---------- an older idea inside a new one ---------- */

const bundles = r => {
  const up = r() < 0.5, k = int(r, 2, 4), t = up ? int(r, 1, 9 - k) : int(r, k + 1, 9), o = int(r, 1, 9), h = int(r, 1, 8), a = h * 100 + t * 10 + o, n = up ? a + k * 10 : a - k * 10, loose = up ? a + k : a - k;
  return {
    key: `strings${a}${up}${k}`, from: 'place-value', type: 'pad', answer: n, opts: { show: sky(a), unit: 'stars' },
    prompt: `${cool(a)} stars, and ${some(k, 'whole string')} of ten ${up ? 'are added' : 'are taken down'}. How many stars now?`,
    wrong: v => v === loose ? { say: `That’s ${k} single stars. Each string holds ten, so it’s the tens digit that changes.`, show: pair(sky(loose), `${k} stars ${up ? 'more' : 'fewer'}`, sky(n), `${k} strings ${up ? 'more' : 'fewer'}`) }
      : v === (up ? a + k * 100 : a - k * 100) ? { say: `That ${up ? 'adds' : 'takes'} whole sheets. Strings are on the middle shelf.`, show: sky(a, { worth: true }) }
        : { say: `Only the strings shelf is touched. The sheets and the loose stars stay exactly as they were.`, show: sky(a) },
    hints: ['Which shelf do strings sit on?', `The strings shelf shows ${t}. Change only that digit.`],
    steps: [{ say: `${a} has ${some(t, 'string')} on the middle shelf.`, show: sky(a) }, { say: `${up ? 'Add' : 'Take away'} ${k} and there are ${up ? t + k : t - k}. Nothing else moves: ${cool(n)}.`, show: sky(n) }],
    right: `Only the tens digit moved, because a string only ever touches the strings shelf.`,
  };
};

const challenge = [
  {
    key: 'gap', type: 'pad', answer: 4, opts: { show: { type: 'big', html: `${eq(hot(302))} and ${eq(cool(298))}` }, unit: 'stars' },
    prompt: 'Two towers of stars stand side by side. One has 302 and the other has 298. How many more are in the taller one? <b>Look before you untie anything.</b>',
    wrong: v => v === 196 || v === 104 || v === 14 || v === 6 ? { say: `Something slipped while untying. But look at where the numbers sit: 298 is almost 300, and 302 is just past it. Could the gap between them really be ${v}?`, show: pair(sky(298), '298', sky(302), '302') }
      : v === 600 ? { say: 'That puts the towers together. The question is how far apart they are.', show: pair(sky(298), '298', sky(302), '302') }
        : { say: `Add ${v} to 298 and you’d reach ${298 + v}. You want to land on 302.`, show: pair(sky(298), '298', sky(302), '302') },
    hints: ['You don’t have to take 298 away. Subtraction also tells you how far apart two numbers are.', 'Climb from 298. How many to reach 300? And then on to 302?'],
    steps: [{ say: 'From 298, two more stars fill the shelves and make 300.', show: sky(300) }, { say: `Two more reach 302. The gap is 2 + 2 = ${cool(4)}.`, show: sky(302) }],
    right: 'Taking away and finding the gap give the same answer, so use whichever is shorter. Climbing 4 steps beats untying a whole sheet.',
  },
  {
    key: 'rewind', type: 'pad', answer: 72, opts: { lead: 'At the start:', unit: 'stars', show: { type: 'big', html: eq(`? − ${hot(26)} + ${cool(15)} = 61`) } },
    prompt: 'The night log is smudged. Some stars were up. Then 26 fell, and later 15 new ones were hung. At dawn there were 61. How many were up at the start?',
    wrong: v => v === 50 ? { say: 'That plays the night forwards again, starting from 61. You need to go <b>back</b>: take down the ones that were hung, and put back the ones that fell.' }
      : v === 46 ? { say: 'You took down the 15 new ones. That’s how many there were after the fall. Now put the 26 back.', show: sky(46) }
        : v === 87 ? { say: 'You put back the 26 that fell. But 15 of the stars at dawn weren’t there at the start, so they have to come down.', show: sky(87) }
          : v === 20 ? { say: 'Taking down the 15 is right. But the 26 fell during the night, so going backwards they go back <b>up</b>.', show: sky(46) }
            : { say: `Play the night from ${v}: ${v >= 26 ? `${v} − 26 is ${v - 26}, and adding 15 gives ${v - 26 + 15}` : `26 can’t fall if only ${v} are up`}. The log says 61.` },
    hints: ['Run the night backwards, starting from dawn. What happened last?', 'Going backwards, hanging 15 becomes taking 15 down. What does “26 fell” become?'],
    steps: [{ say: 'Start at dawn with 61. The last thing that happened was 15 being hung, so take them down: 61 − 15 = 46.', show: sky(46) }, { say: `Before that, 26 fell, so put them back: 46 + 26 = ${cool(72)}.`, show: sky(72) }, { say: 'Check by playing it forwards: 72 − 26 = 46, and 46 + 15 = 61.' }],
    right: 'Adding and subtracting undo each other, so you can run any story backwards. You’ll meet this trick again on Counterweight.', rightShow: sky(72),
  },
];

export default {
  id: 'add-subtract', title: 'Adding and subtracting', paint: '#8fb9d6', token: 'star',
  hook: 'Two patches of sky have drifted together. Do you have to count them all again?',
  restored: 'The counting frame on Tally Rock is working. Add or take away, and every star is accounted for.',
  steps: [
    { type: 'explore', part: 'A puzzle', say: '<p>Two patches of sky have drifted together: 23 stars and 14 stars.</p><p><b>Tip each shelf down onto the big ones.</b> Any order you like.</p>',
      tool: 'board', opts: { places: 2, pour: [23, 14] }, goal: s => s.poured,
      during: [[s => s.value > 0, 'Like goes with like. Now the other shelf.']],
      done: 'Thirty-seven, and you never counted to thirty-seven. You joined strings with strings and loose stars with loose stars.' },
    { type: 'explore', part: 'Discover', say: '<p>Now 28 and 15. The loose shelves have 8 and 5.</p><p><b>Before you tip them, guess:</b> will they fit on one shelf?</p>',
      tool: 'board', opts: { places: 2, pour: [28, 15] }, goal: s => s.poured,
      during: [[s => s.value === 13, 'Thirteen loose stars wouldn’t fit, so ten of them traded for a string and 3 stayed behind. Now the strings.'], [s => s.value > 0, 'Three strings so far. Now the loose stars.']],
      done: '2 strings and 1 string, <b>and the new one that just arrived</b>, make 4. With the 3 loose stars, that’s 43.' },
    { type: 'explain', part: 'Why it works', beats: [
      { say: `Putting amounts together is called <b>adding</b>, and we write it with a ${eq('+')}<br>${eq(`${hot(28)} + ${cool(15)} = 43`)}`, show: pair(sky(28), '28', sky(15), 'and 15') },
      { say: 'You can add shelf by shelf because moving stars around doesn’t create or destroy any. 8 loose and 5 loose make 13 loose. 2 strings and 1 string make 3 strings.', show: shelf([3, 13]) },
      { say: 'But a shelf can only show one digit. So ten of the 13 trade for a string, which joins the other strings. On paper that’s the little 1 you “carry”. It’s a real string of ten.', show: sky(43) },
      { say: `That’s also why it helps to start from the right: by the time you reach the strings, you know whether an extra one is coming.<br>And the order of the two numbers never matters: ${eq('28 + 15 = 15 + 28')}`, show: sky(43) }] },
    { type: 'explore', part: 'Discover', say: '<p>The other way now. 46 stars are up.</p><p><b>Take 12 of them down.</b> You needn’t do it one star at a time.</p>',
      tool: 'board', opts: { places: 2, start: 46 }, goal: s => s.value === 34,
      during: [[s => s.value < 34, 'That’s more than 12. Hang some back up.'], [s => s.value === 36, 'One string gone: that’s 10. Two more to go.'], [s => s.value === 44, 'Two loose stars gone. Ten more to go, and there’s a quick way to take ten.'], [s => s.value > 46, 'That’s going up. Use the − buttons.']],
      done: '12 is one string and two loose stars, so that’s all you had to lift. 34 are left.' },
    { type: 'explore', part: 'Discover', say: '<p>42 stars are up, and <b>18 have to come down</b>: one string and eight loose stars.</p><p>But there are only two loose stars.</p>',
      tool: 'board', opts: { places: 2, start: 42 }, goal: s => s.value === 24 && s.broke > 0,
      during: [[s => s.value < 24, 'That’s more than 18. Hang some back up.'], [s => s.value === 24, 'That leaves 24. Can you get there by untying a string? Hang one star up, then take down two.'], [s => s.value === 32, 'The string is down. Now eight loose stars, with only two on the shelf. Try it.'], [s => s.broke > 0, 'A string came undone to give you ten loose stars. Keep going until 18 are down.'], [s => s.value % 10 === 0, 'No loose stars left, and more still to take. Press − again.']],
      done: 'When the loose stars ran out, a string untied itself. 42 is 4 strings and 2 loose, but it’s also <b>3 strings and 12 loose</b>. Same stars, and now there are enough to take 8.' },
    { type: 'explain', part: 'Why it works', beats: [
      { say: `Taking away is called <b>subtracting</b>, written with a ${eq('−')}<br>${eq(`${hot(42)} − ${cool(18)} = 24`)}`, show: pair(sky(42), '42', sky(24), '24 left') },
      { say: 'You can’t lift 8 loose stars off a shelf with 2. It’s tempting to flip it and do 8 take away 2, but that takes from the wrong pile. Untie a string instead.', show: shelf([4, 2]) },
      { say: 'Now it’s 3 strings and 12 loose. 12 take away 8 is 4. 3 strings take away 1 is 2. That’s 24.<br>People call this “borrowing”, but nothing is owed. It’s just the trade you already know, run backwards.', show: shelf([3, 12]) },
      { say: `So adding and subtracting <b>undo each other</b>, and you can always check your answer by putting the stars back:<br>${eq('24 + 18 = 42')}`, show: sky(42) }] },
    { type: 'practice', part: 'Practise', say: 'Patches of sky keep drifting together and falling apart. Keep track of them.' },
    { type: 'challenge', part: 'Challenge', say: 'Two entries in the observatory’s night log.', questions: challenge },
  ],
  levels: [
    [r => plusSky(...easyAdd(r)), r => minusBoard(...easyTake(r)), r => plusBoard(...easyAdd(r))],
    [r => plusPaper(...tradeAdd(r), r), r => plusBoard(...tradeAdd(r)), r => minusPaper(...easyTake(r), r)],
    [r => minusPaper(...untieTake(r), r), r => minusBoard(...untieTake(r)), r => minusPaper(...untieTake(r), r)],
    [r => plusPaper(...bigAdd(r), r), r => minusPaper(...overZero(r), r)],
  ],
  weave: [bundles],
};
