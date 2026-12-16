// Full exam (#/exam[/go]): intro / resume, the timed exam, the result. The running exam is run.exam (core.js).
import { h, icon, ring, toast, shuffle, mmss } from '../ui.js';
import { t, uiLang } from '../i18n.js';
import * as st from '../store.js';
import * as sfx from '../sfx.js';
import { lessonHref } from '../learn.js';
import { burst } from '../fun.js';
import {
  S, EXAM, TOPICS, byId, run, app, prof, cls, funOn, view, topicPool, lessonFor, dirOf, checkBadges,
  screen, btn, link, clsName, bankNotice,
} from '../core.js';
import { startSession, qTools, qBody } from './session.js';

let timer = 0;
export function examIntro(go) {
  const saved = st.loadExam();
  if (saved && !run.exam) {
    const left = Math.max(0, (saved.end - Date.now()) / 1000), done = Object.keys(saved.ans || {}).length;
    return screen(t('ex.title'), h('div', { class: 'banner', role: 'status' }, icon('clock'),
      h('p', { text: left > 0 ? t('ex.resumeQ', done, mmss(left), EXAM.n) : t('ex.resumeLate', done) }),
      h('div', { class: 'row tight' }, btn(left > 0 ? t('ex.resume') : t('ex.resumeSubmit'), () => resumeExam(saved), 'btn primary'),
        btn(t('ex.discard'), () => { if (confirm(t('ex.discardAsk'))) { st.clearExam(); examIntro(); } }, 'btn ghost'))));
  }
  if (go === 'go') return startExam();
  screen(t('ex.title'), h('p', { class: 'sub', text: clsName(cls()) }),
    h('ul', { class: 'points' }, t('ex.rules').map(r => h('li', {}, icon('check'),
      h('span', { text: r.replace('{0}', cls()).replace('{1}', EXAM.n).replace('{2}', EXAM.min).replace('{3}', EXAM.pass) })))),
    bankNotice(),
    h('p', { class: 'small muted', text: t('ex.note') }),
    h('div', { class: 'row' }, btn(t('ex.start'), () => startExam(), 'btn primary big', 'clock')),
    S().ex.length ? examHistory(5) : null);
}
/** EXAM.n questions, topic mix proportional to the class pool's topic shares (largest remainder), random inside each topic */
function examIds(c = cls(), n = EXAM.n) {
  const by = TOPICS.map(k => shuffle(topicPool(k, c))), tot = by.reduce((a, x) => a + x.length, 0);
  const quota = by.map(x => n * x.length / tot), take = quota.map(Math.floor);
  let rest = n - take.reduce((a, x) => a + x, 0);
  quota.map((q, i) => [q - take[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest > 0) { take[i]++; rest--; } });
  return shuffle(by.flatMap((x, i) => x.slice(0, take[i])));
}
function startExam() {
  run.exam = {
    ids: examIds(), cls: cls(), ans: {}, orders: {}, i: 0, start: Date.now(), end: Date.now() + EXAM.min * 60e3,
    done: false, he: false, flags: {},
  };
  run.exam.render = renderExam; renderExam(); startTimer();
}
function resumeExam(saved) {
  const exam = run.exam = {
    ...saved, ids: saved.ids.filter(id => byId.has(id)), ans: saved.ans || {}, orders: saved.orders || {}, flags: saved.flags || {},
  };
  exam.i = Math.min(Math.max(0, exam.i | 0), exam.ids.length - 1); exam.render = renderExam;
  if (!exam.ids.length) { st.clearExam(); run.exam = null; return examIntro(); }
  if (Date.now() >= exam.end) { toast(t('ex.timeUp')); return submitExam(); }
  renderExam(); startTimer();
}
function startTimer() {
  stopTimer();
  timer = setInterval(() => {
    const el = document.getElementById('timer'), exam = run.exam; if (!exam || exam.done) return stopTimer();
    const left = Math.max(0, (exam.end - Date.now()) / 1000);
    if (el) { el.textContent = t('ex.left', mmss(left)); el.classList.toggle('low', left < 300); }
    if (left > 0 && left <= 10) sfx.tick(); else if (Math.round(left) === 300 || Math.round(left) === 60) sfx.warn();
    if (left <= 0) { toast(t('ex.timeUp')); submitExam(); }
  }, 1000);
}
export function stopTimer() { if (timer) clearInterval(timer); timer = 0; }
function renderExam() {
  const e = run.exam, id = e.ids[e.i], v = view(id, e.he), N = e.ids.length;
  const key = id + v.lang; e.orders[key] ||= shuffle([0, 1, 2, 3]);
  st.saveExam(e);
  const picked = e.ans[id]?.lang === v.lang ? e.ans[id].ai : (e.ans[id] ? -2 : -1);
  const left = Math.max(0, (e.end - Date.now()) / 1000);
  const grid = h('details', { class: 'grid' }, h('summary', { text: t('ex.grid') }), h('div', { class: 'gridb' }, e.ids.map((qid, n) =>
    btn(String(n + 1), () => { e.i = n; renderExam(); }, 'gbtn' + (e.ans[qid] ? ' done' : '') + (n === e.i ? ' cur' : ''), null,
      { 'aria-label': t('q.of', n + 1, N), 'aria-current': n === e.i ? 'true' : null }))));
  const answers = h('div', { class: 'answers', role: 'radiogroup', 'aria-labelledby': 'qt' }, e.orders[key].map((ai, n) =>
    h('button', {
      type: 'button', role: 'radio', class: 'ans' + (picked === ai ? ' sel' : ''), 'aria-checked': String(picked === ai), 'data-i': ai,
      lang: v.lang, dir: dirOf(v.lang),
      onclick: () => { sfx.click(); e.ans[id] = { ai, lang: v.lang, ok: ai === v.c }; renderExam(); },
    }, h('span', { class: 'ans-n', text: n + 1 }), h('span', { class: 'ans-t', text: v.a[ai] }))));
  const unanswered = e.ids.filter(q => !e.ans[q]).length;
  const quit = () => { if (confirm(t('ex.leave'))) { run.exam = null; st.clearExam(); stopTimer(); location.hash = '#/home'; } };
  screen('',
    h('div', { class: 'qhead' }, btn(t('q.quit'), quit, 'iconbtn', 'x', { 'aria-label': t('q.quit') }),
      h('div', { class: 'qprog' }, h('span', { text: t('q.of', e.i + 1, N) }),
        h('div', {
          class: 'bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': N, 'aria-valuenow': N - unanswered, 'aria-label': t('q.answers'),
        }, h('i', { style: { width: (100 * (N - unanswered) / N) + '%' } }))),
      h('span', { id: 'timer', class: 'timer' + (left < 300 ? ' low' : ''), role: 'timer', 'aria-live': 'off', text: t('ex.left', mmss(left)) })),
    h('article', { class: 'qcard' + (v.i ? ' has-img' : '') }, qTools(v, e), ...qBody(v), answers,
      h('div', { class: 'row nav2' }, btn(t('ex.prev'), () => { e.i--; renderExam(); }, 'btn ghost', null, { disabled: e.i === 0 }),
        e.i < N - 1 ? btn(t('q.next'), () => { e.i++; renderExam(); }, 'btn primary') : null,
        btn(t('ex.submit'), () => { if (confirm(unanswered ? t('ex.submitAsk', unanswered) : t('ex.submitOk'))) submitExam(); },
          e.i === N - 1 ? 'btn primary' : 'btn', 'flag'))),
    grid);
  app().querySelector('h1').classList.add('sr'); app().querySelector('h1').textContent = t('ex.title');
}
function submitExam() {
  const e = run.exam; if (!e || e.done) return; e.done = true; stopTimer();
  const secs = Math.round((Math.min(Date.now(), e.end) - e.start) / 1000);
  let score = 0; const wrong = [];
  // unanswered questions count as wrong for the score (as in the real test) but are NOT recorded as mistakes in the SRS
  for (const id of e.ids) { const a = e.ans[id], ok = !!a?.ok; if (ok) score++; else wrong.push(id); if (a) st.record(id, ok); }
  st.clearExam();
  st.addExam(e.cls || cls(), score, secs, prof().lang, wrong);
  const unans = e.ids.filter(id => !e.ans[id]).length;
  const pass = score >= EXAM.pass;
  pass ? sfx.pass() : sfx.fail();
  const wrongItem = id => {
    const v = view(id), a = e.ans[id], va = a && view(id, a.lang === 'he');
    return h('li', {}, h('p', { lang: v.lang, dir: dirOf(v.lang) }, h('small', { class: 'muted', text: t('q.id', id) + ' · ' }), v.q),
      v.i && h('img', { class: 'qimg sm', src: 'img/q/' + v.i, alt: t('q.img', id), loading: 'lazy', width: 240, height: 135 }),
      h('p', { class: 'ans-bad' }, icon('x'), h('span', { text: a ? t('ex.yours', va.a[a.ai]) : t('ex.none') })),
      h('p', { class: 'ans-ok' }, icon('check'), h('span', { text: t('ex.right', v.a[v.c]) })), learnLink(id));
  };
  screen(pass ? t('ex.pass') : t('ex.fail'), pass ? confetti() : null,
    h('div', { class: 'result ' + (pass ? 'pass' : 'fail') },
      ring(score / EXAM.n, 140, 12, t('ex.score', score, EXAM.n)),
      h('p', { class: 'big-t', text: t('ex.score', score, EXAM.n) }),
      h('p', { class: 'muted', text: t('ex.time', mmss(secs)) }),
      unans ? h('p', { class: 'small muted', text: t('ex.unans', unans) }) : null),
    h('div', { class: 'row' },
      btn(t('ex.again'), () => startExam(), 'btn primary', 'repeat'),
      wrong.length ? btn(t('sum.mist'), () => { run.exam = null; startSession('review', wrong, t('rv.title'), '#/review'); }, 'btn', 'repeat') : null,
      link(t('sum.home'), '#/home', 'btn ghost', 'home')),
    h('h2', { text: t('ex.review') }),
    !wrong.length ? h('p', { text: t('ex.allRight') }) : h('ol', { class: 'qlist' }, wrong.map(id => wrongItem(id))));
  run.exam = null; checkBadges();
  if (pass && funOn()) burst(60);
}
function learnLink(id) {
  const l = lessonFor(id); if (!l) return null;
  return h('p', { class: 'small' }, h('a', { href: lessonHref(l, cls()), class: 'btn small ghost', 'data-learn': l.id }, icon('book'),
    h('span', { text: t(l.bank?.includes(id) ? 'why.bankLesson' : 'why.learn', l.title) })));
}
function confetti() {   // CSS-only celebration; with prefers-reduced-motion it is a static burst (see css)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) navigator.vibrate?.([60, 40, 60]);
  return h('div', { class: 'confetti', 'aria-hidden': 'true' }, Array.from({ length: 28 }, (_, i) => h('i', {
    style: {
      '--x': ((i * 37) % 100) + '%', '--d': ((i * 53) % 9) / 10 + 's', '--r': ((i * 71) % 360) + 'deg',
      '--c': ['var(--accent)', 'var(--ok)', '#f5b301', '#e94d8a', '#3aa0ff'][i % 5],
    },
  })));
}
export function examHistory(n) {
  const ex = S().ex.slice(-n).reverse();
  return h('section', {}, h('h2', { text: t('st.exams') }), !ex.length ? h('p', { class: 'muted', text: t('st.noEx') }) :
    h('ul', { class: 'exlist' }, ex.map(e => h('li', { class: e[2] >= EXAM.pass ? 'pass' : 'fail' },
      h('b', { text: `${e[2]}/${EXAM.n}` }), h('span', { text: e[2] >= EXAM.pass ? t('ex.pass') : t('ex.fail') }),
      h('span', { class: 'muted', text: `${e[1]} · ${new Date(e[0]).toLocaleDateString(uiLang() === 'he' ? 'he-IL' : 'en-GB')} · ${mmss(e[3])}` })))));
}
