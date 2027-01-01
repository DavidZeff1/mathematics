import { int, pick, shuffle } from '../engine/sketch.js';
import { hot, cool, eq, some } from '../engine/notation.js';

const sky = (n, opts) => ({ type: 'stars', n, ...opts });
const versus = (theirs, right) => ({ type: 'pair', items: [
  { show: sky(theirs), caption: `${theirs}, your number` }, { show: sky(right), caption: `${right}, what is there` }] });
const parts = n => {
  const d = String(n).split('').map(Number), names = [['sheet', 'sheets'], ['string', 'strings'], ['loose star', 'loose stars']].slice(-d.length);
  return d.map((c, i) => some(c, ...names[i])).join(', ');
};
const sumOf = n => String(n).split('').map((c, i, a) => c + '0'.repeat(a.length - 1 - i)).filter(s => +s).join(' + ');
const swapEnds = n => +String(n).split('').reverse().join('');
const digitSum = n => String(n).split('').reduce((s, c) => s + +c, 0);

/** What a wrong number most likely means, and a picture of it. */
function misread(v, n) {
  const S = String(n), show = v > 0 && v <= 999 ? versus(v, n) : sky(n);
  if (S.includes('0') && v === +S.replace(/0/g, ''))
    return { say: `An empty shelf still needs a mark. Leave out the 0 and the other digits slide along, so ${n} turns into ${v}. Look how much smaller that is.`, show };
  if (v === +S.split('').map((c, i) => c + '0'.repeat(S.length - 1 - i)).filter(s => +s).join(''))
    return { say: `That writes each part out in full, one after another. But the shelf a digit sits on already says “hundreds” or “tens”. One digit for each shelf is enough: ${n}.`, show: sky(n, { worth: true }) };
  if (v === swapEnds(n))
    return { say: `The digits are right but they’ve traded shelves. ${v} would be ${parts(v)}. The biggest bundles go furthest left.`, show };
  if (v === digitSum(n))
    return { say: `That counts every bundle as if it were one star. Look inside one: a string holds ten${n > 99 ? ', and a sheet holds a hundred' : ''}.`, show: sky(n, { worth: true }) };
  if (v > 999) return { say: `${v} has ${String(v).length} digits, so it needs ${String(v).length} shelves. Here there are only ${S.length}: one digit for each.`, show: sky(n) };
  const off = Math.abs(v - n);
  return { say: `${v} would look like the first picture. It’s ${off} ${v > n ? 'too many' : 'too few'}. Compare the two shelf by shelf, starting from the left.`, show };
}

/* ---------- practice ---------- */

const two = r => { let a, b; do { a = int(r, 2, 9); b = int(r, 1, 9); } while (a === b); return a * 10 + b; };

