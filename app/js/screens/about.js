// About (#/about): disclaimer, data sources and licences, study tools, coverage, eligibility, accessibility, privacy, credits
import { h, icon } from '../ui.js';
import { t } from '../i18n.js';
import { VERSION } from '../version.js';
import { coverPanel } from '../learn.js';
import { CLASSES, LANGS, LANG_NAMES, Q, MAN, COV, cls, trOld, screen, clsName } from '../core.js';
import { eligCard } from './onboard.js';

const COVH = ['ab.covCls', 'ab.covN', 'ab.covFull', 'ab.covStrict', 'ab.covAny', 'ab.covNoSrc', 'ab.covBank', 'ab.covPart', 'ab.covNoBank'];
const pc = v => v == null || v === '' ? '' : (+v).toFixed(1) + '%';
const CCBY = 'https://creativecommons.org/licenses/by/4.0/', CCBYSA = 'https://creativecommons.org/licenses/by-sa/4.0/';
const LOTAM = 'https://www.gov.il/BlobFolder/policy/tamrurim_7924_01_18/he/1694327856_%D7%9C%D7%95%D7%AA_%D7%9D_%D7%9E%D7%A9%D7%95%D7%9C%D7%91_0922.pdf';
const PITZ = 'https://he.wikisource.org/w/index.php?title=%D7%97%D7%95%D7%A7_%D7%A4%D7%99%D7%A6%D7%95%D7%99%D7%99%D7%9D_%D7%9C%D7%A0%D7%A4%D7%92%D7%A2%D7%99_'
  + '%D7%AA%D7%90%D7%95%D7%A0%D7%95%D7%AA_%D7%93%D7%A8%D7%9B%D7%99%D7%9D&oldid=2968550';
const ext = (href, text) => h('a', { href, rel: 'noopener noreferrer', target: '_blank', text });

