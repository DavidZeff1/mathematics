import { int, pick } from '../engine/sketch.js';
import { hot, cool, eq, some } from '../engine/notation.js';

const net = (rows, cols, opts) => ({ type: 'net', rows, cols, ...opts });
const big = html => ({ type: 'big', html });
const sky = n => ({ type: 'stars', n });
const times = (a, b) => eq(`${hot(a)} × ${cool(b)}`);
const over = (n, k) => eq(`${n} ÷ ${hot(k)}`);
const rowsOf = (a, b) => `${some(a, 'row')} of ${b}`;
const adds = (a, b) => Array(a).fill(b).join(' + ');

/** The easy place to cut a rows: at five if that helps, otherwise in two. */
const splitAt = a => (a > 5 ? 5 : a > 2 ? 2 : 1);

/* ---------- practice: multiplying ---------- */

function wrongTimes(v, a, b) {
  const n = a * b, show = a <= 12 && b <= 14 ? net(a, b) : undefined;
  if (v === a + b) return { say: `${a} + ${b} is ${v}. But this is ${a} <i>rows</i>, with ${b} stars in every one of them. That’s ${b} added ${a} times over.`, show };
  if (v === n - b || v === n + b) return { say: `That’s ${rowsOf(v / b, b)}: one row too ${v < n ? 'few' : 'many'}. Count along with the rows as you add.`, show };
  if (v === n - a || v === n + a) return { say: `Close. That’s what you’d get if every row had ${v / a} stars instead of ${b}.`, show };
  if (v === +`${a}${b}`) return { say: `That sets the two digits side by side, which says ${some(a, 'ten')} and ${b}. This is ${rowsOf(a, b)}.`, show };
  if (v % b) return { say: `Count in ${b}s, one row at a time, and you’ll step right over ${v}. So ${v} stars wouldn’t fill whole rows of ${b}.`, show };
  return { say: `${v} stars would be ${rowsOf(v / b, b)}. This net has ${some(a, 'row')}.`, show };
}
const multiplying = (a, b) => {
  const c = splitAt(a), n = a * b;
  return {
    answer: n, wrong: v => wrongTimes(v, a, b),
    hints: [`It’s ${rowsOf(a, b)}. Is there a place to cut the net where you’d know both parts?`,
      c === 5 ? `Cut after 5 rows. You need 5 × ${b} and ${a - c} × ${b}, then put them together.` : `One row is ${b}. Add another row, and keep going until you have ${a}.`],
    steps: c === 5 ? [{ say: `Cut the net after 5 rows. 5 × ${b} = ${5 * b}, and ${a - 5} × ${b} = ${(a - 5) * b}.`, show: net(a, b, { cut: 5 }) }, { say: `Put them back together: ${5 * b} + ${(a - 5) * b} = ${cool(n)}.`, show: net(a, b) }]
      : [{ say: `${rowsOf(a, b)} means ${b}, ${a} times over.`, show: net(a, b) }, { say: `${adds(a, b)} = ${cool(n)}.` }],
    right: `${eq(`${a} × ${b} = ${n}`)} Turn the net on its side and it’s ${b} × ${a}, with the same ${n} stars.`, rightShow: net(a, b),
  };
};
const readNet = (a, b) => ({ ...multiplying(a, b), key: `net${a}x${b}`, type: 'pad', prompt: 'A net has come loose. How many stars is it holding? Try not to count them one by one.', opts: { show: net(a, b), unit: 'stars' } });
const fact = (a, b, r) => ({ ...multiplying(a, b), key: `mul${a}x${b}`, type: 'pad', opts: { show: big(times(a, b)), unit: 'stars' },
  prompt: pick(r, [`${some(a, 'lamp')}, and each one needs ${b} stars. How many stars is that?`, `A net has ${some(a, 'row')} with ${b} stars in each. How many stars does it hold?`]) });
