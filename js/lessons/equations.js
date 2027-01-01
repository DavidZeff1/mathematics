import { int, pick, shuffle } from '../engine/sketch.js';
import { frac, hot, cool, eq, equation, X, Y, some } from '../engine/notation.js';

const scale = (left, right, extra) => ({ type: 'balance', left, right, ...extra });
const at = (s, x) => s.x * x + s.n;
const C = k => (k > 1 ? `${k} × ` : '');
const check = (s, x) => (s.x ? `${C(s.x)}${x}${s.n ? ` + ${s.n}` : ''}${s.x > 1 || s.n ? ` = ${at(s, x)}` : ''}` : `${s.n}`);
const both = (L, R, x) => (R.x ? `Left: ${check(L, x)}. Right: ${check(R, x)}. Level.` : `Put ${x} back in: ${check(L, x)}. Level.`);

/** Solve step by step, the way the learner does it on the beam. */
function working(L, R) {
  const out = [{ say: `Start with the beam as it is: ${equation(L, R)}`, show: scale(L, R) }];
  const push = (say, l, r) => { L = l; R = r; out.push({ say: `${say} ${equation(L, R)}`, show: scale(L, R) }); };
  const k = Math.min(L.x, R.x);
  if (k) push(`There are crates on both sides, so lift ${some(k, 'crate')} off each.`, { x: L.x - k, n: L.n }, { x: R.x - k, n: R.n });
  if (!L.x) [L, R] = [R, L];
  if (L.n) push(`Lift ${some(L.n, 'stone')} off both sides, so the crates are alone.`, { x: L.x, n: 0 }, { x: 0, n: R.n - L.n });
  if (L.x > 1) push(`Share both sides into ${L.x} equal groups and keep one.`, { x: 1, n: 0 }, { x: 0, n: R.n / L.x });
  return out;
}
/** A wrong value of x: name the likely slip, then weigh it. */
function slip(v, L, R, x) {
  const show = scale(L, R, { tryX: v }), l = at(L, v), r = at(R, v), c = L.x - R.x, d = R.n - L.n;
  const proof = ` With ${v} in ${L.x + R.x > 1 ? 'every crate' : 'the crate'}, the left weighs ${l} and the right weighs ${r}.`;
  if (c > 1 && v === d) return { say: `${v} is what all ${c}${R.x ? ' remaining' : ''} crates weigh <i>together</i>. You still need the weight of one.${proof}`, show };
  if (!R.x && L.x === 1 && v === R.n + L.n) return { say: `It looks as if the ${L.n} was added. Those stones are already on the left, helping the crate. Lift them <b>off</b> both sides.${proof}`, show };
  if (!R.x && L.x > 1 && v === R.n - L.n - L.x) return { say: `It looks as if ${L.x} was taken away at the end. But ${hot(L.x + X)} means ${L.x} crates, not a crate and ${L.x} more. To undo ${L.x} lots, share into ${L.x}.${proof}`, show };
  if (!R.x && L.x > 1 && L.n && v * L.x === R.n + L.n) return { say: `The ${L.n} got added to the other side. Those stones need to come <b>off</b> both.${proof}`, show };
  if (!R.x && L.n && L.x === 1 && v === R.n) return { say: `${v} is everything on the right. But the crate isn’t alone on the left: ${some(L.n, 'loose stone')} ${L.n === 1 ? 'is' : 'are'} helping it balance. Lift ${L.n} off both sides first.${proof}`, show };
  if (!R.x && L.n && v * L.x === R.n) return { say: `That shares out all ${R.n} stones, but ${L.n} of them are balancing loose stones, not crates.${proof}`, show };
  if (R.x && v * (L.x + R.x) === d) return { say: `It looks as if the crates from both sides were added together. They’re on opposite pans, so lift the same number off each instead.${proof}`, show };
  return { say: `Try it on the beam.${proof} They should match, so ${X} isn’t ${v}.`, show };
}

/* ---------- practice ---------- */

