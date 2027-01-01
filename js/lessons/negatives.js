import { int, pick, hot, cool, eq, N, br, pm, big, line, table, num, choose, lab, why, practise, challenge, pair } from './kit.js';

const L = o => line(-10, 10, { every: 2, ...o });
const hop = (a, b, l) => L({ hops: [[a, b, l]], marks: [[b, '', 'yellow']] });
const nz = (r, lo, hi) => { let n; do n = int(r, lo, hi); while (!n); return n; };
const walk = (a, b) => { let p = a; for (let i = 0; i < Math.abs(b); i++) p += Math.sign(b); return p; };

const tide = r => {
  const a = int(r, -4, 6), b = -int(r, 3, 6), c = a + b;
  return num({ key: `tide${a},${b}`, prompt: `The river gauge reads ${cool(N(a))}. Overnight the water falls by ${hot(-b)}. What does it read now?`, show: L({ marks: [[a, 'now']] }), answer: c, neg: true, lead: 'gauge',
    slips: [[a - b, `That’s the water <i>rising</i> by ${-b}. Falling moves left along the line.`, hop(a, a - b, `+${-b}`)], [-c, `The distance from zero is right, but check which side of zero you end up on.`, L({ marks: [[a, 'start']] })]],
    other: v => [`Start at ${N(a)} and count ${-b} steps to the left, one at a time. You won’t land on ${N(v)}.`, L({ marks: [[a, 'start']] })],
    hints: ['Falling is moving left. Put your finger on the starting mark.', a > 0 && c < 0 ? `It takes ${a} to get down to zero. How much of the fall is left after that?` : `Count ${-b} marks to the left from ${N(a)}.`],
    steps: [[`Start at ${N(a)} and go ${-b} to the left.`, hop(a, c, `−${-b}`)], `You land on ${cool(N(c))}: ${eq(`${N(a)} − ${-b} = ${N(c)}`)}`], yes: `${eq(`${N(a)} − ${-b} = ${N(c)}`)}`, rightShow: hop(a, c, `−${-b}`), proof: () => walk(a, b) === c });
};
const colder = r => {
  const a = -int(r, 2, 9); let b; do b = int(r, -9, 3); while (b === a); const lo = Math.min(a, b), hi = Math.max(a, b);
  return choose(r, { key: `cold${a},${b}`, prompt: 'Two gauges along the river. Which one reads <b>lower</b>?', yes: N(lo),
    no: [[N(hi), `${N(hi)} is further right on the line, so it’s higher.${hi < 0 ? ` A bigger number after the minus sign means further <i>below</i> zero.` : ''}`, L({ marks: [[a, N(a)], [b, N(b), 'cool']] })]],
    hints: ['Picture both on a line. Lower means further left.', 'How far below zero is each one?'], steps: [['Put both on the line.', L({ marks: [[a, N(a)], [b, N(b), 'cool']] })], `${N(lo)} is further left, so it’s lower.`], right: `${eq(`${N(lo)} &lt; ${N(hi)}`)} The small end of the sign points at the smaller number.`, rightShow: L({ marks: [[a, N(a)], [b, N(b), 'cool']] }), proof: () => lo < hi });
};
const adding = r => {
  const a = nz(r, -7, 7), b = -int(r, 2, 8), c = a + b;
  return num({ key: `add${a},${b}`, prompt: `What is ${eq(`${N(a)} + ${br(b)}`)}? Adding ${N(b)} is the same as tying on ${-b} stones.`, show: big(`${N(a)} + ${br(b)}`), answer: c, neg: true,
    slips: [[a - b, `That adds ${-b}. But ${N(b)} is ${-b} stones, and stones pull you down.`, L({ marks: [[a, 'start']] })], [-c, 'Right distance from zero, wrong side. Which pulls harder here, up or down?'], [Math.abs(a) - b, 'That ignores the minus signs and adds the sizes. Follow the movement on the line instead.']],
    other: () => [`Start at ${N(a)}. Adding a negative moves left, ${-b} steps.`, L({ marks: [[a, 'start']] })],
    hints: ['Do stones move the basket up or down?', `Start at ${N(a)} and move ${-b} to the left.`], steps: [[`Start at ${N(a)}; ${-b} stones pull down ${-b}.`, c >= -10 ? hop(a, c, N(b)) : undefined], `${eq(`${N(a)} + ${br(b)} = ${N(c)}`)}`], yes: `${eq(`${N(a)} + ${br(b)} = ${N(a)} − ${-b} = ${N(c)}`)}`, proof: () => walk(a, b) === c });
};
const takingAway = r => {
  const a = int(r, -6, 5), b = -int(r, 2, 6), c = a - b;
  return num({ key: `sub${a},${b}`, prompt: `What is ${eq(`${N(a)} − ${br(b)}`)}? You’re cutting <b>away</b> ${-b} stones.`, show: big(`${N(a)} − ${br(b)}`), answer: c, neg: true,
    slips: [[a + b, `That ties on ${-b} more stones. Here they’re being cut off, and a basket that loses stones goes up.`], [-c, 'Check the direction. Does losing stones lift the basket or sink it?']],
    other: () => [`The basket floats at ${N(a)} and loses ${-b} stones. Each one lost lifts it by 1.`, L({ marks: [[a, 'start']] })],
    hints: ['What happens to a balloon basket when you cut off a stone?', `It rises by ${-b}. Start from ${N(a)}.`], steps: [[`Losing ${-b} stones lifts the basket ${-b}.`, hop(a, Math.min(c, 10), `+${-b}`)], `${eq(`${N(a)} − ${br(b)} = ${N(a)} + ${-b} = ${N(c)}`)}`], yes: `${eq(`${N(a)} − ${br(b)} = ${N(a)} + ${-b} = ${N(c)}`)} Taking away a negative is the same as adding.`, proof: () => walk(a, -b) === c });
};
const times = r => {
  const a = nz(r, -9, 9), b = a < 0 ? nz(r, -9, 9) : -int(r, 2, 9), c = a * b, same = (a < 0) === (b < 0);
  return num({ key: `mul${a},${b}`, prompt: `What is ${eq(`${N(a)} × ${br(b)}`)}?`, show: big(`${N(a)} × ${br(b)}`), answer: c, neg: true,
    slips: [[-c, `The size is right. Each minus sign turns you to face the other way along the line. Here there ${same ? 'are two, so you turn twice' : 'is one, so you turn once'}.`], [a + b, 'That’s the two added together. This is multiplying.']],
    other: () => `Work out ${Math.abs(a)} × ${Math.abs(b)} first. Then think about which way the signs leave you facing.`,
    hints: ['Forget the signs for a moment and multiply the sizes.', 'Every minus sign turns you round. How many turns are there, and which way do you end up facing?'],
    steps: [`The sizes: ${eq(`${Math.abs(a)} × ${Math.abs(b)} = ${Math.abs(c)}`)}`, `${same ? 'Two turns (or none) leave you facing the way you began, so it’s positive' : 'One turn leaves you facing backwards, so it’s negative'}: ${cool(N(c))}.`], yes: `${eq(`${N(a)} × ${br(b)} = ${N(c)}`)}`,
    proof: () => { let t = 0; for (let i = 0; i < Math.abs(a); i++) t = a > 0 ? t + b : t - b; return t === c; } });
};
const dividing = r => {
  const b = nz(r, -8, 8), q = nz(r, -9, 9), a = b * q;
  if (a > 0 && b > 0) return dividing(r);
  return num({ key: `div${a},${b}`, prompt: `What is ${eq(`${N(a)} ÷ ${br(b)}`)}?`, show: big(`${N(a)} ÷ ${br(b)}`), answer: q, neg: true, slips: [[-q, `Test it by multiplying back: ${eq(`${N(-q)} × ${br(b)} = ${N(-a)}`)}. You want ${N(a)}.`]],
    other: v => `Multiply back to check: ${N(v)} × ${br(b)} is ${N(v * b)}, and it should be ${N(a)}.`, hints: [`Dividing undoes multiplying. What times ${br(b)} makes ${N(a)}?`, `The size is ${Math.abs(a)} ÷ ${Math.abs(b)}. Then choose the sign that makes the multiplication work.`],
    steps: [`Find the number that makes ? × ${br(b)} = ${N(a)}.`, `${eq(`${N(q)} × ${br(b)} = ${N(a)}`)} so the answer is ${cool(N(q))}.`], yes: `${eq(`${N(a)} ÷ ${br(b)} = ${N(q)}`)} because ${N(q)} × ${br(b)} = ${N(a)}.`, proof: () => q * b === a });
};
const lift = r => {
  const s = int(r, 21, 58), up = s + int(r, 11, 39), c = up - s;
  return num({ key: `lift${s},${up}`, from: 'add-subtract', prompt: `A lift cage hangs ${s} metres below the river bank, at ${eq(N(-s))}. It’s winched up ${up} metres. Where does it stop?`, answer: c, neg: true, unit: 'm',
    slips: [[-s - up, 'That goes further down. Up is the positive direction.'], [s + up, `It starts <i>below</i> the bank, so the first ${s} metres only bring it level.`], [-c, `It’s raised more than ${s}, so it passes the bank. Which side is it on now?`]], other: () => `The first ${s} metres bring it up to the bank. What’s left of the ${up} goes above it.`,
    hints: [`How much of the ${up} gets used just reaching the bank?`, `Work out ${up} − ${s} on the shelves.`], steps: [`${s} metres bring it to 0.`, `${eq(`${up} − ${s} = ${c}`)} metres are left, so it stops at ${cool(c)}.`], yes: `${eq(`${N(-s)} + ${up} = ${c}`)}`, proof: () => c + s === up });
};
const dives = r => {
  const a = int(r, 3, 9), b = int(r, 3, 9);
  return num({ key: `dive${a}x${b}`, from: 'multiply-divide', prompt: `A diver goes down in ${hot(a)} stages of ${cool(b)} metres each, starting at the surface, 0. What does the depth gauge read? (Below the surface is negative.)`, answer: -a * b, neg: true, unit: 'm',
    slips: [[a * b, 'That’s the right distance, above the water. Below the surface is negative.'], [-(a + b), `That adds one stage to the number of stages. It’s ${a} stages of ${b} each.`]], other: () => `It’s ${a} equal hops of ${b}, all downwards.`,
    hints: ['Equal stages: that’s a net on its side.', `How much is ${a} × ${b}, and which side of zero is it?`], steps: [`${eq(`${a} × ${b} = ${a * b}`)} metres in all.`, `Downwards, so the gauge reads ${cool(N(-a * b))}.`], yes: `${eq(`${a} × ${br(-b)} = ${N(-a * b)}`)}`, proof: () => Array(a).fill(-b).reduce((t, x) => t + x, 0) === -a * b });
};

