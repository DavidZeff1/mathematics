// A live drawing. The lesson describes what can change and how to draw it;
// this turns that into sliders, buttons and points that can be dragged.
//   params:  { a: { label, lo, hi, step, at, show } }
//   extra:   other starting state        actions: [{ label, run(s, r), when(s) }]
//   scene:   s => picture                say: s => words under it
//   drag:    s => [{ at: [x, y], to: (x, y) => changes }]
//   note:    s => a name for what was just tried; s.seen lists them, s.tried counts them
//   value:   s => the answer, when a question uses it
import { picture } from './pictures.js';
import { frameOf } from './plots.js';
import { rng, round } from '../engine/sketch.js';
import { sound } from '../engine/sound.js';
import { el, at, hold } from './dom.js';

/** The state on its own, with no page attached, so tests can use it too. */
export function core({ params = {}, extra = {}, actions = [], note }, r) {
  const s = { moves: 0, tried: 0, seen: [], ...extra, ...Object.fromEntries(Object.entries(params).map(([k, p]) => [k, p.at ?? p.lo])) }, seen = new Set();
  const snap = (k, v) => { const { lo, hi, step = 1 } = params[k]; return +Math.max(lo, Math.min(hi, lo + Math.round((v - lo) / step) * step)).toFixed(6); };
  return {
    s,
    change(patch) {
      const next = Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, params[k] ? snap(k, v) : v]));
      if (Object.entries(next).every(([k, v]) => s[k] === v)) return false;
      Object.assign(s, next); s.moves++; const n = note?.(s); if (n !== null && n !== undefined) seen.add(String(n)); s.tried = seen.size; s.seen = [...seen]; return true;
    },
    act(i) { const a = actions[i]; return (!a.when || a.when(s)) && this.change(a.run(s, r)); },
  };
}

export function lab(host, opts, emit) {
  const { params = {}, actions = [], scene, say, drag, value } = opts, c = core(opts, rng((Math.random() * 1e9) | 0)), { s } = c;
  const plain = t => t.replace(/<[^>]+>/g, '');
  let locked = false, held = null;
  const show = (p, v) => String(p.show ? p.show(v) : v).replace(/^-/, '−');
  const root = el(`<div class="tool lab"><div class="shown view"></div>${say ? '<p class="count" aria-live="polite"></p>' : ''}<div class="controls">
    ${Object.entries(params).filter(([, p]) => !p.hidden).map(([k, p]) => `<div class="dial"><label for="p-${k}">${p.label} <b data-v="${k}"></b></label><button class="btn round" data-less="${k}" aria-label="Less: ${plain(p.label)}">−</button><input type="range" id="p-${k}" min="${p.lo}" max="${p.hi}" step="${p.step ?? 1}"><button class="btn round" data-more="${k}" aria-label="More: ${plain(p.label)}">+</button></div>`).join('')}
    ${actions.length ? `<div class="row">${actions.map((a, i) => `<button class="btn" data-act="${i}">${a.label}</button>`).join('')}</div>` : ''}</div></div>`);
  host.append(root);
  const view = root.querySelector('.view'), q = x => root.querySelector(x);
  const handles = () => (drag && !locked ? drag(s) : []);

  function draw() {
    const p = scene(s), F = ['plane', 'line'].includes(p.type) && frameOf(p); view.innerHTML = picture(p);
    if (F) view.querySelector('svg').insertAdjacentHTML('beforeend', handles().map((d, i) => `<g class="grip" data-h="${i}"><circle cx="${F.X(d.at[0])}" cy="${F.Y(d.at[1])}" r="25" fill="transparent"/><path d="${round(F.X(d.at[0]), F.Y(d.at[1]), 11, 11, 5)}" fill="#ef5a3c" class="inked"/></g>`).join(''));
    if (say) { const t = say(s), b = q('.count'); if (b.innerHTML !== t) b.innerHTML = t; }
    for (const [k, p2] of Object.entries(params)) if (!p2.hidden) { q(`#p-${k}`).value = s[k]; q(`[data-v="${k}"]`).innerHTML = show(p2, s[k]); q(`#p-${k}`).setAttribute('aria-valuetext', show(p2, s[k]).replace(/<[^>]+>/g, '')); q(`[data-less="${k}"]`).disabled = locked || s[k] <= p2.lo; q(`[data-more="${k}"]`).disabled = locked || s[k] >= p2.hi; }
    actions.forEach((a, i) => { q(`[data-act="${i}"]`).disabled = locked || !!(a.when && !a.when(s)); });
  }
  const tell = () => emit({ ...s, value: value ? value(s) : undefined });
  const change = patch => { if (!locked && c.change(patch)) { sound.tick(); draw(); tell(); } };
  for (const [k, p] of Object.entries(params)) if (!p.hidden) {
    const step = p.step ?? 1; q(`#p-${k}`).addEventListener('input', e => change({ [k]: +e.target.value }));
    hold(q(`[data-less="${k}"]`), () => change({ [k]: s[k] - step })); hold(q(`[data-more="${k}"]`), () => change({ [k]: s[k] + step }));
  }
  actions.forEach((a, i) => q(`[data-act="${i}"]`).addEventListener('click', () => { if (!locked && c.act(i)) { sound.stone(); draw(); tell(); } }));
  view.addEventListener('pointerdown', e => { const g = e.target.closest('[data-h]'); if (!g || locked) return; held = +g.dataset.h; view.setPointerCapture(e.pointerId); e.preventDefault(); });
  view.addEventListener('pointermove', e => { if (held === null) return; const F = frameOf(scene(s)), [x, y] = at(view.querySelector('svg'), e); change(handles()[held]?.to(F.x(x), F.y(y)) ?? {}); });
  for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, () => { held = null; });
  draw();
  return { lock() { locked = true; held = null; draw(); root.querySelectorAll('input,button').forEach(b => { b.disabled = true; }); } };
}
