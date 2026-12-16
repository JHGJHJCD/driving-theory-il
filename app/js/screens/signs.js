// Signs (#/signs, #/signs/go, #/signs/cards[/txt], #/signs/world): sign practice, flashcards and the 3D sign world
import { h, shuffle } from '../ui.js';
import { t } from '../i18n.js';
import * as st from '../store.js';
import { VIZ } from '../viz.js';
import { today, Q, SG, signPool, frac, pick, screen, btn, link } from '../core.js';
import { startSession } from './session.js';

// v1.22: sign flashcards – the official sign table (number + meaning, data/signs.json from the gov.il PDF) with the bank's own picture of that sign;
// the learner rates themself ('ידעתי' / 'עוד לא') and the card comes back on the same Leitner days as questions
const FC_N = 10;
const fcAll = () => Object.keys(SG?.img || {}).filter(n => SG.e?.[n]).sort((a, b) => a - b);
function fcPick() {
  const all = fcAll(), d = today();
  const due = shuffle(all.filter(n => st.fcard(n) && st.fcard(n)[1] <= d)), fresh = all.filter(n => !st.fcard(n));
  const rest = all.filter(n => st.fcard(n) && st.fcard(n)[1] > d).sort((a, b) => st.fcard(a)[0] - st.fcard(b)[0]);
  return [...due, ...shuffle(fresh.slice(0, 30)), ...rest].slice(0, FC_N);
}
function cards(mode) {
  const txt = mode === 'txt', deck = fcPick(); let i = 0, knew = 0;
  if (!deck.length) { location.hash = '#/signs'; return; }
  const part = n => (SG.parts.find(([p]) => p === Math.floor(n / 100)) || [0, ''])[1];
  const pic = n => h('img', { class: 'qimg fcimg', src: 'img/q/' + SG.img[n], alt: t(txt ? 'fc.altN' : 'fc.alt', n), width: 320, height: 180 });
  const mean = n => h('p', { class: 'fcmean', lang: 'he', dir: 'rtl', text: SG.e[n] });
  function card() {
    if (i >= deck.length) return done();
    const n = deck[i], back = h('div', { class: 'fcback', id: 'fc-back', hidden: true },
      txt ? pic(n) : mean(n),
      h('p', { class: 'fcnum' }, h('b', { text: t('fc.num', n) }), h('small', { class: 'muted', text: ' · ' + part(n) })),
      h('p', { class: 'small' }, h('a', { href: SG.src.url, target: '_blank', rel: 'noopener', class: 'chip', text: t('fc.src') })),
      h('p', { class: 'small muted', text: t('fc.rateQ') }),
      h('div', { class: 'row fcrate' },
        btn(t('fc.yes'), () => rate(n, true), 'btn primary', 'check', { id: 'fc-yes' }),
        btn(t('fc.no'), () => rate(n, false), 'btn ghost', 'repeat', { id: 'fc-no' })));
    const show = btn(t('fc.show'), e => { back.hidden = false; e.currentTarget.hidden = true; back.querySelector('#fc-yes').focus(); },
      'btn primary big', 'info', { id: 'fc-show' });
    screen(t('fc.title'), h('p', { class: 'sub', id: 'fc-pos', 'aria-live': 'polite', text: t('fc.pos', i + 1, deck.length) }),
      h('section', { class: 'card fccard', 'data-n': n, 'aria-label': t('fc.card') },
        h('p', { class: 'small muted', text: t(txt ? 'fc.askTxt' : 'fc.askPic') }), txt ? mean(n) : pic(n), show, back));
  }
  function rate(n, ok) { st.rateCard(n, ok); if (ok) knew++; i++; card(); }
  function done() {
    screen(t('fc.title'), h('div', { class: 'result card', role: 'status' }, h('p', { class: 'big', text: t('fc.done', knew, deck.length) }),
      h('p', { class: 'small', text: t('fc.doneHint') })),
      h('div', { class: 'row' }, btn(t('fc.again'), () => cards(mode), 'btn primary', 'repeat', { id: 'fc-again' }), link(t('sg.title'), '#/signs', 'btn ghost')));
  }
  card();
}
// v1.26: "signs on the road" – a 3D scene per sign (js/scenes/signs3d.js), loaded only when opened
const webglOk = () => {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
};
function signsWorld() {
  const host = h('div', { class: 'vz3-wrap', lang: 'he', dir: 'rtl' }, h('p', { class: 'small muted', text: 'טוען תלת-ממד…' }));
  screen(t('sg.worldT'), h('p', { text: t('sg.worldD') }), host, h('div', { class: 'row' }, link(t('sg.title'), '#/signs', 'btn ghost')));
  if (!webglOk()) { host.replaceChildren(h('p', { class: 'warn-note', text: t('sg.worldNo') })); return; }
  import('../scenes/signs3d.js')
    .then(m => { if (document.body.contains(host)) host.replaceChildren(m.default()); })
    .catch(() => host.replaceChildren(h('p', { class: 'warn-note', text: t('sg.worldNo') })));
}
export function signs(go, sub) {
  const ids = signPool();
  if (go === 'cards') return cards(sub);
  if (go === 'world') return signsWorld();
  if (go === 'go') return startSession('signs', pick(ids, 10), t('sg.title'), '#/signs/go');
  const sample = Q.find(p => p.id === ids[0]);
  const known = fcAll().filter(n => (st.fcard(n)?.[0] || 0) >= 3).length;
  const dueN = fcAll().filter(n => st.fcard(n) && st.fcard(n)[1] <= today()).length;
  screen(t('sg.title'), h('p', { text: t('sg.hint') }), h('p', { class: 'sub', text: t('pr.stats', ids.length, Math.round(frac(ids) * 100)) }),
    sample && h('img', { class: 'qimg', src: 'img/q/' + sample.i, alt: t('q.img', sample.id), loading: 'lazy', width: 320, height: 180 }),
    h('div', { class: 'row' }, link(t('sg.start'), '#/signs/go', 'btn primary big', 'sign')),
    h('div', { class: 'row' }, link(t('sg.world'), '#/signs/world', 'btn ghost', 'sign')),
    fcAll().length ? h('section', { class: 'card', 'aria-labelledby': 'fc-h' }, h('h2', { id: 'fc-h', class: 'h3', text: t('fc.title') }),
      h('p', { class: 'small', text: t('fc.hint', fcAll().length) }),
      h('p', { class: 'small muted', id: 'fc-stat', text: t('fc.stat', known, dueN) }),
      h('div', { class: 'row tight' },
        link(t('fc.startPic'), '#/signs/cards', 'btn primary', 'sign'),
        link(t('fc.startTxt'), '#/signs/cards/txt', 'btn ghost', 'book'))) : null,
    // v1.22.1: browse the official sign table by family and picture – no sign numbers to type
    h('section', { class: 'card sdpage', lang: 'he', dir: 'rtl' }, VIZ.signdict()));
}
