// Shared state and helpers for every screen (js/screens/*.js).
// Data (Q, byId, TR, MAN, COV, SG) is only (re)assigned here, in loadData(): other modules import live, read-only bindings.
// State that several screens reassign (the running question session and the running exam) lives in the `run` object.
import { h, icon, toast, shuffle } from './ui.js';
import { t, setUi, uiLang } from './i18n.js';
import * as st from './store.js';
import * as bk from './backup.js';
import { loadLessons, lessonFrac, lessonsFor, explain } from './learn.js';

export const { state: S, save, today, CLASSES, LANGS, EXAM } = st;
export const TOPICS = ['vehicle', 'signs', 'safety', 'law'];
export const LANG_NAMES = { he: 'עברית', en: 'English', ru: 'Русский', fr: 'Français', es: 'Español' };
export const app = () => document.getElementById('app');
export let Q = [], byId = new Map(), MAN = null, COV = null, SG = null;
export const TR = {};
/** state reassigned from several screens: run.session (question flow), run.exam (full exam) */
export const run = { session: null, exam: null };

// ---------- router registry (app.js registers route(); screens call it without importing the entry module) ----------
let routeFn = () => {};
export const setRoute = f => { routeFn = f; };
export const route = (...a) => routeFn(...a);

// ---------- data ----------
export async function getJSON(u, ms = 15000) {   // timeout so a stalled network never leaves the loading screen forever
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(u, { signal: ac.signal });
    if (!r.ok) throw new Error(u);
    return await r.json();
  } finally { clearTimeout(tm); }
}
export async function loadData() {
  [Q, MAN] = await Promise.all([getJSON('data/q.he.json'), getJSON('data/manifest.json'), loadLessons(getJSON),
    // question → lesson map and the sign dictionary: optional, the app works without them (no why box)
    getJSON('data/coverage.json').then(x => { COV = x; }, () => {}), getJSON('data/signs.json').then(x => { SG = x; }, () => {})]);
  byId = new Map(Q.map(p => [p.id, p]));
}
export const why = id => explain(id, cls(), COV, SG);
/** lesson that teaches a question (for "learn this" links), or null */
export const lessonFor = id => why(id)?.lesson || null;
export async function loadLang(l) {
  if (l !== 'he' && !TR[l]) { try { TR[l] = await getJSON(`data/q.${l}.json`); } catch { TR[l] = {}; } }
}
export const prof = () => S().profile;
export const cls = () => prof()?.cls || 'B';
export const funOn = () => prof()?.fun !== false;   // v1.27: the 'fun' switch in the settings also covers celebrations, praise and the mascot
export function view(id, forceHe = false) {
  const p = byId.get(id), l = prof()?.lang || 'he', tr = !forceHe && l !== 'he' && TR[l]?.[id];
  return tr ? { ...p, q: tr[0], a: tr[1], c: tr[2], lang: l, tr: true } : { ...p, lang: 'he', tr: false };
}
export const pool = (c = cls()) => Q.filter(p => p.t.includes(c)).map(p => p.id);
export const topicPool = (k, c = cls()) => Q.filter(p => p.k === k && p.t.includes(c)).map(p => p.id);
export const signPool = (c = cls()) => Q.filter(p => p.k === 'signs' && p.i && p.t.includes(c)).map(p => p.id);
export const frac = ids => ids.length ? ids.filter(st.mastered).length / ids.length : 0;
export const mistakes = () => pool().filter(st.inMistakes);
export const dueList = () => pool().filter(st.isDue);
export function pick(ids, n) {
  const due = shuffle(ids.filter(st.isDue)).slice(0, Math.ceil(n * 0.4));
  const fresh = shuffle(ids.filter(id => !st.info(id)));
  const rest = shuffle(ids.filter(id => st.info(id) && !due.includes(id))).sort((a, b) => st.info(a)[0] - st.info(b)[0]);
  return shuffle([...new Set([...due, ...fresh, ...rest])].slice(0, n));
}
// v1.22: weak spots – from the learner's own answers only: lessons (or topics, for classes without lessons) with ≥4 answers and the lowest accuracy under 80%
export function weakSpots(max = 3) {
  const hasL = lessonsFor(cls()).length > 0, g = new Map();
  for (const id of pool()) {
    const r = st.info(id); if (!r) continue;
    const key = hasL ? lessonFor(id)?.id : byId.get(id).k; if (!key) continue;
    const a = g.get(key) || [0, 0]; a[0] += r[2]; a[1] += r[3]; g.set(key, a);
  }
  return [...g.entries()].filter(([, a]) => a[0] >= 4 && a[1] / a[0] < 0.8)
    .map(([k, a]) => ({ k, acc: a[1] / a[0], n: a[0], l: hasL ? lessonsFor(cls()).find(x => x.id === k) : null }))
    .sort((x, y) => x.acc - y.acc).slice(0, max);
}
export const weakIds = ws => {
  const ks = new Set(ws.map(w => w.k));
  return pool().filter(id => ks.has(ws[0]?.l ? lessonFor(id)?.id : byId.get(id).k));
};
// v1.22: 'תרגול יומי' – about 10: due questions first (missed ones before the rest), then other mistakes, then weak spots, then new questions
const DAILY_N = 10;
export function dailyIds() {
  const P = pool(), due = P.filter(st.isDue), out = [];
  const add = ids => { for (const id of ids) { if (out.length >= DAILY_N) break; if (!out.includes(id)) out.push(id); } };
  add(shuffle(due.filter(st.wasWrong))); add(shuffle(due)); add(shuffle(P.filter(st.inMistakes)));
  const ws = weakSpots(); if (ws.length) add(shuffle(weakIds(ws).filter(id => !st.mastered(id))));
  add(shuffle(P.filter(id => !st.info(id)))); add(shuffle(P.filter(id => !st.mastered(id))));
  return out;
}
export const trOld = l => { const m = MAN?.langs?.[l]?.resourceModified; return m && m < '2021' ? m.slice(0, 4) : ''; };
export const dirOf = l => (l === 'he' ? 'rtl' : 'ltr');

