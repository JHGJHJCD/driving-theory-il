// Home (#/home): the 'what now' card, KPIs, today's plan, tiles and the topic route
import { h, icon, ring } from '../ui.js';
import { t, uiLang } from '../i18n.js';
import * as st from '../store.js';
import * as bk from '../backup.js';
import { lessonsFor, masteredCount, status as lessonStatus } from '../learn.js';
import { line, daypart, mascot } from '../fun.js';
import {
  S, today, EXAM, TOPICS, prof, cls, funOn, topicPool, signPool, frac, mistakes, dueList, weakSpots, dailyIds,
  screen, btn, link, tile, clsName,
} from '../core.js';

export function home() {
  const p = prof(), lv = st.level(), d = S().days[today()] || [0, 0], streak = st.streak();
  const due = dueList().length, mist = mistakes().length;
  const kids = [];
  const b = bk.backupDue();
  if (b) kids.push(h('div', { class: 'banner', role: 'status' }, icon('shield'),
    h('p', { text: b.never ? t('bk.dueNever') : t('bk.due', b.days) }),
    h('div', { class: 'row tight' }, link(t('bk.now'), '#/settings/backup', 'btn small primary'),
      btn(t('bk.later'), () => { bk.snoozeReminder(); home(); }, 'btn small ghost'))));
  const ex = st.loadExam();
  if (ex) kids.push(h('div', { class: 'banner', role: 'status' }, icon('clock'), h('p', { text: t('home.examOn') }),
    h('div', { class: 'row tight' }, link(t('home.examGo'), '#/exam', 'btn small primary'))));
  kids.push(nextCard(d));
  if (!st.hasProgress()) kids.push(h('section', { class: 'how', 'aria-labelledby': 'how-h' }, h('h2', { id: 'how-h', class: 'h3', text: t('nx.howT') }),
    h('ol', {}, t('nx.how').map(s => h('li', {}, h('span', { text: s }))))));
  kids.push(h('p', { class: 'sub', text: t('home.cls', clsName(p.cls)) }));
  kids.push(h('section', { class: 'kpis', 'aria-label': t('st.title') },
    h('div', { class: 'kpi', title: t('home.freezeHint') }, icon('flame', 'ic accent'), h('b', { text: streak }), h('span', { text: t('home.streak') }),
      h('small', { class: 'frz', text: '❄ ' + t('home.freeze', st.freezes()) })),
    h('div', { class: 'kpi' }, icon('star', 'ic accent'), h('b', { text: S().xp }), h('span', { text: t('home.xp') })),
    h('div', { class: 'kpi' }, icon('award', 'ic accent'), h('b', { text: lv.lv }), h('span', { text: t('home.level', '') }),
      h('div', {
        class: 'bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': lv.need, 'aria-valuenow': lv.into,
        'aria-label': t('home.level', lv.lv),
      }, h('i', { style: { width: (100 * lv.into / lv.need) + '%' } }))),
    h('div', { class: 'kpi goal' }, ring(d[0] / p.goal, 56, 6, t('home.goalOf', d[0], p.goal)), h('span', { text: t('home.goalOf', d[0], p.goal) }))));
  const nL = lessonsFor(p.cls).length;
  const tiles = h('section', { class: 'tiles' },
    nL ? tile('#/learn', 'learn', t('home.learn'), t('home.learnD', masteredCount(p.cls), nL), masteredCount(p.cls) < nL ? 'hl' : '') : null,
    tile('#/practice/mix', 'repeat', t('home.quick'), t('home.quickD')),
    tile('#/signs', 'sign', t('home.signs'), t('home.signsD', signPool().length)),
    tile('#/exam', 'exam', t('home.exam'), t('home.examD', EXAM.n, EXAM.min), nL && masteredCount(p.cls) < nL ? '' : 'hl'));
  // v1.27: fewer choices on the home screen – the rarer tools live behind one 'more' button (open when there is something to review today)
  const more = h('details', { class: 'more', open: due > 0 }, h('summary', {}, h('b', { text: t('nx.more') }), h('small', { text: t('nx.moreD') })),
    h('div', { class: 'tiles' },
      tile('#/review', 'repeat', t('home.review'), due ? t('home.reviewD', due) : (mist ? t('rv.due', 0, mist) : t('home.reviewNone')), due ? 'warn' : ''),
      tile('#/bookmarks', 'star', t('home.bm'), t('home.bmD', S().bm.length))),
    h('p', { class: 'row tight center' },
      link(t('se.title'), '#/search', 'btn ghost small', 'search'),
      link(t('home.parent'), '#/parent', 'btn ghost small', 'user'),
      link(t('set.about'), '#/about', 'btn ghost small', 'info')));
  // v1.22: today's plan – the daily practice and the weak spots, both from this learner's own answers on this device
  const dIds = dailyIds(), dDue = dIds.filter(st.isDue).length, dNew = dIds.filter(id => !st.info(id)).length, ws = weakSpots();
  const wName = w => (w.l ? w.l.title : t('topic.' + w.k)) + ` (${Math.round(w.acc * 100)}%)`;
  kids.push(h('section', { class: 'card today', 'aria-labelledby': 'dy-h' }, h('h2', { id: 'dy-h', class: 'h3', text: t('dy.title') }),
    h('p', { class: 'small', id: 'dy-mix', text: t('dy.mix', dIds.length, dDue, dIds.length - dDue - dNew, dNew) }),
    h('div', { class: 'row tight' }, link(t('dy.start'), '#/practice/daily', 'btn primary', 'repeat'),
      ws.length ? link(t('wk.start'), '#/practice/weak', 'btn ghost', 'flag') : null),
    h('p', { class: 'small muted', id: 'wk-list', text: ws.length ? t('wk.list', ws.map(wName).join(' · ')) : t('wk.none') })));
  const cols = h('div', { class: 'cols' }, tiles); kids.push(cols);
  if (streak && st.frozeYesterday()) kids.splice(kids.indexOf(cols), 0, h('p', { class: 'small accent', text: t('home.frozen') }));
  // the route ("drive" metaphor): topic stations → exam
  const stops = TOPICS.map(k => { const ids = topicPool(k), f = frac(ids); return { k, f, n: ids.length }; });
  const cur = stops.findIndex(s => s.f < 0.6);
  cols.append(h('section', { class: 'drive', 'aria-labelledby': 'drv' }, h('h2', { id: 'drv', text: t('home.drive') }),
    h('p', { class: 'small muted', text: t('home.driveHint') }),
    h('ol', { class: 'road' },
      stops.map((s, i) => h('li', { class: 'stop' + (s.f >= 0.6 ? ' done' : '') + (i === cur ? ' cur' : '') },
        h('a', { href: '#/practice/' + s.k, 'aria-current': i === cur ? 'step' : null },
          ring(s.f, 52, 6),
          h('span', { class: 'stop-t' }, h('b', { text: t('topic.' + s.k) }), h('small', { text: t('pr.stats', s.n, Math.round(s.f * 100)) })),
          i === cur && icon('car', 'ic car')))),
      h('li', { class: 'stop finish' + (cur === -1 ? ' cur' : '') },
        h('a', { href: '#/exam' }, h('span', { class: 'flagdot' }, icon('flag')),
          h('span', { class: 'stop-t' }, h('b', { text: t('home.finish') }), h('small', { text: t('home.examD', EXAM.n, EXAM.min) })))))));
  kids.push(more);
  kids.push(h('p', { class: 'disc small', role: 'note', text: t('disc.short') }));
  screen(t('home.hi', p.name ? ', ' + p.name : ''), ...kids);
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
function nextCard(d) {
  const p = prof(), n = nextStep(), name = p.name ? ', ' + p.name : '', streak = st.streak();
  const hello = d[0] >= p.goal ? t('fun.done')
    : streak >= 3 && Math.random() < 0.35 ? t('fun.streak', streak)
      : line(t('fun.g.' + daypart())).replace('{0}', () => name);
  return h('section', { class: 'nx', 'aria-labelledby': 'nx-h' }, funOn() ? mascot(hello) : null,
    h('h2', { id: 'nx-h', class: 'nx-t', text: t('nx.title') }),
    h('a', { class: 'nx-go', id: 'nx-go', href: n.href }, icon(n.ic),
      h('span', { class: 'nx-gt', lang: n.he ? 'he' : null }, h('b', { text: n.title }), h('small', { lang: uiLang(), text: n.sub })),
      icon(uiLang() === 'he' ? 'arrowS' : 'arrowE', 'ic go')),
    n.daily ? null : h('a', { class: 'nx-other', href: '#/practice/mix', text: t('nx.other') }));
}