const read = (n, r) => ({
  key: `read${n}`, type: 'pad', answer: n,
  prompt: pick(r, ['These stars are bundled and ready to hang. How many are there?', 'A patch of sky has come loose. How many stars are in it?']),
  opts: { show: sky(n, { digits: false }), unit: 'stars' },
  wrong: v => misread(v, n),
  hints: [`Don’t count every star. Count the bundles on each shelf, starting from the left.`,
    `You have ${parts(n)}. Write one digit for each shelf, left to right.`],
  steps: [
    { say: `Left to right, the shelves hold ${parts(n)}.`, show: sky(n, { digits: false }) },
    { say: `That’s ${sumOf(n)} stars.`, show: sky(n, { worth: true }) },
    { say: `One digit per shelf gives ${cool(n)}.`, show: sky(n) }],
  right: `${parts(n)}: ${sumOf(n)}${sumOf(n).includes('+') ? ` = ${n}` : ''}.`,
});
const build = (n, r) => ({
  key: `build${n}`, type: 'board', answer: n,
  prompt: `${pick(r, ['A dark corner of the sky needs', 'The observatory has ordered', 'This constellation is missing'])} exactly ${cool(n)} stars. Put them on the shelves.`,
  opts: { places: String(n).length, digits: false },
  wrong: v => misread(v, n),
  hints: [`You don’t have to add them one at a time. Which digit of ${n} tells you how many go on the left-hand shelf?`,
    `The digits of ${n} match the shelves in order: ${parts(n)}.`],
  steps: [
    { say: `Read ${n} one digit at a time. Each digit has its own shelf.`, show: sky(n) },
    { say: `So it is built from ${parts(n)}: ${sumOf(n)}.`, show: sky(n, { worth: true }) }],
  right: `${parts(n)}. You placed ${digitSum(n)} things and got ${n} stars.`,
});
const worth = r => {
  const [a, b, c] = shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]), n = a * 100 + b * 10 + c, at = int(r, 0, 1), d = [a, b][at], val = d * (at ? 10 : 100);
  return {
    key: `worth${n}-${at}`, type: 'choice', answer: val,
    prompt: `In the number ${eq(String(n).split('').map((q, i) => (i === at ? hot(q) : q)).join(''))}, how many stars does the ${hot(d)} stand for?`,
    opts: { options: [d, d * 10, d * 100].map(v => ({ v, label: `${v}` })) },
    wrong: v => v === d
      ? { say: `${d} is how many bundles there are, not how many stars. Each of those ${d} is a ${at ? 'string of ten' : 'sheet of a hundred'}.`, show: sky(n, { worth: true }) }
      : { say: `That reads the ${d} as if it sat on the ${v === d * 100 ? 'hundreds' : 'tens'} shelf. Count places from the right: ones, tens, hundreds. The ${d} is on the ${at ? 'tens' : 'hundreds'} shelf.`, show: sky(n, { worth: true }) },
    hints: ['Which shelf is that digit on? Count places from the right: ones, tens, hundreds.', `It’s on the ${at ? 'tens' : 'hundreds'} shelf, so it counts ${at ? 'strings' : 'sheets'}. How many stars are in one of those?`],
    steps: [{ say: `From the right, the shelves are ones, tens, hundreds. The ${d} sits on the ${at ? 'tens' : 'hundreds'} shelf.`, show: sky(n) },
      { say: `So it means ${d} × ${at ? 10 : 100} = ${val} stars.`, show: sky(n, { worth: true }) }],
    right: `${some(d, at ? 'string of ten' : 'sheet of a hundred', at ? 'strings of ten' : 'sheets of a hundred')} is ${val} stars.`,
  };
};
const compare = r => {
  const kind = int(r, 0, 2); let a, b;
  if (kind === 0) { a = 100 + int(r, 0, 2) * 10 + int(r, 0, 3); b = int(r, 7, 9) * 10 + int(r, 7, 9); }
  else if (kind === 1) { do { a = int(r, 3, 9) * 10 + int(r, 0, 5); b = a - int(r, 1, 2) * 10; b += 9 - (b % 10); } while (b >= a || b < 11); }
  else { const d = int(r, 1, 5), t = int(r, 2, 8); a = d * 100 + t * 10; b = d * 100 + t; }
  const why = kind === 0 ? `${a} has a sheet of a hundred. ${b} has none, and every string and loose star it does have comes to less than one sheet.`
    : kind === 1 ? `${a} has more strings. The loose stars in ${b} can’t make up for a whole missing string, because there are never more than nine of them.`
      : `The sheets match, so look at the strings: ${a} has ${(a % 100) / 10} and ${b} has none.`;
  return {
    key: `cmp${a}-${b}`, type: 'choice', answer: a, prompt: 'Two patches of sky. Which one holds more stars?',
    opts: { options: shuffle(r, [a, b]).map(v => ({ v, label: `${v}` })) },
    wrong: () => ({ say: `${kind === 2 ? 'Both use the same digits, so the places have to decide.' : `The digits in ${b} look bigger, but a bigger digit on a smaller shelf loses.`} ${why}`, show: { type: 'pair', items: [{ show: sky(b), caption: `${b}` }, { show: sky(a), caption: `${a}` }] } }),
    hints: ['Compare the biggest bundles first. Loose stars only matter if everything to their left is equal.', kind === 0 ? 'Which number has a hundreds shelf at all?' : `Line the two up by shelf. Look at the ${kind === 1 ? 'tens' : 'hundreds, then the tens'}.`],
    steps: [{ say: 'Start with the biggest bundles, on the left.', show: { type: 'pair', items: [{ show: sky(a), caption: `${a}` }, { show: sky(b), caption: `${b}` }] } }, { say: `${why} So ${a} is more.` }],
    right: why,
  };
};
const overfull = (h, t, o) => {
  const n = h * 100 + t * 10 + o, bundle = (c, many, one) => c && some(c, one, many), list = [bundle(h, 'sheets', 'sheet'), bundle(t, 'strings', 'string'), bundle(o, 'loose stars', 'loose star')].filter(Boolean), said = `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;
  const glued = +`${h || ''}${t}${o}`, over = o > 9 ? 'loose stars' : 'strings', c = o > 9 ? o : t, lost = n - (o > 9 ? 10 : 100);
  return {
    key: `over${h}-${t}-${o}`, type: 'pad', answer: n,
    prompt: `A careless collector left ${said}, not bundled properly. How many stars is that?`,
    opts: { unit: 'stars' },
    wrong: v => v === glued ? { say: `That just sets the numbers side by side. A shelf can only show one digit, 0 to 9, so ${c} ${over} can’t sit there as they are. Ten of them have to trade up first.`, show: sky(n, { worth: true }) }
      : v === lost ? { say: `Close: ten of the ${over} were bundled, but the new ${o > 9 ? 'string' : 'sheet'} never made it to its shelf. Nothing disappears in a trade.`, show: versus(v, n) }
        : v === h + t + o ? { say: 'That counts every bundle as one star. A string is ten stars.', show: sky(n, { worth: true }) } : misread(v, n),
    hints: [`One of those counts is too big for its shelf. Which?`, `${c} ${over} is ten and ${c - 10} more. The ten become one ${o > 9 ? 'string' : 'sheet'}.`],
    steps: [{ say: `A shelf holds at most nine. ${c} ${over} is too many.` },
      { say: `Trade ten of them for one ${o > 9 ? 'string' : 'sheet'}. That leaves ${c - 10} behind, and the next shelf goes from ${o > 9 ? t : h} to ${(o > 9 ? t : h) + 1}.`, show: sky(n, { worth: true }) },
      { say: `Now every shelf has a single digit: ${cool(n)}.`, show: sky(n) }],
    right: `Ten of the ${over} trade for one ${o > 9 ? 'string' : 'sheet'}, leaving ${parts(n)}.`,
  };
};
const tenMore = r => {
  const h = int(r, 1, 8), o = int(r, 1, 9), n = h * 100 + 90 + o, a = n + 10;
  return {
    key: `ten${n}`, type: 'pad', answer: a, prompt: `There are ${cool(n)} stars up. You hang one more string of ten. How many now?`,
    opts: { show: sky(n), unit: 'stars' },
    wrong: v => v === n + 1 ? { say: 'That’s one more star. A string is ten, so it goes on the tens shelf.', show: versus(v, a) }
      : v === h * 100 + o ? { say: `The tens shelf did empty, but the ten strings that left it became a new sheet. The hundreds should go up to ${h + 1}.`, show: versus(v, a) }
        : v === +`${h}10${o}` ? { say: 'The tens shelf can’t show “10”: it holds one digit. Ten strings trade for one sheet.', show: sky(a) } : misread(v, a),
    hints: ['Which shelf does a string go on, and how full is it already?', `The tens shelf has 9. One more makes ten strings, which is one whole sheet.`],
    steps: [{ say: `${n} has 9 strings. Adding one makes 10 strings, and the shelf is full.`, show: sky(n) }, { say: `Ten strings trade for one sheet: ${h} sheets become ${h + 1}, the tens shelf is empty, and the ${some(o, 'loose star')} ${o === 1 ? 'doesn’t' : 'don’t'} move.`, show: sky(a) }, { say: `That’s ${cool(a)}. The 0 marks the empty shelf.`, show: sky(a) }],
    right: `Nine strings and one more make a sheet, so the tens shelf empties and the hundreds go up by one.`,
  };
};
const howManyTens = r => {
  const h = int(r, 1, 4), t = int(r, 1, 9), n = h * 100 + t * 10, a = n / 10;
  return {
    key: `tens${n}`, type: 'pad', answer: a, prompt: `${cool(n)} stars are to be sent off as strings of ten, and nothing else. How many strings is that?`,
    opts: { unit: 'strings' },
    wrong: v => v === t ? { say: `The ${t} only counts the strings that aren’t already inside sheets. Every sheet is ten more strings.`, show: sky(n, { worth: true }) }
      : v === n ? { say: `That’s the number of stars. Each string uses up ten of them.`, show: sky(n, { worth: true }) }
        : v === h + t ? { say: `That counts each sheet as one string. Pull a sheet apart and you get ten.`, show: sky(n, { worth: true }) }
          : { say: `${v} strings would be ${v * 10} stars. You need ${n}.`, show: sky(n, { worth: true }) },
    hints: [`Strings are hiding inside the sheets. How many are in one sheet?`, `${some(h, 'sheet')} unpack${h === 1 ? 's' : ''} into ${h * 10} strings. Then add the strings already on the tens shelf.`],
    steps: [{ say: `One sheet is ten strings, so ${some(h, 'sheet')} ${h === 1 ? 'is' : 'are'} ${h * 10} strings.`, show: sky(n) }, { say: `The tens shelf has ${t} more: ${h * 10} + ${t} = ${cool(a)} strings.` }],
    right: `${h * 10} strings from the sheets and ${t} more. It looks like ${n} with its last 0 taken off, because every star now travels in tens.`,
  };
};
const threeWithGap = r => (r() < 0.5 ? int(r, 1, 6) * 100 + int(r, 1, 9) : int(r, 1, 6) * 100 + int(r, 1, 9) * 10);
const three = r => { const [a, b, c] = shuffle(r, [1, 2, 3, 4, 5, 6, 7]); return a * 100 + b * 10 + c; };

/* ---------- challenge: another people, another bundle ---------- */

const five = (a, b) => ({ type: 'stars', counts: [a, b], base: 5 });
const challenge = [
  {
    key: 'fives', type: 'pad', answer: 17, opts: { unit: 'stars, counted our way', show: { type: 'big', html: '<span class="sign">32</span>' } },
    prompt: `On the far side of the sky live people who count on one hand. They bundle in ${hot('fives')}, never tens, and write the bundles first, just as you do. One of their signs says 32. How many stars is that?`,
    wrong: v => v === 32 ? { say: 'That reads their sign with your shelves. In their sky the left-hand digit counts strings of five.', show: { type: 'pair', items: [{ show: sky(32), caption: 'our 32' }, { show: five(3, 2), caption: 'their 32' }] } }
      : v === 5 ? { say: 'That counts each bundle as one star. Every one of the 3 bundles holds five.', show: five(3, 2) }
        : v === 23 ? { say: 'The bundles are written first. So it’s 3 bundles and 2 loose, not the other way round.', show: five(3, 2) }
          : { say: `Their sign means 3 strings of five and 2 loose stars. Count what’s in the picture: it isn’t ${v}.`, show: five(3, 2) },
    hints: ['Everything you know still works. Only the size of a bundle has changed.', 'The 3 counts strings, and their strings hold five stars each. The 2 is loose stars.'],
    steps: [{ say: 'The left digit counts bundles: 3 strings, with five stars on each.', show: five(3, 2) }, { say: `That’s 5 + 5 + 5 = 15, and 2 loose stars make ${cool(17)}.`, show: five(3, 2) }],
    right: 'Three fives and two more. The places still do the work, whatever size the bundle is.', rightShow: five(3, 2),
  },
  {
    key: 'fives-back', type: 'pad', answer: 24, opts: { unit: 'on their sign', show: { type: 'stars', counts: [1, 4], digits: true } },
    prompt: 'Now send a message back. You have 14 stars. What should you write so that the people who bundle in fives read it correctly?',
    wrong: v => v === 14 ? { say: 'They’d read 14 as one string of five and 4 loose, which is only 9 stars.', show: { type: 'pair', items: [{ show: five(1, 4), caption: 'what they’d see: 9' }, { show: five(2, 4), caption: 'what you have: 14' }] } }
      : v === 42 ? { say: 'Right counts, wrong order. Bundles go on the left, loose stars on the right.', show: five(2, 4) }
        : { say: 'Try bundling the 14 stars into fives. How many full strings do you get, and how many stars are left?', show: five(2, 4) },
    hints: ['Take your 14 stars apart and bundle them again, five at a time.', '14 stars make 2 full strings of five. How many are left over?'],
    steps: [{ say: 'Bundle 14 stars in fives: two full strings use 10 stars.', show: five(2, 0) }, { say: `4 stars are left over, which isn’t enough for another string. So the sign says ${cool(24)}: 2 bundles, 4 loose.`, show: five(2, 4) }],
    right: '2 fives and 4 loose. The same 14 stars, written for someone who bundles differently. Tens were only ever a choice.', rightShow: five(2, 4),
  },
];

export default {
  id: 'place-value', title: 'Place value', paint: '#4fa6ac', token: 'star',
  hook: 'The stars are back, but loose. Nobody can say how many there are.',
  restored: 'Every star is strung and counted. The sky over Tally Rock holds.',
  steps: [
    { type: 'explore', part: 'A puzzle', say: `<p>The stars came back loose. How many are there? Try counting by eye and you’ll soon lose your place.</p><p><b>Drag through them to thread them together.</b> Or tap them one at a time.</p>`,
      tool: 'threading', opts: { count: 34 }, goal: s => s.strings === 3,
      during: [[s => s.strings === 1 && !s.current, 'Ten on a thread, and it pulled itself tight. Ten loose stars became <b>one</b> thing. Keep going.'], [s => s.strings === 2 && !s.current, 'Two strings. You don’t need to recount them: you know what’s in each.']],
      done: 'Three strings, and four left over that can’t fill another. Now you can see how many there are without counting again: ten, twenty, thirty… <b>thirty-four</b>.' },
    { type: 'explore', part: 'Discover', say: `<p>Here are two shelves. Loose stars go on the right. Strings go on the left.</p><p><b>Add loose stars one at a time.</b> Watch what happens when the right shelf fills up.</p>`,
      tool: 'board', opts: { places: 2, start: 6 }, goal: s => s.traded >= 1 && s.value >= 11,
      during: [[s => s.value === 9, 'Nine. That’s the most the right shelf can show with one digit. Add one more.'], [s => s.value === 10, 'Ten loose stars traded themselves for one string. The right shelf is empty again. Add another.']],
      done: 'The right shelf never holds ten. When it gets there, the ten stars trade for <b>one</b> string next door, and counting starts again from 0.' },
    { type: 'explore', part: 'Discover', say: `<p>Does it work backwards? There’s only 1 loose star here.</p><p><b>Take loose stars away</b> until something has to give.</p>`,
      tool: 'board', opts: { places: 2, start: 21 }, goal: s => s.broke >= 1 && s.value <= 18,
      during: [[s => s.value === 20, 'No loose stars left. Take another anyway.'], [s => s.value === 19, 'A string came undone to give you ten loose stars, and you took one of them. One more.']],
      done: 'Nothing was lost. One string <b>is</b> ten loose stars, so you can trade either way whenever it helps.' },
    { type: 'explore', part: 'Discover', say: '<p>This number uses the digits 2 and 7.</p><p><b>Swap the digits over.</b> How much changes?</p>',
      tool: 'board', opts: { places: 2, start: 27, swap: true }, goal: s => s.swapped,
      done: 'The same two digits, and 45 more stars. The digits didn’t change. <b>Where they sit</b> changed.' },
    { type: 'explain', part: 'Why it works', beats: [
      { say: `A digit by itself is only a count. Its <b>place</b> tells you what is being counted. This is called <b>place value</b>.`, show: sky(27) },
      { say: `So 27 isn’t “2 and 7”. It’s 2 strings of ten and 7 loose stars:<br>${eq(`27 = ${hot(20)} + ${cool(7)}`)}`, show: sky(27, { worth: true }) },
      { say: 'Why trade at ten? Probably because we have ten fingers. What matters is that everyone trades at the same number, so that everyone reads 27 the same way.', show: sky(27) },
      { say: 'When the tens shelf fills up, it trades too. Ten strings make one <b>sheet</b>: a hundred stars. It needs a new shelf, further left.', show: sky(100) },
      { say: `So three digits can say a lot:<br>${eq('342 = 300 + 40 + 2')}<br>Each place to the left is worth ten times the one before it. Ten hundreds make a thousand, and it never has to stop.`, show: sky(342, { worth: true }) }] },
    { type: 'explore', part: 'Discover', say: `<p>One more thing to notice. <b>Put 204 stars on the shelves</b>: two sheets, no strings, four loose stars.</p>`,
      tool: 'board', opts: { places: 3 }, goal: s => s.value === 204,
      during: [[s => s.value === 24, 'Look at the digits: that’s 24. The 2 needs to be sheets, not strings.'], [s => s.counts[0] === 2 && s.counts[2] === 0 && !s.counts[1], 'Two sheets. Now the four loose stars.'], [s => s.value > 204, 'Too many now. Use the − buttons to take some away.']],
      done: 'The middle shelf is empty, and the number still needs a mark for it. Without the <b>0</b>, the 2 would slide along and 204 would turn into 24. Zero holds the place open.' },
    { type: 'practice', part: 'Practise', say: 'The sky is still patchy. Each patch you work out gets hung back where it belongs.' },
    { type: 'challenge', part: 'Challenge', say: 'A signal from the far side of the sky.', questions: challenge },
  ],
  levels: [
    [r => build(two(r), r), r => read(two(r), r)],
    [r => read(threeWithGap(r), r), r => build(threeWithGap(r), r), worth, r => read(three(r), r)],
    [compare, r => overfull(0, int(r, 2, 8), int(r, 11, 19)), worth],
    [r => overfull(int(r, 1, 6), int(r, 11, 18), int(r, 1, 9)), tenMore, howManyTens],
  ],
  weave: [],
};
