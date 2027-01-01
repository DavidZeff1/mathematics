// Each instrument is mount(host, opts, emit) → { lock() }.
// It calls emit(state) whenever the learner changes something; state.value is
// what gets checked when it is used to answer a question.
import { threading } from './threading.js';
import { board } from './board.js';
import { river } from './river.js';
import { balance } from './balance.js';
import { net } from './net.js';
import { lab } from './lab.js';
import { pad, choice } from './answers.js';

const all = { threading, board, river, balance, net, lab, pad, choice };
export const mount = (type, host, opts, emit) => all[type](host, opts ?? {}, emit);
