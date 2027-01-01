// node --test tests/
// Generates thousands of questions and checks the maths independently of the lesson text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lessons as every, lesson } from '../js/lessons/index.js';
import { core } from '../js/instruments/lab.js';
import { islands, topics, topic } from '../js/world/curriculum.js';
import { picture as draw } from '../js/instruments/pictures.js';
import { rng } from '../js/engine/sketch.js';
import { adaptive } from '../js/engine/adaptive.js';
import * as progress from '../js/engine/progress.js';

// LESSONS=a,b checks just those; SHARD=1/3 checks a third, so parts can run side by side
const { LESSONS, SHARD } = process.env, [sh, of] = (SHARD ?? '1/1').split('/').map(Number);
const lessons = every.filter((l, i) => (LESSONS ? LESSONS.split(',').includes(l.id) : i % of === sh - 1));
const first = ['place-value', 'add-subtract', 'multiply-divide', 'fractions', 'equations']; // these also have tests of their own

// Many wrong answers share a picture, so each distinct one is drawn and checked once.
const drawn = new Map();
const picture = show => { if (show.type === 'pair') return show.items.map(i => picture(i.show) + i.caption).join(''); const k = JSON.stringify(show); if (!drawn.has(k)) drawn.set(k, draw(show)); return drawn.get(k); };
const seenText = new Set();
const plain = s => String(s).replace(/<[^>]+>/g, '');
const ok = (q, v) => (q.ok ? q.ok(v) : v === q.answer);
function* all(l, seeds = first.includes(l.id) ? 400 : 120) {
  for (const gens of [...l.levels, l.weave]) for (const g of gens) for (let s = 1; s <= seeds; s++) yield g(rng(s * 7919));
  for (const st of l.steps) for (const q of st.questions ?? []) yield q;
}
const clean = (s, where) => { if (seenText.has(s)) return; seenText.add(s); cleanText(s, where); };
const cleanText = (s, where) => { assert.ok(s && !/undefined|NaN|null|\[object/.test(s), `${where}: ${s}`); assert.ok(!/="[^">]*</.test(s), `${where}: markup inside a label: ${s}`); };

/** Values worth trying as wrong answers for each kind of question. */
function guesses(q) {
  if (q.type === 'choice') return q.opts.options.map(o => o.v);
  if (q.type === 'pad' && q.proof) return [...Array(25).keys(), 100, 1234, q.answer + 1, q.answer - 1, q.answer * 10, q.answer * 2, ...(q.opts.neg ? [-1, -2, -3, -7, -q.answer] : []), ...(q.opts.dec ? [0.5, 0.25, q.answer / 10] : [])].filter(v => q.opts.neg || v >= 0);
  if (q.type === 'lab') return []; // labCheck tries a wrong one
  if (q.type === 'pad') return [...Array(130).keys(), 306, 342, q.answer + 1, q.answer + 10, q.answer * 10, 1234, 9999];
  if (q.type === 'board') return [...Array(130).keys(), q.answer + 1, q.answer - 10, +String(q.answer).split('').reverse().join('')].filter(v => v >= 0);
  if (q.type === 'river') { const out = []; for (let n = q.opts.lockCuts ? q.opts.n : 1; n <= (q.opts.lockCuts ? q.opts.n : 12); n++) for (let k = 1; k <= n; k++) out.push([k, n]); return out; }
  if (q.type === 'net') { const out = []; for (let r = q.opts.lockRows ? q.opts.rows : 1; r <= (q.opts.lockRows ? q.opts.rows : 9); r++) for (let c = 1; c <= 12; c++) out.push([r, c]); return out; }
  return [];
}

