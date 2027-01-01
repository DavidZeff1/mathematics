// An optional check so nobody has to start at counting. It jumps ahead from
// landmark to landmark, and a landmark that holds vouches for all it rests on.
// At the first one that doesn't, it looks at what lies underneath, in order.
import { lessons, lesson } from '../lessons/index.js';
import { topic } from './curriculum.js';
import { frame } from '../engine/player.js';
import { mount } from '../instruments/index.js';
import { rng } from '../engine/sketch.js';
import { some } from '../engine/notation.js';

const LANDMARKS = ['place-value', 'multiply-divide', 'fractions', 'percentages', 'equations', 'pythagoras', 'quadratics', 'exponentials', 'averages', 'trig-ratios', 'derivatives', 'transformations', 'beyond'];
const WANT = ['pad', 'choice', 'river'];
const under = (id, out = new Set()) => { topic(id).needs.forEach(n => { if (!out.has(n)) { out.add(n); under(n, out); } }); return out; };

export function showPlacement(root, { go, place }) {
  const ui = frame(root, { title: 'Finding your place', paint: '#9fcfc4' }), r = rng(Date.now() % 1e9), have = new Set();
  let queue = [...LANDMARKS], digging = false, n = 0, done = 0;
  ui.$('leave').addEventListener('click', () => go('map'));
  ui.note.innerHTML = '<p>A few questions, getting steadily harder. There’s no timer and nothing to lose. If something looks unfamiliar, say so: that’s exactly what this is for.</p>';
  ui.buttons([{ id: 'begin', text: 'Begin', main: true, go: step }]); ui.rise(0);
  function draw(l) { // the two hardest levels, and nothing that solves itself on the beam
    const tries = [l.levels[l.levels.length - 2 + n], l.levels.flat()];
    for (const gens of tries) for (let k = 0; k < 40; k++) { const q = gens[Math.floor(r() * gens.length)](r); if (WANT.includes(q.type)) return q; }
  }
  function answer(right) {
    const id = queue[0]; done++;
    if (!right) {
      if (digging) return end();
      const below = under(id); digging = true; n = 0; queue = lessons.map(l => l.id).filter(k => below.has(k) && !have.has(k));
    } else if (++n === 2) { n = 0; queue.shift(); if (lesson(id)) have.add(id); under(id).forEach(k => lesson(k) && have.add(k)); queue = queue.filter(k => !have.has(k)); }
    step();
  }
  function step() {
    if (!queue.length) return end();
    const l = lesson(queue[0]), q = draw(l); let value = null;
    ui.part(l.title); ui.rise(Math.min(0.95, done / (LANDMARKS.length * 2)));
    ui.note.innerHTML = `<p>${q.prompt}</p>`; ui.stage.innerHTML = ''; ui.stage.question = q;
    mount(q.type, ui.stage, q.opts, s => { value = s.value; ui.$('check').disabled = value === null; });
    ui.buttons([{ id: 'check', text: 'That’s my answer', main: true, off: true, go: () => answer(q.ok ? q.ok(value) : value === q.answer) }, { id: 'unsure', text: 'I’m not sure', go: () => answer(false) }]);
    ui.top();
  }
  function end() {
    const known = lessons.map(l => l.id).filter(k => have.has(k)), nx = lessons.find(l => !have.has(l.id)); ui.stage.innerHTML = ''; ui.stage.question = null; ui.part(''); ui.rise(known.length / lessons.length);
    const names = known.map(k => `<b>${topic(k).name.toLowerCase()}</b>`).join(' and ');
    ui.note.innerHTML = nx ? `<p>${known.length ? `You already have ${known.length > 2 ? some(known.length, 'topic') : names}, so that part of the world gets its colour back.` : 'Nothing to skip, and nothing lost.'}</p><p>A good place for you to start is <b>${nx.title.toLowerCase()}</b>. You can take any lesson again from the map.</p>`
      : '<p>You know everything on the map, so the whole world gets its colour back. Each lesson still ends in a challenge that may surprise you.</p>';
    ui.buttons([{ id: 'finish', text: 'To the map', main: true, go: () => place(known) }]);
  }
}
