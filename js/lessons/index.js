// Every finished lesson, in the order of the map. Add a file, add a line.
import placeValue from './place-value.js';
import addSubtract from './add-subtract.js';
import multiplyDivide from './multiply-divide.js';
import negatives from './negatives.js';
import fractions from './fractions.js';
import decimals from './decimals.js';
import ratios from './ratios.js';
import percentages from './percentages.js';
import variables from './variables.js';
import equations from './equations.js';
import inequalities from './inequalities.js';
import absoluteValue from './absolute-value.js';
import expressions from './expressions.js';
import systems from './systems.js';

export const lessons = [placeValue, addSubtract, multiplyDivide, negatives, fractions, decimals, ratios, percentages, variables, equations, inequalities, absoluteValue, expressions, systems];
export const lesson = id => lessons.find(l => l.id === id);
