// A beam balance. Stones weigh 1; each crate hides the same unknown weight.
import { balanceBody, pose, tiltOf, load } from './pictures.js';
import { equation, some } from '../engine/notation.js';
import { spring } from '../engine/motion.js';
import { sound } from '../engine/sound.js';
import { el, at } from './dom.js';

const clean = s => ({ x: s.x ?? 0, y: s.y ?? 0, n: s.n ?? 0 });
export function balance(host, { left, right, x, y = 0, tools = ['both', 'share'], ledger = true, swap }, emit) {
  const weigh = s => s.x * x + s.y * y + s.n;
  let L = clean(left), R = clean(right), locked = false, past = [], lines = [{ L, R }], shared = false;
  const start = lines[0], single = tools.includes('single'), both = tools.includes('both'), share = tools.includes('share');
  const anyX = (L.x && R.x) || swap, B = (id, s) => `<button class="btn" id="${id}">${s}</button>`;
  const root = el(`<div class="tool balance"><div class="beam-and-log"><svg viewBox="0 0 440 292" class="stage-svg" aria-hidden="true">${balanceBody(L, R)}</svg>
    ${ledger ? '<ol class="ledger" aria-live="polite"></ol>' : '<p class="sr" aria-live="polite"></p>'}</div>
    <p class="nudge" aria-live="polite"></p>
    <div class="controls">
      ${single ? `<div class="row split">${B('left-n', 'Lift a stone off the left')}${B('right-n', 'Lift a stone off the right')}</div>` : ''}
      ${both || share ? `<div class="row">${both ? B('both-n', 'Lift 1 stone off both') : ''}${both && anyX ? B('both-x', 'Lift 1 crate off both') : ''}
        ${share ? '<span class="share"><span>Share into</span>' + [2, 3, 4, 5].map(k => `<button class="btn round" data-share="${k}" aria-label="Share both sides into ${k} equal groups">${k}</button>`).join('') + '</span>' : ''}</div>` : ''}
      <div class="row">${swap ? B('swap-y', 'Swap the barrel') : ''}${B('undo', 'Undo')}</div></div></div>`);
  host.append(root);
  const svg = root.querySelector('svg'), q = s => root.querySelector(s);
  const beam = svg.querySelector('[data-beam]'), pans = { left: svg.querySelector('[data-pan=left]'), right: svg.querySelector('[data-pan=right]') };
  const tilt = spring(0, deg => { const p = pose(deg); beam.setAttribute('transform', p.beam); pans.left.setAttribute('transform', p.left); pans.right.setAttribute('transform', p.right); }, { k: 70, damp: 5.5 });
  const say = s => { q('.nudge').innerHTML = s; };
  const same = (a, b) => a.x === b.x && a.y === b.y && a.n === b.n;
  const level = () => weigh(L) === weigh(R);
  const alone = s => s.x === 1 && !s.y && !s.n, stones = s => !s.x && !s.y;
  const solved = () => level() && ((alone(L) && stones(R)) || (alone(R) && stones(L)));

  function opName(a, b) {
    const d = { x: a.L.x - b.L.x, y: a.L.y - b.L.y, n: a.L.n - b.L.n }, e = { x: a.R.x - b.R.x, y: a.R.y - b.R.y, n: a.R.n - b.R.n };
    if (!same(d, e)) return 'different things lifted, still level';
    const t = [d.n && some(d.n, 'stone'), d.x && some(d.x, 'crate')].filter(Boolean);
    return `take ${t.join(' and ')} from both sides`;
  }
  function log(op) {
    const last = lines.at(-1);
    if (!level() || (same(last.L, L) && same(last.R, R))) return;
    if (op) lines.push({ L, R, op });
    else { // runs of lifting read as one move
      const from = last.lift && lines.length > 1 ? lines.at(-2) : last;
      if (last.lift && lines.length > 1) lines.pop();
      lines.push({ L, R, op: opName(from, { L, R }), lift: true });
    }
  }
  function draw() {
    pans.left.querySelector('[data-load]').innerHTML = load(L); pans.right.querySelector('[data-load]').innerHTML = load(R);
    tilt(tiltOf(weigh(L), weigh(R)));
    const off = (id, v) => { const b = q(id); if (b) b.disabled = locked || v; };
    off('#left-n', !L.n); off('#right-n', !R.n); off('#both-n', !L.n || !R.n); off('#both-x', !L.x || !R.x);
    off('#undo', !past.length); off('#swap-y', !L.y && !R.y);
    root.querySelectorAll('[data-share]').forEach(b => { b.disabled = locked; });
    const list = q('.ledger'), now = level() ? '' : `<li class="off">${equation(L, R, '≠')}<small>not level</small></li>`;
    if (list) list.innerHTML = lines.map((l, i) => `<li>${i ? `<small>${l.op}</small>` : ''}${equation(l.L, l.R)}</li>`).join('') + now;
    else q('.sr').textContent = level() ? 'Level' : weigh(L) > weigh(R) ? 'Tipped left' : 'Tipped right';
  }
  const tell = () => emit({ L, R, level: level(), solved: solved(), value: solved() ? x : null, shared, moves: past.length, tipped: Math.sign(weigh(R) - weigh(L)) });
  function move(l, r, op) {
    past.push({ L, R, lines: [...lines] }); L = clean(l); R = clean(r); say('');
    log(op); level() ? sound.settle() : sound.tip(); draw(); tell();
  }
  const less = (s, key) => ({ ...s, [key]: s[key] - 1 });
  function lift(which, key) { if (!locked && (which === 'left' ? L : R)[key]) which === 'left' ? move(less(L, key), R) : move(L, less(R, key)); }
  function split(k) {
    const odd = [['left', L], ['right', R]].flatMap(([w, s]) => [s.x % k && `${some(s.x, 'crate')} on the ${w}`, s.y % k && `${some(s.y, 'barrel')} on the ${w}`, s.n % k && `${some(s.n, 'stone')} on the ${w}`]).filter(Boolean);
    if (!level()) return say('The beam isn’t level, so sharing would only share out the difference. Undo first.');
    if (odd.length) return say(`${odd[0][0].toUpperCase() + odd[0].slice(1)} won’t share into ${k} equal groups without breaking something.`);
    shared = true;
    const d = s => ({ x: s.x / k, y: s.y / k, n: s.n / k });
    move(d(L), d(R), `share both sides into ${k}, keep one group`);
  }
  q('#left-n')?.addEventListener('click', () => lift('left', 'n')); q('#right-n')?.addEventListener('click', () => lift('right', 'n'));
  q('#both-n')?.addEventListener('click', () => move(less(L, 'n'), less(R, 'n'))); q('#both-x')?.addEventListener('click', () => move(less(L, 'x'), less(R, 'x')));
  root.querySelectorAll('[data-share]').forEach(b => b.addEventListener('click', () => split(+b.dataset.share)));
  q('#swap-y')?.addEventListener('click', () => {
    const s = p => ({ x: p.x + p.y * swap.x, y: 0, n: p.n + p.y * swap.n });
    move(s(L), s(R), 'swap the barrel for what balances it');
  });
  q('#undo').addEventListener('click', () => { const p = past.pop(); if (!p || locked) return; ({ L, R } = p); lines = p.lines; say(''); sound.tick(); draw(); tell(); });

  // lifting by hand: tap a thing, or drag it off its pan
  let held = null;
  svg.addEventListener('pointerdown', e => {
    const item = e.target.closest('[data-item]'); if (!item || locked) return;
    const which = item.closest('[data-pan]').dataset.pan, key = item.dataset.item;
    if (key !== 'n' && single && !both) return say('The crates are nailed to the pan for now. The stones are loose.');
    const box = item.getBBox(); held = { which, key, item, from: at(svg, e), moved: 0, box }; svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', e => {
    if (!held) return;
    const [a, b] = at(svg, e), dx = a - held.from[0], dy = b - held.from[1]; held.moved = Math.hypot(dx, dy);
    held.item.setAttribute('transform', `translate(${dx} ${dy})`);
  });
  const release = e => {
    if (!held) return; const h = held; held = null; h.item.removeAttribute('transform');
    if (e.type === 'pointerup' && (h.moved < 8 || h.moved > 34)) lift(h.which, h.key);
  };
  svg.addEventListener('pointerup', release); svg.addEventListener('pointercancel', release);
  draw();
  return { lock() { locked = true; draw(); } };
}