const scenes = ['This lift is stuck at the bottom of the cliff.', 'A winch on the north face has jammed.', 'The ferry crane won’t move until it’s balanced.', 'Another counterweight, sealed like the rest.'];
const hintsFor = (L, R) => {
  const c = L.x - R.x, d = R.n - L.n;
  return R.x ? [`There are crates on both sides. What can you lift off both pans without tipping the beam?`, `Lift ${some(R.x, 'crate')} off each side. That leaves ${equation({ x: c, n: L.n }, { n: R.n })}`]
    : L.n && c > 1 ? [`Two things are in the way: the loose ${L.n === 1 ? 'stone' : 'stones'}, and there being ${c} crates. Deal with the loose ${L.n === 1 ? 'stone' : 'stones'} first.`, `Lift ${L.n} off both sides: ${equation({ x: c }, { n: d })} Then share.`]
      : L.n ? [`You want the crate alone. What’s keeping it company?`, `Lift ${some(L.n, 'stone')} off both sides.`]
        : [`All ${c} crates weigh the same. How would you find just one?`, `Share the ${R.n} stones into ${c} equal groups, one for each crate.`];
};
const base = (L, R, x) => ({ answer: x, hints: hintsFor(L, R), steps: [...working(L, R), { say: `${both(L, R, x)} So ${eq(`${X} = ${x}`)}` , show: scale(L, R, { tryX: x }) }], right: both(L, R, x), rightShow: scale(L, R, { tryX: x }), wrong: v => slip(v, L, R, x) });
const key = (L, R) => `${L.x}x+${L.n}=${R.x}x+${R.n}`;
const onBeam = (L, R, x, r) => ({ ...base(L, R, x), key: key(L, R), type: 'balance', prompt: `${pick(r, scenes)} Get one crate alone on one side, with the beam level, to find what’s inside.`, opts: { left: L, right: R, x }, auto: true });
const onPaper = (L, R, x, r) => ({ ...base(L, R, x), key: key(L, R), type: 'pad', prompt: `${pick(r, scenes)} All that’s left is a note of what balanced. What does ${X} weigh?`, opts: { show: { type: 'big', html: equation(L, R) }, lead: `${X} =` } });
const either = (L, R, x, r) => (r() < 0.45 ? onBeam : onPaper)({ x: 0, n: 0, ...L }, { x: 0, n: 0, ...R }, x, r);

const keepsLevel = r => {
  const a = int(r, 2, 6), x = int(r, 2, 8), b = x + a, L = { x: 1, n: a }, R = { x: 0, n: b };
  const opts = [
    { v: 'both', label: `Lift ${a} stones off both sides`, l: { x: 1, n: 0 }, r: { n: b - a } },
    { v: 'left', label: `Lift ${a} stones off the left only`, l: { x: 1, n: 0 }, r: { n: b } },
    { v: 'move', label: `Carry ${a} stones from the left to the right`, l: { x: 1, n: 0 }, r: { n: b + a } }];
  return {
    key: `keeps${a}-${b}`, type: 'choice', answer: 'both', prompt: `The beam is level: ${equation(L, R)} Which move gets the crate alone <b>and</b> keeps the beam level?`,
    opts: { show: scale(L, R), options: shuffle(r, opts.map(({ v, label }) => ({ v, label }))) },
    wrong: v => { const o = opts.find(q => q.v === v); return { say: v === 'left' ? `The left gets ${a} lighter and the right doesn’t change, so the right side drops.` : `The left loses ${a} <i>and</i> the right gains ${a}. Now they’re ${2 * a} apart, which is worse than lifting them off one side.`, show: scale(o.l, o.r, { x }) }; },
    hints: ['Level means both sides weigh the same. What keeps that true?', `If ${a} leave the left, what has to leave the right?`],
    steps: [{ say: 'The two sides weigh the same now. Take equal weights from equal sides and they still match.', show: scale(L, R) }, { say: `So lift ${a} off both: ${equation({ x: 1 }, { n: b - a })}`, show: scale({ x: 1 }, { n: b - a }) }],
    right: `Equal sides, equal change, still equal: ${equation({ x: 1 }, { n: b - a })}`, rightShow: scale({ x: 1 }, { n: b - a }),
  };
};
const oneStep = r => { const x = int(r, 2, 9), a = int(r, 2, 8); return either({ x: 1, n: a }, { n: x + a }, x, r); };
const lots = r => { const x = int(r, 2, 6), a = int(r, 2, 4); return either({ x: a }, { n: a * x }, x, r); };
const twoStep = r => { const a = int(r, 2, 4), x = int(r, 2, 5), b = int(r, 1, 5); return either({ x: a, n: b }, { n: a * x + b }, x, r); };
const bothSides = r => {
  const c = int(r, 1, 2), a = c + int(r, 1, 2), x = int(r, 2, 6), b = int(r, 1, 4), d = (a - c) * x + b;
  return either({ x: a, n: b }, { x: c, n: d }, x, r);
};