for (const l of lessons) test(`${l.id}: every question is sound`, () => {
  const done = new Set();
  for (const q of all(l)) {
    if (done.has(q.key + q.type)) continue; done.add(q.key + q.type);
    const at = `${l.id} ${q.key}`;
    assert.ok(ok(q, q.answer), `${at}: own answer rejected`);
    assert.ok(q.hints.length >= 2 && q.steps.length >= 2, `${at}: needs staged hints and working`);
    for (const s of [q.prompt, q.right, ...q.hints]) clean(s, at);
    for (const s of q.steps) { clean(s.say, at); if (s.show) clean(picture(s.show), at); }
    if (q.rightShow) clean(picture(q.rightShow), at);
    if (q.opts.show) clean(picture(q.opts.show), at);
    if (!first.includes(l.id)) assert.ok(q.proof, `${at}: needs a proof`);
    if (q.proof) assert.ok(q.proof(), `${at}: proof disagrees with ${q.answer}: ${plain(q.prompt)}`);
    if (q.type === 'lab') labCheck(q, at);
    for (const s of [q.prompt, q.right, ...q.hints, ...q.steps.map(x => x.say)]) sums(s, at);
    if (q.type === 'choice') {
      const o = q.opts.options;
      assert.equal(new Set(o.map(x => x.v)).size, o.length, `${at}: duplicate options`);
      assert.equal(o.filter(x => ok(q, x.v)).length, 1, `${at}: exactly one right option`);
    }
    if (q.type === 'river') assert.ok(q.answer[1] <= 12 && q.answer[0] * q.opts.gap[1] === q.answer[1] * q.opts.gap[0], `${at}: answer fills the gap`);
    for (const v of guesses(q)) if (!ok(q, v)) {
      const w = q.wrong(v); clean(w.say, `${at} wrong ${v}`); if (w.show) clean(picture(w.show), `${at} wrong ${v}`);
      assert.ok(!/^\W*(incorrect|wrong)/i.test(plain(w.say)), `${at}: says why`);
    }
  }
});

function labCheck(q, at) { // the stated answer can be reached, and the drawing holds up on the way
  const c = core(q.opts, rng(3)); clean(picture(q.opts.scene(c.s)), at); assert.ok(!ok(q, q.opts.value(c.s)), `${at}: starts solved`);
  for (const m of [q.set, q.miss]) assert.ok(Object.entries(q.opts.params).some(([k, p]) => (m[k] ?? p.at) !== p.at), `${at}: nothing would have to be moved`);
  c.change(q.miss); assert.ok(!ok(q, q.opts.value(c.s)), `${at}: miss is right`); const w = q.wrong(q.opts.value(c.s)); clean(w.say, at);
  c.change(q.set); assert.ok(ok(q, q.opts.value(c.s)), `${at}: set is not right`); clean(picture(q.opts.scene(c.s)), at);
}
/** Every sum printed in a lesson has to be true. Reads fractions, powers and roots. */
function sums(html, at) {
  const t = String(html).replace(/<span class="frac"[^>]*><span class="hot">(.*?)<\/span><span class="cool">(.*?)<\/span><\/span>/g, ' (($1)/($2)) ').replace(/<sup>(.*?)<\/sup>/g, '^($1)').replace(/<span class="(mat|int)".*?<\/span>/g, ' @ ').replace(/<i class="var">.*?<\/i>/g, '@')
    .replace(/<(br|small|\/small|p|\/p|div|td|th)[^>]*>/g, ' ; ').replace(/<[^>]+>/g, '').replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/²/g, '^(2)').replace(/³/g, '^(3)').replace(/−/g, '-');
  const re = /[\d.()\s+×÷/^√=≈-]+/g; let m;
  while ((m = re.exec(t))) {
    const before = t.slice(0, m.index).slice(-1), after = t[m.index + m[0].length] ?? '', run = m[0].replace(/[.\s]+$/, '').replace(/^[.\s]+/, '');
    if (!/[=≈]/.test(run) || /[@\w%°$π,θ|!…]/.test(before) && !/\s$/.test(t.slice(0, m.index + 1).slice(-1) + '') && /[@%°$π,θ|!…]/.test(before) || /[a-zA-Z@]/.test(before) && !/^\s/.test(m[0])) continue;
    const parts = run.split(/([=≈])/), val = s => { const e = s.trim().replace(/\)\s*\(/g, ')*(').replace(/(\d)\s*\(/g, '$1*(').replace(/×/g, '*').replace(/÷/g, '/').replace(/√\s*(\d+\.?\d*|\([^()]*\))/g, 'Math.sqrt($1)').replace(/\^/g, '**').replace(/(^|[(+*/=-]\s*)-\s*(\d+\.?\d*)\*\*/g, '$1-1*$2**'); if (!/\d/.test(e) || /^[+*/]/.test(e)) return null; try { return Function(`return (${e})`)(); } catch { return null; } };
    for (let i = 0; i + 2 < parts.length; i += 2) {
      if (i + 3 >= parts.length && /[@a-zA-Zπ°%√θ(]/.test(after) && !/[.\s]$/.test(m[0]) || i + 3 >= parts.length && /@|π|√/.test(after)) continue;
      if (i === 0 && /(\bof|%|:)\s*$/.test(t.slice(0, m.index) + (m[0].match(/^\s*/)[0])) || i + 3 >= parts.length && /[:;%]/.test(after) && after !== ';') continue;
      if (i === 0 && /^\s*[-+×÷/]/.test(parts[0]) && /[@)\]a-zA-Z?]/.test(before)) continue;
      const a = val(parts[i]), b = val(parts[i + 2]); if (a === null || b === null || !Number.isFinite(a) || !Number.isFinite(b)) continue;
      assert.ok(Math.abs(a - b) <= (parts[i + 1] === '=' ? 1e-6 : Math.max(0.02, Math.abs(b) * 0.02)), `${at}: “${parts.slice(i, i + 3).join('').trim()}” is false`);
    }
  }
}
for (const l of lessons) test(`${l.id}: every hands-on step can be finished, and explanations hold up`, () => {
  assert.ok(l.hook && l.restored && l.levels.length >= 3 && (l.weave.length || l.id === 'place-value'), l.id); assert.ok(['star', 'wave', 'stone', 'tile'].includes(l.token));
  assert.ok(l.steps[0].type === 'explore' && l.steps.at(-1).type === 'challenge' && l.steps.at(-2).type === 'practice', `${l.id}: poke first, challenge last`);
  for (const [i, st] of l.steps.entries()) {
    const where = `${l.id} step ${i}`;
    for (const b of st.beats ?? []) { clean(b.say, where); sums(b.say, where); clean(picture(b.show), where); }
    if (st.tool !== 'lab') continue;
    clean(st.say, where); sums(st.say, where);
    for (const seed of [1, 2, 3]) {
      const c = core(st.opts, rng(seed)); clean(picture(st.opts.scene(c.s)), where); assert.ok(!st.goal(c.s), `${where}: finished before it starts`);
      const look = () => { clean(picture(st.opts.scene(c.s)), where); if (st.opts.say) { clean(st.opts.say(c.s), where); sums(st.opts.say(c.s), where); } for (const d of st.opts.drag?.(c.s) ?? []) assert.ok(d.at.every(Number.isFinite), where); };
      let done = false; for (const m of st.solve) { typeof m === 'number' ? c.act(m) : c.change(m); look(); if (st.goal(c.s)) { done = true; break; } for (const [when, say] of st.during ?? []) if (when(c.s)) clean(say, where); }
      assert.ok(done, `${where}: the listed solution does not finish it`); const said = typeof st.done === 'function' ? st.done(c.s) : st.done; clean(said, where); sums(said, where);
      for (const [k, p] of Object.entries(st.opts.params ?? {})) for (const v of [p.lo, p.hi, (p.lo + p.hi) / 2]) { c.change({ [k]: v }); look(); }
    }
  }
});

