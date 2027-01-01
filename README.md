# The Half-Drawn World

A hand-drawn world that comes back to life as you understand the math holding it together. It starts at counting and assumes nothing.

Everything not yet understood is pencil on grey paper. Understanding it floods it with colour. The map is the progress screen.

## Run it

There is no build step and there are no dependencies. The pages are plain ES modules, so they need a web server rather than `file://`:

```bash
npm start
```

Then open http://localhost:8000. Any static host works, including GitHub Pages.

## What is here

| Part | State |
|---|---|
| Opening (counting) | Playable |
| World map: 10 islands, 52 topics | All visible; unwritten topics are pencilled in |
| Place value, Adding and subtracting, Multiplying and dividing, Fractions, Solving equations | Complete lessons |
| Placement check, spaced review, saved progress | Working |

Progress is stored in the browser's `localStorage`. Nothing leaves the device.

## How it fits together

```
js/lessons/      what is taught: text, questions, hints, misconceptions (plain data, no DOM)
js/engine/       how it is taught: lesson player, adaptive difficulty, progress, sound, drawing
js/instruments/  what you handle: star threading, shelves, star nets, river slabs, balance, number pad, choices
js/world/        curriculum and its dependencies, map, opening, placement check
```

## Add a lesson

1. Its topic is already in `js/world/curriculum.js`, with the topics it needs.
2. Create `js/lessons/<name>.js` with the **same `id`** as the topic, and add it to `js/lessons/index.js`. The map, locks, placement check and tests pick it up from there.

Topics without a lesson are looked through when unlocking, so a gap in the path never blocks a finished lesson beyond it.

```js
export default {
  id: 'angles', title: 'Angles', paint: '#9ecb8d', token: 'stone', // star | wave | stone
  hook: 'Shown on the map before the lesson.', restored: 'Shown when it is finished.',
  steps: [
    { type: 'explore', part: 'A puzzle', say: '<p>…</p>', tool: 'board', opts: {},
      goal: state => true, during: [[state => false, 'A nudge']], done: 'What they just found.' },
    { type: 'explain', part: 'Why it works', beats: [{ say: '…', show: { type: 'bars', rows: [] } }] },
    { type: 'practice', part: 'Practise', say: '…' },
    { type: 'challenge', part: 'Challenge', say: '…', questions: [] },
  ],
  levels: [[random => question], [/* harder */]], // at least two levels
  weave: [random => question],                     // older topics inside new ones; set `from: '<topic id>'`
};
```

A question:

```js
{
  key: 'unique', prompt: '…', type: 'pad', opts: {}, answer: 42,
  ok: value => true,                        // optional, when several answers are right
  wrong: value => ({ say: 'the likely misconception', show: picture }),
  hints: ['a nudge', 'a stronger one'],     // at least two
  steps: [{ say: '…', show: picture }],     // the worked solution, at least two
  right: 'why it works', rightShow: picture,
}
```

Pictures (`stars`, `bars`, `balance`, `big`, `pair`) are in `js/instruments/pictures.js`. A new kind of manipulation is a new file in `js/instruments/`.

## Tests

```bash
npm test
```

Generates thousands of questions and checks each answer, hint, worked step and wrong-answer explanation, recomputing the math separately.

```bash
npm run test:e2e
```

Plays every lesson start to finish in Chromium, on desktop and phone sizes, with and without mistakes. Needs Playwright.

## Fonts

Londrina Solid and Averia, both under the SIL Open Font License (see `fonts/`).