/* ---------- older ideas inside new ones ---------- */

const weavePlaces = r => {
  const t = int(r, 2, 4) * 10, o = int(r, 1, 9), x = int(r, 1, 4) * 10 + o, b = x + t, units = b - t / 10;
  return {
    key: `tens${t}-${b}`, from: 'place-value', type: 'pad', answer: x, prompt: `A heavy one. The stones here come on strings of ten. What does ${X} weigh?`,
    opts: { show: { type: 'big', html: eq(`${hot(X)} + ${cool(t)} = ${cool(b)}`) }, lead: `${X} =` },
    wrong: v => v === b + t ? { say: `The ${t} is already on the left with the crate, so it has to come off both sides, not go on. ${v} + ${t} would be ${v + t}, not ${b}.` }
      : v === units ? { say: `You took away ${t / 10}, not ${t}. The ${t / 10} in ${t} is on the tens shelf: it means ${some(t / 10, 'string')}, or ${t} stones.`, show: { type: 'pair', items: [{ show: { type: 'stars', n: t / 10 }, caption: `${t / 10}` }, { show: { type: 'stars', n: t }, caption: `${t}` }] } }
        : { say: `Check it: ${v} + ${t} = ${v + t}, but the right side is ${b}. Take ${t / 10} strings away from ${b}; the loose stones don’t change.`, show: { type: 'stars', n: b } },
    hints: [`Same move as always: what do you lift off both sides?`, `Take ${t} from ${b}. That’s ${t / 10} strings of ten, so only the tens digit changes.`],
    steps: [{ say: `Lift ${t} off both sides. ${b} is ${some(Math.floor(b / 10), 'string')} and ${o} loose.`, show: { type: 'stars', n: b } }, { say: `${t / 10} strings go: ${eq(`${X} = ${b} − ${t} = ${x}`)}`, show: { type: 'stars', n: x } }],
    right: `${x} + ${t} = ${b}. Only the tens digit had to change.`,
  };
};
const weaveFractions = r => {
  const [n, a, b] = pick(r, [[4, 1, 3], [5, 1, 3], [5, 2, 4], [6, 1, 5], [8, 3, 5], [8, 1, 7], [6, 1, 4]]), d = b - a;
  const list = [[d, n], [a + b, n], [b, n], [d, n * 2]];
  const row = (k, m, l) => ({ k, n: m, label: l });
  return {
    key: `frac${a}-${b}-${n}`, from: 'fractions', type: 'choice', answer: `${d}/${n}`, prompt: `River stone this time, cut into pieces. ${eq(`${hot(X)} + ${frac(a, n)} = ${frac(b, n)}`)} What does ${X} weigh?`,
    opts: { options: shuffle(r, list).map(([k, m]) => ({ v: `${k}/${m}`, label: frac(k, m) })) },
    wrong: v => { const [k, m] = v.split('/').map(Number);
      return m !== n ? { say: `The pieces didn’t change size. Lifting off some ${n === 4 ? 'quarters' : 'pieces'} leaves pieces that are still ${frac(1, n)} each.`, show: { type: 'bars', rows: [row(k, m), row(d, n)] } }
        : k === b ? { say: `That’s the whole right side. ${frac(a, n)} of it is balancing the loose piece on the left.`, show: { type: 'bars', rows: [row(b, n, 'right side'), row(a, n, 'lift off')] } }
          : { say: `That adds the pieces. The ${frac(a, n)} has to come <b>off</b> both sides.`, show: { type: 'bars', rows: [row(b, n, 'right side'), row(a, n, 'lift off')] } }; },
    hints: [`It doesn’t matter that they’re fractions. What do you lift off both sides?`, `All the pieces are the same size, so just count them: ${b} pieces, take away ${a}.`],
    steps: [{ say: `Lift ${frac(a, n)} off both sides.`, show: { type: 'bars', rows: [row(b, n, 'right side'), row(a, n, 'lift off')] } }, { say: `${b} pieces take away ${a} leaves ${d}, each still ${frac(1, n)}: ${eq(`${X} = ${frac(d, n)}`)}`, show: { type: 'bars', rows: [row(d, n)] } }],
    right: `${eq(`${frac(d, n)} + ${frac(a, n)} = ${frac(b, n)}`)} The balance doesn’t care what the weights are.`,
  };
};

