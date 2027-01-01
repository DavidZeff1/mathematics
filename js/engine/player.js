// Plays any lesson. It knows nothing about a particular topic: it walks the
// steps in the lesson file and hands each tool to js/instruments.
import { mount } from '../instruments/index.js';
import { picture } from '../instruments/pictures.js';
import { adaptive } from './adaptive.js';
import { rng, wren, star, round, smooth, print, stroke, poly } from './sketch.js';
import { sound } from './sound.js';
import { still } from './motion.js';
import * as progress from './progress.js';

const TOKENS = {
  star: i => print(star(15, 15, 12, i + 2), 'w-star', { off: 1.5, w: 1.8 }),
  wave: i => print(smooth([[1, 12], [8, 8], [15, 12], [22, 8], [29, 12], [29, 21], [22, 18], [15, 22], [8, 18], [1, 22]], { closed: true }), 'w-water', { off: 1.5, w: 1.8 }),
  tile: i => { const d = poly([[4, 5], [26, 4], [25, 26], [5, 25]], { seed: i + 2 }); return print(d, 'w-slab', { off: 1.5, w: 1.8 }); },
  stone: i => print(round(15, 16, 11, 10, i * 3 + 1), 'w-stone', { off: 1.5, w: 1.8 }),
};
const correct = (q, v) => (q.ok ? q.ok(v) : v === q.answer);

