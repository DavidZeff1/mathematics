// The world. It is both the way in to each lesson and the record of progress.
import { islands, topic, islandOf } from './curriculum.js';
import { isle, star, print, smooth, stroke, round } from './art.js';
import { rng, wren } from '../engine/sketch.js';
import * as progress from '../engine/progress.js';
import { lesson } from '../lessons/index.js';
import { sound, soundOn, setSound } from '../engine/sound.js';
import { wait, still } from '../engine/motion.js';

// bottom (night) to top (daybreak)
const SKY = ['#17616e', '#2b7f88', '#4b9b9b', '#74b5a6', '#a3cbb0', '#d3d9b2', '#f2d9a3', '#f6c193', '#f3a587', '#ee8b78'];
const GREY = ['#bfc3c1', '#c5c9c7', '#cbcecc', '#d0d3d1', '#d4d7d5', '#d8dbd8', '#dcdfdc', '#dfe2df', '#e3e5e2', '#e7e9e6'];
const WIDE = { w: 1200, gap: 212, x: [330, 850, 400, 890, 320, 800, 330, 880, 400, 800], r: 1.06, top: 250 };
const TALL = { w: 440, gap: 292, x: [200, 250, 190, 250, 195, 245, 190, 250, 200, 230], r: 1, top: 250 };
const lit = (id, set) => set.has(id);

export function soundButton(cls = '') {
  return `<button class="btn quiet ${cls}" id="mute" aria-pressed="${!soundOn()}">${soundOn() ? 'Sound on' : 'Sound off'}</button>`;
}
export function wireSound(root) {
  root.querySelector('#mute')?.addEventListener('click', e => { setSound(!soundOn()); progress.set({ sound: soundOn() }); e.target.textContent = soundOn() ? 'Sound on' : 'Sound off'; e.target.setAttribute('aria-pressed', !soundOn()); sound.count(4); });
}

function drawWorld(plan, have) {
  const H = plan.top + plan.gap * 9 + 440, at = islands.map((_, i) => [plan.x[i], H - 340 - plan.gap * i]), cx = plan.w / 2;
  const on = islands.map(i => i.topics.some(t => lit(t.id, have)));
  let sky = '';
  for (let i = 9; i >= 0; i--) { // far to near
    const y = i === 9 ? -400 : at[i][1] - plan.gap * 0.62, r = rng(i * 91 + 5), pts = [];
    for (let x = -1700; x <= plan.w + 1700; x += 130) pts.push([x, y + (r() - 0.5) * 44]);
    const edge = smooth(pts), d = `${edge}L${plan.w + 1700} ${H + 900}L-1700 ${H + 900}Z`;
    sky += `<path class="band" data-band="${i}" d="${d}" style="--on:${SKY[i]};--off:${GREY[i]}"/><path class="bandline" d="${edge}"/>`;
  }
  // the mapmaker's construction lines
  let plot = '';
  at.forEach(([x, y], i) => { plot += `<path class="plot" d="${round(x, y - 30, 190, 176, i + 3)}"/><path class="plot" d="M${x - 230} ${y}H${x + 230}M${x} ${y - 220}V${y + 170}"/>`; });
  const r = rng(12); let stars = '';
  const n = 64;
  for (let i = 0; i < n; i++) {
    const near = i < 10, [ix, iy] = at[0];
    const x = near ? ix - 190 + (i % 5) * 92 + r() * 30 : cx + (r() - 0.5) * Math.max(plan.w, 1500), y = near ? iy - 158 - Math.floor(i / 5) * 42 + r() * 22 : 40 + r() * (H - 90);
    stars += `<g class="sky-star" data-star="${i}" style="--d:${(i * 0.045).toFixed(2)}s">${print(star(x, y, near ? 11 : 6 + r() * 7, i + 1), 'w-star', { off: 1.5, w: 1.6 })}</g>`;
  }
  let routes = '';
  for (let i = 1; i < 10; i++) { const [a, b] = at[i - 1], [c, d] = at[i], m = (b + d) / 2; routes += `<path class="route" data-route="${i}" d="${smooth([[a, b - 120], [(a * 2 + c) / 3 + 30, m - 10], [(a + 2 * c) / 3 - 20, m - 30], [c, d + 105]])}"/>`; }
  const bodies = islands.map((isl, i) => {
    const [x, y] = at[i], w = Math.max(150, isl.name.length * 12.4 + 40, isl.topics.length * 15 + 34);
    return `<g class="isle" id="isle-${isl.id}" data-isle="${i}" role="button" tabindex="0" style="--c1:${isl.paint[0]};--c2:${isl.paint[1]};--c3:${isl.paint[2]};--c4:${isl.paint[3]}" transform="translate(${x} ${y}) scale(${plan.r})">
      <rect class="hit" x="-165" y="-130" width="330" height="270" rx="30"/><g class="bob" style="--d:${-i * 1.7}s">${isle(isl.id, i + 4)}
      <g class="tag">${print(`M${-w / 2} 88L${w / 2 - 4} 84L${w / 2} 134L${-w / 2 + 5} 137Z`, 'w1', { off: 3 })}<text y="112" text-anchor="middle" class="tag-name">${isl.name}</text>
      <g class="pips">${isl.topics.map((t, k) => `<circle data-pip="${t.id}" cx="${(k - (isl.topics.length - 1) / 2) * 15}" cy="124" r="4.4"/>`).join('')}</g></g></g></g>`;
  }).join('');
  return { H, at, on, html: `<svg id="world" viewBox="0 0 ${plan.w} ${H}" role="group" aria-label="Map of the half-drawn world">${sky}${plot}${stars}${routes}${bodies}</svg>` };
}

