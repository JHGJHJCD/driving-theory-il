// Search (#/search[/go]): question text, answers or bank number
import { h, icon } from '../ui.js';
import { t } from '../i18n.js';
import * as st from '../store.js';
import { Q, byId, TR, prof, view, pool, dirOf, screen, btn, link } from '../core.js';
import { startSession } from './session.js';

const norm = s => String(s).toLowerCase().replace(/[\u0591-\u05C7]/g, '').replace(/[״"׳'`.,?!:;()\[\]\-–—/]/g, ' ').replace(/\s+/g, ' ').trim();
let IDX = null, lastQ = '';
function searchIdx() {
  const l = prof()?.lang;
  if (!IDX || IDX.l !== l) {
    IDX = { l, m: new Map(Q.map(p => [p.id, norm([p.q, ...p.a, ...(TR[l]?.[p.id] ? [TR[l][p.id][0], ...TR[l][p.id][1]] : [])].join(' '))])) };
  }
  return IDX.m;
}
function findQ(q) {
  const s = q.trim(); if (/^\d{1,4}$/.test(s)) return byId.has(+s) ? [+s] : [];
  const words = norm(s).split(' ').filter(w => w.length > 1); if (!words.length) return null;
  const idx = searchIdx(), mine = new Set(pool());
  return Q.map(p => p.id).filter(id => { const x = idx.get(id); return words.every(w => x.includes(w)); }).sort((a, b) => mine.has(b) - mine.has(a));
}
export function search(go) {
  if (go === 'go') { const ids = findQ(lastQ) || []; return startSession('search', ids.slice(0, 20), t('se.title'), '#/search'); }
  const out = h('div', { class: 'sres', 'aria-live': 'polite' });
  const inp = h('input', { id: 'sq', type: 'search', value: lastQ, maxlength: '60', autocomplete: 'off', enterkeyhint: 'search', 'aria-describedby': 'sqh' });
  const mine = new Set(pool());
  const item = id => {
    const v = view(id), bm = st.isBookmarked(id);
    return h('li', {},
      h('p', { lang: v.lang, dir: dirOf(v.lang) },
        h('small', { class: 'muted', text: t('q.id', id) + ' · ' + t('topic.' + v.k) + (mine.has(id) ? '' : ' · ' + t('se.other')) + ' · ' }), v.q),
      v.i ? h('img', { class: 'qimg sm', src: 'img/q/' + v.i, alt: t('q.img', id), loading: 'lazy', width: 240, height: 135 }) : null,
      h('p', { class: 'ans-ok', lang: v.lang, dir: dirOf(v.lang) }, icon('check'), h('span', { text: v.a[v.c] })),
      btn(t('q.bm'), e => {
        const on = st.toggleBookmark(id);
        e.currentTarget.setAttribute('aria-pressed', String(on)); e.currentTarget.classList.toggle('on', on);
      }, 'btn small ghost' + (bm ? ' on' : ''), 'star', { 'aria-pressed': String(bm) }));
  };
  const runQ = () => {
    lastQ = inp.value; const ids = findQ(lastQ);
    if (ids === null) { out.replaceChildren(); return; }
    out.replaceChildren(...[h('p', { class: 'sub', text: t('se.count', ids.length) }),
      ids.length ? h('div', { class: 'row' }, link(t('se.practice', Math.min(20, ids.length)), '#/search/go', 'btn primary', 'repeat'))
        : h('p', { class: 'empty', text: t('se.none') }),
      h('ul', { class: 'qlist' }, ids.slice(0, 40).map(item)),
      ids.length > 40 ? h('p', { class: 'small muted', text: t('se.more', ids.length - 40) }) : null].filter(Boolean));
  };
  let tm = 0; inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(runQ, 180); });
  screen(t('se.title'), h('label', { for: 'sq', class: 'lbl', text: t('se.label') }), inp, h('p', { id: 'sqh', class: 'small muted', text: t('se.hint') }), out);
  runQ(); inp.focus();
}
