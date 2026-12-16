// Entry point: the router, boot and the update banner. Every screen is in js/screens/*.js; shared state and helpers in js/core.js.
import { h, toast } from './ui.js';
import { t } from './i18n.js';
import * as st from './store.js';
import * as bk from './backup.js';
import * as tts from './tts.js';
import { run, app, prof, loadData, loadLang, applyPrefs, markNav, setRoute, btn } from './core.js';
import { welcome, onboard } from './screens/onboard.js';
import { home } from './screens/home.js';
import { learn } from './screens/learn.js';
import { practice } from './screens/practice.js';
import { signs } from './screens/signs.js';
import { review, bookmarks } from './screens/review.js';
import { search } from './screens/search.js';
import { examIntro, stopTimer } from './screens/exam.js';
import { stats, parent } from './screens/stats.js';
import { settings } from './screens/settings.js';
import { about } from './screens/about.js';

// ---------- router ----------
const routes = { welcome, onboard, home, learn, practice, signs, exam: examIntro, review, bookmarks, search, stats, parent, settings, about };
async function route() {
  stopTimer(); tts.stop();
  const [r, arg, sub] = location.hash.replace(/^#\/?/, '').split('/');
  if (!prof()?.cls && r !== 'onboard' && r !== 'about' && r !== 'settings') return welcome();
  if (prof()?.cls && (r === 'welcome' || r === 'onboard')) { location.hash = '#/home'; return; }
  markNav(r || 'home');
  (routes[r] || home)(arg, sub);
}
setRoute(route);
let leaving = false;
addEventListener('hashchange', () => {
  if (run.exam && !run.exam.done && !leaving) {
    if (!confirm(t('ex.leave'))) { leaving = true; history.back(); return; }
    run.exam = null; st.clearExam();
  }
  if (leaving) { leaving = false; return; }   // the history.back() that undid a cancelled navigation
  run.session = null; route();
});

// ---------- boot ----------
async function boot() {
  applyPrefs();
  app().replaceChildren(h('p', { class: 'loading', role: 'status', text: t('loading') }));
  const rec = await bk.init();
  applyPrefs();
  try { await loadData(); if (prof()?.lang) await loadLang(prof().lang); }
  catch {
    app().replaceChildren(h('p', { class: 'loading', role: 'alert', text: t('loadErr') }),
      h('p', { class: 'row center' }, btn(t('retry'), () => location.reload(), 'btn primary')));
    return;
  }
  if (rec === 'restored') toast(t('restored'), 5000);
  route();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
    navigator.serviceWorker.addEventListener('message', e => {
      const d = e.data;
      if (d?.type === 'imgs') { toast(t(d.ok >= d.n ? 'off.saved' : 'off.partial', d.ok, d.n), 5000); window.__imgs = d; }
    });
    navigator.serviceWorker?.register('sw.js').then(reg => {
      if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);     // an update that was already waiting at load
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdate(w); });
      });
    }).catch(() => {});
  }
}
function showUpdate(w) {
  const bar = document.getElementById('update');
  bar.replaceChildren(h('span', { text: t('update') }), btn(t('reload'), () => { w.postMessage('skip'); }, 'btn small primary')); bar.hidden = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
}
document.addEventListener('keydown', e => {
  if (e.target.closest('input,textarea,select')) return;
  if (/^[1-4]$/.test(e.key)) { const b = document.querySelectorAll('.answers .ans')[+e.key - 1]; if (b && !b.disabled) { b.click(); } }
});
boot();