const basket = (v, down) => ({ type: 'plane', x: [-7, 7], y: [-4, 10], h: 330, axes: false, label: `A basket at ${v} with 6 balloons and ${down} stones`, items: [
  ...Array.from({ length: 11 }, (_, i) => i - 3).flatMap(k => [{ seg: [-6, k, -5.6, k], w: k ? 1.5 : 3 }, { txt: [-6.7, k, N(k)], size: 14, cls: k === v ? 'bold' : '' }]), { seg: [-6, -3.5, -6, 7.6], w: 2.4 }, { seg: [-5.4, v, -1, v], dash: true, w: 1.5 },
  ...[0, 1, 2, 3, 4, 5].flatMap(i => [{ seg: [(i - 2.5) * 0.35, v + 0.5, (i - 2.5) * 0.8, v + 1.7], w: 1.2 }, { circ: [(i - 2.5) * 0.8, v + 2 + (i % 2) * 0.5, 0.42], c: 'cool', w: 1.6 }]), { poly: [[-1, v + 0.5], [1, v + 0.5], [0.8, v - 0.5], [-0.8, v - 0.5]], c: 'yellow' },
  ...Array.from({ length: down }, (_, i) => ({ circ: [2.2 + (i % 3) * 0.95, v + 0.4 - Math.floor(i / 3) * 0.95, 0.4], c: 'hot', w: 1.6 })), ...(down ? [{ seg: [1, v, 1.8, v + 0.2], w: 1.4 }] : [])] });