/** the bank of each question language, with its licence and date */
function bankSources() {
  return h('ul', { class: 'srcs' }, LANGS.filter(l => MAN?.langs?.[l]).map(l => {
    const m = MAN.langs[l];
    return h('li', {}, h('b', { text: LANG_NAMES[l] + ': ' }),
      ext(m.url || `https://data.gov.il/he/datasets/ministry_of_transport/${m.dataset}`, m.title || m.dataset),
      h('span', { class: 'muted', text: ' · ' }), ext(CCBY, m.licenceTitle || 'CC BY'),
      h('span', { class: 'muted', text: ` · ${m.org || ''} · ${(m.resourceModified || '').slice(0, 10)} · ${m.count}${trOld(l) ? ' · ' + t('ab.oldBank', trOld(l)) : ''} ` }));
  }));
}
/** the coverage headline (strict figure first, then the estimate), the per-class sentence and the table */
function coverage() {
  if (!COV?.tot) return [];
  const est = COV.est;
  const head = est ? [h('p', { id: 'ab-covB', class: 'covhead' }, h('strong', {
    text: t('ab.covB', ...[est.B_strict, est.B_full, est.B_est, est.B_lo, est.B_hi].map(x => (+x).toFixed(1)), est.k, est.n, (+est.rate).toFixed(1), est.unchecked),
  }))] : [];
  const rows = ['all', 'B', 'A', 'C1', 'C', 'D', '1'].filter(c => COV.tot[c]).map(c => [c, COV.tot[c]])
    .map(([c, [n, f, s, a, ns, bk, nb, pt, ps]]) => h('tr', {}, h('th', { scope: 'row', text: c === 'all' ? t('ab.covAll') : c }),
      ...[n, pc(f), pc(s), pc(a), ns, bk ?? '', pt != null ? pt + ' / ' + ps : '', pc(nb)]
        .map((v, k) => h('td', { 'data-label': t(COVH[k + 1]) }, h('bdi', { dir: 'ltr', text: String(v) })))));
  return [h('h2', { text: t('ab.cov') }), ...head, h('p', {
      text: t('ab.covText', ['B', 'A', 'C1', 'C', 'D', '1'].filter(c => COV.tot[c])
        .map(c => `${c} ${(+COV.tot[c][2]).toFixed(1)}% / ${(+COV.tot[c][1]).toFixed(1)}%`).join(', ')),
    }),
    h('div', { class: 'tblwrap', role: 'region', tabindex: '0', 'aria-label': t('ab.cov') }, h('table', { class: 'tbl cov' },
      h('thead', {}, h('tr', {}, ...COVH.map(k => h('th', { scope: 'col', text: t(k) })))),
      h('tbody', {}, ...rows)))];
}
/** the official sources the lessons quote */
function officialSources() {
  const edu = 'https://meyda.education.gov.il/files/Curriculum/high-school/download/traffic-';
  return h('ul', { class: 'srcs' },
    h('li', {}, ext('https://www.gov.il/he/pages/gov_terms_of_use', t('ab.govTerms'))),
    h('li', {}, ext('https://www.gov.il/BlobFolder/reports/safety_rules_book/he/publications_safety_rules_book.pdf', t('ab.rsaBook'))),
    h('li', {}, ext('https://www.gov.il/BlobFolder/reports/driving_textbook/he/publications_2017_nohagim_aheret_nohagim_nachon.pdf', t('ab.tbook'))),
    h('li', {}, ext(edu + 's18-operating-safely.pdf', t('ab.edu18'))),
    h('li', {}, t('ab.eduMore') + ': ',
      ...[['7', 's07-two-wheeled'], ['13', 's13-alcohol-and-driving'], ['17', 's17-special-conditions'], ['21', 's21-accident']]
        .flatMap(([n, f], k) => [k ? ' · ' : '', ext(edu + f + '.pdf', n)])),
    h('li', {}, ext(PITZ, t('ab.pitz'))),
    h('li', {}, ext('https://kids.gov.il/sababa/sababa_pool/pages/4451', t('ab.kids'))),
    h('li', {}, ext('https://kids.gov.il/sababa/sababa_pool/terms.html', t('ab.kidsTerms'))),
    h('li', {}, ext('https://github.com/dudidd-wq/theory-il/blob/main/LICENSE-DATA.md', t('ab.offList'))));
}
/** 3D credits, fetched only when the details element is opened */
function loadCredits(e) {
  const ul = e.target.querySelector('ul'); if (!e.target.open || ul.childElementCount) return;
  fetch('assets3d/credits.json').then(r => r.json())
    .then(L => L.forEach(c => ul.append(h('li', {
      text: `${c.title} – ${c.author} (${c.license})${c.brand ? ' – the model shows a real manufacturer\'s brand marks; not affiliated' : ''}`,
    }))))
    .catch(() => ul.append(h('li', { text: 'assets3d/credits.json' })));
}
export function about() {
  const he = MAN?.langs?.he || {};
  screen(t('ab.title'), h('p', { class: 'disc', role: 'note' }, icon('info'), h('span', { text: t('ab.disc') })),
    h('p', { class: 'small', text: t('ab.version', VERSION) + ' · ' + t('ab.data', MAN?.version || '–', (he.resourceModified || '').slice(0, 10)) }),
    h('h2', { text: t('ab.src') }), h('p', { text: t('ab.srcText') }),
    bankSources(),
    // v1.22: what the study tools do – all on this device, from the learner's own answers only
    h('h2', { id: 'ab-tools', text: t('ab.tools') }),
    h('ul', { class: 'abtools' }, ['sum', 'recap', 'daily', 'weak', 'fc', 'qc', 'pick'].map(k => h('li', { text: t('ab.tool.' + k) }))),
    h('p', { class: 'small muted', text: t('ab.toolsNote') }),
    h('h2', { text: t('ab.lang') }), h('p', { text: t('ab.langText') }),
    h('h2', { text: t('ab.test') }), h('p', { text: t('ab.testText') }), h('p', { class: 'disc', role: 'note' }, icon('info'), h('span', { text: t('ab.course') })),
    h('h2', { text: t('ab.law') }), h('p', { text: t('ab.lawText') }),
    h('h2', { text: t('ab.learn') }), h('p', { text: t('ab.learnText') }),
    h('p', { class: 'small', id: 'ab-ccbysa' }, h('span', { text: t('ab.wsCC') + ' ' }), ext(CCBYSA, t('ab.ccbysa'))),
    h('ul', { class: 'srcs' },
      h('li', {}, ext('https://he.wikisource.org/w/index.php?oldid=3085628', t('ab.wsTR', 3085628))),
      h('li', {}, ext('https://he.wikisource.org/w/index.php?oldid=3085764', t('ab.wsTO', 3085764))),
      h('li', {}, ext(LOTAM, t('ab.lotam')))),
    ...(['B', 'A'].includes(cls()) ? [cls()] : ['B', 'A']).map(k => coverPanel(k, COV, clsName(k))),
    ...coverage(),
    h('h2', { text: t('ab.off') }), h('p', { text: t('ab.offText') }), officialSources(),
    h('p', { text: t('ab.tbookText', ...(COV?.tb || ['', '', '', '', '', '', '', ''])) }),
    h('p', { class: 'disc', role: 'note', id: 'ab-perm' }, icon('info'), h('span', { text: t('ab.perm') })),
    h('h2', { text: t('el.all') }), ...CLASSES.map(c => h('div', {}, h('h3', { class: 'h3', text: clsName(c) }), eligCard(c, false))),
    h('h2', { text: t('ab.a11y') }), h('p', { text: t('ab.a11yText', Q.filter(p => p.i).length) }),
    h('h2', { text: t('ab.priv') }), h('p', { text: t('ab.privText') }),
    h('h2', { text: t('ab.links') }), h('ul', { class: 'srcs' },
      h('li', {}, ext('https://data.gov.il/he/datasets/ministry_of_transport/tqhe', 'data.gov.il – מאגר השאלות והתשובות הרשמי (tqhe)')),
      h('li', {}, ext(CCBY, 'Creative Commons Attribution (CC BY) 4.0')),
      h('li', {}, ext(CCBYSA, 'Creative Commons Attribution-ShareAlike (CC BY-SA) 4.0 – ויקיטקסט')),
      h('li', {}, ext('https://data.gov.il/he/terms-of-use', 'data.gov.il – תנאי שימוש')),
      h('li', {}, ext(LOTAM, 'gov.il – לוח התמרורים (PDF)')),
      h('li', {}, ext('https://www.gov.il/en/service/apply_for_new_driver_drivers_license', 'gov.il – Apply for a new driver licence')),
      h('li', {}, h('span', { text: t('ab.code') + ': ' }), ext('https://github.com/dudidd-wq/theory-il', 'github.com/dudidd-wq/theory-il'))),
    h('p', { class: 'small muted', text: 'Font: Rubik – SIL Open Font License 1.1 (fonts/OFL-Rubik.txt).' }),
    h('details', { class: 'small muted credits', ontoggle: loadCredits },
      h('summary', { text: '3D vehicle credits (CC BY)' }), h('ul', {})),
    h('p', {
      class: 'small muted',
      text: '3D models, textures and sounds: see assets3d/LICENSE.txt (Kenney, Poly Haven, Freesound and OpenGameArt contributors – CC0; '
        + 'Sketchfab vehicle models – CC BY 4.0 with credit to each author); three.js – MIT.',
    }));
}
