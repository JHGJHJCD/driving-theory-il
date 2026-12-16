// Lessons (#/learn/...): the screens themselves are in js/learn.js; this wires them to the shared helpers and the question flow
import { makeLearn } from '../learn.js';
import { save, COV, byId, prof, cls, view, pool, pick, applyPrefs, fsLevel, FS, screen, btn, link, clsName } from '../core.js';
import { startSession } from './session.js';

export const LRN = makeLearn({
  cov: () => COV, screen, btn, link, view, pool, cls, prof, pick, clsName,
  setPref: (k, v) => { const p = prof(); if (p) { p[k] = v; if (k === 'fsz') p.big = v >= 2; save(); applyPrefs(); } },
  fsLevel: () => fsLevel(prof()), FS_N: FS.length, byId: { has: k => byId.has(k), get: k => byId.get(k) },
  startSession: (...a) => startSession(...a),
});
export const learn = (a, b) => LRN.route(a, b);
