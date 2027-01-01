// The first thing anyone sees, and the first lesson: counting brings the stars back.
import { isle, star, print, smooth } from './art.js';
import { wren, rng } from '../engine/sketch.js';
import { word } from '../engine/notation.js';
import { sound } from '../engine/sound.js';
import { soundButton, wireSound } from './map.js';

const SPOTS = [[9, 52], [25, 26], [40, 54], [55, 22], [70, 47], [86, 20], [92, 60], [60, 72], [17, 82], [78, 82]];
const SAY = {
  1: 'One star.', 2: 'Two. Any star you like, in any order.', 3: 'Three. Each one gets its own number, and no star gets two.',
  5: 'Five. Colour is coming back.', 7: 'Seven. Three still dark.', 9: 'Nine. One left.',
};
export function showOpening(root, { go, finish, again = false }) {
  const r = rng(4), pts = []; for (let x = -60; x <= 1260; x += 90) pts.push([x, 10 + r() * 20]);
  root.innerHTML = `<section class="opening"><div class="wash" aria-hidden="true"><svg viewBox="0 0 1200 40" preserveAspectRatio="none"><path d="${smooth(pts)}V60H-60Z"/></svg></div>
    <div class="top">${soundButton()}${again ? '<button class="btn quiet" id="skip">Back to the map</button>' : '<button class="btn quiet" id="skip">Skip ahead</button>'}</div>
    <div class="sky">${SPOTS.map(([x, y], i) => `<button class="first-star" data-i="${i}" style="left:${x}%;top:${y}%" aria-label="Unlit star"><svg viewBox="0 0 60 60" aria-hidden="true">${print(star(30, 31, 23, i + 2), 'w-star', { off: 2.5, w: 2.2 })}</svg><span></span></button>`).join('')}</div>
    <svg class="land" viewBox="0 0 900 330" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <path class="plot" d="M0 150H900M450 -60V330M210 -40V330M690 -40V330"/>
      <g class="isle" style="--c1:#8fc07a;--c2:#3a7d86;--c3:#f2f4ef;--c4:#74d3dc" transform="translate(120 158) scale(.62)">${isle('delta', 5)}</g>
      <g class="isle" style="--c1:#f0b06a;--c2:#a84f45;--c3:#f2f4ef;--c4:#ef5a3c" transform="translate(782 150) scale(.66)">${isle('counterweight', 6)}</g>
      <g class="isle main-isle" style="--c1:#63b08c;--c2:#2d5f78;--c3:#f2f4ef;--c4:#ffc933" transform="translate(450 176) scale(1.28)">${isle('tally', 4)}</g></svg>
    <div class="title"><h1>The <span class="nb">Half-Drawn</span> World</h1><div class="telling"><div class="line">${wren()}<p id="tell" aria-live="polite">Whoever was drawing this place stopped. The stars went out first. <b>Touch one.</b></p></div><div class="actions" id="ways"></div></div></div></section>`;
  const $ = s => root.querySelector(s), el = $('.opening');
  let n = 0;
  root.querySelectorAll('.first-star').forEach(b => b.addEventListener('click', () => {
    if (b.classList.contains('on')) { $('#tell').innerHTML = `That one already has its number. Count it twice and you’d say there was one more star than there is.`; return; }
    n++; b.classList.add('on'); b.querySelector('span').textContent = n; b.setAttribute('aria-label', `Star number ${n}`);
    sound.count(n - 1); el.style.setProperty('--rise', `${n * 10}%`); el.classList.toggle('half', n >= 5);
    $('#tell').innerHTML = n === 10 ? 'Ten. The last number you said is how many there are, whichever star you started with. <b>That’s counting</b>, and it just lit the sky.' : SAY[n] ?? `${word(n)[0].toUpperCase() + word(n).slice(1)}.`;
    if (n === 10) {
      el.classList.add('full'); sound.restore();
      $('#ways').innerHTML = again ? '<button class="btn main" id="enter">Back to the map</button>' : '<button class="btn main" id="enter">Enter the world</button><button class="btn" id="place">I know some math already</button>';
      $('#enter').addEventListener('click', () => { finish(); go('map'); }); $('#place')?.addEventListener('click', () => { finish(); go('placement'); });
    }
  }));
  $('#skip').addEventListener('click', () => {
    if (again) return go('map');
    $('#tell').innerHTML = 'If you can count, you can start from here. Or answer a few questions, and everything you already know gets its colour back.';
    $('#ways').innerHTML = '<button class="btn main" id="place">Find my starting place</button><button class="btn" id="enter">Just enter</button>';
    $('#enter').addEventListener('click', () => { finish(); go('map'); }); $('#place').addEventListener('click', () => { finish(); go('placement'); });
  });
  wireSound(root);
}
