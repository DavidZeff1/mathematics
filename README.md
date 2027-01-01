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

Ten islands, 52 topics, each with its own lesson. Finishing one unlocks the ones that depend on it.

| Island | Branch | Topics |
|---|---|---|
| Tally Rock | Number | Counting, Place value, Adding and subtracting, Multiplying and dividing |
| The Broken Delta | Parts of numbers | Negative numbers, Fractions, Decimals, Ratios, Percentages |
| Counterweight | Algebra | Variables, Solving equations, Inequalities, Absolute value, Factoring expressions, Systems of equations |
| Span | Geometry | Angles, Triangles, Area, Pythagoras, Quadrilaterals, Congruence and similarity, Symmetry and movement, Circles, Surface area and volume |
| The Engine Works | Functions | Functions, Graphs and slope, Quadratics, Exponentials, Logarithms, Shifting, combining and undoing functions, Polynomials, Rational expressions, Sequences and series |
| Wheelhouse | Trigonometry | Sine, cosine and tangent, The unit circle, Waves |
| Weather Isle | Probability and statistics | Samples and studies, Probability, Averages and spread, Scatterplots and regression, Counting and expected value, Distributions |
| Mainspring | Calculus | Limits, Derivatives, Integrals |
| The Loom | Linear algebra | Coordinate geometry, Vectors, Matrices, Transformations |
| The Uncharted | Proof and number theory | Proof, Primes and number theory, A glimpse of higher math |

There is also an optional placement check, spaced review of finished topics, and sound that can be switched off.

Progress is stored in the browser's `localStorage`. Nothing leaves the device.

## How it fits together

```
js/lessons/      what is taught: text, questions, hints, misconceptions (plain data, no DOM)
js/engine/       how it is taught: lesson player, adaptive difficulty, progress, sound, drawing
js/instruments/  what you handle: star threading, shelves, star nets, river slabs, balance, number pad, choices,
                 and `lab`, a drawing with sliders, handles and buttons that most lessons use
js/world/        curriculum and its dependencies, map, opening, placement check
```

## Add a lesson

1. Add the topic and what it needs to `js/world/curriculum.js`, and give it a piece of its island in `js/world/art.js` with `feat('<topic id>', …)`.
2. Create `js/lessons/<id>.js`, and list it in `js/lessons/index.js` in map order.

Most lessons are written with the helpers in `js/lessons/kit.js`. `sequences.js` is a good one to copy.

```js
export default {
  id: 'angles', title: 'Angles', paint: '#b5cf9c', token: 'tile', // star | wave | stone | tile
  hook: 'Shown on the map before the lesson.', restored: 'Shown when it is finished.',
  steps: [
    lab('A puzzle', '<p>…</p>', { params: { t: { label: 'Turn:', lo: 0, hi: 180, at: 30 } }, scene: s => plane([0, 5], [0, 5], []) },
      s => s.t === 90,             // the goal
      'What they just found.',
      [{ t: 90 }]),                // moves that reach the goal; the tests play them
    why(['Plain English.', picture], ['Then notation.', picture]),
    lab('Discover', …), why(…),
    practise('…'),
    challenge('A title', num({ … })),
  ],
  levels: [[random => question], [/* harder */], [/* hardest */]],
  weave: [random => question],     // older topics; set `from: '<topic id>'`
};
```

Questions are made with `num` (a typed number), `choose` (options) or `adjust` (set the drawing). Each needs at least two hints and two worked steps, an explanation for the likely wrong answers (`slips` or `no`), and a `proof`: a function that works the answer out again in a different way.

Underneath, a question:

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

Pictures are plain data, drawn by `js/instruments/pictures.js` and `plots.js`: number lines, planes, charts, tables, tiles, cubes, dice and so on. A new kind of manipulation is a new file in `js/instruments/`.

## Tests

```bash
npm test
```

Generates thousands of questions and checks each answer, hint, worked step and wrong-answer explanation, recomputing the math separately, and evaluating every sum that is printed. `LESSONS=angles,area npm test` or `SHARD=1/3 npm test` runs part of it.

```bash
npm run test:e2e
```

Plays every lesson start to finish in Chromium, on desktop and phone sizes, with and without mistakes. Needs Playwright. `ONLY=phone`, `LESSONS=…` and `SHARD=1/4` work here too.

## Fonts

Londrina Solid and Averia, both under the SIL Open Font License (see `fonts/`).
