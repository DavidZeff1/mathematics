// Plays every lesson start to finish in a real browser, making mistakes on the way.
//   node tests/e2e.mjs [outDir]     needs Playwright with Chromium
//   ONLY=phone, LESSONS=angles,area or SHARD=1/4 run part of it
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import assert from 'node:assert/strict';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/')('playwright')); }

const out = process.argv[2], only = process.env.ONLY, // ONLY=desktop or phone runs half
  home = new URL('..', import.meta.url).pathname;
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const server = createServer(async (q, s) => { const f = normalize(q.url.split('?')[0]); try { const b = await readFile(join(home, f === '/' ? 'index.html' : f)); s.writeHead(200, { 'content-type': mime[extname(f)] ?? 'text/html' }); s.end(b); } catch { s.writeHead(404); s.end(); } }).listen(0);
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const state = topics => JSON.stringify({ opened: true, sound: false, topics: Object.fromEntries(topics.map(t => [t, { status: 'done', stage: 0, due: 9e15 }])), at: {} });
const devices = { desktop: { viewport: { width: 1280, height: 800 } }, phone: { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true } };

async function open(name, topics, hash = '') {
  const c = await browser.newContext({ ...devices[name], reducedMotion: 'reduce' }), p = await c.newPage(); p.errors = [];
  p.on('pageerror', e => p.errors.push(String(e))); p.on('console', m => m.type() === 'error' && p.errors.push(m.text()));
  p.setDefaultTimeout(6000);
  if (topics) await c.addInitScript(v => { if (!localStorage.getItem('half-drawn-world/1')) localStorage.setItem('half-drawn-world/1', v); }, state(topics));
  await p.goto(url + hash); await p.waitForSelector('#app section'); return p;
}
const shot = async (p, n) => { if (out) await p.screenshot({ path: join(out, n + '.png'), fullPage: true }); };
// The page clips sideways overflow, so also look for anything sticking out of its own box or off the screen.
const fits = async (p, n) => assert.deepEqual(await p.evaluate(() => [
  ...(document.documentElement.scrollWidth > innerWidth + 1 ? ['page scrolls sideways'] : []),
  ...[...document.querySelectorAll('.words,.says,.big,.btn,.option,.reading,.ledger,.count')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => `${e.className}: ${e.textContent.slice(0, 60)}`),
  ...[...document.querySelectorAll('.lesson button,.eq,.frac,.bars,.pair')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth + 1 || b.left < -1); }).map(e => `off screen: ${e.textContent.slice(0, 60)}`)]), [], n);
const info = p => p.evaluate(() => { const s = document.getElementById('stage'), q = s?.question; return { step: s?.step, q: q && { key: q.key, type: q.type, answer: q.answer, hints: q.hints.length, set: q.set, miss: q.miss, opts: q.opts.options?.map(o => o.v), sides: q.type === 'balance' ? q.opts : null, n: q.opts.n, lock: q.opts.lockCuts, base: q.opts.places } }; });
const many = async (p, sel, n) => { for (let i = 0; i < n; i++) await p.click(sel); };

