import { boxes } from './engine/sketch.js';
import { setSound } from './engine/sound.js';
import * as progress from './engine/progress.js';
import { lessons, lesson } from './lessons/index.js';
import { play } from './engine/player.js';
import { showMap } from './world/map.js';
import { showOpening } from './world/opening.js';
import { showPlacement } from './world/placement.js';

const root = document.getElementById('app');
progress.setBuilt(['counting', ...lessons.map(l => l.id)]);
setSound(progress.load().sound);
boxes();

let pending = {};
/** Views live in the hash, so the browser's back button works. */
function go(view, opts = {}) {
  pending = opts;
  if (location.hash.slice(1) === view) show(); else location.hash = view;
}
function show() {
  const view = location.hash.slice(1), opts = pending; pending = {};
  const l = lesson(view), fresh = !progress.get().opened;
  scrollTo(0, 0);
  if (fresh && view !== 'placement') { if (view && view !== 'opening') history.replaceState(null, '', '#opening'); return showOpening(root, { go, finish: opened }); }
  if (view === 'counting' || view === 'opening') return showOpening(root, { go, finish: opened, again: true });
  if (view === 'placement') return showPlacement(root, { go, place: known => { opened(); known.forEach(id => progress.complete(id, 'known')); go('map', { just: known.length ? known : null }); } });
  if (l && progress.status(view) !== 'locked') {
    return play(root, l, { review: opts.review, onLeave: () => go('map'), onDone: () => { if (opts.review) return go('map'); progress.complete(view); go('map', { just: [view] }); } });
  }
  showMap(root, { go, just: opts.just });
}
function opened() { progress.set({ opened: true }); if (!progress.has('counting')) progress.complete('counting'); }

addEventListener('hashchange', show);
let wide = innerWidth >= 900;
addEventListener('resize', () => { if (wide !== (innerWidth >= 900)) { wide = !wide; if (root.querySelector('.map')) show(); } });
show();
