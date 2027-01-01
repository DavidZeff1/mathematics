// What the learner has restored, kept between visits.
import { topics, topic } from '../world/curriculum.js';

const KEY = 'half-drawn-world/1', DAY = 864e5, GAPS = [1, 3, 7, 21, 60];
const blank = () => ({ opened: false, sound: true, topics: {}, at: {} });
let state = blank(), built = new Set();

export const setBuilt = ids => { built = new Set(ids); };
export const isBuilt = id => built.has(id);

export function load(store = globalThis.localStorage) {
  state = blank();
  try {
    const s = JSON.parse(store.getItem(KEY));
    if (s && typeof s === 'object') state = { ...state, ...s, topics: { ...s.topics }, at: { ...s.at } };
  } catch { /* private mode or damaged data: start fresh */ }
  return state;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* still playable */ } }

export const get = () => state;
export const set = patch => { Object.assign(state, patch); save(); };
export const reset = () => { const { sound } = state; state = { ...blank(), sound }; save(); };

/** status: 'done' by lesson, 'known' by placement check */
export const has = id => !!state.topics[id];
export function complete(id, status = 'done', now = Date.now()) {
  const old = state.topics[id];
  state.topics[id] = { status: old?.status === 'done' ? 'done' : status, stage: old?.stage ?? 0, due: old?.due ?? now + GAPS[0] * DAY };
  delete state.at[id]; save();
}
/** A good review waits longer before the next; a shaky one comes back sooner. */
export function reviewed(id, good, now = Date.now()) {
  const t = state.topics[id]; if (!t) return;
  t.stage = good ? Math.min(GAPS.length - 1, t.stage + 1) : 0;
  t.due = now + GAPS[t.stage] * DAY; save();
}
export const due = (id, now = Date.now()) => has(id) && built.has(id) && state.topics[id].due <= now;
export const bookmark = (id, step) => { if (step) state.at[id] = step; else delete state.at[id]; save(); };
export const bookmarked = id => state.at[id] ?? 0;

/** Lessons not yet written are looked through to whatever they depend on,
 *  so the path between finished lessons is never blocked by a missing one. */
const restsOn = (id, n) => topic(id).needs.some(m => m === n || restsOn(m, n));
/** Restored, or vouched for by something later that was restored. */
const covered = n => has(n) || Object.keys(state.topics).some(t => topic(t) && restsOn(t, n));
export function met(id) {
  return topic(id).needs.every(n => covered(n) || (!built.has(n) && met(n)));
}
/** The finished lessons that still stand between the learner and this topic. */
export function missing(id) {
  const out = new Set();
  const walk = t => topic(t).needs.forEach(n => { if (covered(n)) return; if (built.has(n)) out.add(n); else walk(n); });
  walk(id);
  return [...out];
}
/** done | known | open | sketch (reachable, not written) | locked */
export function status(id) {
  if (has(id)) return state.topics[id].status;
  if (!met(id) && !state.at[id]) return 'locked';
  return built.has(id) ? 'open' : 'sketch';
}
export const next = () => topics.find(t => status(t.id) === 'open');
