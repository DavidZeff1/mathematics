// A number pad and a set of things to choose between.
import { picture } from './pictures.js';
import { sound } from '../engine/sound.js';
import { el } from './dom.js';

export function pad(host, { show, unit = '', lead = '', neg = false, dec = false }, emit) {
  let s = '', locked = false;
  const root = el(`<div class="tool pad">${show ? `<div class="shown">${picture(show)}</div>` : ''}
    <div class="padbox"><p class="reading">${lead ? `<span>${lead}</span>` : ''}<output id="reading" aria-live="polite"></output>${unit ? `<span>${unit}</span>` : ''}</p>
    <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button class="key" data-k="${k}">${k}</button>`).join('')}<button class="key word" data-k="C" aria-label="Clear">clear</button><button class="key" data-k="0">0</button><button class="key word" data-k="B" aria-label="Delete last digit">back</button>${neg ? '<button class="key" data-k="-" aria-label="Minus sign">−</button>' : ''}${dec ? '<button class="key" data-k="." aria-label="Decimal point">.</button>' : ''}</div></div></div>`);
  host.append(root);
  const out = root.querySelector('output');
  const press = k => {
    if (locked) return;
    if (k === 'B') s = s.slice(0, -1); else if (k === 'C') s = ''; else if (k === '-') { if (!neg) return; s = s[0] === '-' ? s.slice(1) : '-' + s; } else if (k === '.') { if (!dec || s.includes('.')) return; s += /\d$/.test(s) ? '.' : '0.'; } else if (s.replace(/\D/g, '').length < (dec ? 7 : 5)) s = (s === '0' || s === '-0' ? s.slice(0, -1) : s) + k;
    sound.tick(); out.textContent = s.replace('-', '−'); emit({ value: /\d/.test(s) ? +s : null });
  };
  root.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); });
  const keys = e => {
    if (!root.isConnected) return removeEventListener('keydown', keys);
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[\d.-]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') { e.preventDefault(); press('B'); }
  };
  addEventListener('keydown', keys);
  return { lock() { locked = true; root.querySelectorAll('button').forEach(b => { b.disabled = true; }); } };
}

export function choice(host, { show, options }, emit) {
  const root = el(`<div class="tool choice">${show ? `<div class="shown">${picture(show)}</div>` : ''}
    <div class="options" role="radiogroup" aria-label="Choices">${options.map((o, i) => `<button class="option${o.label.replace(/<[^>]+>/g, '').length > 18 && !/class="/.test(o.label) ? ' long' : ''}" role="radio" aria-checked="false" data-i="${i}">${o.label}</button>`).join('')}</div></div>`);
  host.append(root);
  const all = [...root.querySelectorAll('.option')];
  const select = b => { all.forEach(o => o.setAttribute('aria-checked', o === b)); sound.tick(); emit({ value: options[b.dataset.i].v }); };
  root.addEventListener('click', e => { const b = e.target.closest('.option'); if (b && !b.disabled) select(b); });
  root.addEventListener('keydown', e => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], i = all.indexOf(document.activeElement);
    if (d && i >= 0) { e.preventDefault(); const b = all[(i + d + all.length) % all.length]; b.focus(); select(b); }
  });
  return { lock() { all.forEach(b => { b.disabled = true; }); } };
}
