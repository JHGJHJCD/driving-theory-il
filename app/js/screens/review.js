// Review of mistakes (#/review[/go|all|all-<topic>|ln-<lesson>]) and bookmarks (#/bookmarks[/go])
import { h, icon, shuffle } from '../ui.js';
import { t } from '../i18n.js';
import * as st from '../store.js';
import { lessonsFor, lessonHref } from '../learn.js';
import { S, TOPICS, byId, cls, view, mistakes, dueList, lessonFor, dirOf, screen, btn, link } from '../core.js';
import { startSession } from './session.js';

export function review(go) {
  const due = dueList(), all = mistakes();
  if (go === 'go') return startSession('review', shuffle(due).slice(0, 15), t('rv.title'), '#/review');
  if (go === 'all') return startSession('review', shuffle(all).slice(0, 15), t('rv.title'), '#/review');
  const tk = go?.startsWith('all-') && go.slice(4);
  const lk = go?.startsWith('ln-') && go.slice(3);
  if (lk) {
    const l = lessonsFor(cls()).find(x => x.id === lk);
    return startSession('review', shuffle(all.filter(id => lessonFor(id)?.id === lk)).slice(0, 15), t('rv.title') + (l ? ' · ' + l.title : ''), '#/review');
  }
  if (TOPICS.includes(tk)) {
    return startSession('review', shuffle(all.filter(id => byId.get(id).k === tk)).slice(0, 15), t('rv.title') + ' · ' + t('topic.' + tk), '#/review');
  }
  const byL = new Map();
  for (const id of all) { const l = lessonFor(id); if (l) byL.set(l.id, [l, (byL.get(l.id)?.[1] || 0) + 1]); }
  const byT = TOPICS.map(k => [k, all.filter(id => byId.get(id).k === k).length]).filter(x => x[1]);
  screen(t('rv.title'), h('p', { class: 'small', text: t('rv.hint') }), h('p', { class: 'sub', text: t('rv.due', due.length, all.length) }),
    !all.length && !due.length ? h('p', { class: 'empty', text: t('rv.empty') }) :
      h('div', { class: 'row' },
        due.length ? link(t('rv.start'), '#/review/go', 'btn primary big', 'repeat') : null,
        all.length ? link(t('rv.early'), '#/review/all', 'btn ghost') : null),
    byT.length ? h('section', {}, h('h2', { text: t('rv.byTopic') }),
      h('div', { class: 'row tight' }, byT.map(([k, n]) => link(t('rv.chip', t('topic.' + k), n), '#/review/all-' + k, 'chip')))) : null,
    byL.size ? h('section', { id: 'rv-lessons' }, h('h2', { text: t('rv.byLesson') }), h('p', { class: 'small muted', text: t('rv.byLessonHint') }),
      h('ul', { class: 'qlist lnlist' }, [...byL.values()].sort((a, b) => b[1] - a[1]).map(([l, n]) => h('li', { class: 'row tight' },
        h('a', { href: lessonHref(l, cls()), class: 'btn small', 'data-learn': l.id, lang: 'he', dir: 'rtl' },
          icon('book'), h('span', { text: t('rv.lessonChip', l.title, n) })),
        link(t('rv.practiceThese'), '#/review/ln-' + l.id, 'btn small ghost', 'repeat'))))) : null);
}
export function bookmarks(go) {
  const ids = S().bm.filter(id => byId.has(id));
  if (go === 'go' && ids.length) return startSession('bm', shuffle(ids).slice(0, 20), t('bm.title'), '#/bookmarks');
  screen(t('bm.title'), !ids.length ? h('p', { class: 'empty', text: t('bm.empty') }) : [
    h('div', { class: 'row' }, link(t('bm.practice'), '#/bookmarks/go', 'btn primary', 'star')),
    h('ul', { class: 'qlist' }, ids.map(id => {
      const v = view(id);
      return h('li', {},
        h('p', { lang: v.lang, dir: dirOf(v.lang) }, h('small', { class: 'muted', text: t('q.id', id) + ' · ' }), v.q),
        h('p', { class: 'ans-ok', lang: v.lang, dir: dirOf(v.lang) }, icon('check'), h('span', { text: v.a[v.c] })),
        btn(t('bm.remove'), () => { st.toggleBookmark(id); bookmarks(); }, 'btn small ghost'));
    }))]);
}
