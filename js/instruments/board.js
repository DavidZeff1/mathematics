// Shelves for ones, tens and hundreds. A full shelf trades itself for one of the next.
import { shelves, digitsOf, PLACE } from './pictures.js';
import { still, wait } from '../engine/motion.js';
import { sound } from '../engine/sound.js';
import { el, hold } from './dom.js';

export function board(host, { places = 2, start = 0, base = 10, digits = true, swap = false, pour = null }, emit) {
  let counts = digitsOf(start, places), busy = false, traded = 0, broke = 0, swapped = false, locked = false, tipping = false;
  const from = pour?.map(n => digitsOf(n, places)), TOP = pour ? 138 : 0;
  const W = places * 146, worth = i => base ** (places - 1 - i);
  const value = () => counts.reduce((s, c, i) => s + c * worth(i), 0);
  const root = el(`<div class="tool board p${places}"><svg viewBox="0 ${-TOP} ${W} ${(digits ? 246 : 202) + TOP}" class="stage-svg" aria-hidden="true"></svg>
    <p class="sr" aria-live="polite"></p>
    ${swap ? '<div class="controls"><button class="btn" id="swap">Swap the two digits</button></div>' : pour ? `<div class="columns" style="--n:${places}">${counts.map((_, i) => `<div><span class="what">${PLACE[worth(i)]}</span><button class="btn" data-pour="${i}" aria-label="Tip the ${PLACE[worth(i)]} together">Tip</button></div>`).join('')}</div>` : `<div class="columns" style="--n:${places}">
      ${counts.map((_, i) => `<div><span class="what">${PLACE[worth(i)]}</span><button class="btn round" data-take="${i}" aria-label="Take one from ${PLACE[worth(i)]}">−</button><button class="btn round" data-add="${i}" aria-label="Add one to ${PLACE[worth(i)]}">+</button></div>`).join('')}</div>`}</div>`);
  host.append(root);
  const svg = root.querySelector('svg');
  const draw = () => {
    svg.innerHTML = shelves(counts, { base, digits }) + (pour ? from.map((c, k) => `<g transform="translate(${k ? W * 0.56 : 0} -134) scale(.44)" class="source">${shelves(c, { base, digits: false })}<text class="num" x="${W / 2}" y="246" font-size="58" text-anchor="middle">${pour[k]}</text></g>`).join('') + `<text class="num" x="${W / 2}" y="-62" font-size="34" text-anchor="middle">+</text>` : '');
    root.querySelectorAll('[data-pour]').forEach(b => { b.disabled = locked || tipping || from.every(c => !c[+b.dataset.pour]); });
    root.querySelector('.sr').textContent = counts.map((c, i) => `${c} ${PLACE[worth(i)]}`).join(', ');
    root.querySelectorAll('[data-take]').forEach(b => { b.disabled = locked || !counts.slice(0, +b.dataset.take + 1).some(Boolean); });
    root.querySelectorAll('[data-add]').forEach(b => { b.disabled = locked || counts.slice(0, +b.dataset.add + 1).every(c => c === base - 1); });
  };
  const tell = () => emit({ poured: !!pour && !tipping && from.flat().every(c => !c), value: value(), counts: [...counts], traded, broke, swapped });

  async function slide(i, items) { // items on shelf i gather and move one shelf left
    if (still()) return;
    const shelf = svg.querySelector(`:scope > [data-place="${worth(i)}"]`);
    const a = [...shelf.querySelectorAll(items)].map((n, k) => n.animate(
      [{ transform: 'none' }, { transform: `translate(${-20 - (k % 3) * 34}px, 0)`, offset: 0.55 }, { transform: `translate(-146px,0) scale(.6)`, opacity: 0.2 }],
      { duration: 420, easing: 'ease-in', fill: 'forwards' }));
    await Promise.all(a.map(x => x.finished));
  }
  async function add(i, quiet) {
    if (busy || locked) return;
    counts[i]++; sound.count(counts[i] - 1); draw();
    if (counts[i] === base) busy = true;
    while (i > 0 && counts[i] === base) {
      await wait(260); await slide(i, '[data-loose],[data-bundle]');
      counts[i] = 0; counts[i - 1]++; traded++; i--; sound.bundle(); draw();
    }
    busy = false; if (!quiet) tell();
  }
  /** Everything on one shelf of both numbers comes down, a star or a bundle at a time. */
  async function tip(i) {
    if (locked || tipping) return;
    tipping = true;
    for (const c of from) while (c[i]) { c[i]--; await add(i, true); await wait(90); }
    tipping = false; draw(); tell();
  }
  function take(i) {
    if (busy || locked) return;
    let j = i; while (j >= 0 && counts[j] === 0) j--;
    if (j < 0) return;
    for (; j < i; j++) { counts[j]--; counts[j + 1] += base; broke++; }
    counts[i]--; sound.stone(); draw(); tell();
  }
  root.querySelectorAll('[data-add]').forEach(b => hold(b, () => add(+b.dataset.add)));
  root.querySelectorAll('[data-take]').forEach(b => hold(b, () => take(+b.dataset.take)));
  root.querySelectorAll('[data-pour]').forEach(b => b.addEventListener('click', () => tip(+b.dataset.pour)));
  if (pour) svg.addEventListener('click', e => { const g = e.target.closest('.source [data-place]'); if (g) tip(places - 1 - Math.round(Math.log(+g.dataset.place) / Math.log(base))); });
  root.querySelector('#swap')?.addEventListener('click', () => { if (locked) return; counts.reverse(); swapped = true; sound.bundle(); draw(); tell(); });
  draw();
  return { lock() { locked = true; draw(); } };
}
