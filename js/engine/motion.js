export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = ms => new Promise(r => setTimeout(r, still() ? 0 : ms));
/** A damped spring. Call the result with a new target. */
export function spring(value, draw, { k = 90, damp = 9 } = {}) {
  let v = 0, target = value, raf = 0, last = 0;
  const step = t => {
    const dt = Math.min(0.032, (t - last) / 1000 || 0.016); last = t;
    for (let i = 0; i < 2; i++) { v += (k * (target - value) - damp * v) * dt / 2; value += v * dt / 2; }
    if (Math.abs(target - value) < 0.02 && Math.abs(v) < 0.05) { value = target; v = 0; raf = 0; draw(value); return; }
    draw(value); raf = requestAnimationFrame(step);
  };
  draw(value);
  return to => {
    target = to;
    if (still()) { value = to; v = 0; draw(value); } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
  };
}
