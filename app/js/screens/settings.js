// Settings (#/settings[/backup]): profile, read-aloud, fun, sound, backup / restore, reset
import { h, toast } from '../ui.js';
import { t, uiLang } from '../i18n.js';
import * as st from '../store.js';
import * as bk from '../backup.js';
import * as tts from '../tts.js';
import * as sfx from '../sfx.js';
import { VERSION } from '../version.js';
import {
  save, CLASSES, LANGS, LANG_NAMES, run, prof, loadLang, checkBadges, fsLevel, applyPrefs, route, screen, btn, link, clsName,
} from '../core.js';

export async function settings(sec) {
  const p = prof();
  const kids = [];
  if (p) {
    const field = (label, ctl) => h('div', { class: 'field' }, h('label', { for: ctl.id, text: label }), ctl);
    const sel = (id, opts, val, on) => h('select', { id, onchange: e => on(e.target.value) },
      opts.map(([v, l]) => h('option', { value: v, selected: v === val, text: l })));
    const upd = (k, v, rerender = true) => { p[k] = v; save(); applyPrefs(); if (rerender) settings(); };
    kids.push(h('section', { class: 'card' }, h('h2', { text: t('set.profile') }),
      field(t('set.name'), h('input', {
        id: 'sn', type: 'text', maxlength: 20, value: p.name,
        onchange: e => upd('name', bk.cleanState({ v: 1, profile: { name: e.target.value } }).profile.name, false),
      })),
      field(t('set.cls'), sel('sc', CLASSES.map(c => [c, clsName(c)]), p.cls, v => upd('cls', v))),
      h('p', { class: 'small muted', text: t('cls.note') }),
      field(t('set.lang'), sel('sl', LANGS.map(l => [l, LANG_NAMES[l]]), p.lang, async v => { await loadLang(v); upd('lang', v); })),
      field(t('set.ui'), sel('su', [['he', 'עברית'], ['en', 'English']], p.ui || 'he', v => upd('ui', v))),
      field(t('set.theme'), sel('st', [['auto', t('set.auto')], ['light', t('set.light')], ['dark', t('set.dark')]], p.theme, v => upd('theme', v))),
      field(t('set.goal'), sel('sg', [10, 20, 30, 50].map(n => [String(n), String(n)]), String(p.goal), v => upd('goal', +v))),
      h('label', { class: 'check' },
        h('input', { type: 'checkbox', checked: fsLevel(p) >= 2, onchange: e => { p.fsz = e.target.checked ? 2 : 1; upd('big', e.target.checked); } }),
        h('span', { text: t('set.big') }))));
    kids.push(h('section', { class: 'card' }, h('h2', { text: t('set.tts') }),
      h('label', { class: 'check' },
        h('input', { type: 'checkbox', checked: p.tts, disabled: !tts.supported(), onchange: e => upd('tts', e.target.checked) }),
        h('span', { text: t('set.ttsOn') })),
      field(t('set.rate'), sel('sr', [['0.8', '0.8×'], ['1', '1×'], ['1.2', '1.2×']], String(p.rate), v => upd('rate', +v))),
      h('p', { class: 'small muted', text: t('set.ttsNote') })));
    kids.push(h('section', { class: 'card' }, h('h2', { text: t('set.fun') }),
      h('label', { class: 'check' },
        h('input', { type: 'checkbox', id: 'fun-on', checked: p.fun !== false, onchange: e => upd('fun', e.target.checked) }),
        h('span', { text: t('set.funOn') })),
      h('p', { class: 'small muted', text: t('set.funNote') })));
  }
  kids.push(h('section', { class: 'card', id: 'sound' }, h('h2', { text: t('set.sfx') }),
    h('label', { class: 'check' },
      h('input', {
        type: 'checkbox', id: 'sfx-on', checked: sfx.enabled(),
        onchange: e => { sfx.setEnabled(e.target.checked); if (e.target.checked) sfx.correct(); },
      }),
      h('span', { text: t('set.sfxOn') })),
    h('div', { class: 'field' }, h('label', { for: 'sfx-vol', text: t('set.sfxVol') }),
      h('input', {
        id: 'sfx-vol', type: 'range', min: 0, max: 100, value: Math.round(sfx.volume() * 100),
        oninput: e => sfx.setVolume(e.target.value / 100), onchange: () => sfx.click(),
      })),
    h('p', { class: 'small muted', text: t('set.sfxNote') })));
  // backup
  const meta = bk.getMeta(), ss = await bk.storageStatus(), af = bk.autoFileState(), undo = await bk.canUndo();
  const out = h('div', { class: 'codeout' });
  const codeIn = h('textarea', { id: 'codein', rows: 3, dir: 'ltr', spellcheck: 'false', autocomplete: 'off' });
  const fileIn = h('input', {
    type: 'file', accept: '.json,application/json', class: 'sr', id: 'filein', tabindex: '-1', 'aria-label': t('set.import'),
    onchange: async e => {
      try { await doRestore(await bk.readFile(e.target.files[0])); } catch (err) { toast(err.message, 5000); }
      e.target.value = '';
    },
  });
  const fmtT = ts => new Date(ts).toLocaleString(uiLang() === 'he' ? 'he-IL' : 'en-GB', { dateStyle: 'short', timeStyle: 'short' });
  const exportBtn = btn(t('set.export'), async () => {
    const r = await bk.exportFile();
    if (r === 'shared') { toast(t('bk.saved')); checkBadges(); }
    else if (r === 'downloaded') out.replaceChildren(h('div', { class: 'banner', role: 'status' }, h('p', { text: t('bk.didSave') }),
      btn(t('bk.didSaveBtn'), () => { bk.confirmBackup('file'); out.replaceChildren(); toast(t('bk.saved')); checkBadges(); },
        'btn small primary', 'check', { id: 'bk-confirm' })));
  }, 'btn primary', 'down', { id: 'bk-export' });
  const codeBtn = btn(t('set.code'), async () => {
    const code = await bk.makeCode(); const ta = h('textarea', { readonly: true, rows: 4, dir: 'ltr', 'aria-label': t('set.codeLabel'), text: code });
    const copied = () => { bk.confirmBackup('code'); checkBadges(); };
    ta.addEventListener('copy', () => setTimeout(copied, 0));     // a manual copy (long-press / Ctrl+C) also counts
    out.replaceChildren(h('p', { class: 'small', text: t('set.codeHint') }), ta, btn(t('set.copy'), async () => {
      try { await navigator.clipboard.writeText(code); toast(t('set.copied')); copied(); } catch { ta.select(); toast(t('set.copyManual')); }
    }, 'btn small', null, { id: 'bk-copy' }));
  }, 'btn', 'key', { id: 'bk-code' });
  const disableAuto = () => btn(t('set.autoDisable'), async () => { await bk.disableAutoFile(); settings(); }, 'btn small ghost');
  const autoFile = !bk.autoFileSupported() ? h('p', { class: 'small muted', text: t('set.autoNo') })
    : af.state === 'on' ? h('div', {}, h('p', { class: 'small', text: t('set.autoOn', af.name) }), disableAuto())
      : af.state === 'needs-permission' ? h('div', {}, h('p', { class: 'small', text: t('set.autoPerm') }),
        btn(t('set.autoResume'), async () => { await bk.resumeAutoFile(); settings(); }, 'btn small'), disableAuto())
        : p ? btn(t('set.autoEnable'), async () => { try { await bk.enableAutoFile(); } catch {} settings(); }, 'btn small') : null;
  const bsec = h('section', { class: 'card', id: 'backup' }, h('h2', { text: t('set.backup') }), h('p', { class: 'small', text: t('set.bkHint') }),
    h('p', { class: 'sub', text: meta.lastBackup ? t('set.last', fmtT(meta.lastBackup)) : t('set.lastNever') }),
    h('div', { class: 'row' }, p ? exportBtn : null, btn(t('set.import'), () => fileIn.click(), 'btn', 'up'), fileIn),
    p ? h('div', { class: 'row' }, codeBtn) : null, out,
    h('label', { for: 'codein', class: 'lbl', text: t('set.enter') }), codeIn,
    h('label', { class: 'check' }, h('input', { type: 'checkbox', id: 'bk-merge' }), h('span', { text: t('set.merge') })),
    h('div', { class: 'row' }, btn(t('set.restore'), async () => {
      try { await doRestore(await bk.readCode(codeIn.value)); } catch (err) { toast(err.message, 5000); }
    }, 'btn', null, { id: 'bk-restore' })),
    undo ? h('div', { class: 'row' }, btn(t('set.undo'), async () => {
      if (await bk.undoRestore()) { toast(t('set.undone')); applyPrefs(); settings(); }
    }, 'btn ghost', 'repeat', { id: 'bk-undo' })) : null,
    h('h3', { text: t('set.autoFile') }),
    autoFile,
    h('p', { class: 'small', text: t('set.persist', ss.persisted ? t('set.persistYes') : t('set.persistNo')) }),
    !ss.persisted && p ? btn(t('set.persistAsk'), async () => { await bk.requestPersist(); settings(); }, 'btn small ghost') : null);
  kids.push(bsec);
  if (p) kids.push(h('section', { class: 'card danger' }, h('h2', { text: t('set.danger') }), btn(t('set.reset'), async () => {
    if (!confirm(t('set.resetAsk')) || !confirm(t('set.resetAsk2'))) return;
    st.resetAll(); await bk.afterReset(); run.session = run.exam = null; applyPrefs(); location.hash = '#/welcome';
  }, 'btn danger')));
  kids.push(h('p', {}, link(t('set.about'), '#/about', 'btn ghost', 'info')), h('p', { class: 'small muted center', text: t('ab.version', VERSION) }));
  screen(t('set.title'), ...kids);
  if (sec === 'backup') requestAnimationFrame(() => document.getElementById('backup')?.scrollIntoView());
}
async function doRestore(b) {
  const merge = !!document.getElementById('bk-merge')?.checked && !!prof();
  if (!confirm(t(merge ? 'set.mergeAsk' : 'set.restoreAsk'))) return;
  await bk.applyBackup(b, merge); if (prof()?.lang) await loadLang(prof().lang);
  applyPrefs(); toast(t(merge ? 'set.merged' : 'set.restored')); location.hash = prof()?.cls ? '#/home' : '#/welcome'; route();
}
