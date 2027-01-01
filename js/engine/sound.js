// Small synthesised sounds: nothing to download, nothing loud.
let ctx, out, on = true;
export const setSound = v => { on = v; };
export const soundOn = () => on;

function ready() {
  if (!on) return false;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      out = ctx.createGain(); out.gain.value = 0.16; out.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  } catch { return false; }
}
function tone(freq, { at = 0, len = 0.5, type = 'triangle', vol = 1, to } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.05);
}
function noise({ len = 0.6, freq = 900, vol = 0.5 } = {}) {
  const n = ctx.sampleRate * len, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(i / n * Math.PI);
  const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; q.type = 'bandpass'; q.frequency.value = freq; g.gain.value = vol;
  s.connect(q).connect(g).connect(out); s.start();
}
const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
const note = i => 262 * 2 ** ((scale[i % 10] + 12 * Math.floor(i / 10)) / 12);
const wrap = fn => (...a) => { if (ready()) fn(...a); };

export const sound = {
  count: wrap((i = 0) => tone(note(Math.min(i, 14)), { len: 0.7 })),
  tick: wrap(() => tone(520, { len: 0.06, type: 'sine', vol: 0.5 })),
  bundle: wrap(() => [0, 2, 4].forEach((n, i) => tone(note(n + 2), { at: i * 0.05, len: 0.6 }))),
  stone: wrap(() => tone(150, { len: 0.16, to: 80, vol: 1.2 })),
  cut: wrap(() => noise({ len: 0.09, freq: 2600, vol: 0.5 })),
  water: wrap(() => noise({ len: 1.6, freq: 700, vol: 0.9 })),
  tip: wrap(() => tone(190, { len: 0.35, to: 130, type: 'sine' })),
  settle: wrap(() => { tone(330, { len: 0.5 }); tone(495, { at: 0.09, len: 0.7 }); }),
  restore: wrap(() => [0, 2, 4, 5, 7, 9].forEach((n, i) => tone(note(n), { at: i * 0.13, len: 1.3, vol: 0.8 }))),
};
