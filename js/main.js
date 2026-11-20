import { applyTheme, applyLang, getTheme, setTheme } from './theme.js?v=36';
import { getLang, setLang } from './i18n.js?v=36';
import { t } from './i18n.js?v=36';
import { isAuthenticated, currentUser, logout, verifySession } from './auth.js?v=36';
import { getData, load } from './store.js?v=36';
import { registerRoute, initRouter, navigate } from './router.js?v=36';
import { toast } from './ui.js?v=36';
import { USE_API } from './config.js?v=36';

// Global error handler to surface JS errors (helps diagnose mobile issues)
window.addEventListener('error', function(e){
  console.error('Global error:', e.error || e.message);
});
window.addEventListener('unhandledrejection', function(e){
  console.error('Unhandled rejection:', e.reason);
});

// Import views
import * as AuthView from './views/auth.js?v=36';
import * as Dashboard from './views/dashboard.js?v=36';
import * as Goals from './views/goals.js?v=36';
import * as Tasks from './views/tasks.js?v=36';
import * as Routines from './views/routines.js?v=36';
import * as Planner from './views/planner.js?v=36';
import * as Habits from './views/habits.js?v=36';
import * as Journal from './views/journal.js?v=36';
import * as Stats from './views/stats.js?v=36';
import * as Settings from './views/settings.js?v=36';
import * as Search from './views/search.js?v=36';

// ---------- One-time local cleanup ----------
// Removes stale demo/localStorage data and old caches so the app always
// reflects the real database (never shows cached demo data).
function cleanupLocalData() {
  try {
    // Preserve auth session, token, theme, language across updates
    const preserve = new Set(['routy_session', 'routy_token', 'routy_theme', 'routy_lang', 'routy_app_version']);
    const toRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (preserve.has(k)) continue;
      if (k.startsWith('miad_') || k.startsWith('miad-')) toRemove.push(k);
      if (USE_API && (k.startsWith('routy_data_') || k === 'routy_users')) toRemove.push(k);
      // remove stale demo data keys
      if (k.startsWith('routy_data_')) toRemove.push(k);
    }
    toRemove.forEach(k => localStorage.removeItem(k));
    localStorage.setItem('routy_data_version', '3');
  } catch (e) { /* ignore */ }
}

function shell(){
  const root = document.getElementById('root');
  root.innerHTML = `
    <div class="app" id="app-shell" style="display:none">
      <aside class="sidebar" id="sidebar">
        <a class="avatar" href="#" aria-label="Profile"><svg viewBox="0 0 48 48" width="100%" height="100%"><use href="#avatar-art"/></svg></a>
        <nav class="nav" aria-label="Main">
          <a class="nav__item" data-route="dashboard" href="#dashboard"><svg class="icon icon--home"><use href="#i-home"/></svg><span class="nav__label" data-i18n="nav.home"></span></a>
          <a class="nav__item" data-route="goals" href="#goals"><svg class="icon"><use href="#i-target"/></svg><span class="nav__label" data-i18n="nav.goals"></span></a>
          <a class="nav__item" data-route="tasks" href="#tasks"><svg class="icon"><use href="#i-check"/></svg><span class="nav__label" data-i18n="nav.tasks"></span></a>
          <a class="nav__item nav__item--mobile-hide" data-route="routines" href="#routines"><svg class="icon"><use href="#i-habit"/></svg><span class="nav__label" data-i18n="nav.routines"></span></a>
          <a class="nav__item" data-route="planner" href="#planner"><svg class="icon"><use href="#i-calendar"/></svg><span class="nav__label" data-i18n="nav.planner"></span></a>
          <a class="nav__item nav__item--mobile-hide" data-route="habits" href="#habits"><svg class="icon"><use href="#i-habit"/></svg><span class="nav__label" data-i18n="nav.habits"></span></a>
          <a class="nav__item nav__item--mobile-hide" data-route="journal" href="#journal"><svg class="icon"><use href="#i-pen"/></svg><span class="nav__label" data-i18n="nav.journal"></span></a>
          <a class="nav__item nav__item--mobile-hide" data-route="stats" href="#stats"><svg class="icon"><use href="#i-target"/></svg><span class="nav__label" data-i18n="nav.stats"></span></a>
          <a class="nav__item nav__item--mobile-hide" data-route="settings" href="#settings"><svg class="icon"><use href="#i-settings"/></svg><span class="nav__label" data-i18n="nav.settings"></span></a>
          <a class="nav__item nav__item--more" href="#" id="more-btn"><svg class="icon"><use href="#i-chevron"/></svg><span class="nav__label" data-i18n="nav.more"></span></a>
        </nav>
      </aside>
      <div class="main">
        <header class="topbar">
          <div class="topbar__controls">
            <label class="lang">
              <span class="vh">Language</span>
              <select class="lang__select" id="lang" name="lang">
                <option value="fa">فارسی</option>
                <option value="en">English</option>
              </select>
              <svg class="icon"><use href="#i-chevron"/></svg>
            </label>
            <div class="theme-toggle" role="radiogroup">
              <input class="vh" type="radio" name="theme" id="theme-light">
              <label class="theme-toggle__btn theme-toggle__btn--sun" for="theme-light">
                <svg class="icon"><use href="#i-sun"/></svg>
                <span class="vh">Light theme</span>
              </label>
              <input class="vh" type="radio" name="theme" id="theme-dark">
              <label class="theme-toggle__btn theme-toggle__btn--moon" for="theme-dark">
                <svg class="icon"><use href="#i-moon"/></svg>
                <span class="vh">Dark theme</span>
              </label>
            </div>
          </div>
          <p class="topbar__date" id="topbar-date"></p>
          <span class="topbar__brand" lang="en">ROUTY</span>
          <button class="icon-btn topbar__bell" type="button" data-route="search"><svg class="icon"><use href="#i-search"/></svg></button>
          <a class="avatar topbar__avatar" href="#settings"><svg viewBox="0 0 48 48" width="100%" height="100%"><use href="#avatar-art"/></svg></a>
        </header>
        <main class="content">
          <div id="view-root"></div>
        </main>
      </div>
    </div>
    <div id="auth-root"></div>
    <div id="quickadd-root"></div>
  `;
}

