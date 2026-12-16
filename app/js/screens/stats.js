// Progress (#/stats) and the parent / supervisor view (#/parent)
import { h, icon, ring } from '../ui.js';
import { t, uiLang } from '../i18n.js';
import * as st from '../store.js';
import { lessonsFor, masteredCount } from '../learn.js';
import {
  S, today, EXAM, TOPICS, prof, cls, pool, topicPool, frac, mistakes, totals, BADGES, readiness, screen, btn, clsName,
} from '../core.js';
import { examHistory } from './exam.js';

function topicTable() {
  return h('div', { class: 'tblwrap', role: 'region', tabindex: '0', 'aria-label': t('st.topic') }, h('table', { class: 'tbl' },
    h('thead', {}, h('tr', {}, [t('st.topic'), t('st.seen'), t('st.acc'), t('st.mast')].map(x => h('th', { scope: 'col', text: x })))),
    h('tbody', {}, TOPICS.map(k => {
      const ids = topicPool(k), rs = ids.map(st.info).filter(Boolean);
      const seen = rs.reduce((a, r) => a + r[2], 0), right = rs.reduce((a, r) => a + r[3], 0);
      return h('tr', {}, h('th', { scope: 'row', text: t('topic.' + k) }), h('td', { text: `${rs.length}/${ids.length}` }),
        h('td', { text: seen ? Math.round(100 * right / seen) + '%' : '–' }), h('td', { text: Math.round(100 * frac(ids)) + '%' }));
    }))));
}
function daysChart() {
  const d0 = today(), days = Array.from({ length: 14 }, (_, i) => d0 - 13 + i), max = Math.max(10, ...days.map(d => S().days[d]?.[0] || 0));
  const fmt = d => new Date(d * 864e5).toLocaleDateString(uiLang() === 'he' ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'numeric', timeZone: 'UTC' });
  return h('div', { class: 'chart', role: 'img', 'aria-label': t('st.days') + ': ' + days.map(d => `${fmt(d)} ${S().days[d]?.[0] || 0}`).join(', ') },
    days.map(d => {
      const v = S().days[d] || [0, 0];
      return h('div', { class: 'col', 'aria-hidden': 'true' },
        h('i', { style: { height: (100 * v[0] / max) + '%' } }, h('em', { style: { height: v[0] ? (100 * v[1] / v[0]) + '%' : '0' } })),
        h('small', { text: fmt(d).split(/[./]/)[0] }));
    }));
}
export function stats() {
  const r = readiness(), [ans, ok] = totals();
  screen(t('st.title'),
    h('div', { class: 'result' }, ring(r, 130, 12, t('st.ready') + ' ' + Math.round(r * 100) + '%'),
      h('p', { class: 'big-t', text: t('st.ready') }), h('p', { class: 'small muted', text: t('st.readyHint') })),
    h('p', { class: 'sub center', text: `${t('st.answers', ans)} · ${t('st.acc')} ${ans ? Math.round(100 * ok / ans) : 0}% · ${clsName(cls())}` }),
    topicTable(), h('h2', { text: t('st.days') }), daysChart(), examHistory(10),
    h('h2', { text: t('st.badges') }), h('ul', { class: 'badges' }, BADGES.map(([k]) => h('li', { class: S().badges[k] ? 'got' : '' },
      icon('award'), h('b', { text: t('bd.' + k) }), h('small', { text: t('bd.' + k + 'D') }),
      h('span', { class: 'sr', text: S().badges[k] ? '✓' : '–' })))));
}
export function parent() {
  const p = prof(), d0 = today(), active = Array.from({ length: 14 }, (_, i) => S().days[d0 - i]).filter(Boolean).length;
  const lastDay = Math.max(0, ...Object.keys(S().days).map(Number)), ex = S().ex.slice(-3).reverse();
  const row = (k, v) => h('div', { class: 'prow' }, h('dt', { text: k }), h('dd', { text: v }));
  const fmt = d => new Date(d * 864e5).toLocaleDateString(uiLang() === 'he' ? 'he-IL' : 'en-GB', { timeZone: 'UTC' });
  screen(t('pa.title'), h('p', { class: 'small', text: t('pa.hint') }),
    h('dl', { class: 'plist' },
      row(t('set.name'), p.name || '—'), row(t('set.cls'), clsName(p.cls)), row(t('pa.last'), lastDay ? fmt(lastDay) : t('pa.never')),
      row(t('pa.active'), `${active}/14`), row(t('home.streak'), String(st.streak())),
      row(t('pa.lessons'), `${masteredCount(p.cls)}/${lessonsFor(p.cls).length}`), row(t('pa.total'), `${Object.keys(S().q).length}/${pool().length}`),
      row(t('pa.open'), String(mistakes().length)), row(t('st.ready'), Math.round(readiness() * 100) + '%'),
      row(t('pa.lastEx'), ex.length ? ex.map(e => `${e[2]}/${EXAM.n} ${e[2] >= EXAM.pass ? '✓' : '✗'}`).join(' · ') : t('st.noEx'))),
    topicTable(), h('h2', { text: t('st.days') }), daysChart(),
    h('div', { class: 'row noprint' }, btn(t('pa.print'), () => print(), 'btn', 'print')), h('p', { class: 'disc small', text: t('disc.short') }));
}
