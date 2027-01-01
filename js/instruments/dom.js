export const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
/** Pointer position in an svg's own units. */
export const at = (svg, e) => { const m = svg.getScreenCTM().inverse(); return [e.clientX * m.a + m.e, e.clientY * m.d + m.f]; };
/** A button that repeats while held. Keyboard presses fire once per click. */
export function hold(btn, fn) {
  let t, held = false;
  const stop = () => { clearTimeout(t); };
  btn.addEventListener('pointerdown', () => {
    held = false;
    const again = () => { held = true; if (!btn.disabled) fn(); t = setTimeout(again, 110); };
    t = setTimeout(again, 480);
  });
  for (const e of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(e, stop);
  btn.addEventListener('click', () => { if (held) { held = false; return; } fn(); });
}