function applyI18nStatic(){
  document.querySelectorAll('[data-i18n]').forEach(el=>{
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });
}

function showAuth(){
  document.getElementById('app-shell').style.display='none';
  const ar = document.getElementById('auth-root');
  ar.style.display='';
  AuthView.render(ar, { onAuth: ()=>{ afterAuth(); } });
}

async function afterAuth(){
  document.getElementById('auth-root').innerHTML='';
  document.getElementById('auth-root').style.display='none';
  document.getElementById('app-shell').style.display='';
  try {
    await load();
  } catch(e){
    console.error(e);
    alert('خطا در بارگذاری داده‌ها. لطفاً دوباره وارد شوید.');
    logout();
    showAuth();
    return;
  }
  try {
    const { loadCategories, loadPlanner, loadSettings } = await import('./store.js?v=36');
    await loadCategories(); await loadPlanner(); await loadSettings();
  } catch(e){ console.warn(e); }
  // Auto-run active daily routines (create today's tasks if not already present)
  try {
    const store = await import('./store.js?v=36');
    const d = store.getData();
    const today = new Date().toLocaleDateString('en-CA');
    for (const r of (d.routines||[])) {
      if (!r.active) continue;
      const alreadyRan = (r.items||[]).length > 0 && d.tasks.some(t => t.routineId === r.id && t.due === today);
      if (alreadyRan) continue;
      for (const it of (r.items||[])) {
        const exists = d.tasks.some(tsk => tsk.title === it.title && tsk.due === today && tsk.routineId === r.id);
        if (exists) continue;
        await store.addItem('tasks', {
          title: it.title, desc: it.desc||'', priority: it.priority||'med', status: 'todo',
          due: today, category: it.category||'', goalId: r.goalId||null, notes: '',
          repeat: it.repeat||'none', repeatDays: it.repeatDays||[], completions: [], routineId: r.id
        });
      }
    }
  } catch(e){ console.warn('routine auto-run failed', e); }
  applyI18nStatic();
  updateDate();
  initRouter();
}

