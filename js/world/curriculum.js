// The whole path. Each topic lists what it depends on; the map, the locks and
// the placement check all read from here. Lessons live in js/lessons.
const T = (id, name, needs = []) => ({ id, name, needs });

export const islands = [
  { id: 'tally', name: 'Tally Rock', about: 'Number', gives: 'the stars', paint: ['#63b08c', '#2d5f78', '#f2f4ef', '#ffc933'], topics: [
    T('counting', 'Counting'), T('place-value', 'Place value', ['counting']),
    T('add-subtract', 'Adding and subtracting', ['place-value']), T('multiply-divide', 'Multiplying and dividing', ['add-subtract'])] },
  { id: 'delta', name: 'The Broken Delta', about: 'Parts of numbers', gives: 'the rivers', paint: ['#8fc07a', '#3a7d86', '#f2f4ef', '#74d3dc'], topics: [
    T('negatives', 'Negative numbers', ['add-subtract']), T('fractions', 'Fractions', ['multiply-divide']),
    T('decimals', 'Decimals', ['fractions', 'place-value']), T('ratios', 'Ratios', ['fractions']), T('percentages', 'Percentages', ['decimals', 'ratios'])] },
  { id: 'counterweight', name: 'Counterweight', about: 'Algebra', gives: 'the great lift', paint: ['#f0b06a', '#a84f45', '#f2f4ef', '#ef5a3c'], topics: [
    T('variables', 'Variables', ['multiply-divide', 'negatives', 'fractions']), T('equations', 'Solving equations', ['variables']),
    T('inequalities', 'Inequalities', ['equations']), T('absolute-value', 'Absolute value', ['inequalities', 'negatives']),
    T('expressions', 'Factoring expressions', ['variables']), T('systems', 'Systems of equations', ['equations', 'inequalities'])] },
  { id: 'span', name: 'Span', about: 'Geometry', gives: 'the bridges', paint: ['#9ecb8d', '#54766f', '#f2f4ef', '#ef5a3c'], topics: [
    T('angles', 'Angles', ['equations']), T('triangles', 'Triangles', ['angles']),
    T('area', 'Area', ['multiply-divide', 'fractions']), T('pythagoras', 'Pythagoras', ['triangles', 'area']),
    T('quadrilaterals', 'Quadrilaterals', ['triangles']), T('similarity', 'Congruence and similarity', ['triangles', 'ratios']), T('symmetry', 'Symmetry and movement', ['angles']),
    T('circles', 'Circles', ['angles', 'area']), T('volume', 'Surface area and volume', ['area', 'circles'])] },
  { id: 'engine', name: 'The Engine Works', about: 'Functions', gives: 'the machines', paint: ['#e9c46a', '#7c4f58', '#9fdcdc', '#ef5a3c'], topics: [
    T('functions', 'Functions', ['equations']), T('graphs', 'Graphs and slope', ['functions', 'negatives']), T('quadratics', 'Quadratics', ['graphs', 'area', 'expressions']),
    T('exponentials', 'Exponentials', ['graphs', 'percentages']), T('logarithms', 'Logarithms', ['exponentials']),
    T('function-changes', 'Shifting, combining and undoing functions', ['quadratics']), T('polynomials', 'Polynomials', ['quadratics']),
    T('rational', 'Rational expressions', ['polynomials']), T('sequences', 'Sequences and series', ['exponentials'])] },
  { id: 'wheel', name: 'Wheelhouse', about: 'Trigonometry', gives: 'the tides', paint: ['#7fc3b4', '#3b5f86', '#f2f4ef', '#ffc933'], topics: [
    T('trig-ratios', 'Sine, cosine and tangent', ['pythagoras', 'similarity']), T('unit-circle', 'The unit circle', ['trig-ratios', 'graphs']),
    T('waves', 'Waves', ['unit-circle'])] },
  { id: 'weather', name: 'Weather Isle', about: 'Probability and statistics', gives: 'the weather', paint: ['#a9c98b', '#5a6f8c', '#f2f4ef', '#9fdcdc'], topics: [
    T('studies', 'Samples and studies', ['percentages']), T('probability', 'Probability', ['fractions', 'percentages']), T('averages', 'Averages and spread', ['graphs']),
    T('two-variable', 'Scatterplots and regression', ['averages']), T('counting-ways', 'Counting and expected value', ['probability']),
    T('distributions', 'Distributions', ['counting-ways', 'averages'])] },
  { id: 'mainspring', name: 'Mainspring', about: 'Calculus', gives: 'motion itself', paint: ['#f2a48f', '#7b4a68', '#f2f4ef', '#ffc933'], topics: [
    T('limits', 'Limits', ['quadratics', 'exponentials']), T('derivatives', 'Derivatives', ['limits', 'waves']), T('integrals', 'Integrals', ['derivatives'])] },
  { id: 'loom', name: 'The Loom', about: 'Linear algebra', gives: 'the fabric of space', paint: ['#f3c56d', '#8a5148', '#f2a3a5', '#17616e'], topics: [
    T('coordinates', 'Coordinate geometry', ['pythagoras', 'graphs', 'circles']), T('vectors', 'Vectors', ['coordinates']), T('matrices', 'Matrices', ['vectors']),
    T('transformations', 'Transformations', ['matrices', 'trig-ratios'])] },
  { id: 'uncharted', name: 'The Uncharted', about: 'Proof and number theory', gives: 'the edge of the map', paint: ['#f6d9a8', '#b3685f', '#f2f4ef', '#ef5a3c'], topics: [
    T('proof', 'Proof', ['equations', 'triangles']), T('primes', 'Primes and number theory', ['proof']),
    T('beyond', 'A glimpse of higher math', ['primes', 'integrals', 'transformations'])] },
];
export const topics = islands.flatMap(i => i.topics);
const byId = Object.fromEntries(topics.map(t => [t.id, t]));
export const topic = id => byId[id];
export const islandOf = id => islands.find(i => i.topics.some(t => t.id === id));