export function frame(root, { title, paint, back = 'Map' }) {
  root.innerHTML = `<section class="lesson" style="--wash:${paint}"><svg class="drafting" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="plot" d="M0 300H1200M0 620H1200M780 0V800M240 0V800M0 760L1200 90${round(780, 300, 250)}${round(780, 300, 390)}${round(240, 620, 150)}"/></svg><div class="wash" aria-hidden="true"></div>
    <header class="bar"><button class="btn quiet" id="leave">← ${back}</button><h1>${title}</h1><p class="part" id="part"></p></header>
    <main class="sheet"><div class="note">${wren()}<div class="words" id="note" tabindex="-1"></div></div>
      <div class="stage" id="stage"></div>
      <div class="reply"><div id="reply" aria-live="polite"></div><div class="actions" id="actions"></div></div></main></section>`;
  const $ = id => root.querySelector('#' + id), wash = root.querySelector('.wash');
  return {
    $, note: $('note'), stage: $('stage'), reply: $('reply'), actions: $('actions'),
    rise: f => wash.style.setProperty('--rise', `${Math.round(8 + f * 92)}%`),
    part: s => { $('part').textContent = s ?? ''; },
    say(html, cls = '') { $('reply').innerHTML = html ? `<div class="says ${cls}">${html}</div>` : ''; if (html) this.show(); },
    /** keep new words on screen on a phone without jumping the page about */
    show() { requestAnimationFrame(() => root.querySelector('.reply').scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' })); },
    buttons(list) {
      $('actions').innerHTML = '';
      for (const { id, text, main, off, go } of list) {
        const b = document.createElement('button'); b.className = `btn ${main ? 'main' : ''}`; b.id = id; b.innerHTML = text; b.disabled = !!off; b.addEventListener('click', go); $('actions').append(b);
      }
    },
    top() { scrollTo({ top: 0 }); $('note').focus({ preventScroll: true }); },
  };
}

/** Ask one question. Calls done({unaided, shown}) once it has been settled. */
export function ask(ui, q, done, { intro = '', last = 'Continue' } = {}) {
  let value = null, tries = 0, hints = 0, shown = false, tool;
  ui.note.innerHTML = `${intro}<p>${q.prompt}</p>`;
  ui.stage.innerHTML = q.aside ? `<figure class="aside">${picture(q.aside.show)}<figcaption>${q.aside.caption}</figcaption></figure>` : '';
  ui.stage.question = q; ui.say('');
  const settle = (words, show) => { tool.lock(); ui.say(`<p>${words}</p>${show ? picture(show) : ''}`, 'right'); ui.buttons([{ id: 'next', text: last, main: true, go: () => done({ unaided: !tries && !hints && !shown, shown }) }]); ui.$('next').focus({ preventScroll: true }); };
  const check = () => {
    if (value === null) return;
    if (correct(q, value)) { sound.settle(); return settle(q.right, q.rightShow); }
    tries++; sound.tip(); tool.reveal?.();
    const w = q.wrong(value);
    ui.say(`<p>${w.say}</p>${w.show ? picture(w.show) : ''}<p class="again">Have another go${hints < 2 ? ', or take a hint' : ''}.</p>`, 'off');
    if (q.type !== 'balance') ui.$('check').disabled = true;
  };
  const hint = () => { ui.say(`<p>${q.hints[hints]}</p>`, 'hint'); hints++; bar(); };
  const working = (i = 0) => {
    shown = true; tool.lock();
    ui.say(q.steps.slice(0, i + 1).map((s, j) => `<div class="step"><p>${s.say}</p>${s.show && (j === i || q.steps.length < 3) ? picture(s.show) : ''}</div>`).join(''), 'hint');
    ui.buttons([i < q.steps.length - 1 ? { id: 'step', text: 'Next step', main: true, go: () => working(i + 1) } : { id: 'next', text: last, main: true, go: () => done({ shown: true }) }]);
  };
  const bar = () => ui.buttons([
    ...(q.auto ? [] : [{ id: 'check', text: q.type === 'river' ? 'Let the water in' : 'Check', main: true, off: value === null, go: check }]),
    hints < q.hints.length ? { id: 'hint', text: hints ? 'Another hint' : 'Hint', go: hint } : { id: 'work', text: 'Show me how', go: () => working() }]);
  tool = mount(q.type, ui.stage, q.opts, s => {
    value = s.value === undefined ? null : s.value;
    if (q.type === 'board' && !value) value = null;
    if (q.auto && value !== null && correct(q, value)) return check();
    const c = ui.$('check'); if (c) c.disabled = value === null;
  });
  bar(); ui.top();
  const enter = e => {
    if (ui.stage.question !== q || !ui.stage.isConnected) return removeEventListener('keydown', enter);
    if (e.key === 'Enter' && !e.target.closest?.('button,input')) ui.$('check')?.click();
  };
  addEventListener('keydown', enter);
}

/** Pick a question at this level, avoiding ones just seen. */
export function draw(r, gens, recent) {
  let q; for (let i = 0; i < 30; i++) { q = gens[Math.floor(r() * gens.length)](r); if (!recent.includes(q.key)) break; }
  recent.push(q.key); if (recent.length > 8) recent.shift();
  return q;
}

export function play(root, lesson, { onLeave, onDone, review = false }) {
  const ui = frame(root, lesson), r = rng(Date.now() % 1e9), recent = [];
  const steps = review ? [{ type: 'practice', part: 'Another look', say: 'A few more, mixed up, to keep this one sharp.' }] : lesson.steps;
  const weight = s => (s.type === 'practice' ? 4 : 1), total = steps.reduce((n, s) => n + weight(s), 0);
  let i = review ? 0 : Math.min(progress.bookmarked(lesson.id), steps.length - 1);
  const rise = f => ui.rise((steps.slice(0, i).reduce((n, s) => n + weight(s), 0) + f * weight(steps[i])) / total);
  const next = () => { i++; if (i >= steps.length) { ui.rise(1); return onDone(); } if (!review) progress.bookmark(lesson.id, i); run(); };
  ui.$('leave').addEventListener('click', onLeave);

  function run() {
    const s = steps[i]; rise(0); ui.part(s.part); ui.stage.question = null; ui.stage.step = i;
    ({ explore, explain, practice, challenge })[s.type](s);
  }
  function explore(s) {
    let finished = false, said = null, tool;
    ui.note.innerHTML = s.say; ui.stage.innerHTML = ''; ui.say(''); ui.buttons([]);
    tool = mount(s.tool, ui.stage, s.opts, state => {
      if (finished) return;
      if (s.goal(state)) {
        finished = true; tool.lock(); rise(0.8); sound.settle();
        ui.say(`<p>${typeof s.done === 'function' ? s.done(state) : s.done}</p>`, 'right');
        ui.buttons([{ id: 'next', text: 'Continue', main: true, go: next }]);
        return;
      }
      const hit = s.during?.find(([when]) => when(state));
      if (hit?.[1] !== said) { said = hit?.[1]; ui.$('reply').innerHTML = said ? `<div class="says">${said}</div>` : ''; if (said) ui.show(); }
    });
    ui.top();
  }
  function explain(s) {
    let b = 0;
    const show = () => {
      ui.note.innerHTML = `<div class="beat">${s.beats[b].say}</div>`; ui.stage.innerHTML = `<div class="shown">${picture(s.beats[b].show)}</div>`; ui.say(''); rise(b / s.beats.length);
      ui.buttons([{ id: 'next', text: 'Continue', main: true, go: () => { if (++b < s.beats.length) show(); else next(); } }, ...(b ? [{ id: 'back', text: 'Back', go: () => { b--; show(); } }] : [])]);
      ui.top();
    };
    show();
  }
  function practice(s) {
    const a = adaptive({ levels: lesson.levels.length, cap: review ? 5 : 10, start: review ? 2 : 1 });
    let good = 0, settled = 0;
    const strip = () => `<div class="mend" aria-hidden="true">${Array.from({ length: 10 }, (_, k) => `<svg viewBox="0 0 30 30" class="${k < good ? 'on' : ''}">${TOKENS[lesson.token](k)}</svg>`).join('')}</div>`;
    const step = () => {
      if (a.done) return wind();
      // every third question puts an older idea inside this one
      const old = settled % 3 === 2 && lesson.weave.length, q = draw(r, old ? lesson.weave : lesson.levels[a.level - 1], recent);
      ask(ui, q, res => {
        settled++;
        if (old) progress.reviewed(q.from, res.unaided); else a.record(res);
        good = Math.max(Math.min(9, good + 1), Math.round(a.progress * 10));
        rise(a.progress); step();
      }, { intro: (settled ? '' : `<p>${s.say}</p>`) + strip() });
    };
    const wind = () => {
      if (review) { progress.reviewed(lesson.id, a.mastered || a.level >= 3); return next(); }
      if (a.mastered) return next();
      ui.stage.question = null;
      ui.note.innerHTML = '<p>That’s ten worked through.</p><p>You can keep practising, look back at how it works, or carry on. You can come back from the map at any time.</p>';
      ui.stage.innerHTML = ''; ui.say('');
      ui.buttons([{ id: 'more', text: 'Keep practising', main: true, go: () => practice(s) }, { id: 'again', text: 'See how it works again', go: () => { i = steps.findIndex(q => q.type === 'explain'); run(); } }, { id: 'next', text: 'Carry on', go: next }]);
    };
    step();
  }
  function challenge(s) {
    let n = 0;
    const step = () => ask(ui, s.questions[n], () => { n++; rise(n / s.questions.length); n < s.questions.length ? step() : next(); }, { intro: n ? '' : `<p class="lead">${s.say}</p>`, last: n === s.questions.length - 1 ? 'See what it repaired' : 'Continue' });
    step();
  }
  run();
}