function updateDate(){
  const el = document.getElementById('topbar-date');
  if(!el) return;
  const lang = getLang();
  const d = new Date();
  let txt;
  try {
    txt = lang==='fa'
      ? new Intl.DateTimeFormat('fa-IR-u-ca-persian',{weekday:'long',year:'numeric',month:'long',day:'numeric'}).format(d)
      : new Intl.DateTimeFormat('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'}).format(d);
  } catch(e) {
    txt = lang==='fa'
      ? new Intl.DateTimeFormat('fa-IR',{weekday:'long',year:'numeric',month:'long',day:'numeric'}).format(d)
      : new Intl.DateTimeFormat('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'}).format(d);
  }
  el.textContent = txt;
}

function bindTopControls(){
  const ls = document.getElementById('lang');
  if(ls){
    ls.value = getLang();
    ls.addEventListener('change', e=>{
      setLang(e.target.value);
      applyLang();
      applyI18nStatic();
      updateDate();
      const name = (window.location.hash||'#dashboard').replace('#','') || 'dashboard';
      navigate(name);
    });
  }
  document.querySelectorAll('#theme-light, #theme-dark').forEach(r=>{
    r.addEventListener('change', ()=>{ setTheme(r.id==='theme-dark'?'dark':'light'); applyTheme(); });
  });
  const moreBtn = document.getElementById('more-btn');
  if(moreBtn){
    moreBtn.addEventListener('click', e=>{
      e.preventDefault();
      import('./ui.js?v=36').then(ui=>{
        import('/js/i18n.js?cb=' + Date.now()).then(i18n=>{
          const tt = i18n.t;
          const items = [
            {route:'routines', label: tt('nav.routines')},
            {route:'habits', label: tt('nav.habits')},
            {route:'journal', label: tt('nav.journal')},
            {route:'stats', label: tt('nav.stats')},
            {route:'settings', label: tt('nav.settings')}
          ];
          const html = `<h2 class="modal__title">${tt('nav.more')}</h2><div class="more-list">${items.map(it=>`<button class="more-item" data-route="${it.route}">${it.label}</button>`).join('')}</div>`;
          const {overlay} = ui.openModal(html, (ov, closeModal)=>{
            ov.querySelectorAll('.more-item').forEach(b=> b.onclick = ()=>{ closeModal(); navigate(b.dataset.route); });
          });
        });
      });
    });
  }
}

async function boot(){
  cleanupLocalData();
  // Force service worker update to clear stale caches
  if('serviceWorker' in navigator){
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      for(const r of regs){ await r.update(); }
    } catch(e){}
  }
  applyTheme();
  applyLang();
  shell();
  bindTopControls();
  applyI18nStatic();
  // register routes
  registerRoute('dashboard', (m,p)=>Dashboard.render(m,p));
  registerRoute('goals', (m,p)=>Goals.render(m,p));
  registerRoute('tasks', (m,p)=>Tasks.render(m,p));
  registerRoute('routines', (m,p)=>Routines.render(m,p));
  registerRoute('planner', (m,p)=>Planner.render(m,p));
  registerRoute('habits', (m,p)=>Habits.render(m,p));
  registerRoute('journal', (m,p)=>Journal.render(m,p));
  registerRoute('stats', (m,p)=>Stats.render(m,p));
  registerRoute('settings', (m,p)=>Settings.render(m,p));
  registerRoute('search', (m,p)=>Search.render(m,p));
  if(isAuthenticated()){
    if(window.ROUTY_API_BASE || !location.hostname.match(/localhost|127\.0\.0\.1/)){
      try {
        const u = await verifySession();
        if(!u){ showAuth(); return; }
      } catch(e){ showAuth(); return; }
    }
    afterAuth();
  } else {
    showAuth();
  }
}

// Quick add global
window.quickAdd = (type)=>{ import('./views/quickadd.js?v=36').then(m=>m.open(type)); };

(async () => { try { await boot(); } catch(e) {
  const box = document.createElement('div');
  box.style.cssText = 'padding:2rem;text-align:center;font-family:sans-serif;direction:rtl;color:#c00;';
  box.textContent = 'خطا در بارگذاری برنامه:';
  const pre = document.createElement('pre');
  pre.style.cssText = 'text-align:left;direction:ltr;white-space:pre-wrap;';
  pre.textContent = (e && e.stack) ? e.stack : String(e);
  box.appendChild(pre);
  document.body.replaceChildren(box);
} })();

// service worker
if('serviceWorker' in navigator){
  window.addEventListener('load', ()=>{ navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(()=>{}); });
}