export function showMap(root, { go, just = null }) {
  const plan = innerWidth >= 900 ? WIDE : TALL;
  const all = () => new Set(islands.flatMap(i => i.topics).filter(t => progress.has(t.id)).map(t => t.id));
  const have = all(); if (just) just.forEach(id => have.delete(id));
  const world = drawWorld(plan, have), nx = progress.next();
  root.innerHTML = `<section class="map"><header class="bar"><h1>The Half-Drawn World</h1><div class="tools"><button class="btn quiet" id="whole" aria-pressed="false">Whole world</button>${soundButton()}<button class="btn quiet" id="more">More</button></div></header>
    <div class="world">${world.html}</div>
    <div class="here" id="here"></div><div class="veil" hidden></div><aside class="sheetlet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" hidden></aside></section>`;
  const $ = s => root.querySelector(s);
  const svg = $('#world');

  function paint(set) {
    islands.forEach((isl, i) => {
      const on = isl.topics.some(t => set.has(t.id)), g = $(`[data-isle="${i}"]`);
      g.classList.toggle('on', on); $(`[data-band="${i}"]`).classList.toggle('on', on);
      g.classList.toggle('open', isl.topics.some(t => progress.status(t.id) === 'open'));
      const n = isl.topics.filter(t => set.has(t.id)).length;
      g.setAttribute('aria-label', `${isl.name}: ${isl.about}. ${n} of ${isl.topics.length} topics restored.`);
      isl.topics.forEach(t => { $(`[data-pip="${t.id}"]`).setAttribute('class', set.has(t.id) ? 'done' : progress.status(t.id)); root.querySelectorAll(`[data-feat="${t.id}"]`).forEach(f => f.classList.toggle('on', set.has(t.id))); });
      $(`[data-route="${i}"]`)?.classList.toggle('on', on);
    });
    const stars = set.has('place-value') ? 99 : set.has('counting') ? 10 : 0;
    root.querySelectorAll('[data-star]').forEach(s => s.classList.toggle('on', +s.dataset.star < stars));
  }
  paint(have);

  const scrollToIsle = (i, smoothly) => { const b = $(`[data-isle="${i}"] .hit`).getBoundingClientRect(); scrollTo({ top: scrollY + b.top + b.height / 2 - innerHeight / 2, behavior: smoothly && !still() ? 'smooth' : 'auto' }); };
  const here = html => { $('#here').innerHTML = html; };
  const invite = () => here(nx ? `${wren()}<p>${lesson(nx.id).hook}</p><button class="btn main" id="go-next">${progress.bookmarked(nx.id) ? 'Carry on' : 'Go to'} ${nx.name.toLowerCase().replace(/^solving/, 'solving')}</button>`
    : `${wren()}<p>The whole world is drawn, and you drew it. Every island is still yours to visit: tap one for a few more questions, or to play a lesson again.</p>`);
  const focusIsle = just ? islands.indexOf(islandOf(just[0])) : nx ? islands.indexOf(islandOf(nx.id)) : islands.indexOf(islandOf('beyond'));
  requestAnimationFrame(() => scrollToIsle(focusIsle));

  if (just) (async () => {
    here(`${wren()}<p>${just.length === 1 && lesson(just[0]) ? lesson(just[0]).restored : 'Colour returns to everything you already understand.'}</p>`);
    await wait(900); if (!svg.isConnected) return;
    sound.restore(); svg.classList.add('restoring'); paint(all());
    await wait(4200); if (!svg.isConnected) return;
    svg.classList.remove('restoring');
    if (nx) { invite(); scrollToIsle(islands.indexOf(islandOf(nx.id)), true); } else here(`${$('#here').innerHTML}<p class="small">That was the last of the grey. Every island is yours to revisit.</p>`);
  })(); else invite();
  $('#here').addEventListener('click', e => { if (e.target.id === 'go-next') go(nx.id); });

  /* an island's topics */
  let from = null;
  const words = { done: 'Restored', known: 'You knew this already', open: 'Ready', sketch: '' };
  function openSheet(html, back) {
    from = back; $('#sheet').innerHTML = html + '<button class="btn quiet close" id="close">Close</button>';
    $('#sheet').hidden = false; $('.veil').hidden = false; $('#sheet').querySelector('button').focus();
  }
  function close() { if ($('#sheet').hidden) return; $('#sheet').hidden = true; $('.veil').hidden = true; from?.focus({ preventScroll: true }); }
  function openIsle(i) {
    const isl = islands[i];
    openSheet(`<h2 id="sheet-title">${isl.name}</h2><p>${isl.about}. Understand it and the world gets back ${isl.gives}.</p><ol class="topics">${isl.topics.map(t => {
      const st = progress.status(t.id), built = progress.isBuilt(t.id), names = ids => { const n = ids.map(m => topic(m).name.toLowerCase()); return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0]; };
      const text = !built ? `Not written yet. Builds on ${names(t.needs)}` : st === 'locked' ? `Finish ${names(progress.missing(t.id))} first` : progress.due(t.id) ? 'Restored. A good time for another look' : words[st];
      const b = t.id === 'counting' ? (built ? `<button class="btn" data-go="counting">${st === 'open' ? 'Begin' : 'See it again'}</button>` : '')
        : st === 'open' ? `<button class="btn main" data-go="${t.id}">${progress.bookmarked(t.id) ? 'Carry on' : 'Begin'}</button>`
          : (st === 'done' || st === 'known') && built ? `<button class="btn" data-review="${t.id}">A few more</button><button class="btn quiet" data-go="${t.id}">${st === 'known' ? 'Take the lesson' : 'From the start'}</button>` : '';
      return `<li class="${st}"><svg viewBox="0 0 30 30" aria-hidden="true">${print(star(15, 15, 11, t.id.length), 'w-star', { off: 1.5, w: 1.8 })}</svg><div><b>${t.name}</b><span>${text}</span></div><div class="do">${b}</div></li>`;
    }).join('')}</ol>`, $(`[data-isle="${i}"]`));
  }
  const openMore = () => openSheet(`<h2 id="sheet-title">More</h2><p>Your progress is kept in this browser.</p><div class="stack"><button class="btn main" id="place">Find my starting place</button><p class="small">A few questions, no timer. Anything you already know gets its colour back.</p>
    <button class="btn" id="intro">Watch the opening again</button><button class="btn" id="reset">Start over</button><p class="small" id="reset-note">Erases your progress. It asks first.</p></div>`, $('#more'));

  svg.addEventListener('click', e => { const g = e.target.closest('[data-isle]'); if (g) openIsle(+g.dataset.isle); });
  svg.addEventListener('keydown', e => { const g = e.target.closest('[data-isle]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openIsle(+g.dataset.isle); } });
  $('#more').addEventListener('click', openMore);
  $('.veil').addEventListener('click', close);
  $('#sheet').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'close') close(); else if (b.dataset.go) go(b.dataset.go); else if (b.dataset.review) go(b.dataset.review, { review: true });
    else if (b.id === 'place') go('placement'); else if (b.id === 'intro') go('counting');
    else if (b.id === 'reset') { if (b.dataset.sure) { progress.reset(); go('opening'); } else { b.dataset.sure = 1; b.textContent = 'Yes, erase everything'; $('#reset-note').textContent = 'This turns the whole world grey again and can’t be undone.'; } }
  });
  $('.map').addEventListener('keydown', e => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab' && !$('#sheet').hidden) { const f = [...$('#sheet').querySelectorAll('button')], a = document.activeElement; if (e.shiftKey && a === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && a === f.at(-1)) { e.preventDefault(); f[0].focus(); } }
  });
  $('#whole').addEventListener('click', e => { const w = $('.map').classList.toggle('whole'); e.target.setAttribute('aria-pressed', w); e.target.textContent = w ? 'Come closer' : 'Whole world'; if (w) scrollTo({ top: 0 }); else scrollToIsle(focusIsle); });
  wireSound(root);
}