async function enter(p, q, v) {
  if (q.type === 'pad') { await p.click('[data-k=C]'); for (const c of String(v)) await p.click(`.key[data-k="${c}"]`); }
  if (q.type === 'net') await stretch(p, v);
  if (q.type === 'lab') await apply(p, v);
  if (q.type === 'choice') await p.click(`.option[data-i="${q.opts.indexOf(v)}"]`);
  if (q.type === 'board') { const d = String(v).padStart(q.base, '0'); for (let i = 0; i < q.base; i++) { while (await p.locator(`[data-take="${i}"]`).isEnabled() && +(await p.locator('.sr').textContent()).split(',')[i].trim().split(' ')[0]) await p.click(`[data-take="${i}"]`); await many(p, `[data-add="${i}"]`, +d[i]); } }
  if (q.type === 'river') { while (await p.locator('#lift').isEnabled()) await p.click('#lift'); if (!q.lock) await p.fill('#cuts', String(v[1])); await many(p, '#lay', v[0]); }
}
async function apply(p, m) { // a lab move: a button's number, or new slider settings
  if (typeof m === 'number') return p.click(`[data-act="${m}"]`);
  for (const [k, v] of Object.entries(m)) await p.fill(`#p-${k}`, String(v));
}
async function stretch(p, [r, c]) { // set a net to r rows of c with its buttons
  const now = async k => +(await p.getAttribute('.net', `data-${k}`));
  for (const [k, id, want] of [['rows', 'row', r], ['cols', 'col', c]]) while (await now(k) !== want) await p.click(`#${id}-${await now(k) < want ? 'more' : 'less'}`);
}
async function beam(p, { left: l, right: r, swap }) {
  if (swap) { await p.click('#swap-y'); r = { x: 1, n: 5 }; }
  const x = Math.min(l.x ?? 0, r.x ?? 0); await many(p, '#both-x', x); await many(p, '#both-n', Math.min(l.n ?? 0, r.n ?? 0));
  const k = Math.abs((l.x ?? 0) - (r.x ?? 0)); if (k > 1) await p.click(`[data-share="${k}"]`);
}
const wrongFor = q => q.type === 'lab' ? q.miss : q.type === 'choice' ? q.opts.find(o => o !== q.answer) : q.type === 'net' ? [q.answer[0], q.answer[1] + 1] : q.type === 'river' ? (q.lock ? [q.answer[0] === 1 ? 2 : q.answer[0] - 1, q.n] : q.answer[1] === 5 ? [1, 7] : [2, 5]) : q.type === 'board' ? +String(q.answer).split('').reverse().join('') === q.answer ? q.answer + 1 : +String(q.answer).split('').reverse().join('') : q.answer + 3;

/** What to do on each hands-on step, by lesson and step number. */
const hands = {
  'place-value': { 0: p => many(p, '#thread-next', 30), 1: p => many(p, '[data-add="1"]', 5), 2: p => many(p, '[data-take="1"]', 3), 3: p => p.click('#swap'), 5: async p => { await many(p, '[data-add="0"]', 2); await many(p, '[data-add="2"]', 4); } },
  'add-subtract': { 0: async p => { await p.click('[data-pour="0"]'); await p.click('[data-pour="1"]'); }, 1: async p => { await p.click('[data-pour="1"]'); await p.click('[data-pour="0"]'); }, 3: async p => { await p.click('[data-take="0"]'); await many(p, '[data-take="1"]', 2); }, 4: async p => { await p.click('[data-take="0"]'); await many(p, '[data-take="1"]', 8); } },
  'multiply-divide': { 0: p => stretch(p, [4, 6]), 1: p => p.click('#turn'), 3: p => many(p, '#cut-more', 2), 5: p => stretch(p, [4, 6]), 6: p => stretch(p, [4, 5]) },
  fractions: { 0: async p => { await p.click('#lay'); await p.fill('#cuts', '4'); await many(p, '#lay', 2); }, 1: p => many(p, '#lay', 6), 2: async p => { await p.click('#lay'); for (const n of [3, 8, 6]) await p.fill('#cuts', String(n)); } },
  equations: { 0: async p => { await many(p, '#left-n', 3); await many(p, '#right-n', 3); }, 2: p => p.click('[data-share="2"]'), 3: async p => { await p.click('[data-share="2"]'); assert.match(await p.textContent('.nudge'), /won’t share/); await p.click('#both-n'); await p.click('[data-share="2"]'); }, 5: async p => { await p.click('#both-x'); await many(p, '#both-n', 2); await p.click('[data-share="2"]'); } },
};