const hang = (a, b) => ({
  key: `hang${a}x${b}`, type: 'net', answer: [a, b], ok: v => v[0] === a && v[1] === b,
  prompt: `The sky needs a net with ${hot(a)} rows of ${cool(b)}. Stretch this one to fit.`, opts: { rows: 2, cols: 2, total: false },
  wrong: ([r, c]) => r === b && c === a ? { say: `That holds the right number of stars, but it’s ${rowsOf(r, c)}. Rows run across, and you need ${a} of them.`, show: net(a, b) }
    : { say: `Yours is ${rowsOf(r, c)}. ${r !== a ? `Count the rows going down: there should be ${a}.` : `The number of rows is right. Count along one row: there should be ${b} stars.`}` },
  hints: ['A row runs across. The first number says how many of them there are.', `Pull down until there are ${a} rows, then across until each row has ${b}.`],
  steps: [{ say: `Pull the net down to ${some(a, 'row')}.`, show: net(a, 1) }, { say: `Pull it across until every row has ${b}. That’s ${a} × ${b} = ${a * b} stars.`, show: net(a, b) }],
  right: `${rowsOf(a, b)}: ${eq(`${a} × ${b} = ${a * b}`)}`,
});

const timesBig = (ten, one, c) => {
  const a = ten * 10 + one, n = a * c, A = ten * 10 * c, B = one * c, show = a <= 14 ? net(c, a, { cutCol: 10 }) : big(`${eq(`${hot(ten * 10)} × ${c}`)} and ${eq(`${cool(one)} × ${c}`)}`);
  return {
    key: `big${a}x${c}`, type: 'pad', answer: n, prompt: `${hot(c)} boats, each carrying ${cool(a)} lanterns. How many lanterns altogether?`, opts: { show: big(times(c, a)), unit: 'lanterns' },
    wrong: v => v === A + one ? { say: `You have ${c} lots of the ${ten * 10}, but only one lot of the ${one}. Every boat carries all ${a}, so the ${one} gets multiplied too.`, show }
      : v === ten * c + B ? { say: `The ${ten} in ${a} isn’t ${ten}. It’s on the tens shelf, so it means ${ten * 10}, and ${c} lots of that is ${A}.`, show }
        : v === A || v === B ? { say: `That’s one part of it: ${v === A ? `${c} × ${ten * 10}` : `${c} × ${one}`}. The other piece of the net still has to be added on.`, show }
          : v === a + c ? { say: `That adds one boat’s lanterns to the number of boats. There are ${c} boats with ${a} on <i>each</i>.`, show }
            : { say: `Cut ${a} into ${ten * 10} and ${one}, multiply each part by ${c}, and add the two. That doesn’t come to ${v}.`, show },
    hints: [`${a} is awkward, but ${ten * 10} isn’t. Where could you cut?`, `Work out ${c} × ${ten * 10} and ${c} × ${one} separately.`],
    steps: [{ say: `Cut ${a} into ${ten * 10} and ${one}.`, show }, { say: `${c} × ${ten * 10} = ${A}, because ${c} × ${ten} = ${c * ten} and these are tens. And ${c} × ${one} = ${B}.` }, { say: `Together: ${A} + ${B} = ${cool(n)}.` }],
    right: `${eq(`${A} + ${B} = ${n}`)} Cutting a net never loses a star, so you can always cut where the numbers are easy.`, rightShow: show,
  };
};

/* ---------- practice: dividing ---------- */

function wrongShare(v, n, k) {
  const q = n / k;
  if (v === n - k) return { say: `That takes ${k} away once. Sharing between ${k} means everyone gets the same amount, until all ${n} are gone.` };
  if (v === k) return { say: `${k} is how many rows there are. The question is how many stars go in each.`, show: net(k, Math.min(q, 14)) };
  if (v > n) return { say: `Each share can’t be more than the ${n} you started with.` };
  const used = v * k;
  return { say: `Test it: ${rowsOf(k, v)} uses ${used} stars. ${used < n ? `There are ${n}, so ${n - used} would still be waiting.` : `There are only ${n}, so that’s ${used - n} short.`}`, ...(v >= 1 && v <= 12 && k <= 9 ? { show: net(k, v, { filled: Math.min(n, used) }) } : {}) };
}
const sharing = (k, q) => {
  const n = k * q;
  return {
    wrong: v => wrongShare(v, n, k),
    hints: [`Turn it round: ${some(k, 'row')} of <i>how many</i> makes ${n}?`, `Give every row 1 and you’ve used ${k}. Give every row 2 and you’ve used ${2 * k}. Keep counting in ${k}s until you reach ${n}.`],
    steps: [{ say: `Dividing asks: ${k} × what = ${n}? Count in ${k}s: ${Array.from({ length: q }, (_, i) => (i + 1) * k).join(', ')}.`, show: net(k, q) }, { say: `That’s ${q} steps, so each row gets ${cool(q)}.` }],
    right: `${eq(`${n} ÷ ${k} = ${q}`)} because ${k} × ${q} = ${n}.`, rightShow: net(k, q),
  };
};
const shareNet = (k, q) => ({ ...sharing(k, q), key: `share${k}x${q}`, type: 'net', answer: [k, q], ok: v => v[1] === q,
  prompt: `${cool(k * q)} stars to share fairly between ${hot(k)} lamps, one row for each lamp. Stretch the net until every star is used.`, opts: { rows: k, cols: 1, lockRows: true, stock: k * q }, wrong: ([, c]) => wrongShare(c, k * q, k) });