const challenge = [{
  key: 'swap', type: 'balance', answer: 5, auto: true,
  prompt: `The great lift has <b>two</b> unknown weights: square crates ${hot(X)} and round barrels ${hot(Y)}. A second beam nearby is level too, and shows what one barrel balances. Use it to find ${X}.`,
  opts: { left: { x: 2 }, right: { y: 1, n: 2 }, x: 5, y: 8, swap: { x: 1, n: 3 } },
  aside: { show: scale({ y: 1 }, { x: 1, n: 3 }), caption: `The second beam: ${eq(`${hot(Y)} = ${hot(X)} + ${cool(3)}`)}` },
  hints: ['The barrel is what’s in the way. The second beam tells you something that weighs exactly the same as it.', 'Swap the barrel for a crate and 3 stones. Then there’s a crate on both sides, and you know what to do about that.'],
  steps: [{ say: `The second beam says a barrel weighs the same as a crate and 3 stones. So swap it, and nothing tips: ${equation({ x: 2 }, { x: 1, n: 5 })}`, show: scale({ x: 2 }, { x: 1, n: 5 }) }, { say: `Lift 1 crate off both sides: ${equation({ x: 1 }, { n: 5 })}`, show: scale({ x: 1 }, { n: 5 }) }, { say: `So a crate is 5, and a barrel is 5 + 3 = 8. Check: two crates are 10, and a barrel and 2 stones are 8 + 2 = 10.` }],
  wrong: () => ({ say: 'The crate has to end up alone on one side, with only stones on the other.' }),
  right: `${eq(`${X} = 5`)} and ${eq(`${Y} = 5 + 3 = 8`)} Check the first beam: 2 × 5 = 10, and 8 + 2 = 10. If two things are equal, you can always put one in place of the other. That’s called <b>substitution</b>, and it cracks problems with any number of unknowns.`,
}];