// ---------- gamification ----------
export const totals = () => Object.values(S().days).reduce((a, d) => [a[0] + d[0], a[1] + d[1]], [0, 0]);
export const BADGES = [
  ['first', () => totals()[0] >= 1], ['c50', () => totals()[1] >= 50], ['c500', () => totals()[1] >= 500],
  ['s3', () => st.streak() >= 3], ['s7', () => st.streak() >= 7], ['s30', () => st.streak() >= 30],
  ['signs', () => Q.filter(p => p.k === 'signs' && st.mastered(p.id)).length >= 50],
  ['exam', () => S().ex.length >= 1], ['pass', () => S().ex.some(e => e[2] >= EXAM.pass)],
  ['pass3', () => S().ex.length >= 3 && S().ex.slice(-3).every(e => e[2] >= EXAM.pass)],
  ['review', () => !!S().badges.review], ['backup', () => !!bk.getMeta().lastBackup],
];
export function checkBadges() {
  const got = [];
  for (const [k, f] of BADGES) if (!S().badges[k] && f()) { S().badges[k] = Date.now(); got.push(k); }
  if (got.length) { save(); toast(t('bd.new', t('bd.' + got[0]))); }
}
/** an estimate only: 15% lessons mastered (when the class has lessons), 50% questions mastered, 35% the last 3 exams */
export function readiness() {
  const m = frac(pool()), ex = S().ex.filter(e => e[1] === cls()).slice(-3), hasL = lessonsFor(cls()).length > 0;
  const wl = hasL ? 0.15 : 0, base = wl * lessonFrac(cls()) + 0.5 * m;
  return ex.length ? base + 0.35 * (ex.reduce((a, e) => a + e[2], 0) / ex.length / EXAM.n) : base / (wl + 0.5);
}

// ---------- shell ----------
export const FS = [0.9, 1, 1.18, 1.32, 1.5];
export const fsLevel = p => (Number.isInteger(p?.fsz) && p.fsz >= 0 && p.fsz < FS.length ? p.fsz : p?.big ? 2 : 1);
export function applyPrefs() {
  const p = prof() || {}; setUi(p.ui || 'he');
  const de = document.documentElement; de.lang = uiLang(); de.dir = dirOf(uiLang());
  de.dataset.theme = p.theme || 'auto';
  // v1.21 (1e): font size in 5 steps (A−/A+ in a lesson; the settings checkbox 'large text' = step 3)
  const fz = fsLevel(p); de.classList.toggle('big', fz >= 2); de.style.setProperty('--fs', FS[fz] + 'rem');
  document.title = t('app.title');
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  const nav = document.getElementById('nav'); nav.setAttribute('aria-label', t('nav.main'));
  nav.replaceChildren(...[
    ['home', 'home', 'nav.home'], ['learn', 'learn', 'nav.learn'], ['practice', 'book', 'nav.practice'],
    ['exam', 'exam', 'nav.exam'], ['stats', 'chart', 'nav.stats'], ['settings', 'more', 'nav.more']]
    .map(([r, i, k]) => h('a', { href: '#/' + r, 'data-route': r }, icon(i), h('span', { text: t(k) }))));
  nav.hidden = !p.cls;
}
export function markNav(r) {
  document.querySelectorAll('#nav a').forEach(a => {
    if (a.dataset.route === r) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}
export function screen(title, ...kids) {
  const h1 = h('h1', { tabindex: '-1', text: title });
  app().replaceChildren(h('div', { class: 'screen' }, h1, ...kids));
  requestAnimationFrame(() => h1.focus({ preventScroll: true })); scrollTo(0, 0);
}
export const btn = (label, onclick, cls = 'btn', ic, extra = {}) =>
  h('button', { type: 'button', class: cls, onclick, ...extra }, ic && icon(ic), h('span', { text: label }));
export const link = (label, href, cls = 'btn', ic) => h('a', { class: cls, href }, ic && icon(ic), h('span', { text: label }));
export const tile = (href, ic, title, sub, cls = '') =>
  h('a', { class: 'tile ' + cls, href }, icon(ic), h('b', { text: title }), h('small', { text: sub }));
export const clsName = c => `${t('cls.' + c)} (${c === '1' ? '1' : c})`;
export const fmtDate = iso => iso
  ? new Date(iso.slice(0, 10) + 'T12:00:00Z').toLocaleDateString(uiLang() === 'he' ? 'he-IL' : 'en-GB',
    { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  : '2021';
export const bankNotice = () => h('p', { class: 'notice', role: 'note' }, icon('info'),
  h('span', { text: t('disc.bank', fmtDate(MAN?.langs?.he?.resourceModified)) }));