const shareOut = (k, q, r) => ({ ...sharing(k, q), key: `div${k * q}/${k}`, type: 'pad', answer: q, opts: { show: big(over(k * q, k)), unit: 'each' },
  prompt: pick(r, [`${cool(k * q)} stars are shared equally between ${hot(k)} lamps. How many does each lamp get?`, `A net holds ${cool(k * q)} stars in ${hot(k)} equal rows. How many stars are in a row?`]) });
const leftOver = (k, q, left) => {
  const n = k * q + left;
  return {
    key: `left${n}/${k}`, type: 'pad', answer: left, prompt: `${cool(n)} stars are shared fairly between ${hot(k)} lamps, as many as possible to each. How many stars are <b>left over</b>?`, opts: { show: big(over(n, k)), unit: 'left over' },
    wrong: v => v === q ? { say: `That’s how many each lamp gets. The question is about the ones that couldn’t be shared.`, show: net(k, q) }
      : v >= k && v < n ? { say: `If ${v} were left, there’d be enough to give every lamp another one. Keep sharing until fewer than ${k} remain.` }
        : v === 0 ? { say: `Count in ${k}s and see whether you land exactly on ${n}. You’ll step over it, so something is left.` }
          : { say: `Count in ${k}s and stop just before you pass ${n}. How far is it from there to ${n}?`, show: net(k, q) },
    hints: [`Count in ${k}s. What’s the last number before you’d go past ${n}?`, `You can use up ${k * q} of them, because ${k} × ${q} = ${k * q}. How many is that short of ${n}?`],
    steps: [{ say: `Each lamp can have ${q}, which uses ${k} × ${q} = ${k * q}.`, show: net(k, q) }, { say: `${n} − ${k * q} = ${cool(left)} left over. That’s fewer than ${k}, so no more sharing is possible.` }],
    right: `${eq(`${n} = ${k} × ${q} + ${left}`)} The leftover part is called the <b>remainder</b>. It’s always smaller than the number you share between.`, rightShow: net(k, q),
  };
};
const shareBig = (k, q) => {
  const n = k * q, rest = n - 10 * k;
  return {
    key: `long${n}/${k}`, type: 'pad', answer: q, prompt: `${cool(n)} lanterns are loaded equally onto ${hot(k)} boats. How many go on each boat?`, opts: { show: big(over(n, k)), unit: 'on each' },
    wrong: v => v === 10 ? { say: `Ten each is a good start. It uses ${10 * k}, but ${rest} are still on the dock.` }
      : v === q - 10 ? { say: `That shares out the last ${rest}. Don’t forget the ten that each boat already has.` }
        : v === n - k ? { say: `That takes ${k} away once. You need to split ${n} into ${k} equal loads.` }
          : { say: `Test it: ${k} boats with ${v} each carry ${k * v}, and there are ${n}.` },
    hints: [`Could every boat take 10 to begin with? How many lanterns would that use?`, `Ten each uses ${10 * k}, which leaves ${rest}. Now share those.`],
    steps: [{ say: `Give every boat 10. That uses ${k} × 10 = ${10 * k}.` }, { say: `${n} − ${10 * k} = ${rest} are left, and ${rest} ÷ ${k} = ${q - 10} more each.`, show: net(k, q - 10) }, { say: `10 + ${q - 10} = ${cool(q)} on each boat.` }],
    right: `${eq(`${k} × ${q} = ${n}`)} You cut the net again: ${10 * k} and ${rest}, each easy to share.`,
  };
};

/* ---------- older ideas inside new ones ---------- */

