// Welcome and onboarding (#/welcome, #/onboard/1..3) and the licence eligibility card (also used by About)
import { h, icon } from '../ui.js';
import { t, setUi, uiLang } from '../i18n.js';
import * as bk from '../backup.js';
import { ELIG, lawUrl } from '../elig.js';
import { S, save, CLASSES, LANGS, LANG_NAMES, MAN, loadLang, applyPrefs, screen, btn, link, clsName, bankNotice } from '../core.js';

export function welcome() {
  document.getElementById('nav').hidden = true;
  screen(t('ob.welcome'),
    h('img', { class: 'hero', src: 'img/hero.svg', alt: '', width: 360, height: 170 }),
    h('p', { class: 'lead', text: t('ob.intro') }),
    // v1.26.13: the buttons come right after the intro, so they are visible without scrolling on a desktop screen
    h('div', { class: 'row' }, link(t('ob.start'), '#/onboard/1', 'btn primary big'), link(t('ob.restore'), '#/settings', 'btn ghost')),
    h('p', { class: 'row' }, btn(t('ob.quick'), () => { draft.cls = 'B'; draft.lang = 'he'; finishOnboard(); }, 'btn', 'car', { id: 'ob-quick' })),
    h('ul', { class: 'points' }, t('ob.points').map(s => h('li', {}, icon('check'), h('span', { text: s })))),
    h('p', { class: 'disc', role: 'note' }, icon('info'), h('span', { text: t('disc.short') })),
    bankNotice(),
    h('p', { class: 'small' }, h('a', { href: '#/about', text: t('set.about') })),
    h('div', { class: 'ui-switch' }, ['he', 'en'].map(l => btn(l === 'he' ? 'עברית' : 'English',
      () => { draft.ui = l; setUi(l); applyPrefs(); welcome(); },
      'chip', null, { 'aria-pressed': String(uiLang() === l), lang: l }))));
}
const draft = { cls: null, lang: 'he', name: '', ui: 'he' };
/** who may get this licence class – each line links to the cited section of the regulations */
export function eligCard(c, head = true) {
  const en = uiLang() !== 'he', ext = (href, text) => h('a', { href, rel: 'noopener noreferrer', target: '_blank', text });
  return h('section', { class: 'card elig', 'aria-label': t('el.title', clsName(c)) },
    head && h('h2', { class: 'h3', text: t('el.title', clsName(c)) }),
    h('ul', { class: 'points' }, ELIG[c].map(([he, enT, refs]) => h('li', {}, icon('check'),
      h('span', {},
        h('span', { text: en ? enT + ' ' : he + ' ' }),
        h('span', { class: 'refs small' }, refs.map((r, i) => [i ? ', ' : '', ext(lawUrl(r.match(/^\d+[א-ת]?/)[0]), t('el.ref', r))])))))),
    h('p', { class: 'small muted', text: t('el.note') }));
}
export function onboard(step = '1') {
  const n = +step || 1;
  const steps = h('p', { class: 'step', text: t('ob.step', n) });
  if (n === 1) {
    const opts = CLASSES.map(c => h('label', { class: 'opt' + (draft.cls === c ? ' on' : '') },
      h('input', {
        type: 'radio', name: 'cls', value: c, checked: draft.cls === c,
        onchange: () => { draft.cls = c; onboard('1'); document.querySelector(`input[value="${c}"]`)?.focus(); },
      }),
      h('span', { class: 'opt-badge', text: c }),
      h('span', { class: 'opt-t' }, h('b', { text: t('cls.' + c) }), h('small', { text: t('cls.' + c + 'd') }))));
    screen(t('ob.cls'), steps, h('fieldset', { class: 'opts' }, h('legend', { class: 'sr', text: t('ob.cls') }), opts),
      draft.cls ? eligCard(draft.cls) : null,
      h('p', { class: 'small', text: t('ob.clsHint') }), h('p', { class: 'small muted', text: t('cls.note') }),
      h('div', { class: 'row' }, link(t('ob.back'), '#/welcome', 'btn ghost'),
        btn(t('ob.next'), () => { location.hash = '#/onboard/2'; }, 'btn primary', null, { disabled: !draft.cls })));
  } else if (n === 2) {
    if (!draft.cls) { location.hash = '#/onboard/1'; return; }
    const opts = LANGS.map(l => h('label', { class: 'opt' + (draft.lang === l ? ' on' : '') },
      h('input', {
        type: 'radio', name: 'lang', value: l, checked: draft.lang === l,
        onchange: () => { draft.lang = l; onboard('2'); document.querySelector(`input[value="${l}"]`)?.focus(); },
      }),
      h('span', { class: 'opt-t', lang: l }, h('b', { text: LANG_NAMES[l] }), h('small', { text: l === 'he' ? '' : `${MAN?.langs?.[l]?.count || ''}` }))));
    screen(t('ob.lang'), steps, h('fieldset', { class: 'opts two' }, h('legend', { class: 'sr', text: t('ob.lang') }), opts),
      h('p', { class: 'small', text: t('ob.langHint') }),
      h('div', { class: 'row' }, link(t('ob.back'), '#/onboard/1', 'btn ghost'), link(t('ob.next'), '#/onboard/3', 'btn primary')));
  } else {
    if (!draft.cls) { location.hash = '#/onboard/1'; return; }
    const inp = h('input', {
      id: 'nm', type: 'text', maxlength: '20', autocomplete: 'given-name', value: draft.name,
      oninput: e => { draft.name = e.target.value; },
    });
    screen(t('ob.name'), steps, h('label', { for: 'nm', class: 'lbl', text: t('set.name') }), inp,
      h('div', { class: 'row' }, link(t('ob.back'), '#/onboard/2', 'btn ghost'), btn(t('ob.go'), finishOnboard, 'btn primary big')));
  }
}
async function finishOnboard() {
  const s = S();
  s.profile = {
    name: bk.cleanState({ v: 1, profile: { name: draft.name } }).profile.name, cls: draft.cls, lang: draft.lang,
    ui: draft.ui || uiLang(), theme: 'auto', goal: 20, tts: false, rate: 1, big: false,
  };
  save(); await loadLang(draft.lang); bk.requestPersist(); applyPrefs(); location.hash = '#/home';
}
