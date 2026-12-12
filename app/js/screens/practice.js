// Practice (#/practice, #/practice/<topic|mix|daily|weak>)
import { h, icon, ring, shuffle } from '../ui.js';
import { t, uiLang } from '../i18n.js';
import * as st from '../store.js';
import { TOPICS, pool, topicPool, frac, pick, weakSpots, weakIds, dailyIds, screen, link } from '../core.js';
import { startSession } from './session.js';

export function practice(k) {
  if (k === 'daily') return startSession('practice', shuffle(dailyIds()), t('dy.title'), '#/practice/daily');
  if (k === 'weak') {
    const ws = weakSpots(); if (!ws.length) { location.hash = '#/practice'; return; }
    const ids = weakIds(ws), m = ids.filter(id => !st.mastered(id));
    return startSession('practice', shuffle([...shuffle(m), ...shuffle(ids.filter(id => !m.includes(id)))].slice(0, 10)), t('wk.title'), '#/practice/weak');
  }
  if (k && (TOPICS.includes(k) || k === 'mix')) {
    return startSession('practice', k === 'mix' ? pick(pool(), 10) : pick(topicPool(k), 10), t('topic.' + k), '#/practice/' + k);
  }
  screen(t('pr.title'), h('p', { class: 'small', text: t('pr.hint') }), h('p', {}, link(t('se.title'), '#/search', 'btn ghost small', 'search')),
    h('div', { class: 'list' }, [...TOPICS, 'mix'].map(k => {
      const ids = k === 'mix' ? pool() : topicPool(k), f = frac(ids);
      return h('a', { class: 'item', href: '#/practice/' + k }, ring(f, 48, 5),
        h('span', {}, h('b', { text: t('topic.' + k) }), h('small', { text: t('pr.stats', ids.length, Math.round(f * 100)) })),
        icon(uiLang() === 'he' ? 'arrowS' : 'arrowE'));
    })));
}
