// An optional check so nobody has to start at counting. Two questions a topic,
// in order; it stops at the first topic that isn't solid yet.
import { lessons } from '../lessons/index.js';
import { topic } from './curriculum.js';
import { frame } from '../engine/player.js';
import { mount } from '../instruments/index.js';
import { rng } from '../engine/sketch.js';
import { some } from '../engine/notation.js';

const WANT = ['pad', 'choice'];
export function showPlacement(root, { go, place }) {
  const ui = frame(root, { title: 'Finding your place', paint: '#9fcfc4' }), r = rng(Date.now() % 1e9), known = [];
  let t = 0, n = 0;
  ui.$('leave').addEventListener('click', () => go('map'));
  ui.note.innerHTML = '<p>A few questions, getting steadily harder. There’s no timer and nothing to lose. If something looks unfamiliar, say so: that’s exactly what this is for.</p>';
  ui.buttons([{ id: 'begin', text: 'Begin', main: true, go: step }]); ui.rise(0);
  function draw(l) { // the two hardest levels, and nothing that solves itself on the beam
    const gens = l.levels[l.levels.length - 2 + n]; let q;
    do q = gens[Math.floor(r() * gens.length)](r); while (!WANT.includes(q.type) && !(q.type === 'river'));
    return q;
  }
  function step() {
    if (t >= lessons.length) return end();
    const l = lessons[t], q = draw(l); let value = null;
    ui.part(l.title); ui.rise((t * 2 + n) / (lessons.length * 2));
    ui.note.innerHTML = `<p>${q.prompt}</p>`; ui.stage.innerHTML = ''; ui.stage.question = q;
    const answer = right => { if (!right) return end(); if (++n === 2) { known.push(l.id); t++; n = 0; } step(); };
    mount(q.type, ui.stage, q.opts, s => { value = s.value; ui.$('check').disabled = value === null; });
    ui.buttons([{ id: 'check', text: 'That’s my answer', main: true, off: true, go: () => answer(q.ok ? q.ok(value) : value === q.answer) }, { id: 'unsure', text: 'I’m not sure', go: () => answer(false) }]);
    ui.top();
  }
  function end() {
    const nx = lessons[known.length]; ui.stage.innerHTML = ''; ui.stage.question = null; ui.part(''); ui.rise(known.length / lessons.length);
    const names = known.map(k => `<b>${topic(k).name.toLowerCase()}</b>`).join(' and ');
    ui.note.innerHTML = nx ? `<p>${known.length ? `You already have ${known.length > 2 ? some(known.length, 'topic') : names}, so that part of the world gets its colour back.` : 'Nothing to skip, and nothing lost.'}</p><p>A good place for you to start is <b>${nx.title.toLowerCase()}</b>. You can take any lesson again from the map.</p>`
      : '<p>You know everything drawn so far, so the whole lower world gets its colour back. Each lesson still ends in a challenge that may surprise you.</p>';
    ui.buttons([{ id: 'finish', text: 'To the map', main: true, go: () => place(known) }]);
  }
}
