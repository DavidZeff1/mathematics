// To add a lesson: write js/lessons/<topic>.js (see README) and list it here.
import placeValue from './place-value.js';
import fractions from './fractions.js';
import equations from './equations.js';

export const lessons = [placeValue, fractions, equations];
export const lesson = id => lessons.find(l => l.id === id);