const gen = (l, s) => l.levels.flat().concat(l.weave).map(g => g(rng(s * 104729)));
const nums = s => plain(s).match(/\d+/g)?.map(Number) ?? [];
test('place value: answers match the prompts, recomputed', () => {
  for (let s = 1; s < 400; s++) for (const q of gen(lesson('place-value'), s)) {
    const p = plain(q.prompt), n = nums(q.prompt);
    if (q.key.startsWith('read')) assert.equal(q.answer, q.opts.show.n);
    if (q.key.startsWith('build')) assert.equal(q.answer, n[0]);
    if (q.key.startsWith('cmp')) assert.equal(q.answer, Math.max(...q.opts.options.map(o => o.v)));
    if (q.key.startsWith('tens')) assert.equal(q.answer * 10, n[0]);
    if (q.key.startsWith('ten') && !q.key.startsWith('tens')) assert.equal(q.answer, n[0] + 10);
    if (q.key.startsWith('over')) {
      const v = re => +(p.match(re)?.[1] ?? 0);
      assert.equal(q.answer, v(/(\d+) sheet/) * 100 + v(/(\d+) string/) * 10 + v(/(\d+) loose/), p);
    }
    if (q.key.startsWith('worth')) {
      const [num, d] = [String(n[0]), n[1]];
      assert.equal(q.answer, d * 10 ** (2 - num.indexOf(String(d))));
    }
  }
});
test('adding and subtracting: answers match the prompts, recomputed', () => {
  for (let s = 1; s < 400; s++) for (const q of gen(lesson('add-subtract'), s)) {
    const [a, b] = nums(q.prompt);
    if (q.key.startsWith('add')) assert.equal(q.answer, a + b, q.key);
    if (q.key.startsWith('sub')) { assert.equal(q.answer, a - b, q.key); assert.ok(q.answer > 0); }
    if (q.key.startsWith('strings')) assert.equal(q.answer, a + (/added/.test(q.prompt) ? 1 : -1) * b * 10);
    for (const st of q.steps) if (st.show?.counts) { // an untraded or untied heap is still the same stars
      const total = st.show.counts.reduce((t, c) => t * 10 + c, 0);
      assert.ok(q.key.startsWith('add') ? total === a + b : total === a, `${q.key} heap ${st.show.counts}`);
    }
  }
});
test('multiplying and dividing: answers match the prompts, recomputed', () => {
  for (let s = 1; s < 400; s++) for (const q of gen(lesson('multiply-divide'), s)) {
    const n = nums(q.prompt), k = q.key;
    if (k.startsWith('net')) assert.equal(q.answer, q.opts.show.rows * q.opts.show.cols);
    if (k.startsWith('mul') || k.startsWith('big')) assert.equal(q.answer, n[0] * n[1], k);
    if (k.startsWith('div') || k.startsWith('long')) assert.equal(q.answer * n[1], n[0], k);
    if (k.startsWith('left')) assert.equal(q.answer, n[0] % n[1], k);
    if (k.startsWith('share')) assert.equal(q.answer[0] * q.answer[1], n[0], k);
    if (k.startsWith('hang')) assert.deepEqual(q.answer, n);
    if (k.startsWith('torn')) assert.equal(q.answer, n[0] * n[1] - n[2]);
    if (k.startsWith('ten')) assert.equal(q.answer, n[0] * 10);
    if (q.type === 'net') assert.ok(q.answer[0] <= 9 && q.answer[1] <= 12, `${k} can be built`);
    for (const text of [q.right, ...q.steps.map(x => x.say)]) for (const [, a, op, b, c] of plain(text).matchAll(/(?<![×+−÷] )\b(\d+) ([×+−÷]) (\d+) = (\d+)/g))
      assert.equal({ '×': a * b, '+': +a + +b, '−': a - b, '÷': a / b }[op], +c, `${k}: ${plain(text)}`);
  }
  const riddle = [...Array(20).keys()].filter(v => v % 5 === 2 && v % 4 === 3); assert.deepEqual(riddle, [7]);
});
test('fractions: answers match the prompts, recomputed', () => {
  for (let s = 1; s < 400; s++) for (const q of gen(lesson('fractions'), s)) {
    if (q.key.startsWith('big')) { const [a, b] = q.opts.options.map(o => o.v.split('/').map(Number)); const w = a[0] / a[1] > b[0] / b[1] ? a : b; assert.equal(q.answer, w.join('/')); }
    if (q.key.startsWith('of')) { const [a, b, N] = q.key.slice(2).split(/[/-]/).map(Number); assert.equal(q.answer * b, N * a); assert.equal(nums(q.prompt)[0], N); }
    if (q.key.startsWith('stays')) { const [N, , b] = nums(q.prompt); assert.equal(q.answer * b, N * (b - 1)); }
    if (q.key.startsWith('tenth')) assert.equal(q.answer * 10, nums(q.prompt)[0]);
  }
});
test('equations: unique whole solution, and every step of the working keeps it', () => {
  const val = (e, x) => e.split('+').reduce((t, p) => { p = p.trim(); return t + (p.includes('x') ? (parseInt(p) || 1) * x : +p); }, 0);
  for (let s = 1; s < 400; s++) for (const q of gen(lesson('equations'), s)) {
    if (!['balance', 'pad'].includes(q.type)) continue;
    const src = q.type === 'balance' ? q.steps[0].say : q.opts.show.html;
    const [l, r] = plain(src).replace(/^.*:/, '').split('='), x = q.answer;
    assert.equal(val(l, x), val(r, x), q.key);
    assert.notEqual(val(l, x + 1) - val(r, x + 1), 0, 'unique');
    if (q.type === 'balance') assert.equal(q.opts.x, x);
    for (const st of q.steps) if (st.show?.type === 'balance') {
      const w = p => (p.x ?? 0) * x + (p.n ?? 0);
      assert.equal(w(st.show.left), w(st.show.right), `${q.key}: ${plain(st.say)}`);
      assert.ok([st.show.left, st.show.right].every(p => Number.isInteger(p.n ?? 0) && (p.n ?? 0) >= 0));
    }
    if (q.type !== 'pad' || q.from) continue;
    assert.ok(q.steps.at(-1).show.tryX === x);
  }
});
test('adding and subtracting: feedback on a wrong try never states the answer', () => {
  for (let s = 1; s < 200; s++) for (const q of gen(lesson('add-subtract'), s)) for (const v of [q.answer + 3, q.answer + 7, q.answer - 2]) if (!nums(q.prompt).includes(q.answer) && v > 0)
    assert.ok(!nums(q.wrong(v).say.replace(/\b\d+ too (few|many)/, '')).includes(q.answer), `${q.key} tried ${v}: ${plain(q.wrong(v).say)}`);
});
test('hints do not give away a typed answer', () => {
  // now and then a step on the way happens to equal the answer; a pattern of it is a leak
  for (const l of every) for (const g of [...l.levels.flat(), ...l.weave]) {
    let told = 0, n = 0, last;
    for (let s = 1; s < 60; s++) {
      const q = g(rng(s * 7919)); if (q.type !== 'pad') continue; n++;
      if (q.hints.some(h => !nums(q.prompt).includes(q.answer) && new RegExp(`(=|is) ${q.answer}\\b(?! (stone|each|string|crate))`).test(plain(h)))) { told++; last = q.key; }
    }
    assert.ok(told <= n * 0.25, `${l.id} ${g.name}: ${told} of ${n}, such as ${last}`);
  }
});