const torn = r => {
  const a = int(r, 3, 6), b = int(r, 4, 8), lost = int(r, 5, 11), all = a * b, n = all - lost;
  return {
    key: `torn${a}x${b}-${lost}`, from: 'add-subtract', type: 'pad', answer: n, opts: { show: net(a, b), unit: 'stars' },
    prompt: `This net held ${rowsOf(hot(a), cool(b)).replace(/rows? of/, 'rows of')}. Then ${lost} stars fell out of it. How many are left?`,
    wrong: v => v === all ? { say: `That’s how many it held to begin with. Now take away the ${lost} that fell.` } : v === all + lost ? { say: `The ${lost} fell out, so they come off. You’ve put them on.` }
      : { say: `Put the fallen stars back to check: ${v} + ${lost} = ${v + lost}. Is that what ${rowsOf(a, b)} makes?`, show: net(a, b) },
    hints: ['Two steps. How many did the full net hold?', `The full net held ${a} × ${b} = ${all}. Now take the fallen ones away.`],
    steps: [{ say: `The full net: ${a} × ${b} = ${all}.`, show: net(a, b) }, { say: `Take away the ${lost} that fell: ${all} − ${lost} = ${cool(n)}.`, show: sky(n) }],
    right: `${eq(`${a} × ${b} − ${lost} = ${n}`)}`,
  };
};
const byTen = r => {
  const t = int(r, 1, 9); let o; do o = int(r, 1, 9); while (o === t); const a = t * 10 + o, n = a * 10;
  return {
    key: `ten${a}`, from: 'place-value', type: 'pad', answer: n, opts: { show: sky(a), unit: 'stars' }, prompt: `Every single star on these shelves is swapped for a whole string of ten. How many stars is ${eq(`${a} × 10`)}?`,
    wrong: v => v === a + 10 ? { say: `That adds one string of ten. Here <i>each</i> of the ${a} stars becomes a string.`, show: sky(n) } : v === a * 100 ? { say: 'That’s two shelves along, which would be a hundred times as many.', show: sky(n) }
      : { say: 'A loose star becomes a string. A string of ten becomes ten strings, which is a sheet. So everything moves one shelf to the left.', show: sky(a) },
    hints: ['What does one loose star turn into? And what does one string turn into?', 'Loose stars become strings, and strings become sheets. Every digit moves one shelf to the left.'],
    steps: [{ say: `The ${some(o, 'loose star')} ${o === 1 ? 'becomes' : 'become'} ${some(o, 'string')}. The ${some(t, 'string')} ${t === 1 ? 'becomes' : 'become'} ${some(t, 'sheet')}.`, show: sky(a) }, { say: `The loose shelf is now empty, so it’s marked with a 0: ${cool(n)}.`, show: sky(n) }],
    right: 'Each digit moved one shelf to the left, and the 0 marks the shelf they left empty. Nothing was “added on the end”.', rightShow: sky(n),
  };
};

/* ---------- challenge ---------- */

