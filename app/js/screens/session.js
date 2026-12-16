// The question flow shared by practice, signs, review, bookmarks, search and lesson quizzes: one question at a time, then a summary.
// The running session is run.session (core.js), so the router and the settings reset can clear it.
import { h, icon, ring, toast, shuffle } from '../ui.js';
import { t } from '../i18n.js';
import * as st from '../store.js';
import * as tts from '../tts.js';
import * as sfx from '../sfx.js';
import { whyBox } from '../learn.js';
import { burst, line } from '../fun.js';
import {
  S, save, today, LANG_NAMES, TR, run, app, prof, cls, funOn, view, why, trOld, dirOf, checkBadges, route, screen, btn, link,
} from '../core.js';
import { LRN } from './learn.js';

export function startSession(kind, ids, title, again, extra = {}) {
  if (!ids.length) { location.hash = '#/home'; return; }
  run.session = { kind, ids, i: 0, ok: 0, xp0: S().xp, wrong: [], title, again, he: false, ...extra };
  renderQ();
}
export function qHeader(i, n, title, onquit) {
  return h('div', { class: 'qhead' }, btn(t('q.quit'), onquit, 'iconbtn', 'x', { 'aria-label': t('q.quit') }),
    h('div', { class: 'qprog' }, h('span', { text: title + ' · ' + t('q.of', i + 1, n) }),
      h('div', {
        class: 'bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': n, 'aria-valuenow': i, 'aria-label': t('q.of', i + 1, n),
      }, h('i', { style: { width: (100 * i / n) + '%' } }))));
}
/** bookmark, read aloud and translation toggle; `s` is the running session or exam (it has .he and .render) */
export function qTools(v, s) {
  const id = v.id, bm = st.isBookmarked(id), p = prof();
  const kids = [btn(t('q.bm'), e => {
    const on = st.toggleBookmark(id);
    e.currentTarget.setAttribute('aria-pressed', String(on)); e.currentTarget.classList.toggle('on', on);
    toast(t(on ? 'q.bmOn' : 'q.bmOff'));
  }, 'iconbtn' + (bm ? ' on' : ''), 'star', { 'aria-pressed': String(bm), 'aria-label': t('q.bm') })];
  if (p.tts && tts.supported()) kids.push(btn(t('q.read'), e => {
    const b = e.currentTarget; if (tts.speaking()) { tts.stop(); return; }
    if (!tts.voiceFor(v.lang)) toast(t('set.ttsNone', LANG_NAMES[v.lang]));
    tts.speak([v.q, ...v.a.map((a, i) => `${i + 1}. ${a}`)].join('\n'), v.lang, p.rate);
  }, 'iconbtn', 'vol', { 'aria-label': t('q.read') }));
  if (p.lang !== 'he' && TR[p.lang]?.[id]) {
    kids.push(btn(s.he ? t('q.showTr') : t('q.showHe'), () => { s.he = !s.he; s.render(); }, 'chip', null, { 'aria-pressed': String(!!s.he) }));
  }
  return h('div', { class: 'qtools' }, kids);
}
export function qBody(v) {
  return [h('p', { class: 'qmeta' }, h('span', { class: 'tag', text: t('topic.' + v.k) }), h('span', { class: 'muted', text: t('q.id', v.id) })),
    h('h2', { class: 'qtext', id: 'qt', lang: v.lang, dir: dirOf(v.lang), text: v.q }),
    v.i && h('img', { class: 'qimg', src: 'img/q/' + v.i, alt: t('q.img', v.id), width: 320, height: 180 }),
    v.i && h('p', { class: 'sr', text: t('q.imgSr') }),
    v.tr && h('p', { class: 'small muted', text: t('q.trNote') }),
    v.tr && trOld(v.lang) && h('p', { class: 'small warn-note', text: t('q.trOld', trOld(v.lang)) })];
}
function renderQ() {
  const s = run.session; if (!s) return;
  if (s.i >= s.ids.length) return summary();
  const id = s.ids[s.i], v = view(id, s.he);
  const order = s.order?.id === id && s.order.lang === v.lang ? s.order.o : shuffle([0, 1, 2, 3]);
  s.order = { id, lang: v.lang, o: order }; s.render = renderQ;
  const fb = h('p', { class: 'fb', role: 'status', 'aria-live': 'polite' }), whyHost = h('div', { class: 'whyhost' });
  const next = btn(s.i + 1 < s.ids.length ? t('q.next') : t('q.finish'), () => {
    sfx.next(); s.i++; s.answered = null; s.order = null; tts.stop();
    if (s.badgeLater) { s.badgeLater = false; checkBadges(); }
    renderQ();
  }, 'btn primary big next', null, { hidden: true });
  const answers = h('div', { class: 'answers', role: 'group', 'aria-labelledby': 'qt' }, order.map((ai, n) =>
    h('button', { type: 'button', class: 'ans', lang: v.lang, dir: dirOf(v.lang), 'data-i': ai, onclick: () => answer(ai) },
      h('span', { class: 'ans-n', text: n + 1 }), h('span', { class: 'ans-t', text: v.a[ai] }))));
  function answer(ai) {
    if (s.answered) return;
    const ok = ai === v.c, lv0 = st.level().lv, g0 = (S().days[today()] || [0])[0], fun = funOn();
    s.run = ok ? (s.run || 0) + 1 : 0;
    s.answered = { ai, ok, msg: fun ? (ok ? line(t('fun.ok')) + (s.run >= 3 ? ' ' + t('fun.combo', s.run) : '') : line(t('fun.bad'))) : '' };
    st.record(id, ok); if (ok) s.ok++; else s.wrong.push(id);
    ok ? sfx.correct() : sfx.wrong();
    paint(); if (ok) checkBadges(); else s.badgeLater = true;
    // v1.27: small celebrations – a new level, or the daily goal reached
    if (fun) {
      if (st.level().lv > lv0) { toast(t('fun.lvup', st.level().lv)); burst(); }
      if (g0 < prof().goal && g0 + 1 >= prof().goal && st.level().lv === lv0) { toast(t('fun.goal')); burst(30); }
    }
  }
  function paint() {
    if (!s.answered) return;
    answers.querySelectorAll('.ans').forEach(b => {
      const i = +b.dataset.i; b.disabled = true; b.setAttribute('aria-disabled', 'true');
      if (i === v.c) { b.classList.add('ok'); b.append(icon('check', 'ic mark')); }
      else if (i === s.answered.ai && !s.answered.ok) { b.classList.add('bad'); b.append(icon('x', 'ic mark')); }
    });
    fb.textContent = s.answered.msg ? (s.answered.ok ? s.answered.msg : s.answered.msg + ' ' + v.a[v.c])
      : s.answered.ok ? t('q.correct') : t('q.wrong') + ' ' + v.a[v.c];
    fb.className = 'fb ' + (s.answered.ok ? 'good' : 'bad');
    const wb = whyBox(why(id), s.answered.ok, cls()); whyHost.replaceChildren(...(wb ? [wb] : []));
    next.hidden = false; next.focus();
  }
  screen('', qHeader(s.i, s.ids.length, s.title, () => { if (confirm(t('q.quitAsk'))) { run.session = null; location.hash = '#/home'; } }),
    h('article', { class: 'qcard' + (v.i ? ' has-img' : '') }, qTools(v, s), ...qBody(v), answers, fb, whyHost, next));
  app().querySelector('h1').classList.add('sr'); app().querySelector('h1').textContent = s.title;
  if (s.answered) paint();
}
function summary() {
  const s = run.session, n = s.ids.length;
  if (s.kind === 'review') { S().badges.review ||= Date.now(); save(); }
  const les = s.lesson ? LRN.afterQuiz(s.lesson, s.ok, n) : [];
  checkBadges();
  const fr = s.ok / n, fun = funOn(), mood = fr >= 0.9 ? ['🏆', 'top'] : fr >= 0.7 ? ['🎉', 'good'] : fr >= 0.5 ? ['💪', 'mid'] : ['🌱', 'low'];
  if (fun && fr >= 0.8 && n >= 5) burst();
  screen(t('sum.title'),
    h('div', { class: 'result' },
      fun && h('p', { class: 'sum-mood', 'aria-hidden': 'true', text: mood[0] }),
      ring(fr, 120, 10, t('sum.score', s.ok, n)),
      h('p', { class: 'big-t', text: t('sum.score', s.ok, n) }),
      fun && h('p', { class: 'small', text: t('fun.s.' + mood[1]) }),
      h('p', { class: 'accent', text: t('sum.xp', S().xp - s.xp0) })),
    ...les,
    s.back ? h('div', { class: 'row' }, link(t('qc.back'), s.back, 'btn primary big', 'book')) : null,
    h('div', { class: 'row' },
      s.wrong.length ? btn(t('sum.mist'), () => startSession('review', s.wrong.slice(), t('rv.title'), '#/review'), 'btn primary', 'repeat') : null,
      btn(t('sum.again'), () => { location.hash = s.again; route(); }, 'btn', 'repeat'),
      link(t('sum.home'), '#/home', 'btn ghost', 'home')));
}