export default {
  id: 'equations', title: 'Solving equations', paint: '#f0a67e', token: 'stone',
  hook: 'The great lift hangs on a sealed crate. Nobody knows what it weighs, and it’s nailed shut.',
  restored: 'The great lift is rising. Both sides agree.',
  steps: [
    { type: 'explore', part: 'A puzzle', say: `<p>The crate is nailed shut, and something heavy is inside. The beam is level. Each loose stone weighs 1.</p><p><b>Lift stones off either pan</b> (tap or drag them) until the crate sits alone and the beam is level.</p>`,
      tool: 'balance', opts: { left: { x: 1, n: 3 }, right: { n: 8 }, x: 5, tools: ['single'], ledger: false }, goal: s => s.solved,
      during: [[s => s.L.n === 0 && s.tipped > 0, 'The crate is alone, but the beam isn’t level, so it doesn’t weigh the same as what’s over there. What did you do to one side but not the other?'], [s => s.R.n < 5, 'The crate’s side is now too heavy to ever level out. Undo a step or two.'], [s => s.tipped !== 0, 'It tipped. The two sides are no longer equal. How could you level it again?'], [s => s.level && s.moves > 0, 'Level again, with fewer stones on it. Keep going.']],
      done: 'The crate weighs the same as 5 stones, so there must be <b>5</b> inside. You weighed it without opening it.' },
    { type: 'explain', part: 'Why it works', beats: [
      { say: 'The beam was level because both sides weighed the same. Take 1 off the left and they’re not the same any more. Take 1 off the right as well, and they are again.', show: scale({ x: 1, n: 3 }, { n: 8 }) },
      { say: `That’s all an <b>equation</b> is: a level beam, written down. Call the weight in the crate ${hot(X)}, because we don’t know it yet.<br>${equation({ x: 1, n: 3 }, { n: 8 })}`, show: scale({ x: 1, n: 3 }, { n: 8 }) },
      { say: `The ${eq('=')} sign doesn’t mean “here comes the answer”. It means <b>these two sides weigh the same</b>.`, show: { type: 'big', html: equation({ x: 1, n: 3 }, { n: 8 }) } },
      { say: `So there’s one rule: <b>do the same thing to both sides</b>, and it stays true.<br>${equation({ x: 1, n: 3 }, { n: 8 })}<small>lift 3 off both sides</small>${equation({ x: 1 }, { n: 5 })}`, show: scale({ x: 1 }, { n: 5 }) }] },
    { type: 'explore', part: 'Discover', say: `<p>Now there are two crates, each with the same weight inside. Nothing to lift off this time.</p><p>You have a new tool: <b>share</b> both sides into equal groups and keep just one group.</p>`,
      tool: 'balance', opts: { left: { x: 2 }, right: { n: 12 }, x: 6, tools: ['share'] }, goal: s => s.solved,
      during: [[s => s.moves > 0 && !s.solved, 'Still level, but not down to one crate yet.']],
      done: `Two crates weigh 12, so one weighs 6. We write two crates as ${hot('2' + X)}. It means 2 <b>times</b> ${X}, and sharing into 2 undoes it.` },
    { type: 'explore', part: 'Discover', say: `<p>Crates <i>and</i> loose stones. You have both tools now.</p><p><b>Try sharing first</b> and see what happens. Then find what’s in one crate.</p>`,
      tool: 'balance', opts: { left: { x: 2, n: 1 }, right: { n: 9 }, x: 4 }, goal: s => s.solved,
      during: [[s => s.L.n === 0 && !s.solved && s.level, 'Just crates on the left now. Time to share.']],
      done: 'The odd stone was in the way of sharing. It’s usually easiest to <b>lift off the loose stones first</b>, then share. Look how the lines beside the beam tell the whole story.' },
    { type: 'explain', part: 'Why it works', beats: [
      { say: `Think of it as unwrapping. ${hot('2' + X)} + ${cool(1)} was made by taking ${X}, doubling it, then adding 1.`, show: { type: 'big', html: equation({ x: 2, n: 1 }, { n: 9 }) } },
      { say: `To get back to ${X}, undo those steps in reverse. The last thing put on comes off first: take away the 1, then halve.<br>${equation({ x: 2, n: 1 }, { n: 9 })}<small>take 1 from both sides</small>${equation({ x: 2 }, { n: 8 })}<small>share both sides into 2</small>${equation({ x: 1 }, { n: 4 })}`, show: scale({ x: 1 }, { n: 4 }) },
      { say: `And you never have to wonder whether you’re right. Put 4 back in the crates: 2 × 4 + 1 = 9. Level.`, show: scale({ x: 2, n: 1 }, { n: 9 }, { tryX: 4 }) }] },
    { type: 'explore', part: 'Discover', say: `<p>Crates on <b>both</b> sides. Every crate weighs the same, so what could you lift off without tipping the beam?</p>`,
      tool: 'balance', opts: { left: { x: 3, n: 2 }, right: { x: 1, n: 8 }, x: 3 }, goal: s => s.solved,
      during: [[s => s.R.x === 0 && s.level && !s.solved, 'All the unknowns are on one side now. You’ve solved one of these before.'], [s => s.level && s.moves > 0, 'Still level. What’s in the way now?']],
      done: 'You lifted off a crate without knowing its weight. That’s fine: whatever it weighs, it’s the same on both sides.' },
    { type: 'practice', part: 'Practise', say: 'Counterweight has lifts all down the cliff. Free them one by one.' },
    { type: 'challenge', part: 'Challenge', say: 'The great lift itself.', questions: challenge },
  ],
  levels: [[oneStep, keepsLevel, oneStep], [lots], [twoStep], [bothSides]],
  weave: [weavePlaces, weaveFractions],
};