test('curriculum: dependencies exist, have no cycles, and point backwards', () => {
  assert.equal(islands.length, 10);
  const seen = new Set(), walk = (id, path) => {
    assert.ok(topic(id), `unknown ${id}`); assert.ok(!path.includes(id), `cycle ${path}`);
    if (!seen.has(id)) { topic(id).needs.forEach(n => walk(n, [...path, id])); seen.add(id); }
  };
  topics.forEach(t => walk(t.id, []));
  const order = topics.map(t => t.id);
  topics.forEach(t => t.needs.forEach(n => assert.ok(order.indexOf(n) < order.indexOf(t.id), `${t.id} needs later ${n}`)));
});
test('unlocking: finished lessons form an unbroken path, and progress persists', () => {
  const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  progress.setBuilt(['counting', ...first]); // the first five lessons, with gaps around them progress.load();
  const st = progress.status;
  assert.deepEqual(['counting', 'place-value', 'add-subtract', 'multiply-divide', 'fractions', 'equations'].map(st), ['open', 'locked', 'locked', 'locked', 'locked', 'locked']);
  progress.complete('counting'); assert.equal(st('place-value'), 'open'); assert.equal(st('fractions'), 'locked'); assert.deepEqual(progress.missing('fractions'), ['multiply-divide']);
  progress.complete('place-value', 'known'); assert.equal(st('add-subtract'), 'open'); assert.equal(st('fractions'), 'locked');
  progress.bookmark('fractions', 2); assert.equal(st('fractions'), 'open', 'a lesson already begun stays open'); progress.bookmark('fractions', 0);
  progress.complete('fractions'); assert.equal(st('equations'), 'open', 'finishing fractions vouches for adding'); assert.equal(st('add-subtract'), 'open'); delete progress.get().topics.fractions;
  progress.complete('add-subtract'); assert.equal(st('multiply-divide'), 'open'); assert.equal(st('fractions'), 'locked'); assert.equal(st('negatives'), 'sketch');
  progress.complete('multiply-divide'); assert.equal(st('fractions'), 'open'); assert.equal(st('equations'), 'locked');
  progress.complete('fractions'); assert.equal(st('equations'), 'open');
  progress.load(); assert.equal(st('place-value'), 'known'); assert.equal(st('equations'), 'open');
  assert.ok(!progress.due('fractions')); assert.ok(progress.due('fractions', Date.now() + 2 * 864e5));
  progress.complete('place-value'); assert.equal(st('place-value'), 'done');
  mem['half-drawn-world/1'] = '{broken'; progress.load(); assert.equal(st('counting'), 'open');
});
test('adaptive: climbs, holds, drops, and always ends', () => {
  const a = adaptive({ levels: 4 }); let n = 0; while (!a.done) { a.record({ unaided: true }); n++; }
  assert.equal(n, 6); assert.ok(a.mastered && a.progress === 1);
  const b = adaptive({ levels: 4, start: 3 }); b.record({}); assert.equal(b.level, 3); b.record({ shown: true }); assert.equal(b.level, 2);
  while (!b.done) b.record({ shown: true }); assert.equal(b.asked, 10); assert.equal(b.level, 1); assert.ok(!b.mastered);
});
test('curriculum: every topic has its lesson, and each opens once the ones before are done', () => {
  const ids = topics.map(t => t.id); assert.deepEqual(['counting', ...every.map(l => l.id)], ids);
  progress.reset(); progress.setBuilt(ids); for (const t of ids) { assert.equal(progress.next().id, t); progress.complete(t); } assert.equal(progress.next(), undefined);
});
