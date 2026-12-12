// Home (#/home): the 'what now' card, KPIs, today's plan, tiles and the topic route
import { h, icon, ring } from '../ui.js';
import { t, uiLang } from '../i18n.js';
import * as st from '../store.js';
import * as bk from '../backup.js';
import { lessonsFor, masteredCount, status as lessonStatus } from '../learn.js';
import { line, daypart, mascot } from '../fun.js';
import {
  S, today, EXAM, TOPICS, prof, cls, funOn, topicPool, signPool, frac, mistakes, dueList, weakSpots, dailyIds,
  screen, btn, link, tile, clsName, readiness,
} from '../core.js';

const HOW_KEY = 'theoryIL.howHidden';   // the 'how it works' card is dismissed per device (plain flag, not part of the backed-up state)
const howHidden = () => { try { return localStorage.getItem(HOW_KEY) === '1'; } catch { return false; } };
const howList = () => h('ol', {}, t('nx.how').map(s => h('li', {}, h('span', { text: s }))));

export function home() {
  const p = prof(), lv = st.level(), d = S().days[today()] || [0, 0], streak = st.streak();
  const due = dueList().length, mist = mistakes().length, fresh = !st.hasProgress();
  const kids = [];
  // 0. banners (backup reminder, exam in progress) – unchanged
  const b = bk.backupDue();
  if (b) kids.push(h('div', { class: 'banner', role: 'status' }, icon('shield'),
    h('p', { text: b.never ? t('bk.dueNever') : t('bk.due', b.days) }),
    h('div', { class: 'row tight' }, link(t('bk.now'), '#/settings/backup', 'btn small primary'),
      btn(t('bk.later'), () => { bk.snoozeReminder(); home(); }, 'btn small ghost'))));
  const ex = st.loadExam();
  if (ex) kids.push(h('div', { class: 'banner', role: 'status' }, icon('clock'), h('p', { text: t('home.examOn') }),
    h('div', { class: 'row tight' }, link(t('home.examGo'), '#/exam', 'btn small primary'))));
  // 1. the one primary action
  const dn = dailyIds().length;
  kids.push(nextCard(d, dn));
  // new user only: 'how it works' (dismissible)
  const showHow = fresh && !howHidden();
  if (showHow) {
    const card = h('section', { class: 'how', 'aria-labelledby': 'how-h' },
      h('div', { class: 'how-h' }, h('h2', { id: 'how-h', class: 'h3', text: t('nx.howT') }),
        btn(t('home.gotIt'), () => { try { localStorage.setItem(HOW_KEY, '1'); } catch { /* private mode */ } card.remove(); }, 'btn small ghost')),
      howList());
    kids.push(card);
  }
  // 2. one compact status strip: streak · daily goal · level and points
  const frz = h('small', { class: 'frz', text: '❄ ' + st.freezes(), title: t('home.freeze', st.freezes()) });
  kids.push(h('section', { class: 'strip', 'aria-label': t('st.title') },
    h('div', { class: 'sx', title: t('home.freezeHint') }, icon('flame', 'ic accent'), h('b', { text: streak }), h('span', { text: t('home.streak') }), frz),
    h('div', { class: 'sx goal' }, ring(d[0] / p.goal, 44, 5, t('home.goalOf', d[0], p.goal)), h('span', { text: t('home.goalOf', d[0], p.goal) })),
    h('div', { class: 'sx lvl' }, icon('award', 'ic accent'), h('b', { text: t('home.level', lv.lv) }), h('span', { text: S().xp + ' ' + t('home.xp') }),
      h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': lv.need, 'aria-valuenow': lv.into, 'aria-label': t('home.level', lv.lv) },
        h('i', { style: { width: (100 * lv.into / lv.need) + '%' } })))));
  if (streak && st.frozeYesterday()) kids.push(h('p', { class: 'small accent', text: t('home.frozen') }));
  // 3. where I am: the route by topic (+ readiness, weak spots, review)
  const stops = TOPICS.map(k => { const ids = topicPool(k), f = frac(ids); return { k, f, n: ids.length }; });
  const cur = stops.findIndex(s => s.f < 0.6);
  const ws = weakSpots(), dIds = dailyIds(), dDue = dIds.filter(st.isDue).length, dNew = dIds.filter(id => !st.info(id)).length;
  const wName = w => (w.l ? w.l.title : t('topic.' + w.k)) + ` (${Math.round(w.acc * 100)}%)`;
  const ready = fresh ? null : Math.round(Math.max(0, Math.min(1, readiness())) * 100);
  kids.push(h('section', { class: 'drive', 'aria-labelledby': 'drv' },
    h('div', { class: 'drv-h' }, h('h2', { id: 'drv', text: t('home.drive') }),
      ready === null ? null : h('span', { class: 'ready', title: t('st.readyHint') }, icon('flag'), h('b', { text: ready + '%' }), h('span', { text: t('home.ready') }))),
    h('p', { class: 'small muted drv-s', text: t('home.cls', clsName(p.cls)) }),
    h('ol', { class: 'road' },
      stops.map((s, i) => h('li', { class: 'stop' + (s.f >= 0.6 ? ' done' : '') + (i === cur ? ' cur' : '') },
        h('a', { href: '#/practice/' + s.k, 'aria-current': i === cur ? 'step' : null },
          ring(s.f, 44, 5),
          h('span', { class: 'stop-t' }, h('b', { text: t('topic.' + s.k) }), h('small', { text: t('pr.stats', s.n, Math.round(s.f * 100)) })),
          i === cur && icon('car', 'ic car')))),
      h('li', { class: 'stop finish' + (cur === -1 ? ' cur' : '') },
        h('a', { href: '#/exam' }, h('span', { class: 'flagdot' }, icon('flag')),
          h('span', { class: 'stop-t' }, h('b', { text: t('home.finish') }), h('small', { text: t('home.examD', EXAM.n, EXAM.min) }))))),
    h('div', { class: 'wk' },
      fresh ? null : h('p', { class: 'small muted', id: 'wk-list', text: ws.length ? t('wk.list', ws.map(wName).join(' · ')) : t('wk.none') }),
      ws.length || due ? h('div', { class: 'row tight' },
        ws.length ? link(t('wk.start'), '#/practice/weak', 'btn small ghost', 'flag') : null,
        due ? link(t('home.review') + ' · ' + t('home.reviewD', due), '#/review', 'btn small ghost', 'repeat') : null) : null,
      h('details', { class: 'dyhow' }, h('summary', { text: t('home.dyWhat') }),
        h('p', { class: 'small', id: 'dy-mix', text: t('dy.mix', dIds.length, dDue, dIds.length - dDue - dNew, dNew) })))));
  // 4. shortcuts: a compact row
  const nL = lessonsFor(p.cls).length;
  kids.push(h('section', { class: 'tiles mini', 'aria-label': t('home.shortcuts') },
    nL ? tile('#/learn', 'learn', t('home.learn'), t('home.learnD', masteredCount(p.cls), nL), masteredCount(p.cls) < nL ? 'hl' : '') : null,
    tile('#/practice/mix', 'repeat', t('home.quick'), t('home.quickD')),
    tile('#/signs', 'sign', t('home.signs'), t('home.signsD', signPool().length)),
    tile('#/exam', 'exam', t('home.exam'), t('home.examD', EXAM.n, EXAM.min), nL && masteredCount(p.cls) < nL ? '' : 'hl')));
  // 5. quiet footer: more tools, links, 'how it works' (when not shown above), disclaimer
  kids.push(h('details', { class: 'more foot', open: false }, h('summary', {}, h('b', { text: t('nx.more') }), h('small', { text: due ? t('home.reviewD', due) : t('nx.moreD') })),
    h('div', { class: 'tiles mini' },
      tile('#/review', 'repeat', t('home.review'), due ? t('home.reviewD', due) : (mist ? t('rv.due', 0, mist) : t('home.reviewNone')), due ? 'warn' : ''),
      tile('#/bookmarks', 'star', t('home.bm'), t('home.bmD', S().bm.length))),
    h('p', { class: 'row tight center' },
      link(t('se.title'), '#/search', 'btn ghost small', 'search'),
      link(t('home.parent'), '#/parent', 'btn ghost small', 'user'),
      link(t('set.about'), '#/about', 'btn ghost small', 'info')),
    showHow ? null : h('div', { class: 'how inline' }, h('h2', { class: 'h3', text: t('nx.howT') }), howList())));
  kids.push(h('p', { class: 'disc small', role: 'note', text: t('disc.short') }));
  screen(t('home.hi', p.name ? ', ' + p.name : ''), h('div', { class: 'home' }, ...kids));
}
/** v1.27: the one most useful thing to do now – an exam in progress, the lesson to continue / start, the review of what is due, or the daily practice */
function nextStep() {
  const c = cls(), ls = lessonsFor(c), dn = dailyIds().length, due = dueList().length;
  if (ls.length) {
    const sts = ls.map(l => lessonStatus(l, ls)), cur = sts.findIndex(s => !s.mastered);
    if (cur >= 0 && sts[cur].unlocked) {
      const l = ls[cur], here = st.lastLesson() === l.id && (st.lpos(l.id)?.s || 0) > 0;
      const k = here ? 'nx.cont' : sts.every(s => !s.read) ? 'nx.first' : 'nx.next';
      return { href: '#/learn/' + l.id, ic: 'book', title: t(k, l.title), sub: t(here ? 'nx.contD' : 'nx.lessonD'), he: true };
    }
  }
  return due ? { href: '#/practice/daily', ic: 'repeat', title: t('nx.review', Math.min(dn, due)), sub: t('nx.reviewD'), daily: true }
    : { href: '#/practice/daily', ic: 'repeat', title: t('nx.daily', dn), sub: t('nx.dailyD'), daily: true };
}
function nextCard(d, dn) {
  const p = prof(), n = nextStep(), name = p.name ? ', ' + p.name : '', streak = st.streak();
  const hello = d[0] >= p.goal ? t('fun.done')
    : streak >= 3 && Math.random() < 0.35 ? t('fun.streak', streak)
      : line(t('fun.g.' + daypart())).replace('{0}', () => name);
  return h('section', { class: 'nx', 'aria-labelledby': 'nx-h' }, funOn() ? mascot(hello) : null,
    h('h2', { id: 'nx-h', class: 'nx-t', text: t('nx.title') }),
    h('a', { class: 'nx-go', id: 'nx-go', href: n.href }, icon(n.ic),
      h('span', { class: 'nx-gt', lang: n.he ? 'he' : null }, h('b', { text: n.title }), h('small', { lang: uiLang(), text: n.sub })),
      icon(uiLang() === 'he' ? 'arrowS' : 'arrowE', 'ic go')),
    n.daily ? null : h('div', { class: 'nx-alt' },
      h('a', { class: 'nx-other', href: '#/practice/daily', text: t('nx.daily', dn) }),
      h('a', { class: 'nx-other', href: '#/practice/mix', text: t('nx.other') })));
}