const fits = v => [v % 5 === 2, v % 4 === 3];
const challenge = [
  {
    key: 'hole', type: 'pad', answer: 48, opts: { show: net(6, 9, { hole: [2, 3, 2, 3] }), unit: 'stars' },
    prompt: 'The oldest net on Tally Rock had 6 rows of 9, until something tore a hole in the middle. How many stars does it still hold? There’s more than one good way to see it.',
    wrong: v => v === 54 ? { say: 'That’s the net before it was torn. The hole isn’t holding any stars.', show: net(2, 3) }
      : v === 49 ? { say: 'The hole is 2 rows of 3. You’ve taken away 2 + 3, but there were 2 × 3 stars in it.', show: net(2, 3) }
        : v === 6 ? { say: 'That’s how many are missing. How many are still there?' } : v === 60 ? { say: 'The hole’s stars come off the full net. You’ve put them on.' }
          : { say: `Try working out two nets: the whole one as it used to be, and the piece that’s missing.`, show: net(2, 3) },
    hints: ['You don’t have to count what’s there. What would be there if the net had never been torn?', 'The full net is 6 × 9. The hole is 2 rows of 3.'],
    steps: [{ say: 'Before it was torn: 6 × 9 = 54.', show: net(6, 9) }, { say: 'The hole is 2 rows of 3: 2 × 3 = 6 missing.', show: net(2, 3) }, { say: `54 − 6 = ${cool(48)}.`, show: net(6, 9, { hole: [2, 3, 2, 3] }) }],
    right: 'Sometimes the quickest way to count something is to count what isn’t there. You could also cut the net into rectangles around the hole, and you’d get the same 48.',
  },
  {
    key: 'riddle', type: 'pad', answer: 7, opts: { unit: 'stars', show: big(`${eq('? ÷ 5')} leaves ${hot(2)}<br>${eq('? ÷ 4')} leaves ${hot(3)}`) },
    prompt: 'A keeper has fewer than 20 stars in a bag. Shared into rows of 5, they leave 2 over. Shared into rows of 4, they leave 3 over. How many stars are in the bag?',
    wrong: v => v >= 20 ? { say: `${fits(v).every(Boolean) ? `${v} fits both clues, and it’s a nice find, but` : 'Remember that'} the bag holds fewer than 20.` }
      : fits(v)[0] ? { say: `${v} passes the first test: rows of 5 leave 2. But rows of 4 leave ${v % 4}, not 3.`, ...(v >= 4 ? { show: net(Math.floor(v / 4), 4) } : {}) }
        : fits(v)[1] ? { say: `${v} passes the second test: rows of 4 leave 3. But rows of 5 leave ${v % 5}, not 2.`, ...(v >= 5 ? { show: net(Math.floor(v / 5), 5) } : {}) }
          : { say: `With ${v} stars, rows of 5 leave ${v % 5} and rows of 4 leave ${v % 4}. You need 2 and 3.` },
    hints: ['Take one clue at a time. Which numbers under 20 leave 2 when you make rows of 5?', 'Rows of 5 with 2 over: 2, 7, 12 or 17. Now test each of them in rows of 4.'],
    steps: [{ say: 'Numbers that leave 2 in rows of 5 are 2 more than a count of five: 2, 7, 12, 17.' }, { say: 'In rows of 4, those leave 2, 3, 0 and 1.' }, { say: `Only ${cool(7)} leaves 3.` }],
    right: '7 is one row of 5 and 2 over, or one row of 4 and 3 over. Puzzles about remainders like this one run all the way to the Uncharted, where they help keep secrets safe online.',
  },
];