async function playLesson(name, id, before, plan) {
  const p = await open(name, before, '#' + id), tag = `${name}-${id}-${plan}`, seen = new Set(); let asked = 0;
  for (let guard = 0; guard < 90; guard++) {
    if (await p.locator('.map').count()) break;
    const { step, q } = await info(p);
    if (q) {
      asked++; await fits(p, `${tag} ${q.key}`);
      const fresh = !seen.has(q.type); seen.add(q.type);
      if (plan === 'mistakes' && q.type !== 'balance' && asked % 3 !== 0) {
        await enter(p, q, wrongFor(q)); await p.click('#check');
        const said = await p.textContent('#reply'); assert.ok(said.length > 35 && /go/.test(said), `${tag} ${q.key}: explains`);
        assert.equal(await p.locator('#next').count(), 0, 'a wrong answer does not pass'); if (fresh) await shot(p, `${tag}-wrong-${q.type}`);
        await fits(p, `${tag} wrong ${q.key}`);
      }
      if (plan === 'mistakes' && asked % 4 === 0) {
        for (let h = 0; h < q.hints; h++) await p.click('#hint');
        await p.click('#work'); while (await p.locator('#step').count()) await p.click('#step');
        if (fresh || asked === 4) await shot(p, `${tag}-working`);
      } else if (q.type === 'balance') await beam(p, q.sides); else { await enter(p, q, q.set ?? q.answer); await p.click('#check'); }
      assert.equal(await p.locator('#next').count(), 1, `${tag} ${q.key}: right answer accepted`);
      if (fresh && plan === 'clean') await shot(p, `${tag}-right-${q.type}`);
      const end = /repaired/.test(await p.textContent('#next')); await p.click('#next'); if (end) await p.waitForSelector('.map');
    } else if (await p.locator('#more').count()) { await shot(p, `${tag}-enough`); await p.click('#next'); } else if (await p.locator('#next').count()) { await fits(p, `${tag} step ${step}`); await p.click('#next'); } else {
      if (hands[id]) await hands[id][step](p); else for (const m of await p.evaluate(async ([i, n]) => (await import('./js/lessons/index.js')).lesson(i).steps[n].solve, [id, step])) { if (await p.locator('#next').count()) break; await apply(p, m); }
      await p.waitForSelector('#next'); await shot(p, `${tag}-step${step}`); await fits(p, `${tag} step ${step}`);
      if (step === 1 && hands[id]) { await p.click('#next'); await p.reload(); await p.waitForSelector('.lesson'); assert.equal((await info(p)).step, 2, 'picks up where it left off'); } else await p.click('#next');
    }
  }
  await p.waitForSelector('.map'); await p.reload(); await p.waitForSelector('.map');
  assert.equal(await p.locator(`[data-pip="${id}"].done`).count(), 1, `${tag}: restored and remembered`);
  assert.deepEqual(p.errors, [], tag); console.log('ok', tag, asked, 'questions'); await p.context().close();
}
async function wayIn(name) {
  const p = await open(name); await fits(p, 'opening');
  await p.locator('.first-star').first().click(); await p.locator('.first-star').first().click(); assert.match(await p.textContent('#tell'), /already has its number/);
  for (let i = 1; i < 10; i++) await p.locator('.first-star').nth(i).click();
  await p.click('#place'); await p.click('#begin');
  for (let i = 0; i < 2; i++) { const { q } = await info(p); await enter(p, q, q.answer); await p.click('#check'); }
  await p.click('#unsure'); await p.click('#unsure'); assert.match(await p.textContent('#note'), /place value.*adding/s); await shot(p, `${name}-placement`); await p.click('#finish');
  await p.waitForSelector('[data-pip="place-value"].done');
  await p.locator('#isle-delta').focus(); await p.keyboard.press('Enter'); await p.waitForSelector('#sheet li.locked');
  await p.keyboard.press('Escape'); assert.equal(await p.evaluate(() => document.activeElement.id), 'isle-delta');
  await p.goto(url + '#equations'); await p.waitForSelector('.map'); // locked lessons can't be jumped to
  await p.click('#mute'); await p.reload(); assert.match(await p.textContent('#mute'), /off/);
  await p.locator('#isle-tally').focus(); await p.keyboard.press('Enter'); await p.click('[data-review="place-value"]'); await p.waitForSelector('.lesson'); assert.ok((await info(p)).q);
  await p.click('#leave'); await p.waitForSelector('.map'); await p.click('#more'); await p.click('#reset'); await p.click('#reset'); await p.waitForSelector('.opening:not(.full)');
  assert.deepEqual(p.errors, []); console.log('ok', name, 'way in, placement, keyboard, mute, review, reset'); await p.context().close();
}
async function byHand() { // dragging, with motion on
  const c = await browser.newContext(devices.desktop), p = await c.newPage(); await c.addInitScript(v => localStorage.setItem('half-drawn-world/1', v), state([...below('equations'), ...below('multiply-divide')]));
  const drag = async (a, b) => { await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(...b, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(60); };
  const mid = async s => { const b = await p.locator(s).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  await p.goto(url + '#fractions'); await p.waitForSelector('[data-piece]'); await p.fill('#cuts', '4');
  for (let i = 0; i < 3; i++) { const [x, y] = await mid('[data-piece]'); await drag([x, y], [x + 30, y - 170]); } await p.waitForSelector('#next');
  await p.goto(url + '#equations'); await p.waitForSelector('[data-pan=left] [data-item=n]');
  for (const s of ['left', 'right']) for (let i = 0; i < 3; i++) { const [x, y] = await mid(`[data-pan=${s}] [data-item=n]`); await drag([x, y], [x, y - 140]); await p.waitForTimeout(900); } await p.waitForSelector('#next');
  await p.goto(url + '#multiply-divide'); await p.waitForSelector('[data-grip]'); const [gx, gy] = await mid('[data-grip]'), cell = (await p.locator('.net svg').boundingBox()).width / 440 * 30;
  await drag([gx, gy], [gx + 5 * cell, gy + cell]); await p.waitForSelector('#next');
  await p.goto(url + '#place-value'); await p.waitForSelector('.threading'); const b = await p.locator('.threading svg').boundingBox();
  await p.mouse.move(b.x + b.width * .28, b.y + 20); await p.mouse.down();
  for (let y = 20; y < b.height; y += 22) await p.mouse.move(b.x + b.width * ((y - 20) / 22 % 2 ? .29 : .97), b.y + y, { steps: 30 });
  await p.mouse.up(); await p.waitForSelector('#next'); console.log('ok dragging: slabs, stones, nets and stars'); await c.close();
}
const jobs = [() => wayIn('desktop'), () => wayIn('phone'), byHand];
if (only) jobs.splice(0, 3, ...(only === 'desktop' ? [jobs[0], jobs[2]] : [jobs[1]]));
const { topics } = await import('../js/world/curriculum.js');
const below = id => { const out = new Set(), go = k => topics.find(t => t.id === k).needs.forEach(n => { out.add(n); go(n); }); go(id); return [...out]; };
const pickd = process.env.LESSONS?.split(','), [part, parts] = (process.env.SHARD ?? '1/1').split('/').map(Number);
if (pickd && !pickd.includes('way') || part > 1) jobs.length = 0;
let plays = []; for (const d of Object.keys(devices).filter(d => !only || d === only)) for (const plan of ['clean', 'mistakes']) for (const { id } of topics.slice(1)) if (!pickd || pickd.includes(id)) plays.push([d, id, below(id), plan]);
plays.filter((_, i) => i % parts === part - 1).forEach(a => jobs.push(() => playLesson(...a)));
let failed = 0;
await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) { try { await jobs.shift()(); } catch (e) { failed++; console.log('FAIL', e.stack.split('\n').filter(l => !/node_modules/.test(l)).slice(0, 9).join('\n')); } } }));
await browser.close(); server.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