export default {
  id: 'negatives', title: 'Negative numbers', paint: '#9fcfc4', token: 'wave',
  hook: 'The river gauge stops at zero. The river doesn’t.', restored: 'The gauge reads below zero now, and the river has somewhere to go.',
  steps: [
    lab('A puzzle', '<p>The water stands at 3. During the night it <b>falls by 5</b>.</p><p>Drag the marker to where the water ends up. The gauge has nothing written past zero.</p>',
      { params: { x: { label: 'Water level', lo: -6, hi: 6, at: 3, show: v => (v < 0 ? '?' : v) } }, scene: s => line(-6, 6, { marks: [[s.x, '']], hops: s.x < 3 ? [[3, s.x, `${3 - s.x} down`]] : [], names: Object.fromEntries([1, 2, 3, 4, 5, 6].map(k => [`−${k}`, '?'])) }), drag: s => [{ at: [s.x, 0], to: x => ({ x }) }] },
      s => s.x === -2, 'Three steps used up everything there was. The last two went <b>past</b> zero. People refused to believe in numbers down here for centuries, but you just stood on one.', [{ x: 0 }, { x: -2 }], [[s => s.x < -2, 'That’s more than 5. Count the hops from 3.'], [s => s.x === 0, 'Zero, and you’ve only gone down 3. There are 2 more to go.']]),
    why([`The line simply carries on. Two steps past zero is called ${cool('−2')}, “negative two”.`, hop(3, -2, '−5')], [`Right is higher and left is lower, always. So ${eq('−5')} is <b>lower</b> than ${eq('−2')}, even though 5 looks bigger than 2. It’s further below zero.`, L({ marks: [[-5, '−5', 'hot'], [-2, '−2']] })]),
    lab('Discover', '<p>A basket hangs from balloons. Each balloon lifts it by 1 and each stone pulls it down by 1. It’s floating at 1.</p><p><b>Raise it to 5</b>. You’re out of spare balloons.</p>',
      { extra: { down: 5 }, params: {}, actions: [{ label: 'Cut off a stone', when: s => s.down > 0, run: s => ({ down: s.down - 1 }) }, { label: 'Tie on a stone', when: s => s.down < 8, run: s => ({ down: s.down + 1 }) }], scene: s => basket(6 - s.down, s.down), say: s => `6 balloons, ${s.down} ${s.down === 1 ? 'stone' : 'stones'}: floating at <b>${N(6 - s.down)}</b>` },
      s => s.down === 1, 'You went <b>up</b> by taking something <b>away</b>. Each stone counts as −1, so taking away four of them lifted the basket by 4.', [0, 0, 0, 0], [[s => s.down > 5, 'Tying stones on sinks it.']]),
    why([`A balloon is ${cool('+1')} and a stone is ${hot('−1')}. Tying on 3 stones: ${eq(`1 + ${hot('(−3)')} = −2`)}<br>That’s the same as going down 3.`, hop(1, -2, '−3')], [`Cutting off 3 stones: ${eq(`1 − ${hot('(−3)')} = 4`)}<br>That’s the same as going <b>up</b> 3. Taking away a negative is adding.`, hop(1, 4, '+3')]),
    lab('Discover', `<p>Now multiplying. This arrow shows ${eq('k × 2')}.</p><p><b>Slide k from 3 down to −3</b> and watch what happens as it passes zero.</p>`,
      { params: { k: { label: 'k =', lo: -3, hi: 3, at: 3 } }, scene: s => L({ hops: s.k ? [[0, s.k * 2, '']] : [], marks: [[s.k * 2, '']] }), say: s => eq(`${N(s.k)} × 2 = ${N(s.k * 2)}`) },
      s => s.k === -3, `6, 4, 2, 0, −2, −4, −6. Each step down in ${eq('k')} takes off another 2, and zero doesn’t stop it. The minus sign turned the arrow round.`, [{ k: 1 }, { k: -1 }, { k: -3 }]),
    why([`So multiplying by a negative <b>turns you to face the other way</b>. Do it twice and you’re facing forwards again.<br>${eq('−3 × 2 = −6')}<br>${eq('−3 × (−2) = 6')}`, table(['k', 'k × (−2)'], [[2, '−4'], [1, '−2'], [0, '0'], ['−1', '2'], ['−2', '4'], ['−3', '6']], [[5, 1]])], ['Follow the right-hand column down. It climbs by 2 every time, so after −4, −2, 0 it has to go on to 2, 4, 6. Two negatives making a positive isn’t a rule someone invented. It’s the only answer that keeps the pattern going.', table(['k', 'k × (−2)'], [[2, '−4'], [1, '−2'], [0, '0'], ['−1', '2'], ['−2', '4'], ['−3', '6']], [[3, 1], [4, 1], [5, 1]])]),
    practise('Readings are coming in from all along the river, above zero and below.'),
    challenge('The whole gauge at once.', num({ key: 'sum', prompt: `Add up <b>every</b> whole number from ${hot('−10')} all the way to ${cool('12')}. There’s no need to do it in order.`, answer: 23, neg: true, show: line(-10, 12, { every: 2 }),
      slips: [[78, 'That’s 1 to 12 added up. The negatives pull the total back down.'], [22, 'So close. Look again at which numbers have a partner, and which don’t.'], [12, '12 has no partner to cancel it. Is it the only one?'], [0, 'Everything would cancel if the two ends matched. They don’t quite.']], other: () => ['Look for pairs that cancel out. What does −7 add to, to make nothing?', line(-10, 12, { every: 2, marks: [[-7, '−7'], [7, '7']] })],
      hints: ['What do −1 and 1 make together? And −2 and 2?', 'Every number from −10 to −1 has a partner on the other side that cancels it. Which numbers are left without one?'], steps: [['−10 cancels 10, −9 cancels 9, and so on down to −1 and 1.', line(-10, 12, { every: 2, hops: [[-10, 10, 'cancel']] })], `Only 11 and 12 are left: ${eq('11 + 12 = 23')}`], yes: 'Ten pairs vanish, and only 11 and 12 are left standing. Spotting what cancels is worth more than adding quickly.', proof: () => { let t = 0; for (let i = -10; i <= 12; i++) t += i; return t === 23; } })),
  ],
  levels: [[tide, colder, tide], [adding, takingAway], [times, dividing]], weave: [lift, dives],
};