const two = (r, lo, hi) => [int(r, lo, hi), int(r, lo, hi)];
export default {
  id: 'multiply-divide', title: 'Multiplying and dividing', paint: '#d79aa6', token: 'star',
  hook: 'The lamp-makers want stars by the netful, and nobody has time to count every one.',
  restored: 'Nets hang from Tally Rock, every row the same. The first island is whole again.',
  steps: [
    { type: 'explore', part: 'A puzzle', say: '<p>This net holds a star at every knot, and its rows always stay equal.</p><p><b>Drag the red corner until it holds exactly 24 stars</b>, with more than one row. There are several ways.</p>',
      tool: 'net', opts: { rows: 2, cols: 3 }, goal: s => s.total === 24 && s.rows > 1,
      during: [[s => s.total > 24, 'Too many now. Pull it back in, or try fewer rows.'], [s => s.total >= 18, 'Getting close.']],
      done: s => `${s.rows} rows of ${s.cols} is 24. Other shapes work too: 2 rows of 12, 3 of 8, 4 of 6, 6 of 4 and 8 of 3. Because the rows are equal, you never have to count every star.` },
    { type: 'explore', part: 'Discover', say: '<p>Here are 3 rows of 8. <b>What happens if you turn the net on its side?</b> Guess how many stars it will hold.</p>',
      tool: 'net', opts: { rows: 3, cols: 8, turn: true }, goal: s => s.turned,
      done: '3 rows of 8 became 8 rows of 3. Not one star was added or lost, so they have to be the same number.' },
    { type: 'explain', part: 'Why it works', beats: [
      { say: `Equal rows come up so often that they have their own sign: ${eq('×')}, read as “times”. This net is ${hot(4)} rows of ${cool(6)}:<br>${eq(`${hot(4)} × ${cool(6)} = 24`)}`, show: net(4, 6) },
      { say: `It’s a shorter way to write adding the same number again and again:<br>${eq('6 + 6 + 6 + 6 = 24')}<br>This is called <b>multiplying</b>.`, show: net(4, 6) },
      { say: `And since a net can be turned on its side, the order doesn’t matter: ${eq('4 × 6 = 6 × 4')}<br>That halves what there is to remember.`, show: net(6, 4) }] },
    { type: 'explore', part: 'Discover', say: `<p>Plenty of people forget ${eq('7 × 8')}. You don’t need to remember it.</p><p><b>Cut the net</b> so that both pieces are easy to work out.</p>`,
      tool: 'net', opts: { rows: 7, cols: 8, cuts: true, total: false }, goal: s => s.cut === 5 || s.cut === 2,
      during: [[s => s.cut > 0, 'That works, but do you know both pieces straight away? Fives are easy to count in. Try a piece with 5 rows.']],
      done: '5 rows of 8 is 40. 2 rows of 8 is 16. Together that’s <b>56</b>, so 7 × 8 = 56. Any fact you forget can be cut into ones you know.' },
    { type: 'explain', part: 'Why it works', beats: [
      { say: `Cutting a net doesn’t lose any stars, so you can cut wherever you like and add the pieces:<br>${eq('7 × 8 = 5 × 8 + 2 × 8')}`, show: net(7, 8, { cut: 5 }) },
      { say: `It works for bigger numbers too. Nobody knows ${eq('6 × 14')} by heart, but 14 is 10 and 4. Cut there:<br>${eq('6 × 10 + 6 × 4 = 60 + 24 = 84')}`, show: net(6, 14, { cutCol: 10 }) }] },
    { type: 'explore', part: 'Discover', say: '<p>Now the other way round. You have <b>24 stars to share fairly between 4 lamps</b>, one row for each lamp.</p><p>Stretch the net until every star is used.</p>',
      tool: 'net', opts: { rows: 4, cols: 1, lockRows: true, stock: 24 }, goal: s => s.left === 0,
      during: [[s => s.left < 0, 'Now there are empty knots: some lamps would miss out. Pull back.'], [s => s.cols > 1, 'Everyone has the same so far, and there are stars still to share.']],
      done: 'Each lamp gets 6. It’s the same net as 4 × 6 = 24. This time you started from the 24 and looked for the missing side.' },
    { type: 'explore', part: 'Discover', say: '<p>Same 4 lamps, but one star has gone missing: there are only <b>23</b>.</p><p>Give each lamp <b>as many as you can</b>, and keep it fair.</p>',
      tool: 'net', opts: { rows: 4, cols: 3, lockRows: true, stock: 23 }, goal: s => s.cols === 5,
      during: [[s => s.left < 0, 'One knot is empty, so one lamp would get less than the others. That’s not fair.'], [s => s.left >= 4, 'There are enough left to give every lamp another.']],
      done: '5 each uses 20 stars, and 3 are left over. Three stars can’t be shared between four lamps without breaking them. Later, on the Delta, you’ll do exactly that.' },
    { type: 'explain', part: 'Why it works', beats: [
      { say: `Sharing equally is called <b>dividing</b>, written ${eq('÷')}<br>${eq(`24 ÷ ${hot(4)} = ${cool(6)}`)}<br>It undoes multiplying: 4 × 6 makes 24, so 24 ÷ 4 goes back to 6.`, show: net(4, 6) },
      { say: 'The same division answers two different questions. “Share 24 between 4: how many each?” and “Put 24 in rows of 4: how many rows?” Turn the net on its side and one becomes the other.', show: net(6, 4) },
      { say: `When it doesn’t come out evenly, the stars left behind are the <b>remainder</b>:<br>${eq('23 = 4 × 5 + 3')}`, show: net(4, 5) },
      { say: 'One thing you can’t do is divide by 0. Rows of 0 stars never use any up, so however many rows you make, you’d never finish. The question has no answer.', show: big(eq('24 ÷ 0')) }] },
    { type: 'practice', part: 'Practise', say: 'The lamp-makers’ orders are piling up. Take them one at a time.' },
    { type: 'challenge', part: 'Challenge', say: 'The oldest net on the island.', questions: challenge },
  ],
  levels: [
    [r => readNet(...two(r, 3, 6)), r => hang(int(r, 3, 6), int(r, 3, 8)), r => shareNet(int(r, 2, 5), int(r, 3, 7))],
    [r => fact(...two(r, 3, 9), r), r => shareOut(int(r, 2, 5), int(r, 3, 9), r), r => fact(int(r, 6, 9), int(r, 3, 9), r)],
    [r => shareOut(int(r, 3, 9), int(r, 3, 9), r), r => { const k = int(r, 3, 7); return leftOver(k, int(r, 3, 8), int(r, 1, k - 1)); }],
    [r => timesBig(int(r, 1, 4), int(r, 2, 9), int(r, 3, 8)), r => shareBig(int(r, 3, 7), int(r, 12, 19))],
  ],
  weave: [torn, byTen],
};
